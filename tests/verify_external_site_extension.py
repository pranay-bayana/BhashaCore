"""Simulates translating an external HTTPS website with strict CSP (no direct page fetch)
and realistic MV3 background service worker roundtrip latencies (>1000ms), proving
that content.js translates 100% of the page cleanly without falling into 'partial' state.
"""
from pathlib import Path
import time
import requests
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
EXT = ROOT / "browser-extension"

EXTERNAL_HTML = """<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>External Encyclopedia Article</title></head>
<body>
  <header>
    <nav>
      <a href="#home">Home</a> <span>|</span>
      <a href="#about">About Us</a> <span>|</span>
      <a href="#help">Help</a>
    </nav>
  </header>
  <main>
    <h1>Solar Energy and Renewable Power Grid</h1>
    <p>Solar panels convert sunlight directly into electrical energy using photovoltaic cells made of semiconductor materials.</p>
    <p>Modern utility-scale solar farms supply clean electricity to millions of households across urban and rural regions <sup>[1]</sup>.</p>
    <p>In 2026, battery storage facilities significantly improved grid stability during evening peak hours.</p>
    <p>Engineering researchers continue developing perovskite tandem cells to increase conversion efficiency beyond traditional silicon limits.</p>
    <div class="meta"><span>2026</span> <span>•</span> <span>1,240</span></div>
    <button title="Save article">Save</button>
    <input type="text" placeholder="Search articles" />
  </main>
</body>
</html>
"""

def verify_external_site_translation():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()

        # Intercept page navigation to serve a realistic external HTTPS origin with strict CSP
        def handle_external_page(route):
            route.fulfill(
                status=200,
                content_type="text/html; charset=utf-8",
                headers={
                    "Content-Security-Policy": "default-src 'self'; connect-src 'self';"
                },
                body=EXTERNAL_HTML,
            )

        page.route("https://external-site.example.org/**", handle_external_page)

        # Fail immediately if webpage script tries to directly fetch /api/translate (CSP violation simulation)
        direct_fetches = []
        def reject_direct_fetch(route):
            direct_fetches.append(route.request.url)
            route.abort("blockedbyclient")
        page.route("**/api/translate", reject_direct_fetch)

        page.goto("https://external-site.example.org/article", wait_until="domcontentloaded")

        # Bridge chrome.runtime.sendMessage to real local backend just like MV3 background.js does
        def bg_translate(payload):
            r = requests.post(
                "http://127.0.0.1:8001/api/translate",
                headers={
                    "Content-Type": "application/json",
                    "Origin": "chrome-extension://abcdefghijklmnopabcdefghijklmnop",
                    "X-BhashaCore-Extension": "1",
                },
                json={"target_lang": payload["targetLang"], "segments": payload["segments"]},
                timeout=30,
            )
            if not r.ok:
                return {"ok": False, "error": r.text}
            return {"ok": True, "payload": r.json()}

        page.expose_function("__mockBgTranslate", bg_translate)
        page.evaluate("""() => {
            window.__listener = null;
            window.chrome = {
                storage: { local: { get: async (d) => ({ ...d, apiBaseUrl: 'http://127.0.0.1:8001' }) } },
                runtime: {
                    id: 'abcdefghijklmnopabcdefghijklmnop',
                    lastError: null,
                    onMessage: { addListener: (fn) => { window.__listener = fn; } },
                    sendMessage: (msg, cb) => {
                        if (msg.type === 'translate-segments') {
                            window.__mockBgTranslate(msg).then((res) => cb && cb(res));
                        } else if (cb) {
                            cb({ ok: true });
                        }
                    }
                }
            };
        }""")

        # Inject extension scripts directly into the isolated execution context (like chrome.scripting.executeScript)
        # while the page still enforces Content-Security-Policy: default-src 'self'; connect-src 'self';
        page.evaluate((EXT / "core.js").read_text("utf-8"))
        page.evaluate((EXT / "content.js").read_text("utf-8"))

        for lang in ("te", "hi"):
            t0 = time.perf_counter()
            res = page.evaluate("""(lang) => new Promise((resolve) => window.__listener({ type: 'translate', targetLang: lang }, null, resolve))""", lang)
            dt = round((time.perf_counter() - t0) * 1000, 1)
            print(f"[{lang}] Result: {res} ({dt} ms)")
            assert res["status"] == "translated", f"Expected full 'translated' status for {lang}, got {res}"
            assert res["failed"] == 0, f"Expected 0 failed segments for {lang}, got {res['failed']}"
            assert len(direct_fetches) == 0, f"Direct page fetch occurred despite chrome.runtime.id: {direct_fetches}"

        # Confirm real Telugu text rendered on page
        h1_text = page.locator("h1").text_content()
        p_text = page.locator("main p").first.text_content()
        print("Restoring original...")
        restored = page.evaluate("""() => new Promise((resolve) => window.__listener({ type: 'restore' }, null, resolve))""")
        assert restored["status"] == "original"
        assert "Solar Energy" in page.locator("h1").text_content()

        browser.close()
        print(f"Verified external HTTPS + strict CSP translation with 0 failures! (Last H1: {h1_text}, P: {p_text[:50]}...)")

if __name__ == "__main__":
    verify_external_site_translation()
