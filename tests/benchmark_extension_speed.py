import time
import requests
import json

BASE_URL = "http://127.0.0.1:8001"
HEADERS = {
    "Content-Type": "application/json",
    "Origin": "chrome-extension://hlnfglhklnceoncfbflmheojpkjjbeim",
    "X-BhashaCore-Extension": "1"
}

SAMPLE_BATCH = [
    {"id": "s1", "text": "Home"},
    {"id": "s2", "text": "About Us"},
    {"id": "s3", "text": "Government Services"},
    {"id": "s4", "text": "Citizen Services"},
    {"id": "s5", "text": "Quick Links"},
    {"id": "s6", "text": "Need Assistance?"},
    {"id": "s7", "text": "Call Toll Free"},
    {"id": "s8", "text": "Emergency Services"},
    {"id": "s9", "text": "Apply Now"},
    {"id": "s10", "text": "Universal healthcare accessibility remains the cornerstone of modern social welfare."},
    {"id": "s11", "text": "Home"}, # Duplicate to test deduplication
    {"id": "s12", "text": "Government Services"}, # Duplicate
]

LANGUAGES = [
    ("hi", "Hindi"),
    ("te", "Telugu"),
    ("ta", "Tamil"),
    ("kn", "Kannada"),
    ("ml", "Malayalam"),
    ("en", "English"),
]

def benchmark():
    print("==================================================================")
    print("BHASHACORE EXTENSION TRANSLATION ACCELERATION BENCHMARK (6 LANGS)")
    print("==================================================================")

    results = {}

    for code, name in LANGUAGES:
        print(f"\n--- Testing {name} ({code}) ---")
        payload = {"target_lang": code, "segments": SAMPLE_BATCH}

        # 1. First translation run (Cache warmup + Dictionary + LLM)
        t0 = time.perf_counter()
        r1 = requests.post(f"{BASE_URL}/api/translate", headers=HEADERS, json=payload, timeout=20)
        t1 = time.perf_counter()
        dur1_ms = (t1 - t0) * 1000

        assert r1.status_code == 200, f"Error {r1.status_code}: {r1.text}"
        data1 = r1.json()
        translations1 = {item["id"]: item["text"] for item in data1["translations"]}

        print(f"  First Run Duration : {dur1_ms:.2f} ms")
        print(f"  Translated Segments: {len(translations1)} / {len(SAMPLE_BATCH)}")
        print(f"  Sample Trans (Home): {translations1.get('s1')}")
        print(f"  Sample Trans (Govt): {translations1.get('s3')}")
        print(f"  Sample Trans (Para): {translations1.get('s10')[:60]}...")

        # 2. Second translation run (Cache hit: should be near-instant < 15ms)
        t2 = time.perf_counter()
        r2 = requests.post(f"{BASE_URL}/api/translate", headers=HEADERS, json=payload, timeout=5)
        t3 = time.perf_counter()
        dur2_ms = (t3 - t2) * 1000

        assert r2.status_code == 200
        data2 = r2.json()
        translations2 = {item["id"]: item["text"] for item in data2["translations"]}

        print(f"  Cached Run Duration: {dur2_ms:.2f} ms (Instant acceleration)")
        assert dur2_ms < 100, f"Cache lookup too slow: {dur2_ms} ms"

        results[code] = {
            "name": name,
            "first_ms": dur1_ms,
            "cached_ms": dur2_ms,
            "speedup": dur1_ms / max(0.01, dur2_ms),
            "sample_home": translations1.get("s1"),
            "sample_govt": translations1.get("s3")
        }

    print("\n==================================================================")
    print("BENCHMARK SUMMARY ACROSS ALL 6 LANGUAGES")
    print("==================================================================")
    print(f"{'Language':<12} | {'First Call':<12} | {'Cached Call':<12} | {'Speedup':<10} | {'Home':<15}")
    print("-" * 72)
    for code, data in results.items():
        print(f"{data['name']:<12} | {data['first_ms']:>8.1f} ms | {data['cached_ms']:>8.1f} ms | {data['speedup']:>8.1f}x | {data['sample_home']}")

    print("\nAll 6 languages successfully accelerated with proficency & efficiency!")

if __name__ == "__main__":
    benchmark()
