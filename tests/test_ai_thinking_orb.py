"""Tests for the BhashaCore Neural Orb 3D AI Thinking Animation."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ORB_FILE = ROOT / "frontend" / "src" / "components" / "ui" / "AIThinkingOrb.tsx"
WORKSPACE_FILE = ROOT / "frontend" / "src" / "components" / "chat" / "ChatWorkspace.tsx"
CATALOGS_DIR = ROOT / "frontend" / "src" / "localization" / "catalogs"


def test_orb_component_exists():
    assert ORB_FILE.exists(), "AIThinkingOrb.tsx must exist"


def test_orb_3d_transform_architecture():
    content = ORB_FILE.read_text(encoding="utf-8")

    # Perspective and 3D transforms
    assert "perspective:" in content, "Must configure 3D CSS perspective"
    assert "preserve-3d" in content, "Must use preserve-3d transform-style"
    assert "rotateX" in content, "Must use 3D X rotation for orbital tilt"
    assert "rotateY" in content, "Must use 3D Y rotation for orbital inclination"
    assert "rotateZ" in content, "Must use 3D Z rotation for orbital spin"


def test_orb_visual_branding_and_rings():
    content = ORB_FILE.read_text(encoding="utf-8")

    # BhashaCore brand colors
    assert "#B7FF72" in content, "Must use BhashaCore accent lime (#B7FF72)"
    assert "#36D69A" in content, "Must use BhashaCore emerald teal (#36D69A)"

    # Multiple orbital rings with clockwise and counter-clockwise spins
    assert "orbSpinCw" in content, "Must have clockwise orbital spin keyframes"
    assert "orbSpinCcw" in content, "Must have counter-clockwise orbital spin keyframes"
    assert "orbCoreBreathe" in content, "Must have core volumetric breathing animation"
    assert "orbEnergyWave" in content, "Must have energy wave radiation effect"


def test_orb_accessibility_and_reduced_motion():
    content = ORB_FILE.read_text(encoding="utf-8")

    # ARIA status and live region
    assert 'role="status"' in content, 'Must have role="status"'
    assert 'aria-live="polite"' in content, 'Must have aria-live="polite"'
    assert "aria-label=" in content, "Must have aria-label"

    # Reduced motion support
    assert "prefers-reduced-motion: reduce" in content, "Must detect prefers-reduced-motion query"
    assert "reducedMotion" in content, "Must track reducedMotion state"


def test_orb_integrated_into_chat_workspace():
    content = WORKSPACE_FILE.read_text(encoding="utf-8")

    # Component must be imported
    assert "AIThinkingOrb" in content, "ChatWorkspace must import AIThinkingOrb"

    # Must be rendered during isStreaming when msg.content is not yet available
    assert "isStreaming && index === messages.length - 1 && !msg.content" in content, (
        "AIThinkingOrb must be displayed when streaming has started but content is not yet received"
    )
    assert "<AIThinkingOrb" in content, "ChatWorkspace must render <AIThinkingOrb"


def test_thinking_keys_across_all_language_catalogs():
    languages = ["en", "hi", "te", "ta", "kn", "ml"]
    for lang in languages:
        catalog_path = CATALOGS_DIR / f"{lang}.json"
        assert catalog_path.exists(), f"Catalog {lang}.json must exist"
        data = json.loads(catalog_path.read_text(encoding="utf-8"))

        assert "thinking_label" in data, f"Missing 'thinking_label' in {lang}.json"
        assert "status_thinking" in data, f"Missing 'status_thinking' in {lang}.json"
        assert "status_searching" in data, f"Missing 'status_searching' in {lang}.json"
        assert "ai_thinking_aria" in data, f"Missing 'ai_thinking_aria' in {lang}.json"
        assert len(data["thinking_label"].strip()) > 0, f"Empty thinking_label in {lang}.json"
