"""Base Page Object for Android Compose / UiAutomator2 screens."""

from pathlib import Path
from appium.webdriver.common.appiumby import AppiumBy
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

from tests.appium.utils.config import EXPLICIT_WAIT


class MobileBasePage:
    def __init__(self, driver, timeout: int = EXPLICIT_WAIT) -> None:
        self.driver = driver
        self.wait = WebDriverWait(driver, timeout)

    def wait_text(self, text: str):
        locator = (AppiumBy.ANDROID_UIAUTOMATOR, f'new UiSelector().textContains("{text}")')
        return self.wait.until(EC.visibility_of_element_located(locator))

    def tap_text(self, text: str) -> None:
        self.wait_text(text).click()

    def capture_screenshot(self, path: Path) -> str:
        path.parent.mkdir(parents=True, exist_ok=True)
        self.driver.save_screenshot(str(path))
        return str(path)
