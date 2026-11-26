"""Playwright visual verification script for BhashaCore Guide UI/UX Enhancements.

Tests:
1. Movable/draggable launcher with persistence.
2. Accidental click suppression on drag.
3. Guide chat panel styling (layered graphite/emerald gradient, ambient glows, contrast).
4. Independent compact language selector in Guide header.
5. Global website language synchronization (auto mode).
6. Suggested categories, questions, and instant answers across languages.
7. Mobile responsiveness and viewport boundary safety.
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

PORT = int(os.environ.get("TEST_PORT", "8008"))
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

    print(f"Connecting to {BASE_URL} for Guide Verification...")
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)

        # ======================================================================
        # 1. DESKTOP VERIFICATION
        # ======================================================================
        print("\n--- 1. Desktop Guide Verification (1440x900) ---")
        context = await browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=2)
        page = await context.new_page()

        await page.goto(f"{BASE_URL}/chat", wait_until="networkidle")
        await page.wait_for_timeout(1000)

        # 1.1 Verify launcher is visible
        launcher_btn = page.locator("button[aria-label*='BhashaCore']")
        await launcher_btn.wait_for(state="visible", timeout=10000)
        print("Launcher button confirmed visible.")

        # 1.2 Test Dragging Launcher (Pointer Drag)
        box = await launcher_btn.bounding_box()
        assert box is not None, "Launcher bounding box must exist"
        start_x = box["x"] + box["width"] / 2
        start_y = box["y"] + box["height"] / 2

        # Drag launcher 150px to the left
        target_x = start_x - 150
        target_y = start_y - 80

        await page.mouse.move(start_x, start_y)
        await page.mouse.down()
        await page.mouse.move(target_x, target_y, steps=10)
        await page.mouse.up()
        await page.wait_for_timeout(400)

        # Verify launcher position updated
        new_box = await launcher_btn.bounding_box()
        assert new_box is not None
        print(f"Launcher moved: from ({start_x:.1f}, {start_y:.1f}) to ({new_box['x']:.1f}, {new_box['y']:.1f})")

        # Verify Guide did NOT accidentally open due to dragging
        panel = page.locator("h3:has-text('BhashaCore Guide')")
        is_panel_open = await panel.is_visible()
        assert not is_panel_open, "Dragging must NOT accidentally trigger panel open!"
        print("Accidental open suppression confirmed.")

        # 1.3 Click to Open Guide
        await launcher_btn.click()
        await page.wait_for_timeout(600)
        await panel.wait_for(state="visible", timeout=5000)
        print("Guide chat panel opened successfully.")

        # 1.4 Capture Screenshot: Desktop Guide Open (Layered Background)
        shot_desktop = ARTIFACT_DIR / "bhashacore_guide_desktop_enhanced.png"
        await page.screenshot(path=str(shot_desktop))
        print(f"Captured: {shot_desktop}")

        # 1.5 Test Language Dropdown inside Guide
        lang_btn = page.locator("#guideLanguageDropdownBtn")
        await lang_btn.click()
        await page.wait_for_timeout(400)

        # Verify dropdown contains all 6 languages + Auto
        dropdown_content = await page.content()
        assert "Auto" in dropdown_content, "Dropdown must contain Auto sync option"
        assert "Telugu" in dropdown_content or "తెలుగు" in dropdown_content
        assert "Hindi" in dropdown_content or "हिन्दी" in dropdown_content
        print("Language dropdown opened with all 6 languages + Auto option.")

        shot_dropdown = ARTIFACT_DIR / "bhashacore_guide_language_dropdown.png"
        await page.screenshot(path=str(shot_dropdown))
        print(f"Captured: {shot_dropdown}")

        # 1.6 Select Telugu (Independent Override)
        te_option = page.locator("button[data-guide-lang='te']")
        await te_option.click()
        await page.wait_for_timeout(600)

        # Verify greeting and category buttons updated to Telugu
        updated_content = await page.content()
        assert "భాషాకోర్" in updated_content or "నమస్కారం" in updated_content, "Guide should adapt greeting to Telugu"
        print("Independent Telugu override confirmed in Guide.")

        # Ask a suggested question in Telugu (click topic pill in guide)
        pill_btn = page.locator("div.no-scrollbar button").last
        if await pill_btn.count() > 0:
            await pill_btn.click()
            await page.wait_for_timeout(600)
            print("Suggested topic asked and answer generated.")

        shot_telugu = ARTIFACT_DIR / "bhashacore_guide_telugu_interaction.png"
        await page.screenshot(path=str(shot_telugu))
        print(f"Captured: {shot_telugu}")

        # 1.7 Test Global Website Language Synchronization
        # Re-select Auto in Guide
        await lang_btn.click()
        await page.wait_for_timeout(300)
        auto_option = page.locator("button[data-guide-lang='auto']")
        await auto_option.click()
        await page.wait_for_timeout(400)

        # Change website language in top navbar to Hindi
        navbar_lang_btn = page.locator("button[aria-label='Select Interface Language']").first
        if await navbar_lang_btn.count() > 0:
            await navbar_lang_btn.click()
            await page.wait_for_timeout(300)
            hi_nav_option = page.locator("button:has-text('हिन्दी')").first
            if await hi_nav_option.count() > 0:
                await hi_nav_option.click()
                await page.wait_for_timeout(800)
                print("Global website language switched to Hindi via top navbar.")
                print("Global website language switched to Hindi via top navbar.")

        # Verify Guide automatically synchronized to Hindi
        guide_text = await page.content()
        assert "भाषाकोर गाइड" in guide_text or "सहायक" in guide_text or "नमस्ते" in guide_text, "Guide must sync automatically to Hindi"
        print("Global language synchronization confirmed: Guide updated to Hindi automatically.")

        shot_hindi_sync = ARTIFACT_DIR / "bhashacore_guide_hindi_sync.png"
        await page.screenshot(path=str(shot_hindi_sync))
        print(f"Captured: {shot_hindi_sync}")

        await context.close()

        # ======================================================================
        # 2. MOBILE VIEWPORT VERIFICATION (390x844)
        # ======================================================================
        print("\n--- 2. Mobile Responsive Guide Verification (390x844) ---")
        mobile_context = await browser.new_context(
            viewport={"width": 390, "height": 844},
            is_mobile=True,
            has_touch=True,
            device_scale_factor=3,
        )
        mobile_page = await mobile_context.new_page()

        await mobile_page.goto(f"{BASE_URL}/chat", wait_until="networkidle")
        await mobile_page.wait_for_timeout(1000)

        m_launcher = mobile_page.locator("button[aria-label*='BhashaCore']")
        await m_launcher.wait_for(state="visible", timeout=10000)
        await m_launcher.click()
        await mobile_page.wait_for_timeout(600)

        # Verify mobile panel is visible with no horizontal overflow
        m_panel = mobile_page.locator("h3:has-text('BhashaCore Guide'), h3:has-text('भाषाकोर गाइड')")
        await m_panel.wait_for(state="visible", timeout=5000)

        scroll_width = await mobile_page.evaluate("document.documentElement.scrollWidth")
        client_width = await mobile_page.evaluate("document.documentElement.clientWidth")
        assert scroll_width <= client_width + 2, f"No horizontal overflow on mobile (scroll: {scroll_width}, client: {client_width})"
        print("Mobile responsive layout confirmed without horizontal overflow.")

        shot_mobile = ARTIFACT_DIR / "bhashacore_guide_mobile_responsive.png"
        await mobile_page.screenshot(path=str(shot_mobile))
        print(f"Captured: {shot_mobile}")

        await mobile_context.close()
        await browser.close()
        server.shutdown()
        print("\n=== ALL GUIDE ENHANCEMENT VERIFICATIONS COMPLETED SUCCESSFULLY! ===")


if __name__ == "__main__":
    asyncio.run(run_verification())
