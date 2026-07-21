/**
 * 白蛇传 — The Legend of the White Snake
 * Application Logic — Fixed & Simplified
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
        currentAudioChapter: -1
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

    // ===== HELPERS =====
    function toChineseNum(n) {
        return ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'][n] || String(n);
    }

    /**
     * Build Chinese text with ruby pinyin annotations.
     * Matches Hanzi characters 1:1 with pinyin words from the full pinyin string.
     */
    function buildZhWithRuby(zhText, pinyinText) {
        const cleanPinyin = pinyinText.replace(/[。！？，、；：\s]+/g, ' ').trim();
        const pinyinWords = cleanPinyin.split(/\s+/);
        const chars = [...zhText];
        let pIdx = 0;
        let result = '';

        for (const ch of chars) {
            if (/[\u4e00-\u9fff]/.test(ch)) {
                const py = pIdx < pinyinWords.length ? pinyinWords[pIdx] : '';
                pIdx++;
                result += py ? `<ruby>${ch}<rt>${py}</rt></ruby>` : ch;
            } else {
                result += ch;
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

            // Build Chinese HTML with ruby annotations
            const zhWithRuby = buildZhWithRuby(ch.content.zh, ch.content.pinyin);
            const englishText = ch.content.en;

            chapter.innerHTML = `
                <div class="chapter-badge">
                    <span class="chapter-num">Chapter ${ch.id} · 第${toChineseNum(ch.id)}章</span>
                </div>

                <div class="illustration-frame">
                    <img src="images/${ch.image}"
                         alt="${ch.title.en} — ${ch.title.zh}"
                         loading="${idx === 0 ? 'eager' : 'lazy'}"
                         width="1024" height="768">
                    <div class="illustration-vignette"></div>
                </div>

                <div class="chapter-titles">
                    <h2 class="chapter-title-en">${ch.title.en}</h2>
                    <h2 class="chapter-title-zh">${ch.title.zh}</h2>
                    <p class="chapter-title-pinyin">${ch.title.pinyin}</p>
                </div>

                <div class="chapter-audio">
                    <button class="audio-play-btn" data-chapter="${ch.id}" aria-label="Play chapter ${ch.id}">
                        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
                    </button>
                    <div class="audio-progress" data-chapter="${ch.id}">
                        <div class="audio-progress-fill" data-chapter="${ch.id}"></div>
                    </div>
                    <span class="audio-time" data-chapter="${ch.id}">0:00</span>
                </div>

                <div class="chapter-divider">
                    <span class="divider-line"></span>
                    <span class="divider-icon">◈</span>
                    <span class="divider-line"></span>
                </div>

                <div class="chapter-content">
                    <div class="content-en">
                        <p>${englishText}</p>
                    </div>
                    <div class="content-zh">
                        <p class="zh-text">${zhWithRuby}</p>
                        <p class="pinyin-line">${ch.content.pinyin}</p>
                    </div>
                </div>
            `;

            storyEl.appendChild(chapter);
        });
    }

    // ===== NAVIGATION =====
    function goToChapter(idx) {
        if (idx < 0 || idx >= state.totalChapters) return;
        if (idx === state.currentChapter) return;

        state.currentChapter = idx;

        // Stop any playing audio
        if (state.isPlaying) {
            audioPlayer.pause();
            state.isPlaying = false;
            updateAllPlayButtons();
        }

        $$('.story-chapter').forEach((el, i) => {
            el.classList.toggle('active', i === idx);
            el.style.display = i === idx ? 'block' : 'none';
        });

        $$('.bridge-dot').forEach((dot, i) => {
            dot.classList.toggle('active', i === idx);
            dot.classList.toggle('visited', i < idx);
            dot.setAttribute('aria-selected', i === idx);
        });

        updateMoonPhase();
        prevBtn.disabled = idx === 0;
        nextBtn.disabled = idx === state.totalChapters - 1;

        // Reset all audio progress displays
        $$('.audio-progress-fill').forEach(el => el.style.width = '0%');
        $$('.audio-time').forEach(el => el.textContent = '0:00');

        storyEl.scrollIntoView({ behavior: 'smooth', block: 'start' });

        // Auto-play
        if (state.autoPlay) {
            setTimeout(() => playChapter(idx), 600);
        }
    }

    // ===== MOON PHASE =====
    function updateMoonPhase() {
        const progress = (state.currentChapter + 1) / state.totalChapters;
        const cx = 20, cy = 20, r = 18;

        if (progress <= 0.5) {
            const pct = progress * 2; // 0 to 1
            const angle = pct * Math.PI;
            const ex = cx + r * Math.cos(angle - Math.PI / 2);
            const ey = cy + r * Math.sin(angle - Math.PI / 2);
            moonPath.setAttribute('d',
                `M${cx} ${cy - r} A${r} ${r} 0 ${pct > 0.5 ? 1 : 0} 1 ${ex} ${ey} A${r} ${r} 0 0 0 ${cx} ${cy - r}`
            );
        } else {
            const pct = (progress - 0.5) * 2;
            const angle = pct * Math.PI;
            const ex = cx + r * Math.cos(Math.PI - angle);
            const ey = cy + r * Math.sin(Math.PI - angle);
            moonPath.setAttribute('d',
                `M${cx} ${cy - r} A${r} ${r} 0 ${pct > 0.5 ? 1 : 0} 0 ${ex} ${ey} A${r} ${r} 0 0 1 ${cx} ${cy - r}`
            );
        }
    }

    // ===== BRIDGE NAV =====
    function renderBridgeDots() {
        bridgeDots.innerHTML = '';
        STORY.chapters.forEach((ch, idx) => {
            const dot = document.createElement('button');
            dot.className = `bridge-dot ${idx === 0 ? 'active' : ''}`;
            dot.setAttribute('aria-label', `Chapter ${ch.id}: ${ch.title.en}`);
            dot.setAttribute('aria-selected', idx === 0);
            dot.addEventListener('click', () => goToChapter(idx));
            bridgeDots.appendChild(dot);
        });
    }

    // ===== AUDIO =====
    function getAudioSrc(chapterId) {
        const lang = state.lang;
        return `audio/${lang === 'zh' ? 'zh' : 'en'}/chapter-${chapterId}.mp3`;
    }

    function playChapter(idx) {
        const ch = STORY.chapters[idx];
        if (!ch) return;

        state.currentAudioChapter = idx;
        const src = getAudioSrc(ch.id);

        audioPlayer.src = src;
        audioPlayer.currentTime = 0;

        audioPlayer.play().then(() => {
            state.isPlaying = true;
            updateAllPlayButtons();
        }).catch(err => {
            console.warn('Audio play failed:', err);
            state.isPlaying = false;
        });
    }

    function togglePlay(idx) {
        const ch = STORY.chapters[idx];
        if (!ch) return;

        if (state.isPlaying && state.currentAudioChapter === idx) {
            audioPlayer.pause();
            state.isPlaying = false;
        } else if (state.currentAudioChapter === idx) {
            audioPlayer.play().then(() => {
                state.isPlaying = true;
            }).catch(() => { state.isPlaying = false; });
        } else {
            playChapter(idx);
        }
        updateAllPlayButtons();
    }

    function updateAllPlayButtons() {
        $$('.audio-play-btn').forEach(btn => {
            const cid = parseInt(btn.dataset.chapter);
            const isCurrent = cid === state.currentAudioChapter;
            const isOn = isCurrent && state.isPlaying;

            btn.classList.toggle('playing', isOn);
            btn.innerHTML = isOn
                ? `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>`
                : `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>`;
            btn.setAttribute('aria-label', isOn ? 'Pause' : 'Play');
        });

        // Reset progress for non-current chapters
        $$('.audio-progress-fill').forEach(el => {
            const cid = parseInt(el.dataset.chapter);
            if (cid !== state.currentAudioChapter || !state.isPlaying) {
                // Don't reset if we're just pausing
            }
        });
    }

    // ---- Audio event listeners ----
    audioPlayer.addEventListener('timeupdate', () => {
        if (state.currentAudioChapter < 0 || !audioPlayer.duration) return;
        const ch = STORY.chapters[state.currentAudioChapter];
        if (!ch) return;

        const pct = audioPlayer.currentTime / audioPlayer.duration;
        const fill = $(`.audio-progress-fill[data-chapter="${ch.id}"]`);
        if (fill) fill.style.width = `${Math.min(pct * 100, 100)}%`;

        const timeEl = $(`.audio-time[data-chapter="${ch.id}"]`);
        if (timeEl) {
            const m = Math.floor(audioPlayer.currentTime / 60);
            const s = Math.floor(audioPlayer.currentTime % 60);
            timeEl.textContent = `${m}:${s.toString().padStart(2, '0')}`;
        }
    });

    audioPlayer.addEventListener('ended', () => {
        const chIdx = state.currentAudioChapter;
        state.isPlaying = false;
        updateAllPlayButtons();

        // Reset progress
        const ch = STORY.chapters[chIdx];
        if (ch) {
            const fill = $(`.audio-progress-fill[data-chapter="${ch.id}"]`);
            if (fill) fill.style.width = '0%';
        }

        if (state.autoPlay && chIdx < state.totalChapters - 1) {
            setTimeout(() => goToChapter(chIdx + 1), 1200);
        }
    });

    audioPlayer.addEventListener('error', () => {
        state.isPlaying = false;
        updateAllPlayButtons();
    });

    // ---- Click on progress bar to seek ----
    document.addEventListener('click', (e) => {
        const bar = e.target.closest('.audio-progress');
        if (!bar) return;
        const cid = parseInt(bar.dataset.chapter);
        if (cid !== state.currentAudioChapter) return;
        if (!audioPlayer.duration) return;

        const rect = bar.getBoundingClientRect();
        const pct = (e.clientX - rect.left) / rect.width;
        audioPlayer.currentTime = pct * audioPlayer.duration;
    });

    // ---- Play button clicks ----
    document.addEventListener('click', (e) => {
        const btn = e.target.closest('.audio-play-btn');
        if (!btn) return;
        const cid = parseInt(btn.dataset.chapter);
        togglePlay(STORY.chapters.findIndex(c => c.id === cid));
    });

    // ===== NAV BUTTON CLICK HANDLERS =====
    prevBtn.addEventListener('click', () => {
        if (state.currentChapter > 0) goToChapter(state.currentChapter - 1);
    });

    nextBtn.addEventListener('click', () => {
        if (state.currentChapter < state.totalChapters - 1) goToChapter(state.currentChapter + 1);
    });

    // ===== LANGUAGE TOGGLE =====
    function setLang(lang) {
        state.lang = lang;
        document.documentElement.dataset.lang = lang;
        document.documentElement.lang = lang;

        langEn.classList.toggle('active', lang === 'en');
        langEn.setAttribute('aria-pressed', lang === 'en');
        langZh.classList.toggle('active', lang === 'zh');
        langZh.setAttribute('aria-pressed', lang === 'zh');

        // Switch audio if currently playing
        if (state.isPlaying && state.currentAudioChapter >= 0) {
            const ch = STORY.chapters[state.currentAudioChapter];
            if (ch) {
                const src = getAudioSrc(ch.id);
                const ct = audioPlayer.currentTime;
                audioPlayer.src = src;
                audioPlayer.currentTime = ct;
                audioPlayer.play().catch(() => {});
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

        if (state.autoPlay && !state.isPlaying) {
            playChapter(state.currentChapter);
        }
    }

    autoplayBtn.addEventListener('click', toggleAutoplay);

    // ===== WATER RIPPLE =====
    document.addEventListener('click', (e) => {
        if (e.target.closest('button') || e.target.closest('a') ||
            e.target.closest('.audio-progress') || e.target.closest('.ctrl-btn')) return;
        const ripple = document.createElement('div');
        ripple.className = 'ripple';
        ripple.style.left = `${e.clientX}px`;
        ripple.style.top = `${e.clientY}px`;
        document.body.appendChild(ripple);
        setTimeout(() => ripple.remove(), 1000);
    });

    // ===== LOTUS PETALS =====
    function createPetals() {
        const container = document.getElementById('petals');
        for (let i = 0; i < 8; i++) {
            const p = document.createElement('div');
            p.className = 'petal';
            const s = 10 + Math.random() * 12;
            p.style.width = `${s}px`;
            p.style.height = `${s * 1.4}px`;
            p.style.left = `${Math.random() * 100}%`;
            p.style.animationDuration = `${18 + Math.random() * 20}s`;
            p.style.animationDelay = `${Math.random() * 30}s`;
            p.style.background = ['var(--lotus-pink)', 'var(--lotus-light)', 'var(--gold)'][Math.floor(Math.random() * 3)];
            container.appendChild(p);
        }
    }

    // ===== KEYBOARD =====
    document.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
            e.preventDefault();
            if (state.currentChapter < state.totalChapters - 1) goToChapter(state.currentChapter + 1);
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
            e.preventDefault();
            if (state.currentChapter > 0) goToChapter(state.currentChapter - 1);
        } else if (e.key === ' ') {
            e.preventDefault();
            togglePlay(state.currentChapter);
        } else if (e.key === 'a' || e.key === 'A') {
            toggleAutoplay();
        }
    });

    // ===== SWIPE =====
    let touchStartX = 0;
    document.addEventListener('touchstart', (e) => {
        touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });
    document.addEventListener('touchend', (e) => {
        const diff = touchStartX - e.changedTouches[0].screenX;
        if (Math.abs(diff) > 80) {
            if (diff > 0 && state.currentChapter < state.totalChapters - 1) goToChapter(state.currentChapter + 1);
            else if (diff < 0 && state.currentChapter > 0) goToChapter(state.currentChapter - 1);
        }
    }, { passive: true });

    // ===== INIT =====
    function init() {
        renderChapters();
        renderBridgeDots();
        updateMoonPhase();
        createPetals();
        setLang('en');

        // Show first chapter
        $$('.story-chapter').forEach((el, i) => {
            el.style.display = i === 0 ? 'block' : 'none';
        });
        prevBtn.disabled = true;
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
