import http.server
import json
import os
import shutil
import socketserver
import threading
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SCREENSHOTS_DIR = ROOT / "tests" / "screenshots"
SCREENSHOTS_DIR.mkdir(parents=True, exist_ok=True)

ARTIFACT_DIR = Path("/Users/pranaybayana/.gemini/antigravity/brain/c72a710a-7ca7-4240-842d-52b9bc251251")

HTML_PAGE = """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Global Tech & Civic Services Portal</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 0; background: #0f172a; color: #f8fafc; line-height: 1.6; }
    header { background: #1e293b; padding: 16px 32px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #334155; }
    nav a { color: #38bdf8; text-decoration: none; margin: 0 12px; font-weight: 500; }
    .hero { padding: 48px 32px; background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); text-align: center; border-bottom: 1px solid #334155; }
    .hero h1 { font-size: 36px; margin-bottom: 12px; color: #f1f5f9; }
    .hero p { font-size: 18px; color: #94a3b8; max-width: 800px; margin: 0 auto 24px; }
    .container { max-width: 1000px; margin: 40px auto; padding: 0 24px; display: grid; grid-template-columns: 2fr 1fr; gap: 32px; }
    article { background: #1e293b; padding: 28px; border-radius: 12px; border: 1px solid #334155; }
    article h2 { color: #38bdf8; margin-top: 0; }
    article p { margin-bottom: 16px; color: #cbd5e1; font-size: 15px; }
    aside { background: #1e293b; padding: 24px; border-radius: 12px; border: 1px solid #334155; height: fit-content; }
    aside h3 { color: #a855f7; margin-top: 0; }
    ul { padding-left: 20px; color: #cbd5e1; }
    li { margin-bottom: 8px; }
    footer { background: #0b1120; padding: 32px; text-align: center; color: #64748b; font-size: 14px; border-top: 1px solid #1e293b; margin-top: 60px; }
    button.cta { background: #10b981; color: white; border: none; padding: 10px 24px; border-radius: 8px; font-size: 15px; font-weight: 600; cursor: pointer; }
  </style>
</head>
<body>
  <header>
    <div style="font-size: 20px; font-weight: bold; color: #38bdf8;">CivicBridge Digital Portal</div>
    <nav>
      <a href="#home">Home</a>
      <a href="#about">About Us</a>
      <a href="#services">Government Services</a>
      <a href="#contact">Contact Us</a>
      <a href="#login">Login</a>
      <a href="#register">Register</a>
    </nav>
  </header>

  <div class="hero">
    <h1>Accessible Citizen Services & Digital Innovation</h1>
    <p>Empowering millions of citizens across diverse regions with instant information access, public welfare tracking, and state-of-the-art computational infrastructure.</p>
    <button class="cta">Explore Services</button>
  </div>

  <div class="container">
    <main>
      <article>
        <h2>Public Healthcare Initiatives & Community Outreach</h2>
        <p>Universal healthcare accessibility remains the cornerstone of modern social welfare. Our comprehensive digital network connects local clinics with apex tertiary hospitals, ensuring seamless tele-consultations, prescription delivery, and automated health record management.</p>
        <p>Through innovative AI diagnostic screening, patients in rural districts can receive verified preliminary assessments within minutes. Healthcare professionals can access patient histories instantly, cutting consultation delays and saving vital lives during emergency interventions.</p>

        <h2>Rural Agricultural Technology & Market Access</h2>
        <p>Empowering smallholder farmers with satellite meteorological intelligence, automated soil fertility analysis, and direct wholesale market access. Transparent pricing algorithms remove middlemen, allowing farmers to secure equitable margins for seasonal produce.</p>
        <p>Real-time localized advisory alerts warn farmers against pest infestations, irregular precipitation patterns, and optimal harvest intervals. The portal supports multiple regional communication protocols to ensure absolute accessibility.</p>
      </article>
    </main>

    <aside>
      <h3>Quick Links</h3>
      <ul>
        <li>Emergency Response Services</li>
        <li>Citizen Welfare Schemes</li>
        <li>Educational Scholarships</li>
        <li>Grievance Redressal Mechanism</li>
      </ul>
      <div style="margin-top: 24px; padding: 16px; background: #0f172a; border-radius: 8px;">
        <h4 style="margin: 0 0 8px; color: #38bdf8;">Need Assistance?</h4>
        <p style="margin: 0 0 12px; font-size: 13px; color: #94a3b8;">Our 24x7 multilingual support helpdesk is available for all citizens.</p>
        <button style="width: 100%; background: #3b82f6; color: white; border: none; padding: 8px; border-radius: 6px; cursor: pointer;">Call Toll Free</button>
      </div>
    </aside>
  </div>

  <footer>
    <p>© 2026 CivicBridge National Services Platform. All rights reserved. Privacy Policy | Terms of Service</p>
  </footer>
</body>
</html>
"""

class MockServerHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.end_headers()
        self.wfile.write(HTML_PAGE.encode("utf-8"))

    def log_message(self, format, *args):
        pass

def run_server():
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("127.0.0.1", 8092), MockServerHandler) as httpd:
        httpd.serve_forever()

