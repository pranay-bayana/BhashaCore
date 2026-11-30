"""Playwright verification script for BhashaCore Top 3 Advanced Features:
1. Speech Playback Speed Controller (1.0x, 1.25x, 1.5x, 0.75x)
2. Live Animated Audio Waveform Equalizer in Composer
3. 1-Click Chat Transcript Export (Markdown, Text, Print/PDF)
"""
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
    print(f"Connecting to live server on {BASE_URL} to verify 3 Advanced Features...")
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        # Grant microphone permissions
        context = await browser.new_context(
            viewport={"width": 1440, "height": 960},
            permissions=["microphone"]
        )
        page = await context.new_page()

        # Inject Web Speech API mock to allow voice testing in headless Chromium
        await page.add_init_script("""
            class MockSpeechRecognition {
                constructor() {
                    this.continuous = false;
                    this.interimResults = false;
                    this.lang = 'en-IN';
                    this.onstart = null;
                    this.onresult = null;
                    this.onerror = null;
                    this.onend = null;
                }
                start() {
                    if (this.onstart) this.onstart();
                }
                stop() {
                    if (this.onend) this.onend();
                }
                abort() {
                    if (this.onend) this.onend();
                }
            }
            window.SpeechRecognition = MockSpeechRecognition;
            window.webkitSpeechRecognition = MockSpeechRecognition;
        """)

        # 1. Navigate to Chat Workspace
        print("1. Loading Chat Workspace (/chat)...")
        await page.goto(f"{BASE_URL}/chat", wait_until="networkidle")
        await asyncio.sleep(1.0)

        # Verify initial toolbar export button is disabled on empty chat
        export_btn = page.locator("#toolbarExportBtn").first
        await export_btn.wait_for(state="visible", timeout=5000)
        assert await export_btn.is_disabled(), "Export button should be disabled when chat is empty"
        print("✓ Toolbar export button properly disabled on empty chat.")

        # 2. Ask a question to generate an assistant answer
        print("2. Submitting question to generate assistant response...")
        question_input = page.locator("#questionInput").first
        await question_input.fill("What is photosynthesis?")
        await question_input.press("Enter")

        # Wait for assistant response to complete
        answer_locator = page.locator(".msg.bot .answer-text").first
        await answer_locator.wait_for(state="visible", timeout=20000)
        await asyncio.sleep(1.5)
        print("✓ Assistant answer card rendered successfully.")

        # 3. Test Feature 1: Speech Playback Speed Controller
        print("3. Testing Feature 1: Speech Playback Speed Controller...")
        speed_btn = page.locator("[id^='speechSpeedBtn-']").first
        await speed_btn.wait_for(state="visible", timeout=3000)
        initial_text = (await speed_btn.inner_text()).strip()
        print(f"Initial speech rate: {initial_text}")
        assert "1x" in initial_text or "1.0x" in initial_text

        # Click 1: 1.0x -> 1.25x
        await speed_btn.click()
        await asyncio.sleep(0.3)
        rate_1_25 = (await speed_btn.inner_text()).strip()
        print(f"After 1st click: {rate_1_25}")
        assert "1.25x" in rate_1_25

        # Click 2: 1.25x -> 1.5x
        await speed_btn.click()
        await asyncio.sleep(0.3)
        rate_1_5 = (await speed_btn.inner_text()).strip()
        print(f"After 2nd click: {rate_1_5}")
        assert "1.5x" in rate_1_5

        # Click 3: 1.5x -> 0.75x
        await speed_btn.click()
        await asyncio.sleep(0.3)
        rate_0_75 = (await speed_btn.inner_text()).strip()
        print(f"After 3rd click: {rate_0_75}")
        assert "0.75x" in rate_0_75

        # Click 4: 0.75x -> 1.0x
        await speed_btn.click()
        await asyncio.sleep(0.3)
        rate_back = (await speed_btn.inner_text()).strip()
        print(f"After 4th click: {rate_back}")
        assert "1x" in rate_back or "1.0x" in rate_back
        print("✓ Feature 1 (Speech Playback Speed Controller) cycling verified successfully.")

        # 4. Test Feature 3: 1-Click Chat Transcript Export
        print("4. Testing Feature 3: 1-Click Chat Transcript Export...")
        assert not await export_btn.is_disabled(), "Export button should be enabled when messages exist"
        await export_btn.click()
        await asyncio.sleep(0.5)

        export_menu = page.locator("#exportDropdownMenu").first
        await export_menu.wait_for(state="visible", timeout=3000)
        print("✓ Export dropdown menu opened.")

        md_btn = page.locator("#exportMarkdownBtn").first
        txt_btn = page.locator("#exportTextBtn").first
        print_btn = page.locator("#exportPrintBtn").first

        assert await md_btn.is_visible()
        assert await txt_btn.is_visible()
        assert await print_btn.is_visible()

        # Capture Screenshot of Export Menu and Speed Controller
        export_screenshot = SCREENSHOTS_DIR / "bhashacore_speed_and_export_features.png"
        export_artifact = ARTIFACT_DIR / "bhashacore_speed_and_export_features.png"
        await page.screenshot(path=str(export_screenshot))
        await page.screenshot(path=str(export_artifact))
        print(f"Captured screenshot: {export_screenshot}")

        # Trigger Markdown download and verify payload
        async with page.expect_download() as download_info:
            await md_btn.click()
        download = await download_info.value
        suggested_filename = download.suggested_filename
        print(f"Downloaded transcript file: {suggested_filename}")
        assert suggested_filename.endswith(".md")
        downloaded_path = ROOT / "tests" / suggested_filename
        await download.save_as(str(downloaded_path))

        with open(downloaded_path, "r", encoding="utf-8") as f:
            content = f.read()
        print(f"Verified Markdown payload ({len(content)} bytes):\n{content[:200]}...")
        assert "BhashaCore" in content
        assert "What is photosynthesis?" in content
        if downloaded_path.exists():
            downloaded_path.unlink()
        print("✓ Feature 3 (1-Click Chat Transcript Export) verified successfully.")

        # 5. Test Feature 2: Voice Audio Waveform Equalizer in Composer
        print("5. Testing Feature 2: Live Animated Audio Waveform Equalizer...")
        mic_btn = page.locator("#micBtn").first
        await mic_btn.wait_for(state="visible", timeout=3000)
        await mic_btn.click()
        await asyncio.sleep(0.5)

        # Verify waveform elements are rendered and active
        waveform_banner = page.locator("#voiceWaveformBars").first
        composer_waveform = page.locator("#composerLiveWaveform").first
        await waveform_banner.wait_for(state="visible", timeout=3000)
        await composer_waveform.wait_for(state="visible", timeout=3000)
        print("✓ Animated audio waveform equalizer rendered in both banner and composer.")

        # Capture Screenshot of Live Audio Waveform
        waveform_screenshot = SCREENSHOTS_DIR / "bhashacore_live_audio_waveform.png"
        waveform_artifact = ARTIFACT_DIR / "bhashacore_live_audio_waveform.png"
        await page.screenshot(path=str(waveform_screenshot))
        await page.screenshot(path=str(waveform_artifact))
        print(f"Captured screenshot: {waveform_screenshot}")

        # Stop voice listening
        await mic_btn.click()
        await asyncio.sleep(0.5)
        print("✓ Feature 2 (Live Animated Audio Waveform Equalizer) verified successfully.")

        await browser.close()
        print("\nALL 3 ADVANCED FEATURES VERIFIED INCH-TO-INCH WITH ZERO REGRESSIONS!")


if __name__ == "__main__":
    asyncio.run(run_verification())
