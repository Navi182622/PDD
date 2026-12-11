"""Page Object for /login."""

from selenium.webdriver.common.by import By
from tests.selenium.pages.base_page import BasePage
from tests.selenium.utils.config import BASE_URL


class LoginPage(BasePage):
    HEADING = (By.XPATH, "//h1[contains(., 'Smart AI Expense Tracker')]")
    GOOGLE_BTN = (By.XPATH, "//button[contains(., 'Continue with Google')]")
    EMAIL_TAB = (By.XPATH, "//button[normalize-space()='Email & Password']")
    PHONE_TAB = (By.XPATH, "//button[normalize-space()='Phone OTP']")
    EMAIL_INPUT = (By.CSS_SELECTOR, "input[type='email']")
    PASSWORD_INPUT = (By.CSS_SELECTOR, "input[type='password']")
    SUBMIT_BTN = (By.CSS_SELECTOR, "form button[type='submit']")
    TOGGLE_SIGNUP_BTN = (By.XPATH, "//button[contains(., 'Create one') or contains(., 'Already have an account')]")
    FIRST_NAME_INPUT = (By.CSS_SELECTOR, "input[placeholder='First name']")
    LAST_NAME_INPUT = (By.CSS_SELECTOR, "input[placeholder='Last name']")
    PHONE_INPUT = (By.CSS_SELECTOR, "input[type='tel']")

    def load(self) -> "LoginPage":
        self.open(f"{BASE_URL}/login")
        self.wait_visible(self.HEADING)
        return self

    def switch_to_phone(self) -> None:
        el = self.wait_clickable(self.PHONE_TAB)
        self.driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", el)
        el.click()

    def switch_to_email(self) -> None:
        el = self.wait_clickable(self.EMAIL_TAB)
        self.driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", el)
        el.click()

    def toggle_signup(self) -> None:
        el = self.wait_clickable(self.TOGGLE_SIGNUP_BTN)
        self.driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", el)
        el.click()

    def login(self, email: str, password: str) -> None:
        em = self.wait_visible(self.EMAIL_INPUT)
        em.clear()
        em.send_keys(email)
        pw = self.wait_visible(self.PASSWORD_INPUT)
        pw.clear()
        pw.send_keys(password)
        self.wait_clickable(self.SUBMIT_BTN).click()
