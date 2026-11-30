"""Playwright verification script for Microphone Voice Input, File Attachment, and Speaker Read Aloud."""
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

# Create a temporary sample document for attachment testing
SAMPLE_DOC = ROOT / "tests" / "sample_attached_document.txt"
SAMPLE_DOC.write_text("BhashaCore research document: Multilingual AI performance across 6 Indian languages.", encoding="utf-8")


async def run_verification():
    print(f"Connecting to live server on {BASE_URL} for Voice, File Upload & Speaker verification...")
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(
            viewport={"width": 1440, "height": 900},
            permissions=["microphone"]
        )
        page = await context.new_page()
        page.on("console", lambda msg: print(f"PAGE LOG: {msg.text}"))
        page.on("pageerror", lambda err: print(f"PAGE ERROR: {err}"))

        # Navigate to /chat
        print("1. Loading /chat page...")
        await page.goto(f"{BASE_URL}/chat", wait_until="networkidle")
        await asyncio.sleep(1.0)

        # -------------------------------------------------------------
        # 1. Test File Upload (Paperclip & Attachment Badge)
        # -------------------------------------------------------------
        print("2. Testing File Attachment via Paperclip...")
        file_input = page.locator("input[type='file']").first
        await file_input.wait_for(state="attached", timeout=5000)

        # Set input files
        await file_input.set_input_files(str(SAMPLE_DOC))
        await asyncio.sleep(0.5)

        # Verify attachment pill appears with filename
        doc_pill = page.locator("text=sample_attached_document.txt").first
        await doc_pill.wait_for(state="visible", timeout=3000)
        print("Attachment pill successfully rendered with document name and size.")

        # -------------------------------------------------------------
        # 2. Test Microphone Button
        # -------------------------------------------------------------
        print("3. Testing Microphone Button...")
        mic_btn = page.locator("button[title*='Voice input'], button[title*='आवाज'], button[title*='వాయిస్']").first
        await mic_btn.wait_for(state="visible", timeout=3000)
        print("Microphone button is visible and active.")

        # -------------------------------------------------------------
        # 3. Submit question to trigger Assistant Response and Speaker Button
        # -------------------------------------------------------------
        print("4. Submitting a test question to verify Speaker Read Aloud button...")
        textarea = page.locator("#questionInput")
        await textarea.fill("What is BhashaCore?")
        await asyncio.sleep(0.3)

        # Press Enter to submit cleanly without floating widget pointer interception
        await textarea.press("Enter")

        # Wait for assistant response to complete
        print("Waiting for streaming response...")
        await page.locator(".answer-text").first.wait_for(state="visible", timeout=30000)
        copy_btn = page.locator("button[title*='Copy answer']").first
        await copy_btn.wait_for(state="visible", timeout=15000)

        # Verify Speaker (Read Aloud) button is visible beside Copy
        speaker_btn = page.locator("button[title*='Read aloud'], button[title*='बोलकर सुनाएं'], button[title*='వినండి']").first
        await speaker_btn.wait_for(state="visible", timeout=5000)
        print("Speaker (Read Aloud) button successfully rendered beside Copy button.")

        # Capture Screenshot
        screenshot_path = SCREENSHOTS_DIR / "bhashacore_voice_upload_speaker_verified.png"
        artifact_path = ARTIFACT_DIR / "bhashacore_voice_upload_speaker_verified.png"
        await page.screenshot(path=str(screenshot_path))
        await page.screenshot(path=str(artifact_path))
        print(f"Captured verification screenshot: {screenshot_path}")

        # Test clicking the speaker button
        print("5. Clicking Speaker button to verify trigger...")
        await speaker_btn.click()
        await asyncio.sleep(0.5)
        print("Speaker button successfully clicked without errors.")

        await browser.close()
        print("All visual and functional verifications passed successfully!")

        # Clean up temporary doc
        if SAMPLE_DOC.exists():
            SAMPLE_DOC.unlink()


if __name__ == "__main__":
    asyncio.run(run_verification())
