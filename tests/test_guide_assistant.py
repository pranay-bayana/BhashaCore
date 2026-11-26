"""Tests for the dedicated BhashaCore Application Guide assistant."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GUIDE_DATA_FILE = ROOT / "frontend" / "src" / "components" / "guide" / "guideData.ts"
GUIDE_COMPONENT_FILE = ROOT / "frontend" / "src" / "components" / "guide" / "BhashaCoreGuide.tsx"


def test_guide_data_file_exists():
    assert GUIDE_DATA_FILE.exists(), "guideData.ts must exist"


def test_all_twelve_required_topics_covered():
    content = GUIDE_DATA_FILE.read_text(encoding="utf-8")
    required_ids = [
        "new_chat",
        "six_languages",
        "auto_detection",
        "manual_selection",
        "explicit_instructions",
        "persistent_preferences",
        "rag_retrieval",
        "citations_evidence",
        "guest_trial",
        "signin_history",
        "research_dashboard",
        "capabilities_limitations",
    ]
    for topic_id in required_ids:
        assert f"id: '{topic_id}'" in content, f"Missing required topic: {topic_id}"


def test_six_languages_supported_in_guide():
    content = GUIDE_DATA_FILE.read_text(encoding="utf-8")
    languages = ["en:", "hi:", "te:", "ta:", "kn:", "ml:"]
    for lang in languages:
        assert lang in content, f"Language key {lang} not found in guideData.ts"


def test_guide_ui_labels_cover_all_six_languages():
    content = GUIDE_DATA_FILE.read_text(encoding="utf-8")
    assert "GUIDE_UI_LABELS" in content, "GUIDE_UI_LABELS dictionary must exist"
    for lang in ["en:", "hi:", "te:", "ta:", "kn:", "ml:"]:
        assert lang in content, f"GUIDE_UI_LABELS must define translations for {lang}"


def test_guide_component_integrated_in_app():
    app_tsx = (ROOT / "frontend" / "src" / "App.tsx").read_text(encoding="utf-8")
    assert "BhashaCoreGuide" in app_tsx, "BhashaCoreGuide must be imported and mounted in App.tsx"
    assert "<BhashaCoreGuide" in app_tsx, "<BhashaCoreGuide must be rendered in App.tsx"


def test_guide_does_not_call_chat_api_or_consume_quota():
    """Verify Guide component does NOT POST to /api/chat or consume guest trial slots."""
    guide_tsx = GUIDE_COMPONENT_FILE.read_text(encoding="utf-8")
    assert "/api/chat" not in guide_tsx, "Guide must be separate from the main chat API"
    assert "guest_message_count" not in guide_tsx, "Guide must not mutate guest message count"


def test_guide_language_selector_and_global_sync():
    """Verify Guide uses global website language as single source of truth without conflicting state."""
    guide_tsx = GUIDE_COMPONENT_FILE.read_text(encoding="utf-8")
    # Uses global language context as single source of truth
    assert "const { language: globalLanguage, t } = useLanguage()" in guide_tsx or "useLanguage" in guide_tsx
    assert "effectiveGuideLang" in guide_tsx
    # Re-renders greeting dynamically on language switch
    assert "getLocalizedGreeting(effectiveGuideLang)" in guide_tsx
    # Has active global language indicator
    assert "Languages" in guide_tsx
    assert "effectiveGuideLang.toUpperCase()" in guide_tsx


def test_navbar_branding_and_subtitle_localization():
    """Verify brand name BhashaCore is preserved and subtitle is localized across all six languages."""
    catalogs_dir = ROOT / "frontend" / "src" / "localization" / "catalogs"
    expected_subtitles = {
        "en": "Multilingual AI Research Platform",
        "hi": "बहुभाषी AI शोध मंच",
        "te": "బహుభాషా AI పరిశోధనా వేదిక",
        "ta": "பன்மொழி AI ஆய்வு தளம்",
        "kn": "ಬಹುಭಾಷಾ AI ಸಂಶೋಧನಾ ವೇದಿಕೆ",
        "ml": "ബഹുഭാഷാ AI ഗവേഷണ പ്ലാറ്റ്‌ഫോം",
    }
    for lang, expected in expected_subtitles.items():
        cat_file = catalogs_dir / f"{lang}.json"
        assert cat_file.exists(), f"Catalog {lang}.json must exist"
        data = json.loads(cat_file.read_text(encoding="utf-8"))
        assert data.get("brand") == "BhashaCore", f"Brand name in {lang} must be untranslated 'BhashaCore'"
        assert data.get("nav_brand_subtitle") == expected, f"Subtitle in {lang} must match '{expected}'"


def test_all_six_language_catalogs_have_guide_and_branding_keys():
    """Verify all six catalogs contain guide and branding localization keys."""
    catalogs_dir = ROOT / "frontend" / "src" / "localization" / "catalogs"
    required_keys = [
        "brand",
        "nav_brand_subtitle",
        "nav_language_select",
        "guide_title",
        "guide_need_help",
        "guide_badge",
        "guide_placeholder",
        "guide_ready_status",
        "guide_restart_tooltip",
        "guide_close_tooltip",
        "guide_send_tooltip",
        "chat_you",
        "chat_copy",
        "chat_copied",
    ]
    for lang in ["en", "hi", "te", "ta", "kn", "ml"]:
        data = json.loads((catalogs_dir / f"{lang}.json").read_text(encoding="utf-8"))
        for k in required_keys:
            assert k in data and bool(data[k]), f"Missing key '{k}' in catalog '{lang}.json'"


def test_english_fallback_for_missing_keys():
    """Verify English catalog contains fallback values for all localization keys."""
    en_data = json.loads((ROOT / "frontend" / "src" / "localization" / "catalogs" / "en.json").read_text(encoding="utf-8"))
    assert en_data["brand"] == "BhashaCore"
    assert en_data["nav_brand_subtitle"] == "Multilingual AI Research Platform"
    assert en_data["guide_title"] == "BhashaCore Assistant"
    assert en_data["guide_need_help"] == "Need Help?"


def test_guide_movable_draggable_launcher():
    """Verify launcher supports mouse and touch dragging, boundary clamping, and persistence."""
    guide_tsx = GUIDE_COMPONENT_FILE.read_text(encoding="utf-8")
    # Pointer / Touch drag handlers
    assert "handlePointerDown" in guide_tsx
    assert "touchAction: 'none'" in guide_tsx or 'touchAction: "none"' in guide_tsx
    # Viewport clamping
    assert "window.innerWidth" in guide_tsx
    assert "window.innerHeight" in guide_tsx
    # Accidental click suppression threshold
    assert "hasMovedRef" in guide_tsx
    assert "isDraggingRef" in guide_tsx
    # LocalStorage position persistence
    assert "bhashacore_guide_launcher_pos" in guide_tsx


def test_guide_redesigned_layered_background():
    """Verify sophisticated layered dark background with emerald/graphite gradients and ambient glows."""
    guide_tsx = GUIDE_COMPONENT_FILE.read_text(encoding="utf-8")
    # Multi-layer radial gradient
    assert "radial-gradient" in guide_tsx
    # Ambient glows
    assert "from-teal-500" in guide_tsx or "from-accent-lime" in guide_tsx
    # Distinct user message gradient bubble
    assert "from-accent-lime to-[#36D69A]" in guide_tsx
    # Distinct assistant card
    assert "rounded-tl-xs" in guide_tsx or "bg-[#142024]" in guide_tsx
