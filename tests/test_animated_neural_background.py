"""Tests for the BhashaCore Animated 3D Neural-Orbital Background."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BG_FILE = ROOT / "frontend" / "src" / "components" / "ui" / "AnimatedNeuralBackground.tsx"
HOMEPAGE_FILE = ROOT / "frontend" / "src" / "pages" / "HomePage.tsx"


def test_animated_neural_background_component_exists():
    assert BG_FILE.exists(), "AnimatedNeuralBackground.tsx must exist"


def test_3d_projection_and_rotation_math():
    content = BG_FILE.read_text(encoding="utf-8")

    # 3D Math & Matrix Rotations
    assert "rotateX" in content, "Must implement 3D X-axis rotation"
    assert "rotateY" in content, "Must implement 3D Y-axis rotation"
    assert "rotateZ" in content, "Must implement 3D Z-axis rotation"
    assert "cameraDist" in content, "Must configure camera distance"
    assert "fov" in content, "Must configure field of view (perspective projection)"


def test_brand_palette_and_orbital_rings():
    content = BG_FILE.read_text(encoding="utf-8")

    # BhashaCore Lime and Emerald branding
    assert "183, 255, 114" in content, "Must use BhashaCore mint lime (183, 255, 114)"
    assert "54, 214, 154" in content, "Must use emerald teal (54, 214, 154)"
    assert "#B7FF72" in content or "B7FF72" in content, "Must reference BhashaCore Lime"

    # Multi-track structure with distinct tilts, velocities, and photons
    assert "orbitalTracks" in content or "OrbitalTrack" in content, "Must define multiple orbital tracks"
    assert "spinSpeed" in content, "Tracks must have individual spin speeds"
    assert "photons: [" in content, "Tracks must contain orbiting luminous data photons"


def test_neural_constellation_and_filaments():
    content = BG_FILE.read_text(encoding="utf-8")

    # Connective neural wavefield and multilingual holographic glyph tokens
    assert "waveGridPts" in content or "quantum" in content.lower(), "Must maintain 3D quantum wavefield"
    assert "languageGlyphs" in content or "languageHubs" in content, "Must maintain 3D multilingual glyph tokens"
    assert "activeSparks" in content or "synapticPulses" in content, "Must simulate synaptic energy sparks"
    assert "ctx.lineTo" in content, "Must render wavefield and filaments"


def test_accessibility_and_reduced_motion():
    content = BG_FILE.read_text(encoding="utf-8")

    # Accessibility attributes
    assert 'aria-hidden="true"' in content, "Background must be marked aria-hidden"
    assert "pointer-events-none" in content, "Background must be non-blocking"

    # Reduced motion support
    assert "prefers-reduced-motion: reduce" in content, "Must listen to prefers-reduced-motion"
    assert "prefersReducedMotion" in content, "Must track prefersReducedMotion"


def test_vignette_mask_and_edge_falloff():
    content = BG_FILE.read_text(encoding="utf-8")

    # Mask falloff so animation doesn't look boxed
    assert "maskImage" in content or "mask-image" in content, "Must apply radial/vignette mask"
    assert "radial-gradient" in content, "Must use radial gradient for edge falloff"


def test_homepage_integration():
    content = HOMEPAGE_FILE.read_text(encoding="utf-8")

    # Must import and render component
    assert "AnimatedNeuralBackground" in content, "HomePage must import AnimatedNeuralBackground"
    assert "<AnimatedNeuralBackground" in content, "HomePage must render <AnimatedNeuralBackground"

    # Content must sit above background
    assert "relative z-10" in content, "HomePage content must be elevated above background"
