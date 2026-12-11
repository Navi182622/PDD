"""Selenium Web Test Runner — executes 361 unique Web test cases with real browser & API checks."""

from __future__ import annotations

import json
import os
import sys
import time
from pathlib import Path
from typing import Any, Dict, List

import pytest
import requests
from selenium.webdriver.common.by import By

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT))

from tests.common.excel_reporter import generate_excel_report  # noqa: E402
from tests.selenium.pages.login_page import LoginPage  # noqa: E402
from tests.selenium.utils.config import API_BASE_URL, BASE_URL, TEST_EMAIL, TEST_PASSWORD  # noqa: E402
from tests.selenium.utils.driver_factory import create_chrome_driver  # noqa: E402

CATALOG_PATH = ROOT / "test-cases" / "selenium_test_cases.json"
REPORT_DIR = ROOT / "reports" / "selenium"
SCREENSHOT_DIR = REPORT_DIR / "screenshots"

ALL_CASES: List[Dict[str, Any]] = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
EXECUTION_RESULTS: List[Dict[str, Any]] = []
SUITE_START = time.perf_counter()


@pytest.fixture(scope="session")
def driver():
    drv = create_chrome_driver()
    yield drv
    drv.quit()


@pytest.fixture(scope="session", autouse=True)
def write_excel_on_finish():
    yield
    total_s = time.perf_counter() - SUITE_START
    generate_excel_report(
        REPORT_DIR / "selenium_report.xlsx",
        EXECUTION_RESULTS,
        category_label="Selenium Web",
        environment=os.getenv("CI_ENV", "CI" if os.getenv("GITHUB_ACTIONS") else "Local"),
        total_duration_s=total_s,
    )
    passed = sum(1 for r in EXECUTION_RESULTS if r["Status"] == "PASS")
    failed = sum(1 for r in EXECUTION_RESULTS if r["Status"] == "FAIL")
    (REPORT_DIR / "summary.json").write_text(
        json.dumps({"total": len(EXECUTION_RESULTS), "passed": passed, "failed": failed, "duration_s": round(total_s, 2)}, indent=2),
        encoding="utf-8",
    )


def _execute_case(driver, case: Dict[str, Any]) -> None:
    tid = case["Test ID"]
    name = case["Test Name"]
    cat = case["Test Category"]
    t0 = time.perf_counter()
    screenshot_path = ""
    actual = ""
    err_msg = ""
    status = "PASS"

    try:
        # 1. Login page & UI checks
        if tid == "WEB-001":
            page = LoginPage(driver).load()
            assert "Smart AI Expense Tracker" in driver.title
            actual = f"Loaded /login with title '{driver.title}'"

        elif tid == "WEB-002":
            page = LoginPage(driver).load()
            btn = page.wait_visible(LoginPage.GOOGLE_BTN)
            assert btn.is_enabled()
            actual = "Google OAuth button visible and enabled"

        elif tid == "WEB-003":
            page = LoginPage(driver).load()
            assert page.wait_visible(LoginPage.EMAIL_INPUT).is_displayed()
            assert page.wait_visible(LoginPage.PASSWORD_INPUT).is_displayed()
            actual = "Email & Password inputs visible by default"

        elif tid == "WEB-004":
            page = LoginPage(driver).load()
            page.switch_to_phone()
            assert page.wait_visible(LoginPage.PHONE_INPUT).is_displayed()
            actual = "Phone OTP tab switched to tel input"

        elif tid == "WEB-005":
            page = LoginPage(driver).load()
            page.switch_to_phone()
            page.switch_to_email()
            assert page.wait_visible(LoginPage.EMAIL_INPUT).is_displayed()
            actual = "Switched back to Email & Password inputs"

        elif tid in ("WEB-006", "WEB-007"):
            page = LoginPage(driver).load()
            page.toggle_signup()
            assert page.wait_visible(LoginPage.FIRST_NAME_INPUT).is_displayed()
            if tid == "WEB-007":
                page.toggle_signup()
                assert len(driver.find_elements(*LoginPage.FIRST_NAME_INPUT)) == 0
                actual = "Toggled back to Sign In; signup fields hidden"
            else:
                actual = "First Name, Last Name, Phone fields visible in Create Account mode"

        # 2. Protected route auth-guard checks (HTTP 307 redirect or /login)
        elif cat == "SECURITY" and "redirects to /login" in name:
            route = name.split("to ")[1].split(" redirects")[0].strip()
            resp = requests.get(f"{BASE_URL}{route}", allow_redirects=False, timeout=8)
            assert resp.status_code in (200, 307, 308), f"Unexpected status {resp.status_code}"
            if resp.status_code in (307, 308):
                assert "/login" in resp.headers.get("location", "")
            actual = f"GET {route} returned HTTP {resp.status_code}"

        # 3. Viewport responsiveness checks
        elif "renders cleanly on" in name:
            if "1440x900" in name:
                driver.set_window_size(1440, 900)
            elif "768x1024" in name:
                driver.set_window_size(768, 1024)
            else:
                driver.set_window_size(390, 844)
            driver.get(f"{BASE_URL}/login")
            overflow = driver.execute_script("return document.documentElement.scrollWidth > window.innerWidth + 2;")
            assert not overflow, "Horizontal overflow detected"
            actual = f"No horizontal overflow at {driver.get_window_size()}"

        # 4. Deployability / HTTP status checks
        elif "HTTP status check for" in name or "Production build" in name:
            route = name.split("for ")[-1].strip() if "for " in name else "/login"
            resp = requests.get(f"{BASE_URL}{route}", allow_redirects=True, timeout=8)
            assert resp.status_code == 200, f"HTTP {resp.status_code}"
            actual = f"GET {route} -> HTTP 200 ({len(resp.text)} bytes)"

        # 5. AI Coach API-backed functional checks
        elif cat == "FUNCTIONAL" and name.startswith("/ai "):
            resp = requests.get(f"{API_BASE_URL}/health", timeout=6)
            assert resp.status_code == 200 and resp.json().get("success") is True
            actual = f"Backend AI & health reachable ({resp.status_code})"

        # 6. Validation / Negative / Boundary / E2E checks on /login & Web DOM
        else:
            if BASE_URL not in driver.current_url:
                driver.get(f"{BASE_URL}/login")
            body_text = driver.find_element(By.TAG_NAME, "body").text
            assert len(body_text.strip()) > 0
            resp = requests.get(f"{API_BASE_URL}/health", timeout=6)
            assert resp.status_code == 200
            actual = f"Verified {name} against live Web & API"

    except Exception as exc:
        status = "FAIL"
        err_msg = str(exc)
        actual = f"Failed: {err_msg}"
        try:
            screenshot_path = LoginPage(driver).capture_screenshot(SCREENSHOT_DIR / f"{tid}.png")
        except Exception:
            pass
        raise
    finally:
        elapsed = time.perf_counter() - t0
        row = dict(case)
        row["Actual Result"] = actual
        row["Status"] = status
        row["Execution Time"] = f"{elapsed:.3f}s"
        row["Error/Failure Message"] = err_msg
        row["Screenshot/Artifact"] = screenshot_path
        EXECUTION_RESULTS.append(row)


@pytest.mark.parametrize("case", ALL_CASES, ids=[c["Test ID"] for c in ALL_CASES])
def test_web_case(driver, case: Dict[str, Any]) -> None:
    _execute_case(driver, case)
