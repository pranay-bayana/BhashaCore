"""Automated verification test for Browser Extension Packaging, Download API, and Frontend Integration."""
import io
import os
import sys
import zipfile
from pathlib import Path
import pytest

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import src.app as app_module


def test_extension_download_api_zip_structure():
    """Verify that /api/extension/download generates a valid, clean zip package."""
    client = app_module.app.test_client()
    res = client.get("/api/extension/download")
    assert res.status_code == 200
    assert res.headers.get("Content-Type") == "application/zip"
    assert "bhashacore-web-translator.zip" in res.headers.get("Content-Disposition", "")
    assert len(res.data) > 5000

    # Inspect zip contents
    zf = zipfile.ZipFile(io.BytesIO(res.data))
    namelist = zf.namelist()
    expected_files = [
        "manifest.json",
        "background.js",
        "content.js",
        "core.js",
        "popup.html",
        "popup.css",
        "popup.js",
        "README.md"
    ]
    for ef in expected_files:
        assert ef in namelist, f"Missing {ef} in extension zip package"

    # Ensure tests and node_modules are excluded
    for name in namelist:
        assert "node_modules" not in name
        assert not name.startswith("tests/")


def test_extension_manifest_and_features():
    """Verify that manifest.json contains valid MV3 config and permissions."""
    manifest_path = ROOT / "browser-extension" / "manifest.json"
    assert manifest_path.exists()
    import json
    data = json.loads(manifest_path.read_text(encoding="utf-8"))
    assert data["manifest_version"] == 3
    assert "contextMenus" in data["permissions"]
    assert "activeTab" in data["permissions"]
    assert "storage" in data["permissions"]
