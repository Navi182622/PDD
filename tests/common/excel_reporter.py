"""Shared Excel report generator for Selenium, Appium, Load, and DAST suites."""

from __future__ import annotations

import datetime as dt
import os
from pathlib import Path
from typing import Any, Dict, Iterable, List

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

TEST_RESULT_COLUMNS = [
    "Test ID",
    "Test Category",
    "Test Name",
    "Objective",
    "Preconditions",
    "Steps",
    "Expected Result",
    "Actual Result",
    "Status",
    "Priority",
    "Severity",
    "Execution Time",
    "Error/Failure Message",
    "Screenshot/Artifact",
    "Remarks",
]

CATEGORY_SHEETS = [
    ("UI_UX", {"UI_UX", "UI/UX"}),
    ("FUNCTIONAL", {"FUNCTIONAL", "Functional"}),
    ("UNIT", {"UNIT", "Unit"}),
    ("VALIDATION", {"VALIDATION", "Validation"}),
    ("REGRESSION", {"REGRESSION", "Regression"}),
    ("E2E", {"E2E", "End-to-End"}),
    ("SECURITY", {"SECURITY", "Security", "DAST"}),
    ("PERFORMANCE", {"PERFORMANCE", "Performance", "LOAD"}),
    ("DEPLOYABILITY", {"DEPLOYABILITY", "Deployability"}),
]

HEADER_FILL = PatternFill(start_color="1E1B4B", end_color="1E1B4B", fill_type="solid")
HEADER_FONT = Font(color="FFFFFF", bold=True, size=11)
STATUS_FILLS = {
    "PASS": PatternFill(start_color="DCFCE7", end_color="DCFCE7", fill_type="solid"),
    "FAIL": PatternFill(start_color="FEE2E2", end_color="FEE2E2", fill_type="solid"),
    "SKIPPED": PatternFill(start_color="FEF9C3", end_color="FEF9C3", fill_type="solid"),
    "BLOCKED": PatternFill(start_color="FFEDD5", end_color="FFEDD5", fill_type="solid"),
    "NOT_RUN": PatternFill(start_color="F1F5F9", end_color="F1F5F9", fill_type="solid"),
}


def _style_header(ws, num_cols: int) -> None:
    for col in range(1, num_cols + 1):
        cell = ws.cell(row=1, column=col)
        cell.fill = HEADER_FILL
        cell.font = HEADER_FONT
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
    ws.freeze_panes = "A2"


def _auto_fit(ws, max_width: int = 48) -> None:
    for col_cells in ws.columns:
        col_letter = get_column_letter(col_cells[0].column)
        longest = max((len(str(c.value or "")) for c in col_cells), default=10)
        ws.column_dimensions[col_letter].width = min(max(longest + 4, 14), max_width)


def _write_rows(ws, rows: Iterable[Dict[str, Any]]) -> None:
    ws.append(TEST_RESULT_COLUMNS)
    _style_header(ws, len(TEST_RESULT_COLUMNS))

    for row in rows:
        status = str(row.get("Status", "NOT_RUN")).upper()
        values = [row.get(col, "") for col in TEST_RESULT_COLUMNS]
        ws.append(values)
        status_cell = ws.cell(row=ws.max_row, column=TEST_RESULT_COLUMNS.index("Status") + 1)
        if status in STATUS_FILLS:
            status_cell.fill = STATUS_FILLS[status]
            status_cell.font = Font(bold=True)
    _auto_fit(ws)


def generate_excel_report(
    output_path: str | Path,
    results: List[Dict[str, Any]],
    category_label: str,
    environment: str = "CI",
    total_duration_s: float = 0.0,
) -> Path:
    """Write SUMMARY, TEST RESULTS, and per-classification sheets to an Excel workbook."""
    out = Path(output_path)
    out.parent.mkdir(parents=True, exist_ok=True)

    wb = Workbook()
    summary_ws = wb.active
    summary_ws.title = "SUMMARY"

    total = len(results)
    passed = sum(1 for r in results if str(r.get("Status", "")).upper() == "PASS")
    failed = sum(1 for r in results if str(r.get("Status", "")).upper() == "FAIL")
    skipped = sum(1 for r in results if str(r.get("Status", "")).upper() == "SKIPPED")
    blocked = sum(1 for r in results if str(r.get("Status", "")).upper() == "BLOCKED")
    pass_pct = round((passed / total) * 100, 2) if total else 0.0
    readiness = "READY" if (total > 0 and failed == 0 and blocked == 0 and passed > 0) else "NOT_READY"

    summary_headers = [
        "Total Tests",
        "Passed",
        "Failed",
        "Skipped",
        "Blocked",
        "Pass Percentage",
        "Execution Time",
        "Category",
        "Environment",
        "Build/Commit",
        "Timestamp",
        "Deployment Readiness",
    ]
    summary_ws.append(summary_headers)
    _style_header(summary_ws, len(summary_headers))
    summary_ws.append([
        total,
        passed,
        failed,
        skipped,
        blocked,
        f"{pass_pct}%",
        f"{total_duration_s:.2f}s",
        category_label,
        environment,
        os.getenv("GITHUB_SHA", "local")[:12],
        dt.datetime.now(dt.timezone.utc).isoformat(),
        readiness,
    ])
    _auto_fit(summary_ws)

    results_ws = wb.create_sheet(title="TEST RESULTS")
    _write_rows(results_ws, results)

    for sheet_name, accepted in CATEGORY_SHEETS:
        matched = [
            r for r in results
            if str(r.get("Test Category", "")).strip() in accepted
            or str(r.get("Test Category", "")).strip().upper() == sheet_name
        ]
        if matched:
            ws = wb.create_sheet(title=sheet_name)
            _write_rows(ws, matched)

    wb.save(out)
    return out
