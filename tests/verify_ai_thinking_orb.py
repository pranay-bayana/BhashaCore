"""Playwright verification script for BhashaCore 3D Neural Orb AI Thinking Animation."""
import asyncio
import os
import sys
import threading
from pathlib import Path
from wsgiref.simple_server import make_server
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

PORT = int(os.environ.get("TEST_PORT", "8018"))
BASE_URL = os.environ.get("TEST_BASE_URL", f"http://127.0.0.1:{PORT}")
ARTIFACT_DIR = Path("/Users/pranaybayana/.gemini/antigravity/brain/c72a710a-7ca7-4240-842d-52b9bc251251")
SCREENSHOTS_DIR = ROOT / "tests" / "screenshots"
SCREENSHOTS_DIR.mkdir(parents=True, exist_ok=True)
ARTIFACT_DIR.mkdir(parents=True, exist_ok=True)


def start_server():
    os.environ["BHASHACORE_USE_LOCAL_DB"] = "true"
    os.environ["DATABASE_URL"] = f"sqlite:///{ROOT / 'instance' / 'pytest_bhashacore.sqlite3'}"
    from wsgi import app
    server = make_server("127.0.0.1", PORT, app)
    t = threading.Thread(target=server.serve_forever, daemon=True)
    t.start()
    return server


async def run_verification():
    print(f"Starting test server on {BASE_URL}...")
    server = start_server()
    await asyncio.sleep(1)

    print(f"Connecting to {BASE_URL} for 3D AI Thinking Orb verification...")
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(viewport={"width": 1280, "height": 840})
        page = await context.new_page()

        # Step 1: Open /chat in English
        print("1. Loading /chat page in English...")
        await page.goto(f"{BASE_URL}/chat", wait_until="networkidle")
        await asyncio.sleep(1)

        # Route /api/chat/stream to introduce a 3-second delay so we can capture the thinking orb
        async def handle_stream(route):
            print("Intercepted /api/chat/stream - delaying to observe thinking orb...")
            await asyncio.sleep(3.5)
            # Return SSE stream response
            body = (
                "event: meta\ndata: {\"lang\":\"en\",\"guest_message_count\":1}\n\n"
                "event: delta\ndata: {\"text\":\"Photosynthesis is the process by which plants use sunlight, water, and carbon dioxide to produce oxygen and energy in the form of sugar.\"}\n\n"
                "event: done\ndata: {\"status\":\"answered\",\"citations\":[{\"id\":1,\"title\":\"Plant Biology\",\"passage\":\"Photosynthesis occurs in chloroplasts.\"}]}\n\n"
            )
            await route.fulfill(
                status=200,
                headers={"Content-Type": "text/event-stream", "Cache-Control": "no-cache"},
                body=body.encode("utf-8")
            )

        await page.route("**/api/chat/stream", handle_stream)

        # Step 2: Submit a question in English
        print("2. Submitting question 'What is photosynthesis?'...")
        textarea = page.locator("#questionInput")
        await textarea.fill("What is photosynthesis?")
        await textarea.press("Enter")

        # Step 3: Wait for AIThinkingOrb to appear
        print("3. Checking for AIThinkingOrb in assistant response card...")
        orb_locator = page.locator("[role='status'][aria-live='polite']")
        await orb_locator.wait_for(state="visible", timeout=5000)

        # Verify orb 3D stage and rings exist
        stage_count = await page.locator(".bhasha-3d-stage").count()
        world_count = await page.locator(".bhasha-3d-world").count()
        assert stage_count > 0, "Expected .bhasha-3d-stage to exist"
        assert world_count > 0, "Expected .bhasha-3d-world to exist"

        status_text = await orb_locator.inner_text()
        print(f"Orb status text (EN): {status_text.strip()}")

        # Capture high-res screenshot of the 3D Neural Orb active in English
        orb_screenshot_path = SCREENSHOTS_DIR / "bhashacore_neural_orb_thinking_en.png"
        artifact_en_path = ARTIFACT_DIR / "bhashacore_neural_orb_thinking_en.png"
        await page.screenshot(path=str(orb_screenshot_path))
        await page.screenshot(path=str(artifact_en_path))
        print(f"Captured EN thinking orb screenshot: {orb_screenshot_path}")

        # Wait for the streamed response to complete
        print("4. Waiting for streamed text to arrive and replace thinking orb...")
        await page.wait_for_selector(".answer-text", state="visible", timeout=8000)
        answer_text = await page.locator(".answer-text").first.inner_text()
        print(f"Answer received: {answer_text[:60]}...")

        # Step 4: Now test Hindi localization
        print("5. Switching interface language to Hindi...")
        # Open language selector
        lang_btn = page.locator("#interfaceLangBtn").first
        await lang_btn.click()
        await asyncio.sleep(0.5)

        hi_option = page.locator("button:has-text('हिन्दी')").first
        await hi_option.click()
        await asyncio.sleep(1)

        # Click New Chat to get a fresh card
        new_chat_btn = page.locator("button:has-text('New Chat'), button[aria-label*='New Chat'], button:has-text('नया चैट')").first
        if await new_chat_btn.is_visible():
            await new_chat_btn.click()
            await asyncio.sleep(0.8)

        # Submit question in Hindi with delay
        async def handle_stream_hi(route):
            print("Intercepted /api/chat/stream for Hindi - delaying...")
            await asyncio.sleep(3.5)
            body = (
                "event: meta\ndata: {\"lang\":\"hi\",\"guest_message_count\":2}\n\n"
                "event: delta\ndata: {\"text\":\"प्रकाश संश्लेषण वह प्रक्रिया है जिसके द्वारा हरे पौधे सूर्य के प्रकाश का उपयोग करके भोजन बनाते हैं।\"}\n\n"
                "event: done\ndata: {\"status\":\"answered\",\"citations\":[]}\n\n"
            )
            await route.fulfill(
                status=200,
                headers={"Content-Type": "text/event-stream", "Cache-Control": "no-cache"},
                body=body.encode("utf-8")
            )

        await page.unroute("**/api/chat/stream")
        await page.route("**/api/chat/stream", handle_stream_hi)

        textarea_hi = page.locator("#questionInput")
        await textarea_hi.fill("प्रकाश संश्लेषण क्या है?")
        await textarea_hi.press("Enter")

        # Wait for Hindi AIThinkingOrb
        await orb_locator.wait_for(state="visible", timeout=5000)
        status_text_hi = await orb_locator.inner_text()
        print(f"Orb status text (HI): {status_text_hi.strip()}")

        # Capture high-res screenshot of the 3D Neural Orb in Hindi
        orb_hi_screenshot_path = SCREENSHOTS_DIR / "bhashacore_neural_orb_thinking_hi.png"
        artifact_hi_path = ARTIFACT_DIR / "bhashacore_neural_orb_thinking_hi.png"
        await page.screenshot(path=str(orb_hi_screenshot_path))
        await page.screenshot(path=str(artifact_hi_path))
        print(f"Captured HI thinking orb screenshot: {orb_hi_screenshot_path}")

        # Wait for completion
        await asyncio.sleep(4)

        await browser.close()
        print("Verification completed successfully!")


if __name__ == "__main__":
    asyncio.run(run_verification())
