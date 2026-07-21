# 🐍 白蛇传 — The Legend of the White Snake

> *A bilingual web experience — one of China's most beloved folktales, retold for the modern age.*

[![Live Demo](https://img.shields.io/badge/Live-Demo-9B1B30?style=flat-square)](https://pimplesonnose.github.io/white-snake-legend/)
[![MIT License](https://img.shields.io/badge/License-MIT-C9A96E?style=flat-square)](LICENSE)

---

## 🌙 About

**The Legend of the White Snake** (*Bái Shé Zhuàn / 白蛇传*) is one of China's "Four Great Folktales" — a timeless epic of love, sacrifice, and transcendence spanning a thousand years.

This webapp tells the story across **8 beautifully illustrated chapters**, with:

- 🖌️ **Classical Chinese ink-wash (水墨画) illustrations** — generated via AI with traditional gongbi aesthetics
- 🔤 **Bilingual narration** — toggle between English and Chinese at any time
- 🗣️ **Pinyin annotations** — every Chinese character with pronunciation support
- 🎧 **Audio narration** — professional Edge TTS voices in both languages
- 🌊 **Immersive design** — mist animations, floating lotus petals, moon-phase progress, water ripple effects

---

## ✨ Features

| Feature | Details |
|---------|---------|
| **Language Toggle** | Switch between English and Chinese midsentence |
| **Pinyin Support** | `<ruby>` annotations above each Hanzi character |
| **English Audio** | Male voice (Guy), natural pace |
| **Chinese Audio** | Female voice (Xiaoxiao), slowed 8% for clarity |
| **Auto-play** | Seamless chapter-to-chapter narration |
| **Swipe Navigation** | Touch-friendly on mobile devices |
| **Keyboard Shortcuts** | `← →` navigate · `Space` play/pause · `A` auto-play |
| **Responsive Design** | Beautiful on any screen size |

---

## 📖 Story Chapters

| # | Chapter | 章节 | 
|---|---------|------|
| 1 | The Serpent's Awakening | 白蛇修炼 |
| 2 | Meeting on the Broken Bridge | 西湖相遇 |
| 3 | A Marriage Made in Heaven | 喜结良缘 |
| 4 | The Dragon Boat Festival | 端午惊变 |
| 5 | The Immortal Herb of Kunlun | 仙山盗草 |
| 6 | The Abbot's Trap | 法海设计 |
| 7 | Flooding Jinshan Temple | 水漫金山 |
| 8 | Love Beyond the Pagoda | 情比金坚 |

---

## 🛠️ Tech Stack

- **Frontend**: Vanilla HTML/CSS/JS — no frameworks, maximum performance
- **Design**: Custom ink-wash (水墨画) theme with CSS animations
- **Images**: Cloudflare Workers AI (FLUX-1-schnell) with traditional painting prompts
- **Audio**: Microsoft Edge TTS (`zh-CN-XiaoxiaoNeural` + `en-US-GuyNeural`)
- **Fonts**: Google Fonts — Noto Serif SC, Ma Shan Zheng, Playfair Display, Crimson Pro
- **Deployment**: GitHub Pages via GitHub Actions

---

## 🚀 Local Development

```bash
# Clone the repo
git clone https://github.com/pi-squared-ai/white-snake-legend.git
cd white-snake-legend

# Serve locally
python3 -m http.server 8000
# Or: npx serve .
```

### Regenerate Images

```bash
python3 generate-images.py
```

Requires Cloudflare API credentials in `~/.pi/agent/.env`:
```
CLOUDFLARE_ID=your_account_id
CLOUDFLARE_API_KEY=your_api_key
```

### Regenerate Audio

```bash
python3 generate-audio.py
```

Requires `edge-tts` Python package (included in most environments).

---

## 📄 License

This project is open source under the [MIT License](LICENSE).

---

## 🙏 Credits

This project was crafted with ❤️ by:

- **[Pi](https://pi.dev)** — AI agent orchestration and project architecture
- **[DeepSeek](https://deepseek.com)** — Story composition, illustration prompts, and creative direction

---

*Built as a showcase of what's possible when AI tools collaborate on creative projects.*
