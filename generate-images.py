#!/usr/bin/env python3
"""
Generate Chinese ink-wash painting illustrations for The Legend of the White Snake.
Uses Cloudflare Workers AI (FLUX) with classical Chinese painting prompts.
"""
import os
import sys
import base64
import requests
from pathlib import Path

# Load Cloudflare credentials
env_path = Path.home() / ".pi" / "agent" / ".env"
if env_path.exists():
    with open(env_path) as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                key, val = line.split("=", 1)
                os.environ[key.strip()] = val.strip().strip('"')

ACCOUNT_ID = os.environ.get("CLOUDFLARE_ID", "")
API_KEY = os.environ.get("CLOUDFLARE_API_KEY", "")

if not ACCOUNT_ID or not API_KEY:
    print("❌ Cloudflare credentials not found in ~/.pi/agent/.env", file=sys.stderr)
    sys.exit(1)

API_URL = f"https://api.cloudflare.com/client/v4/accounts/{ACCOUNT_ID}/ai/run/@cf/black-forest-labs/flux-1-schnell"

# Chapter-specific ink-wash painting prompts
SCENES = {
    1: (
        "Classical Chinese ink wash painting (水墨画), Song Dynasty style, "
        "a white serpent coiled among misty pine trees on Mount Emei, "
        "moonlight filtering through clouds, ethereal atmosphere, "
        "soft grey and jade green washes, delicate brush strokes, "
        "ancient scroll aesthetic, traditional gongbi details"
    ),
    2: (
        "Classical Chinese ink wash painting (水墨画), "
        "a beautiful woman in flowing white robes holding an oil-paper umbrella on a stone bridge, "
        "rain over West Lake, weeping willows, distant pagodas in mist, "
        "soft indigo and grey washes, romantic atmosphere, "
        "traditional Song Dynasty landscape style"
    ),
    3: (
        "Classical Chinese ink wash painting (水墨画), "
        "a traditional Chinese wedding scene with red silk canopy, "
        "a bride in phoenix crown and groom in scholarly robes, "
        "ancient pharmacy interior with herbal cabinets, "
        "warm ink washes with touches of vermillion, "
        "intimate domestic atmosphere, ancient scroll style"
    ),
    4: (
        "Classical Chinese ink wash painting (水墨画), "
        "a traditional Dragon Boat Festival scene, a drinking vessel on a table, "
        "a woman transforming into a white serpent, shadowy and dramatic, "
        "a scholar collapsed on the floor in shock, "
        "dark ink washes with dramatic contrast, "
        "haunting and tragic atmosphere, traditional brushwork"
    ),
    5: (
        "Classical Chinese ink wash painting (水墨画), "
        "a woman in torn white robes climbing a misty sacred mountain, "
        "a glowing red lingzhi mushroom on a cliff, celestial cranes circling, "
        "immortal clouds and ancient pine trees, "
        "dynamic composition, jade and gold accents, "
        "heroic yet feminine, traditional Chinese landscape"
    ),
    6: (
        "Classical Chinese ink wash painting (水墨画), "
        "a stern Buddhist abbot in golden robes standing before a temple gate, "
        "a young scholar being led away, autumn leaves falling, "
        "river mist swirling around Jinshan Temple, "
        "somber and foreboding atmosphere, "
        "dark ink dominance with gold highlights"
    ),
    7: (
        "Classical Chinese ink wash painting (水墨画), "
        "towering waves crashing against an ancient temple on a river, "
        "a woman in white commanding the ocean waters, "
        "a golden monk's robe glowing against dark storm clouds, "
        "dramatic ink wash with splashes, dynamic diagonal composition, "
        "epic and tragic, traditional martial landscape style"
    ),
    8: (
        "Classical Chinese ink wash painting (水墨画), "
        "an ancient pagoda by West Lake at sunset, cracks of light emerging from its base, "
        "a young scholar kneeling before it, a woman in white stepping out from golden light, "
        "lotus flowers blooming in the foreground, "
        "warm gold and rose washes, transcendent atmosphere, "
        "hope and reunion, traditional scroll painting style"
    )
}

STYLE_PREFIX = (
    "Classical Chinese ink-wash painting (水墨画), Song Dynasty gongbi style, "
    "masterpiece quality, elegant brushstrokes, aged parchment texture, "
    "misty atmosphere, soft diffused light, "
)

def generate_image(prompt, output_path):
    """Generate an image using Cloudflare AI FLUX model."""
    payload = {
        "prompt": STYLE_PREFIX + prompt,
        "width": 1024,
        "height": 768,
        "num_steps": 4,
        "guidance": 7.5
    }

    try:
        print(f"  🎨 Requesting image from Cloudflare AI...")
        resp = requests.post(
            API_URL,
            headers={
                "Authorization": f"Bearer {API_KEY}",
                "Content-Type": "application/json"
            },
            json=payload,
            timeout=120
        )
        resp.raise_for_status()
        data = resp.json()

        if "result" in data and "image" in data["result"]:
            img_bytes = base64.b64decode(data["result"]["image"])
            with open(output_path, "wb") as f:
                f.write(img_bytes)
            print(f"  ✅ Saved {output_path} ({len(img_bytes) // 1024} KB)")
            return True
        else:
            print(f"  ❌ Unexpected response: {str(data)[:200]}", file=sys.stderr)
            return False

    except requests.exceptions.Timeout:
        print(f"  ⏰ Timeout after 120s — retrying once...")
        try:
            resp = requests.post(
                API_URL,
                headers={
                    "Authorization": f"Bearer {API_KEY}",
                    "Content-Type": "application/json"
                },
                json=payload,
                timeout=180
            )
            resp.raise_for_status()
            data = resp.json()
            if "result" in data and "image" in data["result"]:
                img_bytes = base64.b64decode(data["result"]["image"])
                with open(output_path, "wb") as f:
                    f.write(img_bytes)
                print(f"  ✅ Saved {output_path} ({len(img_bytes) // 1024} KB) on retry")
                return True
        except Exception as e2:
            print(f"  ❌ Retry failed: {e2}", file=sys.stderr)
            return False

    except Exception as e:
        print(f"  ❌ Error: {e}", file=sys.stderr)
        return False


def main():
    """Generate all illustrations."""
    # Use images/raw for initial generation, we'll copy to images/ later
    output_dir = Path("images/raw")
    output_dir.mkdir(parents=True, exist_ok=True)

    print("=" * 60)
    print("🎨 The Legend of the White Snake — Image Generation")
    print("=" * 60)
    print(f"📁 Output: {output_dir.absolute()}")
    print(f"🎯 Model: @cf/black-forest-labs/flux-1-schnell")
    print(f"🖌️  Style: Chinese ink-wash (水墨画)")
    print()

    success_count = 0
    total = len(SCENES)

    for chapter_num in sorted(SCENES.keys()):
        prompt = SCENES[chapter_num]
        output_path = output_dir / f"chapter-{chapter_num}.webp"

        if output_path.exists():
            size = output_path.stat().st_size // 1024
            print(f"⏭️  Chapter {chapter_num} — already exists ({size} KB)")
            success_count += 1
            continue

        print(f"\n📖 Chapter {chapter_num}/8: Generating...")
        if generate_image(prompt, output_path):
            success_count += 1
        else:
            print(f"  ❌ Failed for chapter {chapter_num}")

    print(f"\n{'=' * 60}")
    print(f"✅ Done: {success_count}/{total} images generated")
    print(f"{'=' * 60}")
    return success_count == total


if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)
