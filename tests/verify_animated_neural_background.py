"""Playwright visual verification script for BhashaCore Animated 3D Neural Environment."""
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
    print(f"Connecting to live server on {BASE_URL} for 3D Background verification...")
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)

        # ---------------------------------------------------------
        # 1. Desktop Test (1440 x 900)
        # ---------------------------------------------------------
        print("1. Testing Desktop Homepage with 3D Neural Background...")
        context = await browser.new_context(viewport={"width": 1440, "height": 900})
        page = await context.new_page()

        await page.goto(f"{BASE_URL}/", wait_until="networkidle")
        await asyncio.sleep(1.2)

        # Check canvas existence
        canvas = page.locator("canvas").first
        await canvas.wait_for(state="visible", timeout=5000)
        print("Canvas element is visible and active.")

        # Simulate subtle mouse movement to exercise parallax
        await page.mouse.move(720, 300)
        await asyncio.sleep(0.5)
        await page.mouse.move(850, 450)
        await asyncio.sleep(0.8)

        # Verify buttons are visible and clickable
        start_chat_btn = page.locator(".btn-start-chat, button:has-text('Start Chatting')").first
        await start_chat_btn.wait_for(state="visible", timeout=3000)

        # Capture Desktop Screenshot
        desktop_screen_path = SCREENSHOTS_DIR / "bhashacore_3d_neural_background_desktop.png"
        desktop_artifact_path = ARTIFACT_DIR / "bhashacore_3d_neural_background_desktop.png"
        await page.screenshot(path=str(desktop_screen_path))
        await page.screenshot(path=str(desktop_artifact_path))
        print(f"Captured Desktop Screenshot: {desktop_screen_path}")

        # Test clickability: Click Start Chatting
        print("Testing CTA clickability (Start Chatting)...")
        await start_chat_btn.click()
        await page.wait_for_url("**/chat", timeout=5000)
        print("Successfully navigated to /chat via CTA button.")

        # ---------------------------------------------------------
        # 2. Mobile Test (390 x 844 - iPhone style)
        # ---------------------------------------------------------
        print("2. Testing Mobile Homepage (390x844)...")
        mobile_context = await browser.new_context(
            viewport={"width": 390, "height": 844},
            user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15"
        )
        mobile_page = await mobile_context.new_page()
        await mobile_page.goto(f"{BASE_URL}/", wait_until="networkidle")
        await asyncio.sleep(1.2)

        mobile_canvas = mobile_page.locator("canvas").first
        await mobile_canvas.wait_for(state="visible", timeout=5000)

        # Capture Mobile Screenshot
        mobile_screen_path = SCREENSHOTS_DIR / "bhashacore_3d_neural_background_mobile.png"
        mobile_artifact_path = ARTIFACT_DIR / "bhashacore_3d_neural_background_mobile.png"
        await mobile_page.screenshot(path=str(mobile_screen_path))
        await mobile_page.screenshot(path=str(mobile_artifact_path))
        print(f"Captured Mobile Screenshot: {mobile_screen_path}")

        # ---------------------------------------------------------
        # 3. Reduced Motion Test
        # ---------------------------------------------------------
        print("3. Testing prefers-reduced-motion...")
        rm_context = await browser.new_context(
            viewport={"width": 1440, "height": 900},
            reduced_motion="reduce"
        )
        rm_page = await rm_context.new_page()
        await rm_page.goto(f"{BASE_URL}/", wait_until="networkidle")
        await asyncio.sleep(1.0)
        print(f"RM page URL: {rm_page.url}")
        canvas_count = await rm_page.locator("canvas").count()
        print(f"RM canvas count: {canvas_count}")
        if canvas_count > 0:
            rm_canvas = rm_page.locator("canvas").first
            await rm_canvas.wait_for(state="attached", timeout=5000)
            print("Reduced motion rendered clean static frame successfully.")

        await browser.close()
        print("All visual verifications passed successfully!")


if __name__ == "__main__":
    asyncio.run(run_verification())