def main():
    print("Starting mock website server on http://127.0.0.1:8092...")
    server_thread = threading.Thread(target=run_server, daemon=True)
    server_thread.start()
    time.sleep(1)

    core_js = (ROOT / "browser-extension" / "core.js").read_text("utf-8")
    content_js = (ROOT / "browser-extension" / "content.js").read_text("utf-8")

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 1280, "height": 900})
        page = context.new_page()

        print("Navigating to mock civic portal website...")
        page.goto("http://127.0.0.1:8092")
        time.sleep(1)

        # 1. Capture Original English Webpage
        page.screenshot(path=str(SCREENSHOTS_DIR / "website_original_english.png"), full_page=True)
        print("Captured: website_original_english.png")

        # Mock Chrome Extension Environment inside webpage
        page.evaluate("""() => {
          window.chrome = {
            storage: {
              local: {
                get: (defaults, cb) => {
                  const res = { ...defaults, apiBaseUrl: 'http://127.0.0.1:8001', quickTranslate: true };
                  if (cb) cb(res);
                  return Promise.resolve(res);
                },
                set: (data, cb) => { if (cb) cb(); return Promise.resolve(); }
              }
            },
            runtime: {
              lastError: null,
              sendMessage: (msg, cb) => {
                if (cb) cb({ ok: true });
                return Promise.resolve({ ok: true });
              },
              onMessage: { addListener: (fn) => { window.__extOnMessage = fn; } }
            }
          };
        }""")

        # Inject Extension Scripts
        page.evaluate(core_js)
        page.evaluate(content_js)
        time.sleep(0.5)

        # 2. Test Floating Widget Activation
        page.evaluate("""() => {
          return new Promise((resolve) => {
            window.__extOnMessage({ type: 'floating', enabled: true }, {}, (res) => resolve(res));
          });
        }""")
        time.sleep(0.5)

        floating_exists = page.evaluate("""() => {
          return Boolean(document.querySelector('[data-bhashacore-translator]'));
        }""")
        print(f"Floating translator widget mounted: {floating_exists}")
        assert floating_exists, "Floating widget failed to mount"

        # 3. Test Full-Page Translation to Hindi (hi)
        print("Translating full webpage into Hindi (hi)...")
        trans_res = page.evaluate("""() => {
          return new Promise((resolve) => {
            window.__extOnMessage({ type: 'translate', targetLang: 'hi' }, {}, (res) => resolve(res));
          });
        }""")
        print(f"Translation result: {trans_res}")
        assert trans_res.get("status") == "translated", f"Translation status is {trans_res.get('status')}"
        assert trans_res.get("translatedCount", 0) > 10, "Not enough segments translated"

        # Verify Nav and Heading elements are in Hindi
        header_text = page.text_content("header")
        print(f"Header text snippet: {header_text[:80]}...")
        assert "होम" in header_text or "हमारे बारे में" in header_text or "सेवाएं" in header_text, "Nav elements not translated"

        page.screenshot(path=str(SCREENSHOTS_DIR / "website_translated_hindi.png"), full_page=True)
        print("Captured: website_translated_hindi.png")

        # 4. Test Floating Widget Audio Speak, Pause, Resume, and Stop Controls
        print("Testing floating widget speech, pause, resume, and stop buttons...")
        speak_btn_state = page.evaluate("""() => {
          const host = document.querySelector('[data-bhashacore-translator]');
          const btn = host.shadowRoot.querySelector('#speak');
          const stopBtn = host.shadowRoot.querySelector('#stop');
          btn.click();
          return { text: btn.textContent, title: btn.title, stopVisible: stopBtn.style.display !== 'none' };
        }""")
        print(f"Floating widget speak button clicked state: {speak_btn_state}")
        assert speak_btn_state["text"] == "⏸️", "Speak button did not toggle to pause icon"
        assert speak_btn_state["stopVisible"], "Stop button should be visible while speaking"

        # Click again to pause speech
        pause_btn_state = page.evaluate("""() => {
          const host = document.querySelector('[data-bhashacore-translator]');
          const btn = host.shadowRoot.querySelector('#speak');
          btn.click();
          return { text: btn.textContent, title: btn.title };
        }""")
        print(f"Floating widget pause clicked state: {pause_btn_state}")
        assert pause_btn_state["text"] == "▶️", "Speak button did not toggle to resume icon on pause"

        # Click stop button to cancel and reset speech
        stop_btn_state = page.evaluate("""() => {
          const host = document.querySelector('[data-bhashacore-translator]');
          const btn = host.shadowRoot.querySelector('#speak');
          const stopBtn = host.shadowRoot.querySelector('#stop');
          stopBtn.click();
          return { text: btn.textContent, title: btn.title, stopVisible: stopBtn.style.display !== 'none' };
        }""")
        print(f"Floating widget stop button clicked state: {stop_btn_state}")
        assert stop_btn_state["text"] == "🔊", "Speak button did not toggle back to speaker icon on stop"
        assert not stop_btn_state["stopVisible"], "Stop button should be hidden after stopping"

        # 5. Test Full-Page Translation to Telugu (te)
        print("Translating full webpage into Telugu (te)...")
        trans_te = page.evaluate("""() => {
          return new Promise((resolve) => {
            window.__extOnMessage({ type: 'translate', targetLang: 'te' }, {}, (res) => resolve(res));
          });
        }""")
        print(f"Telugu translation result: {trans_te}")
        assert trans_te.get("status") == "translated", "Telugu translation failed"

        header_te = page.text_content("header")
        print(f"Telugu header snippet: {header_te[:80]}...")
        assert "ముఖ్యాంశాలు" in header_te or "మా గురించి" in header_te or "సేవలు" in header_te, "Telugu nav not translated"

        page.screenshot(path=str(SCREENSHOTS_DIR / "website_translated_telugu.png"), full_page=True)
        print("Captured: website_translated_telugu.png")

        # 6. Test Interactive Selection Instant Translation Tooltip
        print("Testing interactive selection instant translate tooltip...")
        tooltip_rendered = page.evaluate("""() => {
          return new Promise((resolve) => {
            window.__extOnMessage({
              type: 'translate-selection',
              text: 'Government Services',
              targetLang: 'hi'
            }, {}, (res) => resolve(res));
          });
        }""")
        time.sleep(1)

        tooltip_info = page.evaluate("""() => {
          const tooltips = Array.from(document.querySelectorAll('[data-bhashacore-translator]'));
          const selTooltip = tooltips.find(el => el.shadowRoot && el.shadowRoot.querySelector('.bubble'));
          if (!selTooltip) return null;
          const bubble = selTooltip.shadowRoot.querySelector('.bubble');
          const content = bubble.querySelector('#content')?.textContent || '';
          const speakBtn = bubble.querySelector('#speak')?.textContent || '';
          const copyBtn = bubble.querySelector('#copy')?.textContent || '';
          return { found: true, content, speakBtn, copyBtn };
        }""")
        print(f"Selection tooltip info: {tooltip_info}")
        assert tooltip_info and tooltip_info["found"], "Selection tooltip not found"
        assert "सेवाएं" in tooltip_info["content"] or "सरकारी" in tooltip_info["content"], "Tooltip content incorrect"
        assert "Listen" in tooltip_info["speakBtn"], "Listen button missing from tooltip"

        # Verify tooltip listen, pause, and stop controls
        tooltip_speak_test = page.evaluate("""() => {
          const tooltips = Array.from(document.querySelectorAll('[data-bhashacore-translator]'));
          const selTooltip = tooltips.find(el => el.shadowRoot && el.shadowRoot.querySelector('.bubble'));
          const speakBtn = selTooltip.shadowRoot.querySelector('#speak');
          const stopBtn = selTooltip.shadowRoot.querySelector('#stop');
          // Click to start listening
          speakBtn.click();
          const speakingState = { text: speakBtn.textContent, stopVisible: stopBtn.style.display !== 'none' };
          // Click to pause
          speakBtn.click();
          const pausedState = { text: speakBtn.textContent };
          // Click stop
          stopBtn.click();
          const stoppedState = { text: speakBtn.textContent, stopVisible: stopBtn.style.display !== 'none' };
          return { speakingState, pausedState, stoppedState };
        }""")
        print(f"Tooltip audio controls test result: {tooltip_speak_test}")
        assert "Pause" in tooltip_speak_test["speakingState"]["text"], "Tooltip speak didn't toggle to Pause"
        assert tooltip_speak_test["speakingState"]["stopVisible"], "Tooltip stop button wasn't visible while speaking"
        assert "Resume" in tooltip_speak_test["pausedState"]["text"], "Tooltip speak didn't toggle to Resume"
        assert "Listen" in tooltip_speak_test["stoppedState"]["text"], "Tooltip speak didn't reset to Listen"
        assert not tooltip_speak_test["stoppedState"]["stopVisible"], "Tooltip stop button wasn't hidden after stop"

        page.screenshot(path=str(SCREENSHOTS_DIR / "website_selection_tooltip_verified.png"), full_page=True)
        print("Captured: website_selection_tooltip_verified.png")

        # 7. Test Restore Original Content
        print("Testing page content restoration to original English...")
        restore_res = page.evaluate("""() => {
          return new Promise((resolve) => {
            window.__extOnMessage({ type: 'restore' }, {}, (res) => resolve(res));
          });
        }""")
        assert restore_res.get("status") == "original", "Restore failed"
        restored_header = page.text_content("header")
        assert "Home" in restored_header and "About Us" in restored_header, "Restored text did not return to English"
        print("Page restored to pristine original English successfully!")

        browser.close()

    # Copy screenshots to artifact directory
    for f in ["website_original_english.png", "website_translated_hindi.png", "website_translated_telugu.png", "website_selection_tooltip_verified.png"]:
        src = SCREENSHOTS_DIR / f
        dst = ARTIFACT_DIR / f
        if src.exists():
            shutil.copy2(src, dst)
            print(f"Copied {f} to artifact directory")

    print("\nALL WEBSITE EXTENSION VOICE AND FULL-PAGE TESTS PASSED WITH 100% SUCCESS!")

if __name__ == "__main__":
    main()
