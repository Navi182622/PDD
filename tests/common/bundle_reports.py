"""Bundle Selenium, Appium, Load, and DAST Excel reports into FINAL_TEST_SUMMARY.xlsx & .html."""

from __future__ import annotations

import datetime as dt
import html
import os
from pathlib import Path
from typing import Any, Dict, List

from openpyxl import Workbook, load_workbook
from openpyxl.styles import Alignment, Font, PatternFill

SUMMARY_SOURCES = [
    ("Selenium Web", Path("reports/selenium/selenium_report.xlsx")),
    ("Appium Mobile", Path("reports/appium/appium_report.xlsx")),
    ("Load Testing", Path("reports/load-testing/load_report.xlsx")),
    ("DAST Security", Path("reports/dast-security/dast_report.xlsx")),
]


def _read_summary_row(xlsx_path: Path) -> Dict[str, Any]:
    if not xlsx_path.exists():
        alt = next(Path("reports").rglob(xlsx_path.name), None)
        if alt is not None:
            xlsx_path = alt
    if not xlsx_path.exists():
        return {
            "Total Tests": 0,
            "Passed": 0,
            "Failed": 1,
            "Skipped": 0,
            "Blocked": 0,
            "Pass Percentage": "0%",
            "Execution Time": "0s",
            "Deployment Readiness": "MISSING_REPORT",
        }
    wb = load_workbook(xlsx_path, read_only=True, data_only=True)
    ws = wb["SUMMARY"]
    rows = list(ws.iter_rows(values_only=True))
    wb.close()
    if len(rows) < 2:
        return {}
    headers = [str(h) for h in rows[0]]
    return dict(zip(headers, rows[1]))


def bundle(reports_root: Path = Path("reports")) -> int:
    reports_root.mkdir(parents=True, exist_ok=True)
    wb = Workbook()
    ws = wb.active
    ws.title = "FINAL SUMMARY"

    headers = [
        "Suite",
        "Total Tests",
        "Passed",
        "Failed",
        "Skipped",
        "Blocked",
        "Pass Percentage",
        "Execution Time",
        "Status",
    ]
    ws.append(headers)
    fill = PatternFill(start_color="1E1B4B", end_color="1E1B4B", fill_type="solid")
    for col in range(1, len(headers) + 1):
        c = ws.cell(row=1, column=col)
        c.fill = fill
        c.font = Font(color="FFFFFF", bold=True)
        c.alignment = Alignment(horizontal="center")

    suite_rows: List[Dict[str, Any]] = []
    overall_pass = True

    for label, path in SUMMARY_SOURCES:
        data = _read_summary_row(path)
        failed = int(data.get("Failed", 0) or 0)
        blocked = int(data.get("Blocked", 0) or 0)
        passed = int(data.get("Passed", 0) or 0)
        status = "PASS" if (failed == 0 and blocked == 0 and passed > 0) else "FAIL"
        if status != "PASS":
            overall_pass = False

        row = {
            "Suite": label,
            "Total Tests": data.get("Total Tests", 0),
            "Passed": passed,
            "Failed": failed,
            "Skipped": data.get("Skipped", 0),
            "Blocked": blocked,
            "Pass Percentage": data.get("Pass Percentage", "0%"),
            "Execution Time": data.get("Execution Time", "0s"),
            "Status": status,
        }
        suite_rows.append(row)
        ws.append([row[h] for h in headers])

    wb.save(reports_root / "FINAL_TEST_SUMMARY.xlsx")

    # Also write HTML summary
    html_rows = "\n".join(
        f"<tr><td>{html.escape(str(r['Suite']))}</td><td>{r['Total Tests']}</td>"
        f"<td>{r['Passed']}</td><td>{r['Failed']}</td><td>{r['Skipped']}</td>"
        f"<td>{r['Pass Percentage']}</td><td>{r['Execution Time']}</td>"
        f"<td><strong>{r['Status']}</strong></td></tr>"
        for r in suite_rows
    )
    overall_label = "PASS" if overall_pass else "FAIL"
    html_doc = f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Final CI/CD Quality Summary</title>
  <style>
    body {{ font-family: system-ui, sans-serif; background: #09090b; color: #fafafa; padding: 32px; }}
    table {{ border-collapse: collapse; width: 100%; max-width: 960px; background: #18181b; }}
    th, td {{ border: 1px solid #27272a; padding: 10px 14px; text-align: left; }}
    th {{ background: #312e81; }}
  </style>
</head>
<body>
  <h1>Final CI/CD Quality Summary ({overall_label})</h1>
  <p>Commit: {html.escape(os.getenv('GITHUB_SHA', 'local'))} | Generated: {dt.datetime.now(dt.timezone.utc).isoformat()}</p>
  <table>
    <thead><tr><th>Suite</th><th>Total</th><th>Passed</th><th>Failed</th><th>Skipped</th><th>Pass %</th><th>Duration</th><th>Status</th></tr></thead>
    <tbody>{html_rows}</tbody>
  </table>
</body>
</html>"""
    (reports_root / "FINAL_TEST_SUMMARY.html").write_text(html_doc, encoding="utf-8")
    return 0 if overall_pass else 1


if __name__ == "__main__":
    raise SystemExit(bundle())
