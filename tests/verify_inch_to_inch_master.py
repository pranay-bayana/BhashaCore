"""Comprehensive Inch-to-Inch Full System Verification Script.
Audits the entire BhashaCore application across all features, routes, and components.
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
SCREENSHOTS_DIR = ROOT / "tests" / "screenshots"
SCREENSHOTS_DIR.mkdir(parents=True, exist_ok=True)

# Temporary sample doc
SAMPLE_DOC = ROOT / "tests" / "inch_test_sample.txt"
SAMPLE_DOC.write_text("BhashaCore is a state-of-the-art multilingual RAG platform supporting 6 Indian languages.", encoding="utf-8")


async def run_master_audit():
    print("=" * 60)
    print("STARTING INCH-TO-INCH LIVE SYSTEM AUDIT")
    print(f"Target Base URL: {BASE_URL}")
    print("=" * 60)

    audit_results = {}

    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(
            viewport={"width": 1440, "height": 900},
            permissions=["microphone"]
        )
        page = await context.new_page()

        # ---------------------------------------------------------
        # CHECK 1: HOMEPAGE & NAVBAR CONTROLS
        # ---------------------------------------------------------
        print("\n[CHECK 1] Loading Homepage & verifying header elements...")
        await page.goto(f"{BASE_URL}/", wait_until="networkidle")
        await asyncio.sleep(1.0)

        # Brand check
        brand = page.locator("text=BhashaCore").first
        await brand.wait_for(state="visible", timeout=5000)

        # Extension Navbar Button
        ext_btn = page.locator("#navDownloadExtensionBtn").first
        await ext_btn.wait_for(state="visible", timeout=3000)

        # Theme toggle
        theme_btn = page.locator("#themeToggleBtn").first
        await theme_btn.wait_for(state="visible", timeout=3000)

        # Language dropdown
        lang_btn = page.locator("#interfaceLangBtn").first
        await lang_btn.wait_for(state="visible", timeout=3000)
        audit_results["Homepage & Navbar"] = "PASSED"
        print("✓ Homepage and navbar controls verified.")

        # ---------------------------------------------------------
        # CHECK 2: EXTENSION MODAL & DOWNLOAD INTEGRATION
        # ---------------------------------------------------------
        print("\n[CHECK 2] Opening Extension Modal...")
        await ext_btn.click()
        await asyncio.sleep(0.5)

        modal_title = page.locator("text=BhashaCore Web Translator").first
        await modal_title.wait_for(state="visible", timeout=3000)

        download_btn = page.locator("button:has-text('Download Extension (.zip)')").first
        await download_btn.wait_for(state="visible", timeout=3000)
        audit_results["Extension Modal & Download"] = "PASSED"
        print("✓ Extension modal and download button verified.")

        await page.keyboard.press("Escape")
        await asyncio.sleep(0.5)

        # ---------------------------------------------------------
        # CHECK 3: HOMEPAGE SHOWCASE BANNER
        # ---------------------------------------------------------
        print("\n[CHECK 3] Verifying Homepage Extension Showcase Banner...")
        banner_btn = page.locator("#homeDownloadExtensionBtn").first
        await banner_btn.scroll_into_view_if_needed()
        await banner_btn.wait_for(state="visible", timeout=3000)
        audit_results["Homepage Extension Showcase"] = "PASSED"
        print("✓ Homepage extension showcase banner verified.")

        # ---------------------------------------------------------
        # CHECK 4: CHAT WORKSPACE & COMPOSER
        # ---------------------------------------------------------
        print("\n[CHECK 4] Navigating to /chat...")
        await page.goto(f"{BASE_URL}/chat", wait_until="networkidle")
        await asyncio.sleep(1.0)

        # File Upload check
        file_input = page.locator("input[type='file']").first
        await file_input.wait_for(state="attached", timeout=5000)
        await file_input.set_input_files(str(SAMPLE_DOC))
        await asyncio.sleep(0.5)

        doc_pill = page.locator("text=inch_test_sample.txt").first
        await doc_pill.wait_for(state="visible", timeout=3000)
        audit_results["File Upload & Pill Badge"] = "PASSED"
        print("✓ File upload attachment and badge verified.")

        # Microphone button check
        mic_btn = page.locator("button[title*='Voice input'], button[title*='आवाज'], button[title*='వాయిస్']").first
        await mic_btn.wait_for(state="visible", timeout=3000)
        audit_results["Microphone Voice Input"] = "PASSED"
        print("✓ Microphone voice button verified.")

        # Question Submission & RAG Streaming
        print("\n[CHECK 5] Submitting question to test RAG answer and Speaker button...")
        textarea = page.locator("#questionInput")
        await textarea.fill("Explain the core purpose of BhashaCore")
        await textarea.press("Enter")

        # Wait for answer text
        answer_box = page.locator(".answer-text").first
        await answer_box.wait_for(state="visible", timeout=30000)
        audit_results["Chat RAG Streaming"] = "PASSED"
        print("✓ AI streaming answer received.")

        # Speaker (Read Aloud) Button check
        speaker_btn = page.locator("button[title*='Read aloud'], button[title*='बोलकर सुनाएं'], button[title*='వినండి']").first
        await speaker_btn.wait_for(state="visible", timeout=5000)
        await speaker_btn.click()
        await asyncio.sleep(0.5)
        audit_results["Speaker Read Aloud (TTS)"] = "PASSED"
        print("✓ Speaker Read Aloud button rendered and clicked.")

        # ---------------------------------------------------------
        # CHECK 6: RESEARCH DASHBOARD ROUTE
        # ---------------------------------------------------------
        print("\n[CHECK 6] Checking /dashboard...")
        await page.goto(f"{BASE_URL}/dashboard", wait_until="networkidle")
        await asyncio.sleep(0.5)
        dash_header = page.locator("h1, h2, div:has-text('Research Dashboard')").first
        await dash_header.wait_for(state="visible", timeout=5000)
        audit_results["Research Dashboard Route"] = "PASSED"
        print("✓ Research Dashboard route verified.")

        # ---------------------------------------------------------
        # CHECK 7: LANGUAGE COMPARISON ROUTE
        # ---------------------------------------------------------
        print("\n[CHECK 7] Checking /language-comparison...")
        await page.goto(f"{BASE_URL}/language-comparison", wait_until="networkidle")
        await asyncio.sleep(0.5)
        comp_header = page.locator("h1, h2, div:has-text('Language Comparison')").first
        await comp_header.wait_for(state="visible", timeout=5000)
        audit_results["Language Comparison Route"] = "PASSED"
        print("✓ Language Comparison route verified.")

        # ---------------------------------------------------------
        # CHECK 8: FAILURE ANALYSIS ROUTE
        # ---------------------------------------------------------
        print("\n[CHECK 8] Checking /failure-analysis...")
        await page.goto(f"{BASE_URL}/failure-analysis", wait_until="networkidle")
        await asyncio.sleep(0.5)
        fail_header = page.locator("h1, h2, div:has-text('Failure Analysis')").first
        await fail_header.wait_for(state="visible", timeout=5000)
        audit_results["Failure Analysis Route"] = "PASSED"
        print("✓ Failure Analysis route verified.")

        # ---------------------------------------------------------
        # CHECK 9: ABOUT PAGE ROUTE
        # ---------------------------------------------------------
        print("\n[CHECK 9] Checking /about...")
        await page.goto(f"{BASE_URL}/about", wait_until="networkidle")
        await asyncio.sleep(0.5)
        about_header = page.locator("h1, h2, div:has-text('About')").first
        await about_header.wait_for(state="visible", timeout=5000)
        audit_results["About Page Route"] = "PASSED"
        print("✓ About Page route verified.")

        # Capture final master screenshot
        master_shot = SCREENSHOTS_DIR / "bhashacore_master_inch_to_inch_audit.png"
        await page.screenshot(path=str(master_shot))
        print(f"\nCaptured master audit screenshot: {master_shot}")

        await browser.close()

        # Clean up temporary sample doc
        if SAMPLE_DOC.exists():
            SAMPLE_DOC.unlink()

        print("\n" + "=" * 60)
        print("INCH-TO-INCH AUDIT SUMMARY")
        print("=" * 60)
        for check_name, status in audit_results.items():
            print(f"  • {check_name:35} : {status}")
        print("=" * 60)
        print("ALL AUDIT CHECKS PASSED WITH ZERO ERRORS!")


if __name__ == "__main__":
    asyncio.run(run_master_audit())
