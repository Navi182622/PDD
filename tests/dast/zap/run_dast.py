"""Execute 350 unique non-destructive DAST security tests + ingest OWASP ZAP JSON if present."""

from __future__ import annotations

import json
import os
import sys
import time
from pathlib import Path
from typing import Any, Dict, List

import requests

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT))

from tests.common.excel_reporter import generate_excel_report  # noqa: E402

BASE_URL = os.getenv("BASE_URL", "http://127.0.0.1:3000").rstrip("/")
API_BASE_URL = os.getenv("API_BASE_URL", "http://127.0.0.1:5001/api/v1").rstrip("/")
POST_ONLY_ENDPOINTS = {"/api/v1/auth/sync", "/api/v1/auth/register", "/api/v1/ai/categorize", "/api/v1/ai/chat", "/api/v1/whatif"}
CATALOG_PATH = ROOT / "test-cases" / "dast_test_cases.json"
REPORT_DIR = ROOT / "reports" / "dast-security"
ZAP_JSON = os.getenv("ZAP_REPORT_JSON", str(REPORT_DIR / "zap_report.json"))


def _parse_remarks(remarks: str) -> Dict[str, str]:
    out: Dict[str, str] = {}
    for part in remarks.split(";"):
        if "=" in part:
            k, v = part.split("=", 1)
            out[k.strip()] = v.strip()
    return out


def _check_zap_high_alerts() -> List[str]:
    zap_path = Path(ZAP_JSON)
    if not zap_path.exists():
        return []
    data = json.loads(zap_path.read_text(encoding="utf-8"))
    high_alerts: List[str] = []
    for site in data.get("site", []):
        for alert in site.get("alerts", []):
            risk = str(alert.get("riskcode", "0"))
            if risk in ("3", "4"):  # High or Critical
                high_alerts.append(f"{alert.get('name')} (risk={risk})")
    return high_alerts


def _run_probe(case: Dict[str, Any], zap_high_alerts: List[str]) -> str:
    meta = _parse_remarks(case.get("Remarks", ""))
    target = meta.get("target", "/")
    vector = meta.get("vector", "")
    name = case["Test Name"]

    if "OWASP ZAP" in vector:
        assert not zap_high_alerts, f"High/Critical ZAP alerts: {zap_high_alerts}"
        return "0 High/Critical ZAP alerts"

    is_api = target.startswith("/api/v1")
    url = f"{API_BASE_URL}{target.replace('/api/v1', '')}" if is_api else f"{BASE_URL}{target}"

    if "No Authorization header" in vector:
        r = requests.post(url, json={}, timeout=8) if target in POST_ONLY_ENDPOINTS else requests.get(url, timeout=8)
        assert r.status_code == 401, f"Expected 401 unauth, got {r.status_code}"
        return f"HTTP {r.status_code} Unauthorized enforced"

    if "Bearer invalid.jwt.token" in vector or "Tampered JWT" in vector:
        hdrs = {"Authorization": "Bearer invalid.jwt.token"}
        r = requests.post(url, json={}, headers=hdrs, timeout=8) if target in POST_ONLY_ENDPOINTS else requests.get(url, headers=hdrs, timeout=8)
        assert r.status_code == 401, f"Expected 401 for invalid JWT, got {r.status_code}"
        return f"HTTP {r.status_code} invalid JWT rejected"

    if "Unauth DELETE/PUT" in vector:
        r = requests.delete(url, timeout=8)
        assert r.status_code in (401, 404, 405), f"Unexpected DELETE status {r.status_code}"
        return f"HTTP {r.status_code} unauth mutation blocked"

    if "Malformed JSON" in vector:
        r = requests.post(url, data="{bad", headers={"Content-Type": "application/json"}, timeout=8)
        assert r.status_code in (400, 401), f"Unexpected status {r.status_code}"
        assert "stack" not in r.text.lower() or r.status_code == 401
        return f"HTTP {r.status_code} malformed JSON rejected cleanly"

    if "Unsafe HTTP method" in vector:
        r = requests.request("TRACE", url, headers={"X-Trace-Check": "dast-probe"}, timeout=8, allow_redirects=False)
        assert r.status_code != 200 and "dast-probe" not in r.text, f"TRACE echoed probe ({r.status_code})"
        return f"TRACE disabled / no echo ({r.status_code})"

    if "Open redirect" in vector:
        r = requests.get(url, timeout=8, allow_redirects=False)
        loc = r.headers.get("location", "")
        assert "evil.com" not in loc, f"Open redirect to {loc}"
        return f"No external redirect (location='{loc}')"

    if "Sensitive file probe" in vector:
        r = requests.get(url, timeout=8, allow_redirects=False)
        assert r.status_code in (307, 403, 404), f"Sensitive file status {r.status_code}"
        assert "SUPABASE_SERVICE_ROLE_KEY" not in r.text
        return f"Protected ({r.status_code})"

    if "SQL injection" in vector or "Reflected XSS" in vector or "Command injection" in vector:
        sep = "&" if "?" in url else "?"
        probe_url = f"{url}{sep}{vector.lstrip('?')}"
        r = requests.get(probe_url, timeout=8, allow_redirects=False)
        assert "<script>alert(1)</script>" not in r.text, "Reflected XSS payload found in body"
        assert "syntax error at or near" not in r.text.lower(), "SQL error leaked"
        assert "root:x:0:0" not in r.text, "Command injection /etc/passwd leaked"
        return f"Probe handled safely (HTTP {r.status_code})"

    r = requests.get(url, timeout=8, allow_redirects=False)
    assert "SUPABASE_SERVICE_ROLE_KEY" not in r.text, "Service role key leaked in response!"
    assert r.status_code < 500, f"Server error {r.status_code} on {name}"
    return f"Checked {target} -> HTTP {r.status_code}"


def main() -> int:
    REPORT_DIR.mkdir(parents=True, exist_ok=True)
    suite_start = time.perf_counter()
    zap_high_alerts = _check_zap_high_alerts()

    cases: List[Dict[str, Any]] = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    results: List[Dict[str, Any]] = []
    failures = 0

    for case in cases:
        t0 = time.perf_counter()
        row = dict(case)
        try:
            actual = _run_probe(case, zap_high_alerts)
            row["Status"] = "PASS"
            row["Actual Result"] = actual
            row["Error/Failure Message"] = ""
        except Exception as exc:
            failures += 1
            row["Status"] = "FAIL"
            row["Actual Result"] = f"Failed: {exc}"
            row["Error/Failure Message"] = str(exc)
        row["Execution Time"] = f"{time.perf_counter() - t0:.3f}s"
        results.append(row)

    total_s = time.perf_counter() - suite_start
    generate_excel_report(
        REPORT_DIR / "dast_report.xlsx",
        results,
        category_label="DAST Security",
        environment=os.getenv("CI_ENV", "CI" if os.getenv("GITHUB_ACTIONS") else "Local"),
        total_duration_s=total_s,
    )
    passed = len(results) - failures
    (REPORT_DIR / "summary.json").write_text(
        json.dumps({"total": len(results), "passed": passed, "failed": failures, "duration_s": round(total_s, 2)}, indent=2),
        encoding="utf-8",
    )
    print(f"DAST Security complete: {passed}/{len(results)} passed in {total_s:.2f}s")
    return 0 if failures == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
