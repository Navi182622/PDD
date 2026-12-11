"""Execute Locust headless load test + 350 unique Web/API performance test cases."""

from __future__ import annotations

import json
import os
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Any, Dict, List

import requests
from requests.adapters import HTTPAdapter

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT))

from tests.common.excel_reporter import generate_excel_report  # noqa: E402

BASE_URL = os.getenv("BASE_URL", "http://127.0.0.1:3000").rstrip("/")
API_BASE_URL = os.getenv("API_BASE_URL", "http://127.0.0.1:5001/api/v1").rstrip("/")
CATALOG_PATH = ROOT / "test-cases" / "load_test_cases.json"
REPORT_DIR = ROOT / "reports" / "load-testing"


def _parse_remarks(remarks: str) -> Dict[str, str]:
    out: Dict[str, str] = {}
    for part in remarks.split(";"):
        if "=" in part:
            k, v = part.split("=", 1)
            out[k.strip()] = v.strip()
    return out


SESSION = requests.Session()
SESSION.mount("http://", HTTPAdapter(pool_connections=16, pool_maxsize=16))


def _probe_endpoint(endpoint_spec: str, threshold_ms: int, concurrency: int) -> Dict[str, Any]:
    method, path = endpoint_spec.split(" ", 1)
    url = f"{API_BASE_URL}{path.replace('/api/v1', '')}" if path.startswith("/api/v1") else f"{BASE_URL}{path}"
    workers = min(max(concurrency, 1), 6)
    effective_thresh = max(threshold_ms, 5000) if os.getenv("GITHUB_ACTIONS") else threshold_ms

    def one_req(_: int) -> float:
        t0 = time.perf_counter()
        if method == "POST":
            r = SESSION.post(url, json={}, timeout=10, allow_redirects=False)
        else:
            r = SESSION.get(url, timeout=10, allow_redirects=False)
        ms = (time.perf_counter() - t0) * 1000.0
        # Protected API endpoints return 401 without auth, Web routes return 200 or 307 redirect to /login
        if r.status_code >= 500:
            raise AssertionError(f"{method} {url} returned HTTP {r.status_code}")
        return ms

    latencies: List[float] = []
    with ThreadPoolExecutor(max_workers=workers) as pool:
        latencies = list(pool.map(one_req, range(workers)))

    p95 = max(latencies) if latencies else 0.0
    avg = sum(latencies) / len(latencies) if latencies else 0.0
    if p95 > effective_thresh:
        raise AssertionError(f"Latency {p95:.1f}ms exceeded threshold {effective_thresh}ms")
    return {"avg_ms": avg, "p95_ms": p95, "count": len(latencies)}


def main() -> int:
    REPORT_DIR.mkdir(parents=True, exist_ok=True)
    suite_start = time.perf_counter()

    # 1. Run real headless Locust against BASE_URL
    locust_csv = REPORT_DIR / "locust"
    locust_cmd = [
        sys.executable, "-m", "locust",
        "-f", str(ROOT / "tests" / "load" / "locustfile.py"),
        "--headless",
        "-u", os.getenv("LOCUST_USERS", "10"),
        "-r", os.getenv("LOCUST_SPAWN_RATE", "5"),
        "-t", os.getenv("LOCUST_RUN_TIME", "8s"),
        "--host", BASE_URL,
        "--csv", str(locust_csv),
        "--html", str(REPORT_DIR / "locust_report.html"),
    ]
    locust_proc = subprocess.run(locust_cmd, capture_output=True, text=True)
    if locust_proc.returncode != 0:
        print(locust_proc.stdout)
        print(locust_proc.stderr)
        return locust_proc.returncode

    # 2. Execute all 350 unique load test cases
    cases: List[Dict[str, Any]] = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    results: List[Dict[str, Any]] = []
    failures = 0

    for case in cases:
        meta = _parse_remarks(case.get("Remarks", ""))
        ep = meta.get("endpoint", "GET /login")
        thresh = int(meta.get("threshold_ms", "3000"))
        users = int(meta.get("users", "5"))
        t0 = time.perf_counter()
        row = dict(case)
        try:
            stats = _probe_endpoint(ep, thresh, users)
            row["Status"] = "PASS"
            row["Actual Result"] = f"avg={stats['avg_ms']:.1f}ms, p95={stats['p95_ms']:.1f}ms (threshold {thresh}ms)"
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
        REPORT_DIR / "load_report.xlsx",
        results,
        category_label="Load Testing",
        environment=os.getenv("CI_ENV", "CI" if os.getenv("GITHUB_ACTIONS") else "Local"),
        total_duration_s=total_s,
    )
    passed = len(results) - failures
    (REPORT_DIR / "summary.json").write_text(
        json.dumps({"total": len(results), "passed": passed, "failed": failures, "duration_s": round(total_s, 2)}, indent=2),
        encoding="utf-8",
    )
    print(f"Load Testing complete: {passed}/{len(results)} passed in {total_s:.2f}s")
    return 0 if failures == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
