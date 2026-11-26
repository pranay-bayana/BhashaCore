"""Tests for the post-login celebration animation and visual enhancement."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CELEBRATION_FILE = ROOT / "frontend" / "src" / "components" / "ui" / "WelcomeCelebration.tsx"
APP_FILE = ROOT / "frontend" / "src" / "App.tsx"


def test_celebration_component_exists():
    assert CELEBRATION_FILE.exists(), "WelcomeCelebration.tsx must exist"


def test_celebration_visual_tokens_and_particles():
    content = CELEBRATION_FILE.read_text(encoding="utf-8")
    
    # Tasteful palette: mint green, emerald/teal, cyan, soft blue, violet
    assert "#B7FF72" in content, "Palette must include BhashaCore lime"
    assert "#36D69A" in content, "Palette must include emerald teal"
    assert "#38BDF8" in content, "Palette must include luminous cyan"
    assert "#A78BFA" in content or "#C084FC" in content, "Palette must include soft violet/lavender"
    
    # Geometric particle shapes: square, circle, sparkle, strip
    for shape in ["square", "circle", "sparkle", "strip"]:
        assert shape in content, f"Particle shape '{shape}' must be handled"


def test_celebration_accessibility_reduced_motion():
    content = CELEBRATION_FILE.read_text(encoding="utf-8")
    assert "prefers-reduced-motion: reduce" in content, "Must respect prefers-reduced-motion media query"
    assert "prefersReducedMotion" in content, "Must check prefersReducedMotion state"


def test_celebration_non_blocking_pointer_events():
    content = CELEBRATION_FILE.read_text(encoding="utf-8")
    assert "pointer-events-none" in content, "Celebration must be non-blocking with pointer-events-none"


def test_celebration_wired_strictly_to_auth_modal_success():
    app_content = APP_FILE.read_text(encoding="utf-8")
    
    # Must be imported and rendered
    assert "WelcomeCelebration" in app_content
    assert "<WelcomeCelebration" in app_content
    
    # Must be activated in AuthModal onSuccess
    assert "setWelcomeCelebration({ active: true" in app_content
    
    # Must NOT be activated in initial fetchUserSession on mount
    mount_block = app_content.split("fetchUserSession().then")[1].split("});")[0]
    assert "setWelcomeCelebration" not in mount_block, "Must not trigger on initial session restoration"

