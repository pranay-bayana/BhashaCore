"""Tests for Microphone Voice Input, File Upload Attachment, and Speaker Read Aloud."""
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parents[1]
COMPOSER_FILE = ROOT / "frontend" / "src" / "components" / "chat" / "ChatComposer.tsx"
WORKSPACE_FILE = ROOT / "frontend" / "src" / "components" / "chat" / "ChatWorkspace.tsx"
LOCALIZATION_DIR = ROOT / "frontend" / "src" / "localization" / "catalogs"


def test_microphone_voice_speech_recognition_in_composer():
    content = COMPOSER_FILE.read_text(encoding="utf-8")
    assert "SpeechRecognition" in content, "Must implement SpeechRecognition API"
    assert "webkitSpeechRecognition" in content, "Must support webkitSpeechRecognition fallback"
    assert "isListening" in content, "Must track active listening state"
    assert "handleToggleVoice" in content, "Must provide toggle handler for microphone"
    assert "langToSpeechLocale" in content, "Must map languages to speech locales"
    assert "te-IN" in content and "hi-IN" in content, "Must map Indic language locales"
    assert "MicOff" in content, "Must provide active listening visual icon"


def test_file_upload_attachment_in_composer():
    content = COMPOSER_FILE.read_text(encoding="utf-8")
    assert "handlePaperclipClick" in content, "Must handle paperclip button clicks"
    assert "handleFileChange" in content, "Must handle file input selection"
    assert "attachedFile" in content, "Must track attached file state"
    assert "FileReader" in content, "Must use FileReader to extract file content"
    assert "Attached Document:" in content, "Must inject attached document into prompt payload"
    assert "handleRemoveFile" in content, "Must allow user to remove attachment"


def test_speaker_read_aloud_in_workspace():
    content = WORKSPACE_FILE.read_text(encoding="utf-8")
    assert "speechSynthesis" in content, "Must use browser SpeechSynthesis API"
    assert "SpeechSynthesisUtterance" in content, "Must create SpeechSynthesisUtterance"
    assert "handleSpeak" in content, "Must implement handleSpeak function"
    assert "Volume2" in content, "Must display speaker icon"
    assert "VolumeX" in content, "Must display stop speaker icon when speaking"
    assert "speakingIndex" in content, "Must track currently speaking message index"


def test_localization_keys_exist_in_all_six_catalogs():
    required_keys = ["chat_read_aloud", "chat_stop_speaking", "chat_listening", "chat_attach_file"]
    for lang in ["en", "hi", "te", "ta", "kn", "ml"]:
        catalog_path = LOCALIZATION_DIR / f"{lang}.json"
        assert catalog_path.exists(), f"Catalog {lang}.json must exist"
        data = json.loads(catalog_path.read_text(encoding="utf-8"))
        for key in required_keys:
            assert key in data, f"Key '{key}' must exist in {lang}.json"
