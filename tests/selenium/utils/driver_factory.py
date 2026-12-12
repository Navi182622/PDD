"""WebDriver factory with CI-friendly headless Chrome options."""

from selenium import webdriver
from selenium.webdriver.chrome.options import Options

from tests.selenium.utils.config import HEADLESS


def create_chrome_driver(width: int = 1440, height: int = 900) -> webdriver.Chrome:
    options = Options()
    options.page_load_strategy = "eager"
    if HEADLESS:
        options.add_argument("--headless=new")
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")
    options.add_argument("--disable-gpu")
    options.add_argument("--disable-extensions")
    options.add_argument("--remote-allow-origins=*")
    options.add_argument(f"--window-size={width},{height}")
    driver = webdriver.Chrome(options=options)
    driver.set_page_load_timeout(45)
    return driver
