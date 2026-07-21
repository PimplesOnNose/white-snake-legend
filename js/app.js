/**
 * 白蛇传 — The Legend of the White Snake
 * Application Logic
 */
(function () {
    'use strict';

    // ===== STATE =====
    const state = {
        lang: 'en',
        currentChapter: 0,
        totalChapters: STORY.chapters.length,
        isPlaying: false,
        autoPlay: false,
        audioInitialized: false,
    };

    // ===== DOM REFS =====
    const $ = (sel, ctx = document) => ctx.querySelector(sel);
    const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

    const storyEl = $('#story');
    const bridgeDots = $('#bridgeDots');
    const audioPlayer = $('#audioPlayer');
    const prevBtn = $('#prevBtn');
    const nextBtn = $('#nextBtn');
    const moonPath = $('#moonPath');
    const langEn = $('#langEn');
    const langZh = $('#langZh');
    const autoplayBtn = $('#autoplayBtn');

    // ===== LANG DATA HELPERS =====
    function getLangData() {
        return state.lang;
    }

    function processChineseWithPinyin(text, pinyin) {
        // Build ruby annotations for Chinese text
        // Split text and pinyin by sentences
        const sentences = text.split(/([。！？，、；：])/);
        const pinyinSentences = pinyin.split(/([。！？，、；：])/);

        let result = '';
        let pIdx = 0;

        for (let i = 0; i < sentences.length; i++) {
            const sentence = sentences[i];
            if (!sentence) continue;

            // Punctuation
            if (/^[。！？，、；：]$/.test(sentence)) {
                result += sentence;
                if (pIdx < pinyinSentences.length && pinyinSentences[pIdx] === sentence) {
                    pIdx++;
                }
                continue;
            }

            const pinyinStr = pIdx < pinyinSentences.length ? pinyinSentences[pIdx] : '';
            pIdx++;

            // Split sentence into characters
            const chars = [...sentence];
            const pinyinWords = pinyinStr.trim().split(/\s+/);

            let charIdx = 0;
            let pinyinWordIdx = 0;

            while (charIdx < chars.length) {
                const ch = chars[charIdx];
                // Non-Chinese characters
                if (!/[\u4e00-\u9fff]/.test(ch)) {
                    result += ch;
                    charIdx++;
                    continue;
                }

                // Chinese character — find its pinyin
                let py = '';
                if (pinyinWordIdx < pinyinWords.length) {
                    py = pinyinWords[pinyinWordIdx];
                    pinyinWordIdx++;
                }

                // Handle multi-character words where pinyin is combined
                // Check if this char is part of a multi-char word
                let charCount = 1;
                while (charIdx + charCount < chars.length &&
                       /[\u4e00-\u9fff]/.test(chars[charIdx + charCount]) &&
                       pinyinWordIdx < pinyinWords.length) {
                    // Check if next chars seem part of same word by looking ahead
                    // For simplicity, we'll do character-by-character pinyin for known ones
                    break;
                }

                if (py) {
                    result += `<ruby>${ch}<rt>${py}</rt></ruby>`;
                } else {
                    result += ch;
                }
                charIdx++;
            }

            // Add remaining pinyin words
            if (pinyinWordIdx < pinyinWords.length) {
                // These are extra, append as pinyin line
            }
        }

        return result;
    }

    // ===== RENDER CHAPTERS =====
    function renderChapters() {
        storyEl.innerHTML = '';

        STORY.chapters.forEach((ch, idx) => {
            const chapter = document.createElement('article');
            chapter.className = `story-chapter ${idx === 0 ? 'active' : ''}`;
            chapter.dataset.chapter = ch.id;
            chapter.setAttribute('role', 'tabpanel');
            chapter.setAttribute('aria-label', `Chapter ${ch.id}: ${ch.title.en}`);

            // Process Chinese text with ruby annotations
            const zhHtml = ch.content.zh.split('\n').filter(Boolean).map(line => {
                // Split by sentences and process
                let processed = processChineseWithPinyin(line, '');
                return `<p class="zh-text">${processed}</p>`;
            }).join('');

            // Pinyin as separate line
            const pinyinPara = `<p class="pinyin-line">${ch.content.pinyin}</p>`;

            chapter.innerHTML = `
                <div class="chapter-badge">
                    <span class="chapter-num">Chapter ${ch.id} · 第${toChineseNum(ch.id)}章</span>
                </div>

                <!-- Illustration -->
                <div class="illustration-frame">
                    <img
                        src="images/${ch.image}"
                        alt="${ch.title.en} — ${ch.title.zh}"
                        loading="${idx === 0 ? 'eager' : 'lazy'}"
                        width="1024"
                        height="768"
                    >
                    <div class="illustration-vignette"></div>
                </div>

                <!-- Titles -->
                <div class="chapter-titles">
                    <h2 class="chapter-title-en">${ch.title.en}</h2>
                    <h2 class="chapter-title-zh">${ch.title.zh}</h2>
                    <p class="chapter-title-pinyin">${ch.title.pinyin}</p>
                </div>

                <!-- Audio control -->
                <div class="chapter-audio">
                    <button class="audio-play-btn" data-chapter="${ch.id}" aria-label="Play narration for chapter ${ch.id}">
                        <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M8 5v14l11-7z"/>
                        </svg>
                    </button>
                    <div class="audio-progress" data-chapter="${ch.id}">
                        <div class="audio-progress-fill" data-chapter="${ch.id}"></div>
                    </div>
                    <span class="audio-time" data-chapter="${ch.id}">0:00</span>
                </div>

                <!-- Divider -->
                <div class="chapter-divider">
                    <span class="divider-line"></span>
                    <span class="divider-icon">◈</span>
                    <span class="divider-line"></span>
                </div>

                <!-- Content -->
                <div class="chapter-content">
                    <div class="content-en">
                        <p>${ch.content.en}</p>
                    </div>
                    <div class="content-zh">
                        ${zhHtml}
                        ${pinyinPara}
                    </div>
                </div>
            `;

            storyEl.appendChild(chapter);
        });

        // Re-build the content for proper ruby
        rebuildRubyAnnotations();
    }

    function toChineseNum(n) {
        const map = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
        return map[n] || String(n);
    }

    function rebuildRubyAnnotations() {
        // Process each chapter's Chinese content for proper pinyin
        STORY.chapters.forEach((ch, idx) => {
            const chapterEl = storyEl.querySelector(`[data-chapter="${ch.id}"]`);
            if (!chapterEl) return;

            const zhParas = chapterEl.querySelectorAll('.zh-text');
            const zhSentences = splitIntoZhSentences(ch.content.zh);
            const pinyinParts = ch.content.pinyin.split(/([。！？，、；：])/).filter(Boolean);

            zhParas.forEach((para, pIdx) => {
                const sentence = zhSentences[pIdx] || '';
                const sentencePinyin = getSentencePinyin(sentence, ch.content.pinyin);
                if (sentence) {
                    const withRuby = sentenceToRuby(sentence, sentencePinyin);
                    para.innerHTML = withRuby;
                }
            });
        });
    }

    function splitIntoZhSentences(text) {
        // Split into sentences, keeping punctuation attached
        const result = [];
        let current = '';
        for (const ch of text) {
            current += ch;
            if (/[。！？]/.test(ch)) {
                result.push(current.trim());
                current = '';
            }
        }
        if (current.trim()) result.push(current.trim());
        return result;
    }

    function getSentencePinyin(sentence, fullPinyin) {
        // Find the pinyin corresponding to a sentence by matching
        // Simplified: return empty, we'll build it from the full pinyin
        return '';
    }

    function sentenceToRuby(sentence, pinyinHint) {
        // Simplified ruby annotation — char by char
        // For a production app, we'd use a proper pinyin library
        // Here we just return the sentence without ruby for now,
        // and show pinyin in a separate line instead
        let result = '';
        for (const ch of sentence) {
            if (/[\u4e00-\u9fff]/.test(ch)) {
                result += `<ruby>${ch}<rt></rt></ruby>`;
            } else {
                result += ch;
            }
        }
        return result;
    }

    // ===== BETTER RUBY IMPLEMENTATION =====
    // We'll use a simpler approach: character-level pinyin from the full pinyin string

    function buildZhWithRuby(zhText, pinyinText) {
        // Remove punctuation from pinyin for matching
        const cleanPinyin = pinyinText.replace(/[。！？，、；：]/g, '').trim();
        const pinyinWords = cleanPinyin.split(/\s+/);

        const chars = [...zhText];
        let pIdx = 0;
        let result = '';

        for (let i = 0; i < chars.length; i++) {
            const ch = chars[i];
            if (/[\u4e00-\u9fff]/.test(ch)) {
                const py = pIdx < pinyinWords.length ? pinyinWords[pIdx] : '';
                pIdx++;
                result += `<ruby>${ch}<rt>${py}</rt></ruby>`;
            } else {
                result += ch;
            }
        }

        return result;
    }

    function updateChapterContent() {
        STORY.chapters.forEach((ch) => {
            const chapterEl = storyEl.querySelector(`[data-chapter="${ch.id}"]`);
            if (!chapterEl) return;

            const zhContainer = chapterEl.querySelector('.content-zh');

            // Rebuild with proper ruby
            const sentences = splitZhSentences(ch.content.zh);
            const zhHtml = sentences.map(s => {
                const withRuby = buildZhWithRuby(s, ch.content.pinyin);
                return `<p class="zh-text">${withRuby}</p>`;
            }).join('');

            const pinyinPara = `<p class="pinyin-line">${ch.content.pinyin}</p>`;
            zhContainer.innerHTML = zhHtml + pinyinPara;
        });
    }

    function splitZhSentences(text) {
        const result = [];
        let current = '';
        for (const ch of text) {
            current += ch;
            if (/[。！？]/.test(ch)) {
                result.push(current);
                current = '';
            }
        }
        if (current.trim()) result.push(current);
        return result;
    }

    // ===== NAVIGATION =====
    function goToChapter(idx) {
        if (idx < 0 || idx >= state.totalChapters) return;

        state.currentChapter = idx;

        // Update chapters visibility
        $$('.story-chapter').forEach((el, i) => {
            el.classList.toggle('active', i === idx);
            el.style.display = i === idx ? 'block' : 'none';
        });

        // Update bridge dots
        $$('.bridge-dot').forEach((dot, i) => {
            dot.classList.toggle('active', i === idx);
            dot.classList.toggle('visited', i < idx);
        });

        // Update moon phase
        updateMoonPhase();

        // Update buttons
        prevBtn.disabled = idx === 0;
        nextBtn.disabled = idx === state.totalChapters - 1;

        // Scroll to top of story
        storyEl.scrollIntoView({ behavior: 'smooth', block: 'start' });

        // Auto-play if enabled
        if (state.autoPlay && state.audioInitialized) {
            playChapter(idx);
        } else if (state.autoPlay) {
            // Initialize first play
            playChapter(idx);
        }
    }

    // ===== MOON PHASE =====
    function updateMoonPhase() {
        const progress = (state.currentChapter + 1) / state.totalChapters;
        const angle = progress * 360;
        const rad = (angle - 90) * Math.PI / 180;
        const x = 20 + 18 * Math.cos(rad);
        const y = 20 + 18 * Math.sin(rad);

        // Draw crescent moon — arc from one point to another
        const largeArc = progress > 0.5 ? 1 : 0;
        const sweep = 1;

        if (progress <= 0.5) {
            // Waxing crescent: right side lit
            const startAngle = 90;
            const endAngle = 90 - progress * 360;
            const sr = (startAngle - 90) * Math.PI / 180;
            const er = (endAngle - 90) * Math.PI / 180;
            const sx = 20 + 18 * Math.cos(sr);
            const sy = 20 + 18 * Math.sin(sr);
            const ex = 20 + 18 * Math.cos(er);
            const ey = 20 + 18 * Math.sin(er);

            moonPath.setAttribute('d',
                `M${sx} ${sy} A18 18 0 ${progress > 0.25 ? 1 : 0} 1 ${ex} ${ey} ` +
                `A18 18 0 0 0 ${sx} ${sy}`
            );
        } else {
            // Waning crescent: left side lit
            const p2 = progress - 0.5;
            const startAngle = 90;
            const endAngle = 90 - p2 * 360;
            const sr2 = (startAngle - 90) * Math.PI / 180;
            const er2 = (endAngle - 90) * Math.PI / 180;
            const sx2 = 20 + 18 * Math.cos(sr2);
            const sy2 = 20 + 18 * Math.sin(sr2);
            const ex2 = 20 + 18 * Math.cos(er2);
            const ey2 = 20 + 18 * Math.sin(er2);

            moonPath.setAttribute('d',
                `M${sx2} ${sy2} A18 18 0 ${p2 > 0.25 ? 1 : 0} 0 ${ex2} ${ey2} ` +
                `A18 18 0 0 1 ${sx2} ${sy2}`
            );
        }
    }

    // ===== BRIDGE NAVIGATION =====
    function renderBridgeDots() {
        bridgeDots.innerHTML = '';
        STORY.chapters.forEach((ch, idx) => {
            const dot = document.createElement('button');
            dot.className = `bridge-dot ${idx === 0 ? 'active' : ''}`;
            dot.setAttribute('role', 'tab');
            dot.setAttribute('aria-label', `Go to chapter ${ch.id}: ${ch.title.en}`);
            dot.setAttribute('aria-selected', idx === 0);
            dot.dataset.index = idx;
            dot.addEventListener('click', () => goToChapter(idx));
            bridgeDots.appendChild(dot);
        });
    }

    // ===== AUDIO =====
    let currentAudioChapter = -1;

    function getAudioSrc(chapterId) {
        const lang = state.lang;
        return `audio/${lang === 'zh' ? 'zh' : 'en'}/chapter-${chapterId}.mp3`;
    }

    function playChapter(idx) {
        const ch = STORY.chapters[idx];
        if (!ch) return;

        state.audioInitialized = true;
        currentAudioChapter = idx;

        const src = getAudioSrc(ch.id);
        audioPlayer.src = src;
        audioPlayer.play().then(() => {
            state.isPlaying = true;
            updatePlayButtons(idx, true);
        }).catch(err => {
            console.warn('Audio play failed:', err);
            state.isPlaying = false;
        });
    }

    function togglePlay(idx) {
        const ch = STORY.chapters[idx];
        if (!ch) return;

        if (state.isPlaying && currentAudioChapter === idx) {
            audioPlayer.pause();
            state.isPlaying = false;
            updatePlayButtons(idx, false);
        } else if (currentAudioChapter === idx) {
            audioPlayer.play().then(() => {
                state.isPlaying = true;
                updatePlayButtons(idx, true);
            });
        } else {
            playChapter(idx);
        }
    }

    function updatePlayButtons(chapterId, playing) {
        $$('.audio-play-btn').forEach(btn => {
            const cid = parseInt(btn.dataset.chapter);
            const isCurrent = cid === chapterId;

            if (isCurrent) {
                btn.classList.toggle('playing', playing);
                btn.innerHTML = playing
                    ? `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>`
                    : `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>`;
                btn.setAttribute('aria-label', playing
                    ? `Pause narration for chapter ${cid}`
                    : `Play narration for chapter ${cid}`);
            } else if (playing === false || !playing) {
                btn.classList.remove('playing');
                btn.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>`;
            }
        });
    }

    // Audio player events
    audioPlayer.addEventListener('timeupdate', () => {
        if (currentAudioChapter < 0) return;
        const ch = STORY.chapters[currentAudioChapter];
        if (!ch) return;

        const progress = audioPlayer.currentTime / audioPlayer.duration;
        const fill = document.querySelector(`.audio-progress-fill[data-chapter="${ch.id}"]`);
        if (fill) fill.style.width = `${Math.min(progress * 100, 100)}%`;

        const timeEl = document.querySelector(`.audio-time[data-chapter="${ch.id}"]`);
        if (timeEl) {
            const m = Math.floor(audioPlayer.currentTime / 60);
            const s = Math.floor(audioPlayer.currentTime % 60);
            timeEl.textContent = `${m}:${s.toString().padStart(2, '0')}`;
        }
    });

    audioPlayer.addEventListener('ended', () => {
        state.isPlaying = false;
        const ch = STORY.chapters[currentAudioChapter];
        if (ch) {
            updatePlayButtons(currentAudioChapter, false);
            // Reset progress
            const fill = document.querySelector(`.audio-progress-fill[data-chapter="${ch.id}"]`);
            if (fill) fill.style.width = '0%';
        }

        if (state.autoPlay && currentAudioChapter < state.totalChapters - 1) {
            // Auto-advance to next chapter
            setTimeout(() => {
                goToChapter(currentAudioChapter + 1);
            }, 1500);
        }
    });

    audioPlayer.addEventListener('error', () => {
        console.warn('Audio error — file may not exist');
        state.isPlaying = false;
        if (currentAudioChapter >= 0) {
            updatePlayButtons(currentAudioChapter, false);
        }
    });

    // Click on progress bar to seek
    document.addEventListener('click', (e) => {
        const progressBar = e.target.closest('.audio-progress');
        if (!progressBar) return;
        const chId = parseInt(progressBar.dataset.chapter);
        if (chId !== STORY.chapters[currentAudioChapter]?.id) return;

        const rect = progressBar.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const pct = x / rect.width;
        if (audioPlayer.duration) {
            audioPlayer.currentTime = pct * audioPlayer.duration;
        }
    });

    // ===== LANGUAGE TOGGLE =====
    function setLang(lang) {
        state.lang = lang;
        document.documentElement.dataset.lang = lang;

        langEn.classList.toggle('active', lang === 'en');
        langEn.setAttribute('aria-pressed', lang === 'en');
        langZh.classList.toggle('active', lang === 'zh');
        langZh.setAttribute('aria-pressed', lang === 'zh');

        // Update HTML lang attribute for accessibility
        document.documentElement.lang = lang;

        // Update audio source if currently playing
        if (state.isPlaying && currentAudioChapter >= 0) {
            const ch = STORY.chapters[currentAudioChapter];
            if (ch) {
                const newSrc = getAudioSrc(ch.id);
                const wasPlaying = !audioPlayer.paused;
                const currentTime = audioPlayer.currentTime;

                audioPlayer.src = newSrc;
                audioPlayer.currentTime = currentTime;
                if (wasPlaying) {
                    audioPlayer.play().catch(() => {});
                }
            }
        }
    }

    langEn.addEventListener('click', () => setLang('en'));
    langZh.addEventListener('click', () => setLang('zh'));

    // ===== AUTO-PLAY =====
    function toggleAutoplay() {
        state.autoPlay = !state.autoPlay;
        autoplayBtn.classList.toggle('active', state.autoPlay);
        autoplayBtn.setAttribute('aria-label',
            state.autoPlay ? 'Disable auto-play' : 'Enable auto-play');
    }

    autoplayBtn.addEventListener('click', toggleAutoplay);

    // ===== WATER RIPPLE EFFECT =====
    function createRipple(e) {
        const ripple = document.createElement('div');
        ripple.className = 'ripple';
        ripple.style.left = `${e.clientX}px`;
        ripple.style.top = `${e.clientY}px`;
        document.body.appendChild(ripple);

        setTimeout(() => {
            ripple.remove();
        }, 1000);
    }

    document.addEventListener('click', (e) => {
        // Only create ripple on non-interactive elements
        const target = e.target;
        if (target.closest('button') || target.closest('a') ||
            target.closest('.audio-progress') || target.closest('.ctrl-btn')) {
            return;
        }
        createRipple(e);
    });

    // ===== LOTUS PETALS =====
    function createPetals() {
        const container = document.getElementById('petals');
        const count = 8;

        for (let i = 0; i < count; i++) {
            const petal = document.createElement('div');
            petal.className = 'petal';
            const size = 10 + Math.random() * 12;
            petal.style.width = `${size}px`;
            petal.style.height = `${size * 1.4}px`;
            petal.style.left = `${Math.random() * 100}%`;
            petal.style.animationDuration = `${18 + Math.random() * 20}s`;
            petal.style.animationDelay = `${Math.random() * 30}s`;
            petal.style.opacity = '0.2';
            petal.style.background = ['var(--lotus-pink)', 'var(--lotus-light)', 'var(--gold)'][
                Math.floor(Math.random() * 3)
            ];
            container.appendChild(petal);
        }
    }

    // ===== KEYBOARD NAVIGATION =====
    document.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
            e.preventDefault();
            if (state.currentChapter < state.totalChapters - 1) {
                goToChapter(state.currentChapter + 1);
            }
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
            e.preventDefault();
            if (state.currentChapter > 0) {
                goToChapter(state.currentChapter - 1);
            }
        } else if (e.key === ' ') {
            e.preventDefault();
            togglePlay(state.currentChapter);
        } else if (e.key === 'a' || e.key === 'A') {
            toggleAutoplay();
        }
    });

    // ===== SWIPE SUPPORT =====
    let touchStartX = 0;
    let touchEndX = 0;

    document.addEventListener('touchstart', (e) => {
        touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });

    document.addEventListener('touchend', (e) => {
        touchEndX = e.changedTouches[0].screenX;
        handleSwipe();
    }, { passive: true });

    function handleSwipe() {
        const threshold = 80;
        const diff = touchStartX - touchEndX;

        if (Math.abs(diff) > threshold) {
            if (diff > 0 && state.currentChapter < state.totalChapters - 1) {
                goToChapter(state.currentChapter + 1);
            } else if (diff < 0 && state.currentChapter > 0) {
                goToChapter(state.currentChapter - 1);
            }
        }
    }

    // ===== INIT =====
    function init() {
        renderChapters();
        renderBridgeDots();
        updateMoonPhase();
        createPetals();

        // Set initial language
        setLang('en');

        // Initial chapter
        goToChapter(0);

        // Keyboard shortcut hint
        console.log('🎋 Keyboard shortcuts: ← → navigate · Space toggle audio · A toggle auto-play');
    }

    // Start when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
