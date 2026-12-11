"""Page Object for Android LoginScreen."""

from tests.appium.pages.base_page import MobileBasePage


class MobileLoginPage(MobileBasePage):
    def verify_loaded(self) -> None:
        self.wait_text("Smart AI Expense")

    def tap_phone_otp_tab(self) -> None:
        self.tap_text("Phone OTP")

    def tap_email_tab(self) -> None:
        self.tap_text("Email & Password")

    def toggle_create_account(self) -> None:
        self.tap_text("Create one")
