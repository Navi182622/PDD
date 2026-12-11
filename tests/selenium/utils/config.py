"""Configuration for Selenium Web test suite."""

import os


BASE_URL = os.getenv("BASE_URL", "http://127.0.0.1:3000").rstrip("/")
API_BASE_URL = os.getenv("API_BASE_URL", "http://127.0.0.1:5001/api/v1").rstrip("/")
HEADLESS = os.getenv("HEADLESS", "true").lower() in ("1", "true", "yes")
DEFAULT_TIMEOUT = int(os.getenv("SELENIUM_TIMEOUT", "12"))
TEST_EMAIL = os.getenv("TEST_USER_EMAIL", "test_usera@expensetracker.com")
TEST_PASSWORD = os.getenv("TEST_USER_PASSWORD", "TestPassword123!")
