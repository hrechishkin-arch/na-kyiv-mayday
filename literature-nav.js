// Literature page: accordion sections (no top nav)
(function () {
  function init() {
    // Only on literature page
    if (!location.search.includes('page=literature') && !(document.querySelector('h1') && /литератур/i.test(document.querySelector('h1').textContent))) return;

    const page = document.querySelector('.lit-page');
    if (!page || page.dataset.accordionAdded) return;

    const blocks = Array.from(page.querySelectorAll('.lit-block'));
    if (!blocks.length) return;

    blocks.forEach((block, i) => {
      const heading = block.querySelector('h2, .subhead');
      if (!heading || heading.dataset.toggleReady) return;

      heading.dataset.toggleReady = '1';
      heading.style.cursor = 'pointer';
      heading.style.userSelect = 'none';
      heading.style.display = 'flex';
      heading.style.alignItems = 'center';
      heading.style.justifyContent = 'space-between';

      const arrow = document.createElement('span');
      arrow.textContent = '▼';
      arrow.style.fontSize = '14px';
      arrow.style.transition = 'transform .2s';
      heading.appendChild(arrow);

      // Wrap content after heading
      const content = document.createElement('div');
      content.className = 'lit-block-content';
      content.style.overflow = 'hidden';
      content.style.transition = 'max-height .25s ease';
      let node = heading.nextSibling;
      while (node) {
        const next = node.nextSibling;
        content.appendChild(node);
        node = next;
      }
      block.appendChild(content);

      // Start all collapsed
      const open = false;
      content.style.maxHeight = open ? content.scrollHeight + 'px' : '0';
      arrow.style.transform = open ? 'rotate(0deg)' : 'rotate(-90deg)';
      if (!open) content.style.maxHeight = '0';

      heading.addEventListener('click', () => {
        const isOpen = content.style.maxHeight !== '0px' && content.style.maxHeight !== '0';
        if (isOpen) {
          content.style.maxHeight = '0';
          arrow.style.transform = 'rotate(-90deg)';
        } else {
          content.style.maxHeight = content.scrollHeight + 'px';
          arrow.style.transform = 'rotate(0deg)';
        }
      });
    });

    page.dataset.accordionAdded = '1';
  }

  function tryInit() {
    if (document.querySelector('.lit-page') && !document.querySelector('.lit-page').dataset.accordionAdded) {
      init();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', tryInit);
  } else {
    tryInit();
  }

  const observer = new MutationObserver(tryInit);
  observer.observe(document.body, { childList: true, subtree: true });
})();

// Make "Скачать аудио" buttons download the player source
(function () {
  function hookAudioDownloads() {
    document.querySelectorAll('.download-button').forEach(btn => {
      if (btn.dataset.audioHooked) return;
      const text = (btn.textContent || '').trim();
      if (!/скачать аудио/i.test(text)) return;
      const block = btn.closest('.lit-block');
      const audio = block?.querySelector('audio');
      if (!audio || !audio.src) return;
      btn.dataset.audioHooked = '1';
      btn.addEventListener('click', async (e) => {
        e.preventDefault();
        e.stopPropagation();
        const filename = (audio.src.split('/').pop() || 'audio.mp3').split('?')[0];
        try {
          const res = await fetch(audio.src);
          if (!res.ok) throw new Error('fetch failed');
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 60000);
        } catch (err) {
          // fallback
          const a = document.createElement('a');
          a.href = audio.src;
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          a.remove();
        }
      }, true);
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', hookAudioDownloads);
  } else {
    hookAudioDownloads();
  }
  new MutationObserver(hookAudioDownloads).observe(document.body, { childList: true, subtree: true });
})();


// Add "Читать" button next to download buttons
(function () {
  function addReadButtons() {
    const isNewcomer = location.search.includes('page=newcomer');
    const isLiterature = location.search.includes('page=literature');
    if (!isNewcomer && !isLiterature) return;

    document.querySelectorAll('.lit-block .download-button').forEach(btn => {
      if (btn.dataset.readAdded) return;
      const text = (btn.textContent || '').trim();
      if (/аудио/i.test(text)) {
        btn.dataset.readAdded = '1';
        return;
      }
      btn.dataset.readAdded = '1';

      // Create read button without moving the download button
      const readBtn = document.createElement('button');
      readBtn.type = 'button';
      readBtn.className = 'read-button';
      readBtn.textContent = 'Читать';
      readBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        // Trigger the download button and intercept the created link to open instead
        let opened = false;
        const orig = HTMLAnchorElement.prototype.click;
        HTMLAnchorElement.prototype.click = function () {
          if (!opened && this.href) {
            opened = true;
            if (/iPhone|iPad|Android/i.test(navigator.userAgent)) { this.target='_self'; HTMLAnchorElement.prototype.click = orig; return orig.apply(this, arguments); } window.open(this.href, '_blank');
            HTMLAnchorElement.prototype.click = orig;
            return;
          }
          return orig.apply(this, arguments);
        };
        btn.click();
        setTimeout(() => { HTMLAnchorElement.prototype.click = orig; }, 2500);
      });

      // Insert read button right after download button
      if (btn.nextSibling) {
        btn.parentNode.insertBefore(readBtn, btn.nextSibling);
      } else {
        btn.parentNode.appendChild(readBtn);
      }

      // Wrap both in a flex container if not already
      if (!btn.parentNode.classList.contains('lit-actions')) {
        const wrap = document.createElement('div');
        wrap.className = 'lit-actions';
        btn.parentNode.insertBefore(wrap, btn);
        wrap.appendChild(btn);
        wrap.appendChild(readBtn);
      }
    });
  }

  function init() {
    addReadButtons();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
  // Light observer — only run if new buttons appear
  let timer;
  new MutationObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(addReadButtons, 300);
  }).observe(document.body, { childList: true, subtree: true });
})();

