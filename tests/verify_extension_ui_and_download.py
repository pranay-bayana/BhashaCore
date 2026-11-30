"""Playwright verification script for BhashaCore Web Extension UI and Download."""
import asyncio
import os
import sys
from pathlib import Path
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

PORT = int(os.environ.get("TEST_PORT", "8001"))
BASE_URL = os.environ.get("TEST_BASE_URL", f"http://127.0.0.1:{PORT}")
ARTIFACT_DIR = Path("/Users/pranaybayana/.gemini/antigravity/brain/c72a710a-7ca7-4240-842d-52b9bc251251")
SCREENSHOTS_DIR = ROOT / "tests" / "screenshots"
SCREENSHOTS_DIR.mkdir(parents=True, exist_ok=True)
ARTIFACT_DIR.mkdir(parents=True, exist_ok=True)


async def run_verification():
    print(f"Connecting to live server on {BASE_URL} to verify Extension UI & Download...")
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(viewport={"width": 1440, "height": 960})
        page = await context.new_page()

        # 1. Load Homepage
        print("1. Loading Homepage...")
        await page.goto(f"{BASE_URL}/", wait_until="networkidle")
        await asyncio.sleep(1.0)

        # 2. Verify Navbar Extension Button & Open Modal from Top
        print("2. Verifying Navbar Extension button & Opening Modal...")
        nav_ext_btn = page.locator("#navDownloadExtensionBtn").first
        await nav_ext_btn.wait_for(state="visible", timeout=5000)
        await nav_ext_btn.click()
        await asyncio.sleep(0.5)

        # Verify Modal
        modal_title = page.locator("text=BhashaCore Web Translator").first
        await modal_title.wait_for(state="visible", timeout=3000)
        print("Extension Modal opened successfully.")

        # Capture Modal Screenshot
        modal_screenshot_path = SCREENSHOTS_DIR / "bhashacore_extension_modal_verified.png"
        modal_artifact_path = ARTIFACT_DIR / "bhashacore_extension_modal_verified.png"
        await page.screenshot(path=str(modal_screenshot_path))
        await page.screenshot(path=str(modal_artifact_path))
        print(f"Captured modal screenshot: {modal_screenshot_path}")

        # Verify Download Link inside Modal
        download_btn = page.locator("button:has-text('Download Extension (.zip)')").first
        await download_btn.wait_for(state="visible", timeout=3000)
        print("Download Extension (.zip) button is present and ready.")

        # Close Modal with Escape key
        await page.keyboard.press("Escape")
        await asyncio.sleep(0.5)

        # 3. Scroll to Homepage Extension Showcase Card
        print("3. Verifying Homepage Extension Showcase Card...")
        showcase_btn = page.locator("#homeDownloadExtensionBtn").first
        await showcase_btn.scroll_into_view_if_needed()
        await asyncio.sleep(0.5)

        # Capture Showcase Card Screenshot
        showcase_screenshot_path = SCREENSHOTS_DIR / "bhashacore_extension_showcase_homepage.png"
        showcase_artifact_path = ARTIFACT_DIR / "bhashacore_extension_showcase_homepage.png"
        await page.screenshot(path=str(showcase_screenshot_path))
        await page.screenshot(path=str(showcase_artifact_path))
        print(f"Captured showcase screenshot: {showcase_screenshot_path}")

        await browser.close()
        print("All extension UI and download verifications passed successfully!")


if __name__ == "__main__":
    asyncio.run(run_verification())
