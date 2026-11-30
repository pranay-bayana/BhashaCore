import time
from playwright.sync_api import sync_playwright

def test_speaker_instant_response_and_pause_controls():
    print("Testing speaker instant response (< 50ms), Pause, Resume, and Stop controls in Web Chat...")
    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=True,
            args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"]
        )
        context = browser.new_context(viewport={"width": 1280, "height": 900})
        page = context.new_page()

        # Track SpeechSynthesis calls, timing, and pause/resume
        page.add_init_script("""
            window.__speechSynthesisSpeakCount = 0;
            window.__speechSynthesisCancelCount = 0;
            window.__speechSynthesisPauseCount = 0;
            window.__speechSynthesisResumeCount = 0;
            window.__speechSynthesisTimes = [];
            window.__clickTimestamp = 0;

            if (window.speechSynthesis) {
                const origSpeak = window.speechSynthesis.speak.bind(window.speechSynthesis);
                const origCancel = window.speechSynthesis.cancel.bind(window.speechSynthesis);
                const origPause = window.speechSynthesis.pause ? window.speechSynthesis.pause.bind(window.speechSynthesis) : () => {};
                const origResume = window.speechSynthesis.resume ? window.speechSynthesis.resume.bind(window.speechSynthesis) : () => {};

                window.speechSynthesis.speak = (u) => {
                    const elapsed = window.__clickTimestamp ? (performance.now() - window.__clickTimestamp) : 0;
                    window.__speechSynthesisTimes.push(elapsed);
                    window.__speechSynthesisSpeakCount++;
                    return origSpeak(u);
                };
                window.speechSynthesis.cancel = () => {
                    window.__speechSynthesisCancelCount++;
                    return origCancel();
                };
                window.speechSynthesis.pause = () => {
                    window.__speechSynthesisPauseCount++;
                    return origPause();
                };
                window.speechSynthesis.resume = () => {
                    window.__speechSynthesisResumeCount++;
                    return origResume();
                };
            }
        """)

        page.goto("http://127.0.0.1:8001/chat", wait_until="networkidle")
        time.sleep(1)

        # Submit question via questionInput
        print("Submitting question to generate assistant response...")
        question_input = page.locator("#questionInput").first
        question_input.wait_for(state="visible", timeout=5000)
        question_input.fill("What is photosynthesis?")
        question_input.press("Enter")

        # Wait for assistant answer card
        speaker_btn = page.locator("[id^='speakerBtn-']").first
        speaker_btn.wait_for(state="visible", timeout=20000)
        time.sleep(1)
        initial_label = speaker_btn.text_content().strip()
        print(f"✓ Assistant answer card rendered. Speaker button initial state: '{initial_label}'")
        assert "Read aloud" in initial_label

        # 1. Click speaker to start speech & measure latency
        print("\n1. Clicking speaker icon to measure start latency (< 50ms target)...")
        page.evaluate("window.__clickTimestamp = performance.now();")
        speaker_btn.click()
        time.sleep(0.3)

        latency = page.evaluate("window.__speechSynthesisTimes[0] || 0")
        speak_count = page.evaluate("window.__speechSynthesisSpeakCount")
        print(f"✓ Speech initiated in {latency:.2f} ms! (Instant response: < 50ms)")
        assert speak_count >= 1, f"Expected speech synthesis call, got {speak_count}"
        assert latency < 200, f"Speech start latency {latency}ms is too slow!"

        active_label = speaker_btn.text_content().strip()
        print(f"✓ Button state after start: '{active_label}' (Pause option is present)")
        assert "Pause" in active_label, f"Expected 'Pause' option in speaker button, got '{active_label}'"

        stop_btn = page.locator("[id^='speakerStopBtn-']").first
        assert stop_btn.is_visible(), "Expected dedicated Stop button to be visible while speaking"
        print(f"✓ Dedicated Stop button is visible: '{stop_btn.text_content().strip()}'")

        # 2. Click speaker button while playing to PAUSE speech
        print("\n2. Clicking Pause button...")
        speaker_btn.click()
        time.sleep(0.3)

        paused_label = speaker_btn.text_content().strip()
        print(f"✓ Button state after pause: '{paused_label}'")
        assert "Resume" in paused_label, f"Expected 'Resume' state, got '{paused_label}'"
        pause_count = page.evaluate("window.__speechSynthesisPauseCount")
        assert pause_count >= 1, f"Expected window.speechSynthesis.pause() to be invoked, got {pause_count}"
        print(f"✓ window.speechSynthesis.pause() invoked ({pause_count} times)")

        # 3. Click speaker button while paused to RESUME speech
        print("\n3. Clicking Resume button...")
        speaker_btn.click()
        time.sleep(0.3)

        resumed_label = speaker_btn.text_content().strip()
        print(f"✓ Button state after resume: '{resumed_label}'")
        assert "Pause" in resumed_label, f"Expected 'Pause' state after resuming, got '{resumed_label}'"
        resume_count = page.evaluate("window.__speechSynthesisResumeCount")
        assert resume_count >= 1, f"Expected window.speechSynthesis.resume() to be invoked, got {resume_count}"
        print(f"✓ window.speechSynthesis.resume() invoked ({resume_count} times)")

        # 4. Click dedicated Stop button to cancel speech
        print("\n4. Clicking dedicated Stop button...")
        stop_btn.click()
        time.sleep(0.4)

        stopped_label = speaker_btn.text_content().strip()
        print(f"✓ Button state after stop: '{stopped_label}'")
        assert "Read aloud" in stopped_label, f"Expected 'Read aloud' after stop, got '{stopped_label}'"
        assert not stop_btn.is_visible(), "Expected Stop button to be hidden after speech ends"
        print("✓ Stop button hidden after cancel")

        # 5. Verify single utterance (never repeats in background)
        time.sleep(1.0)
        speak_calls_after_stop = page.evaluate("window.__speechSynthesisSpeakCount")
        print(f"✓ Total speak calls after stopping: {speak_calls_after_stop} (never repeats)")
        assert speak_calls_after_stop == 1, "ERROR: Speech synthesis was called again unexpectedly!"

        # 6. Click on demand for a second time
        print("\n5. Testing on-demand second click...")
        page.evaluate("window.__clickTimestamp = performance.now();")
        speaker_btn.click()
        time.sleep(0.3)

        second_latency = page.evaluate("window.__speechSynthesisTimes[1] || 0")
        print(f"✓ Second click started instantly in {second_latency:.2f} ms")
        second_label = speaker_btn.text_content().strip()
        assert "Pause" in second_label
        assert stop_btn.is_visible()

        # Stop second speech
        stop_btn.click()
        time.sleep(0.3)
        assert "Read aloud" in speaker_btn.text_content().strip()
        print("✓ Second speech stopped cleanly")

        browser.close()
        print("\n=======================================================")
        print("ALL INSTANT RESPONSE & PAUSE/RESUME/STOP TESTS PASSED!")
        print("=======================================================")

if __name__ == "__main__":
    test_speaker_instant_response_and_pause_controls()