// Audiobook player: save and restore position
(function () {
  const KEY = 'mayday-audio-progress';

  function getProgress() {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; }
  }
  function saveProgress(src, time) {
    const p = getProgress();
    p[src] = { time, saved: Date.now() };
    localStorage.setItem(KEY, JSON.stringify(p));
  }

  function enhance(audio) {
    if (audio.dataset.enhanced) return;
    audio.dataset.enhanced = '1';
    audio.controls = true;
    audio.preload = 'metadata';

    if ('mediaSession' in navigator) {
      const title = audio.closest('.lit-block')?.querySelector('h2, .subhead')?.textContent?.trim() || 'Аудиокнига';
      navigator.mediaSession.metadata = new MediaMetadata({
        title: title,
        artist: 'Mayday — Анонимные Наркоманы',
        artwork: [
          { src: './mayday-logo-black.png', sizes: '512x512', type: 'image/png' }
        ]
      });
    }

    const src = audio.currentSrc || audio.src;
    if (!src) return;

    audio.addEventListener('loadedmetadata', () => {
      const p = getProgress()[src];
      if (p && p.time > 5 && p.time < audio.duration - 10) {
        audio.currentTime = p.time;
      }
    });

    let lastSave = 0;
    audio.addEventListener('timeupdate', () => {
      const now = Date.now();
      if (now - lastSave > 3000) {
        saveProgress(src, audio.currentTime);
        lastSave = now;
      }
    });

    audio.addEventListener('pause', () => saveProgress(src, audio.currentTime));
    audio.addEventListener('ended', () => {
      const p = getProgress();
      delete p[src];
      localStorage.setItem(KEY, JSON.stringify(p));
    });
  }

  function scan() {
    document.querySelectorAll('.lit-block audio').forEach(enhance);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', scan);
  } else {
    scan();
  }
  new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });

  window.addEventListener('beforeunload', () => {
    document.querySelectorAll('.lit-block audio').forEach(a => {
      if (a.currentTime > 0) saveProgress(a.currentSrc || a.src, a.currentTime);
    });
  });
})();


// Full audiobook player
(function () {
  function makePlayer(audio) {
    if (audio.dataset.fullPlayer) return;
    audio.dataset.fullPlayer = '1';
    audio.controls = false;
    audio.style.cssText = 'position:absolute;width:1px;height:1px;opacity:0;pointer-events:none;';

    const wrap = document.createElement('div');
    wrap.className = 'full-player';
    wrap.innerHTML = `
      <button type="button" class="fp-play">▶</button>
      <input type="range" class="fp-seek" min="0" max="100" value="0" step="0.1">
      <span class="fp-time">0:00</span>
      <button type="button" class="fp-mute">🔊</button>
      <input type="range" class="fp-vol" min="0" max="1" value="1" step="0.05">
    `;
    audio.parentNode.insertBefore(wrap, audio.nextSibling);

    const playBtn = wrap.querySelector('.fp-play');
    const seek = wrap.querySelector('.fp-seek');
    const timeEl = wrap.querySelector('.fp-time');
    const muteBtn = wrap.querySelector('.fp-mute');
    const vol = wrap.querySelector('.fp-vol');

    function fmt(s) {
      if (!isFinite(s) || s < 0) return '0:00';
      const m = Math.floor(s / 60);
      const sec = Math.floor(s % 60);
      return m + ':' + String(sec).padStart(2, '0');
    }

    playBtn.onclick = () => {
      if (audio.paused) {
        audio.play().catch(err => console.warn('play failed', err));
      } else {
        audio.pause();
      }
    };
    audio.onplay = () => { playBtn.textContent = '⏸'; };
    audio.onpause = () => { playBtn.textContent = '▶'; };

    audio.ontimeupdate = () => {
      if (!audio.duration) return;
      seek.value = (audio.currentTime / audio.duration) * 100;
      timeEl.textContent = fmt(audio.currentTime) + ' / ' + fmt(audio.duration);
    };
    audio.onloadedmetadata = () => {
      timeEl.textContent = '0:00 / ' + fmt(audio.duration);
    };

    seek.oninput = () => {
      if (audio.duration) audio.currentTime = (seek.value / 100) * audio.duration;
    };

    vol.oninput = () => {
      audio.volume = vol.value;
      muteBtn.textContent = audio.volume === 0 ? '🔇' : '🔊';
    };
    muteBtn.onclick = () => {
      audio.muted = !audio.muted;
      muteBtn.textContent = audio.muted ? '🔇' : '🔊';
    };
  }

  function scan() {
    document.querySelectorAll('.lit-block audio').forEach(makePlayer);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scan);
  else scan();
  new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
})();

