#!/usr/bin/env python3
"""
Generate narration audio for The Legend of the White Snake using Edge TTS.
Chinese: zh-CN-XiaoxiaoNeural (female, slowed 8%)
English: en-US-GuyNeural (male, normal speed)
"""
import os
import sys
import json
import asyncio
from pathlib import Path

try:
    import edge_tts
except ImportError:
    print("Installing edge-tts...")
    os.system("pip install edge-tts")
    import edge_tts

# ===== CONFIGURATION =====
ENGLISH_VOICE = "en-US-GuyNeural"
MANDARIN_VOICE = "zh-CN-XiaoxiaoNeural"
ENGLISH_SPEED = "+0%"
MANDARIN_SPEED = "-8%"
# =========================

AUDIO_DIR_EN = Path("audio/en")
AUDIO_DIR_ZH = Path("audio/zh")

def load_story():
    """Load story data from JSON export."""
    # Read the JS file and extract the STORY object
    js_path = Path("js/story-data.js")
    if not js_path.exists():
        print(f"❌ {js_path} not found", file=sys.stderr)
        sys.exit(1)
    
    # We'll just read the chapters directly from the JS
    with open(js_path, "r", encoding="utf-8") as f:
        content = f.read()
    
    return content


async def generate_audio(text, voice, speed, output_path):
    """Generate audio file using Edge TTS."""
    try:
        communicate = edge_tts.Communicate(text, voice, rate=speed)
        await communicate.save(str(output_path))
        size_kb = output_path.stat().st_size // 1024
        print(f"  ✅ {output_path.name} ({size_kb} KB)")
        return True
    except Exception as e:
        print(f"  ❌ Error: {e}", file=sys.stderr)
        return False


async def generate_english(chapters):
    """Generate English narration (male voice, normal speed)."""
    print("\n🗣️  ENGLISH — Guy (male, +0%)")
    print("-" * 40)
    AUDIO_DIR_EN.mkdir(parents=True, exist_ok=True)
    
    success = 0
    for ch in chapters:
        filename = f"chapter-{ch['id']}.mp3"
        path = AUDIO_DIR_EN / filename
        
        if path.exists():
            print(f"  ⏭️  {filename} — already exists")
            success += 1
            continue
        
        text = f"{ch['title']['en']}. {ch['content']['en']}"
        print(f"  🎙️  Chapter {ch['id']}: \"{ch['title']['en']}\"")
        if await generate_audio(text, ENGLISH_VOICE, ENGLISH_SPEED, path):
            success += 1
    
    return success


async def generate_mandarin(chapters):
    """Generate Mandarin narration (female voice, slowed 8%)."""
    print("\n🗣️  MANDARIN — Xiaoxiao (female, -8%)")
    print("-" * 40)
    AUDIO_DIR_ZH.mkdir(parents=True, exist_ok=True)
    
    success = 0
    for ch in chapters:
        filename = f"chapter-{ch['id']}.mp3"
        path = AUDIO_DIR_ZH / filename
        
        if path.exists():
            print(f"  ⏭️  {filename} — already exists")
            success += 1
            continue
        
        text = f"{ch['title']['zh']}。{ch['content']['zh']}"
        print(f"  🎙️  第{ch['id']}章: {ch['title']['zh']}")
        if await generate_audio(text, MANDARIN_VOICE, MANDARIN_SPEED, path):
            success += 1
    
    return success


def get_chapters():
    """Extract chapters from story-data.js as a list of dicts."""
    import re
    
    js_path = Path("js/story-data.js")
    with open(js_path, "r", encoding="utf-8") as f:
        code = f.read()
    
    # We'll parse the JS to extract chapter data
    # Simple approach: find each chapter object
    chapters = []
    
    # Extract all chapter objects using pattern matching
    # Look for patterns like: id: 1, title: { en: "...", zh: "...", pinyin: "..." }
    chapter_pattern = re.compile(
        r'id:\s*(\d+).*?title:\s*\{.*?en:\s*"([^"]+)".*?zh:\s*"([^"]+)".*?pinyin:\s*"([^"]+)".*?\}.*?image:\s*"([^"]+)".*?content:\s*\{.*?en:\s*"([^"]+)".*?zh:\s*"([^"]+)".*?pinyin:\s*"([^"]+)"',
        re.DOTALL
    )
    
    matches = chapter_pattern.findall(code)
    
    if matches:
        for m in matches:
            chapters.append({
                "id": int(m[0]),
                "title": {"en": m[1], "zh": m[2], "pinyin": m[3]},
                "image": m[4],
                "content": {"en": m[5], "zh": m[6], "pinyin": m[7]}
            })
    
    return chapters


async def main():
    """Generate all audio files."""
    print("=" * 60)
    print("🎵 The Legend of the White Snake — Audio Generation")
    print("=" * 60)
    
    chapters = get_chapters()
    if not chapters:
        print("❌ Could not parse story data from js/story-data.js", file=sys.stderr)
        sys.exit(1)
    
    print(f"📖 Found {len(chapters)} chapters")
    print(f"🔊 Output: audio/en/, audio/zh/")
    print()
    
    # Generate both languages
    en_ok = await generate_english(chapters)
    zh_ok = await generate_mandarin(chapters)
    
    total = len(chapters) * 2
    generated = en_ok + zh_ok
    
    print(f"\n{'=' * 60}")
    print(f"🎉 Done: {generated}/{total} audio files generated")
    print(f"{'=' * 60}")
    
    return generated == total


if __name__ == "__main__":
    success = asyncio.run(main())
    sys.exit(0 if success else 1)
