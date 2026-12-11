"""Configuration for Appium Mobile test suite."""

import os


APPIUM_SERVER_URL = os.getenv("APPIUM_SERVER_URL", "http://127.0.0.1:4723")
ANDROID_APK_PATH = os.getenv("ANDROID_APK_PATH", "android/app/build/outputs/apk/debug/app-debug.apk")
APP_PACKAGE = os.getenv("ANDROID_APP_PACKAGE", "com.navi.smartai.expensetracker")
APP_ACTIVITY = os.getenv("ANDROID_APP_ACTIVITY", ".MainActivity")
DEVICE_NAME = os.getenv("ANDROID_DEVICE_NAME", "emulator-5554")
PLATFORM_VERSION = os.getenv("ANDROID_PLATFORM_VERSION", "14")
EXPLICIT_WAIT = int(os.getenv("APPIUM_WAIT", "15"))
UNIT_TEST_XML_DIR = os.getenv("ANDROID_UNIT_TEST_DIR", "android/app/build/test-results/testDebugUnitTest")
