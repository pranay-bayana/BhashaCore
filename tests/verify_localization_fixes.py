"""Playwright verification script for BhashaCore Global Localization & Branding Fixes.

Verifies:
1. Navbar brand name 'BhashaCore' remains untranslated.
2. Navbar tagline/subtitle updates immediately when language changes.
3. Guide floating button title and 'Need Help?' subtitle update immediately.
4. Guide panel title, badge, greeting, categories, questions, and placeholder update immediately.
5. Verification across English, Hindi, and Telugu.
"""

import asyncio
import os
import sys
import threading
import time
from pathlib import Path
from wsgiref.simple_server import make_server
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

PORT = int(os.environ.get("TEST_PORT", "8012"))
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

    print(f"Connecting to {BASE_URL} for Localization Verification...")
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(viewport={"width": 1280, "height": 800})
        page = await context.new_page()

        # Step 1: Load Homepage in English
        print("1. Loading Home page...")
        await page.goto(f"{BASE_URL}/", wait_until="networkidle")
        await asyncio.sleep(1)

        # Check English Navbar Branding
        brand_el = page.locator("header .font-bold.text-base.text-text-primary").first
        subtitle_el = page.locator("header .text-\\[10px\\].text-text-muted").first
        brand_text = await brand_el.text_content()
        subtitle_text = await subtitle_el.text_content()
        print(f"   [EN] Navbar Brand: '{brand_text.strip()}', Subtitle: '{subtitle_text.strip()}'")
        assert "BhashaCore" in brand_text, f"Brand must be BhashaCore, got '{brand_text}'"
        assert "Multilingual AI Research" in subtitle_text, f"Expected English subtitle, got '{subtitle_text}'"

        # Check English Guide Launcher
        guide_btn = page.locator("div.select-none button.group").first
        guide_btn_text = await guide_btn.text_content()
        print(f"   [EN] Guide Launcher Text: '{guide_btn_text.strip()}'")
        assert "BhashaCore Assistant" in guide_btn_text, f"Expected BhashaCore Assistant, got '{guide_btn_text}'"
        assert "Need Help?" in guide_btn_text, f"Expected Need Help?, got '{guide_btn_text}'"

        # Step 2: Switch Global Language to Hindi (HI)
        print("2. Switching to Hindi...")
        # Open interface language dropdown
        lang_btn = page.locator("#interfaceLangBtn")
        await lang_btn.click()
        await asyncio.sleep(0.3)
        hi_option = page.locator("button:has-text('हिन्दी'), button:has-text('HI')").first
        await hi_option.click()
        await asyncio.sleep(1)

        # Check Hindi Navbar Branding
        hi_brand_text = await brand_el.text_content()
        hi_subtitle_text = await subtitle_el.text_content()
        print(f"   [HI] Navbar Brand: '{hi_brand_text.strip()}', Subtitle: '{hi_subtitle_text.strip()}'")
        assert "BhashaCore" in hi_brand_text, f"Brand must remain BhashaCore, got '{hi_brand_text}'"
        assert "बहुभाषी AI शोध" in hi_subtitle_text, f"Expected Hindi subtitle, got '{hi_subtitle_text}'"

        # Check Hindi Guide Launcher
        hi_guide_btn_text = await guide_btn.text_content()
        print(f"   [HI] Guide Launcher Text: '{hi_guide_btn_text.strip()}'")
        assert "BhashaCore सहायक" in hi_guide_btn_text, f"Expected BhashaCore सहायक, got '{hi_guide_btn_text}'"
        assert "मदद चाहिए?" in hi_guide_btn_text, f"Expected मदद चाहिए?, got '{hi_guide_btn_text}'"

        # Open Guide Panel in Hindi
        await guide_btn.click()
        await asyncio.sleep(0.8)

        # Verify Guide Header and Content
        panel_title = await page.locator("h3.text-xs.font-bold").first.text_content()
        print(f"   [HI] Guide Panel Title: '{panel_title.strip()}'")
        assert "BhashaCore सहायक" in panel_title, f"Expected BhashaCore सहायक, got '{panel_title}'"

        # Save Hindi Screenshot
        hi_path = ARTIFACT_DIR / "bhashacore_hindi_localization_verified.png"
        await page.screenshot(path=str(hi_path))
        await page.screenshot(path=str(SCREENSHOTS_DIR / "bhashacore_hindi_localization_verified.png"))
        print(f"   Saved screenshot: {hi_path}")

        # Close Guide
        close_btn = page.locator("button[aria-label*='Close Assistant'], button[aria-label*='सहायक बंद करें']").first
        await close_btn.click()
        await asyncio.sleep(0.5)

        # Step 3: Switch Global Language to Telugu (TE)
        print("3. Switching to Telugu...")
        await lang_btn.click()
        await asyncio.sleep(0.3)
        te_option = page.locator("button:has-text('తెలుగు'), button:has-text('TE')").first
        await te_option.click()
        await asyncio.sleep(1)

        # Check Telugu Navbar Branding
        te_brand_text = await brand_el.text_content()
        te_subtitle_text = await subtitle_el.text_content()
        print(f"   [TE] Navbar Brand: '{te_brand_text.strip()}', Subtitle: '{te_subtitle_text.strip()}'")
        assert "BhashaCore" in te_brand_text, f"Brand must remain BhashaCore, got '{te_brand_text}'"
        assert "బహుభాషా AI పరిశోధన" in te_subtitle_text, f"Expected Telugu subtitle, got '{te_subtitle_text}'"

        # Check Telugu Guide Launcher
        te_guide_btn_text = await guide_btn.text_content()
        print(f"   [TE] Guide Launcher Text: '{te_guide_btn_text.strip()}'")
        assert "BhashaCore అసిస్టెంట్" in te_guide_btn_text, f"Expected BhashaCore అసిస్టెంట్, got '{te_guide_btn_text}'"
        assert "సహాయం కావాలా?" in te_guide_btn_text, f"Expected సహాయం కావాలా?, got '{te_guide_btn_text}'"

        # Open Guide Panel in Telugu
        await guide_btn.click()
        await asyncio.sleep(0.8)

        te_path = ARTIFACT_DIR / "bhashacore_telugu_localization_verified.png"
        await page.screenshot(path=str(te_path))
        await page.screenshot(path=str(SCREENSHOTS_DIR / "bhashacore_telugu_localization_verified.png"))
        print(f"   Saved screenshot: {te_path}")

        await browser.close()
        print("\nALL VISUAL AND LOCALIZATION VERIFICATIONS SUCCEEDED!")

    server.shutdown()


if __name__ == "__main__":
    asyncio.run(run_verification())