// Group audiobooks by book title
(function () {
  // Map of chapter title -> book name. Add more as books grow.
  const BOOK_OF = {
    'Кто такой зависимый': 'Базовый текст'
  };

  function groupAudios() {
    if (!location.search.includes('page=literature')) return;
    const block = Array.from(document.querySelectorAll('.lit-block')).find(b =>
      /Аудио/i.test(b.querySelector('.subhead')?.textContent || '')
    );
    if (!block || block.dataset.grouped) return;

    const content = block.querySelector('.lit-block-content') || block;
    const items = Array.from(content.querySelectorAll('.resource-link'));
    if (!items.length) return;

    // Group items by book
    const groups = {};
    items.forEach(item => {
      const title = item.querySelector('h2')?.textContent?.trim() || 'Без названия';
      const book = BOOK_OF[title] || title;
      if (!groups[book]) groups[book] = [];
      groups[book].push(item);
    });

    // Clear and rebuild
    const intro = content.querySelector('.page-intro');
    items.forEach(it => it.remove());

    Object.entries(groups).forEach(([book, chapters]) => {
      const group = document.createElement('div');
      group.className = 'audio-book-group';

      const header = document.createElement('button');
      header.type = 'button';
      header.className = 'audio-book-header';
      header.innerHTML = `<span>${book}</span><span class="abh-arrow">▶</span>`;

      const list = document.createElement('div');
      list.className = 'audio-book-chapters';
      list.style.display = 'none';
      chapters.forEach(ch => list.appendChild(ch));

      header.addEventListener('click', () => {
        const open = list.style.display !== 'none';
        list.style.display = open ? 'none' : 'block';
        header.querySelector('.abh-arrow').textContent = open ? '▶' : '▼';
        // Expand parent accordion so content is visible
        const parent = block.querySelector('.lit-block-content');
        if (parent) {
          parent.style.maxHeight = 'none';
          parent.style.overflow = 'visible';
        }
      });

      group.appendChild(header);
      group.appendChild(list);
      content.appendChild(group);
    });

    block.dataset.grouped = '1';
  }

  function tryGroup() {
    groupAudios();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tryGroup);
  else tryGroup();
  new MutationObserver(tryGroup).observe(document.body, { childList: true, subtree: true });
})();

// Newcomer mobile download fix
(function () {
  const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
  if (!isMobile) return;

  const KEYS = {
    'Базовый текст': 'ddf45d59-b895-4b8c-bce6-696811319609.pdf',
    'Ознакомительное руководство АН': 'ed936afb-f203-465a-9ff9-02c91c000508.pdf',
    'Буклет новичку': '54b4f570-5ccd-4752-a034-dd2175882d28.pdf',
    'Белый буклет АН': 'a643cf09-7197-425c-adf5-732ac895a205.pdf'
  };

  function hook() {
    if (!location.search.includes('page=newcomer')) return;
    document.querySelectorAll('.newcomer-card').forEach(card => {
      const title = card.querySelector('h2')?.textContent?.trim();
      const key = KEYS[title];
      if (!key) return;
      const dl = card.querySelector('.download-button');
      if (!dl || dl.dataset.mobFixed) return;
      dl.dataset.mobFixed = '1';

      dl.addEventListener('click', async (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
        const orig = dl.textContent;
        dl.textContent = '...';
        try {
          // Use the same supabase storage the page uses
          const supabaseUrl = 'https://uxrdbkdvlxvfpqhpwqnz.supabase.co';
          const anonKey = 'sb_publishable_REEIJ0K1LPvBwZ_tu-9w7Q_sBQENfmx';
          const res = await fetch(supabaseUrl + '/storage/v1/object/mayday-pdfs/' + key, {
            headers: {
              'apikey': anonKey,
              'Authorization': 'Bearer ' + anonKey
            }
          });
          if (!res.ok) throw new Error('status ' + res.status);
          const blob = await res.blob();
          const file = new File([blob], title + '.pdf', { type: 'application/pdf' });
          if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file], title: title });
          } else {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = title + '.pdf';
            a.target = '_blank';
            document.body.appendChild(a);
            a.click();
            setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 1000);
          }
        } catch (err) {
          // fallback: open public-style url
          window.open('https://uxrdbkdvlxvfpqhpwqnz.supabase.co/storage/v1/object/public/mayday-pdfs/' + key, '_blank');
        }
        dl.textContent = orig;
      }, true);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook);
  else hook();
  new MutationObserver(hook).observe(document.body, { childList: true, subtree: true });
})();
