"""Locust load testing definition for Smart AI Expense Tracker Web & API."""

import os
from locust import HttpUser, between, task


API_BASE_URL = os.getenv("API_BASE_URL", "http://127.0.0.1:5001/api/v1").rstrip("/")


class WebVisitorUser(HttpUser):
    wait_time = between(0.2, 0.8)

    @task(3)
    def load_login(self):
        self.client.get("/login", name="GET /login")

    @task(2)
    def load_home_redirect(self):
        with self.client.get("/", name="GET /", allow_redirects=False, catch_response=True) as resp:
            if resp.status_code in (200, 307, 308):
                resp.success()
            else:
                resp.failure(f"Unexpected status {resp.status_code}")

    @task(2)
    def check_api_health(self):
        with self.client.get(f"{API_BASE_URL}/health", name="GET /api/v1/health", catch_response=True) as resp:
            if resp.status_code == 200:
                resp.success()
            else:
                resp.failure(f"API health failed: {resp.status_code}")
