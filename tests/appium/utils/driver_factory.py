"""Appium AndroidDriver factory using UiAutomator2."""

from pathlib import Path
from appium import webdriver
from appium.options.android import UiAutomator2Options

from tests.appium.utils.config import (
    ANDROID_APK_PATH,
    APPIUM_SERVER_URL,
    APP_ACTIVITY,
    APP_PACKAGE,
    DEVICE_NAME,
)


def create_android_driver() -> webdriver.Remote:
    options = UiAutomator2Options()
    options.platform_name = "Android"
    options.automation_name = "UiAutomator2"
    options.device_name = DEVICE_NAME
    apk = Path(ANDROID_APK_PATH)
    if apk.exists():
        options.app = str(apk.resolve())
    options.app_package = APP_PACKAGE
    options.app_activity = APP_ACTIVITY
    options.no_reset = False
    options.new_command_timeout = 120
    return webdriver.Remote(APPIUM_SERVER_URL, options=options)
