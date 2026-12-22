// Literature page: accordion sections (no top nav)
(function () {
  function init() {
    if (!location.search.includes('page=literature') && !(document.querySelector('h1') && /\u043b\u0438\u0442\u0435\u0440\u0430\u0442\u0443\u0440/i.test(document.querySelector('h1').textContent))) return;

    const page = document.querySelector('.lit-page');
    if (!page || page.dataset.accordionAdded) return;

    const blocks = Array.from(page.querySelectorAll('.lit-block'));
    if (!blocks.length) return;

    blocks.forEach((block) => {
      const heading = block.querySelector('h2, .subhead');
      if (!heading || heading.dataset.toggleReady) return;

      heading.dataset.toggleReady = '1';
      heading.style.cursor = 'pointer';
      heading.style.userSelect = 'none';
      heading.style.display = 'flex';
      heading.style.alignItems = 'center';
      heading.style.justifyContent = 'space-between';

      const arrow = document.createElement('span');
      arrow.textContent = '\u25bc';
      arrow.style.fontSize = '14px';
      arrow.style.transition = 'transform .2s';
      heading.appendChild(arrow);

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

      content.style.maxHeight = '0';
      arrow.style.transform = 'rotate(-90deg)';

      heading.addEventListener('click', () => {
        const isOpen = content.style.maxHeight !== '0px' && content.style.maxHeight !== '0';
        if (isOpen) {
          content.style.maxHeight = '0';
          content.style.overflow = 'hidden';
          arrow.style.transform = 'rotate(-90deg)';
          content.querySelectorAll('audio').forEach(a => { try { a.pause(); } catch (e) {} });
        } else {
          content.style.maxHeight = 'none';
          content.style.overflow = 'visible';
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

// Make "\u0421\u043a\u0430\u0447\u0430\u0442\u044c \u0430\u0443\u0434\u0438\u043e" buttons download the player source
(function () {
  function hookAudioDownloads() {
    document.querySelectorAll('.download-button').forEach(btn => {
      if (btn.dataset.audioHooked) return;
      const text = (btn.textContent || '').trim();
      if (!/\u0441\u043a\u0430\u0447\u0430\u0442\u044c \u0430\u0443\u0434\u0438\u043e/i.test(text)) return;
      const block = btn.closest('.resource-link') || btn.closest('.lit-block');
      const audio = block?.querySelector('audio');
      if (!audio) return;
      const src = audio.dataset.deferredSrc || audio.src;
      if (!src) return;
      btn.dataset.audioHooked = '1';
      btn.addEventListener('click', async (e) => {
        e.preventDefault();
        e.stopPropagation();
        const filename = (src.split('/').pop() || 'audio.mp3').split('?')[0];
        try {
          const res = await fetch(src);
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
          const a = document.createElement('a');
          a.href = src;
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

// Add "\u0427\u0438\u0442\u0430\u0442\u044c" button next to download buttons
(function () {
  function addReadButtons() {
    const isNewcomer = location.search.includes('page=newcomer');
    const isLiterature = location.search.includes('page=literature');
    if (!isNewcomer && !isLiterature) return;

    document.querySelectorAll('.lit-block .download-button').forEach(btn => {
      if (btn.dataset.readAdded) return;
      const text = (btn.textContent || '').trim();
      if (/\u0430\u0443\u0434\u0438\u043e/i.test(text)) {
        btn.dataset.readAdded = '1';
        return;
      }
      btn.dataset.readAdded = '1';

      const readBtn = document.createElement('button');
      readBtn.type = 'button';
      readBtn.className = 'read-button';
      readBtn.textContent = '\u0427\u0438\u0442\u0430\u0442\u044c';
      readBtn.addEventListener('click', async (e) => {
        e.preventDefault();
        e.stopPropagation();
        const row = btn.closest('.resource-link') || btn.closest('.lit-item') || btn.parentElement?.parentElement;
        const title = (row?.querySelector('h2, h3, .lit-title')?.textContent || '').trim();
        readBtn.disabled = true;
        const prev = readBtn.textContent;
        readBtn.textContent = '\u041e\u0442\u043a\u0440\u044b\u0442\u0438\u0435\u2026';
        try {
          const SUPA = 'https://uxrdbkdvlxvfpqhpwqnz.supabase.co';
          const KEY = 'sb_publishable_REEIJ0K1LPvBwZ_tu-9w7Q_sBQENfmx';
          const headers = { apikey: KEY, Authorization: 'Bearer ' + KEY };
          const res = await fetch(SUPA + '/rest/v1/mayday_materials?select=object_key,title&title=eq.' + encodeURIComponent(title), { headers });
          let rows = await res.json();
          if (!Array.isArray(rows) || !rows.length) {
            const all = await fetch(SUPA + '/rest/v1/mayday_materials?select=object_key,title', { headers });
            const list = await all.json();
            rows = (Array.isArray(list) ? list : []).filter(r => (r.title || '').trim() === title);
          }
          const item = rows[0];
          if (!item || !item.object_key) throw new Error('not found');
          const file = await fetch(SUPA + '/storage/v1/object/mayday-pdfs/' + item.object_key, { headers });
          if (!file.ok) throw new Error('file');
          const blob = await file.blob();
          const url = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
          window.open(url, '_blank');
        } catch (err) {
          alert('\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u043e\u0442\u043a\u0440\u044b\u0442\u044c \u043a\u043d\u0438\u0433\u0443');
        } finally {
          readBtn.disabled = false;
          readBtn.textContent = prev;
        }
      });

      if (btn.nextSibling) {
        btn.parentNode.insertBefore(readBtn, btn.nextSibling);
      } else {
        btn.parentNode.appendChild(readBtn);
      }

      if (!btn.parentNode.classList.contains('lit-actions')) {
        const wrap = document.createElement('div');
        wrap.className = 'lit-actions';
        btn.parentNode.insertBefore(wrap, btn);
        wrap.appendChild(btn);
        wrap.appendChild(readBtn);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', addReadButtons);
  } else {
    addReadButtons();
  }
  let timer;
  new MutationObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(addReadButtons, 300);
  }).observe(document.body, { childList: true, subtree: true });
})();

// Defer audio src until play is clicked — never load all chapters at once
(function () {
  function deferAudio(audio) {
    if (audio.dataset.deferred) return;
    const src = audio.getAttribute('src') || audio.src;
    if (!src || src === location.href) return;
    audio.dataset.deferred = '1';
    audio.dataset.deferredSrc = src;
    audio.removeAttribute('src');
    audio.src = '';
    audio.preload = 'none';
    try { audio.load(); } catch (e) {}
  }

  function restoreAudio(audio) {
    if (!audio.dataset.deferredSrc) return;
    if (audio.getAttribute('src')) return;
    audio.setAttribute('src', audio.dataset.deferredSrc);
    audio.preload = 'metadata';
  }

  function deferAll() {
    document.querySelectorAll('.audio-book-chapters audio, .lit-block audio').forEach(deferAudio);
  }

  function setMediaSession(audio) {
    if (!('mediaSession' in navigator)) return;
    const title = audio.closest('.resource-link')?.querySelector('h2')?.textContent?.trim()
      || audio.closest('.lit-block')?.querySelector('h2, .subhead')?.textContent?.trim()
      || '\u0410\u0443\u0434\u0438\u043e\u043a\u043d\u0438\u0433\u0430';
    navigator.mediaSession.metadata = new MediaMetadata({
      title: title,
      artist: 'Mayday \u2014 \u0410\u043d\u043e\u043d\u0438\u043c\u043d\u044b\u0435 \u041d\u0430\u0440\u043a\u043e\u043c\u0430\u043d\u044b',
      artwork: [
        { src: './mayday-lock-artwork.png?v=white1', sizes: '512x512', type: 'image/png' }
      ]
    });
  }

  function makePlayer(audio) {
    if (audio.dataset.fullPlayer) return;
    audio.dataset.fullPlayer = '1';
    audio.controls = false;
    audio.style.cssText = 'position:absolute;width:1px;height:1px;opacity:0;pointer-events:none;';

    const wrap = document.createElement('div');
    wrap.className = 'full-player';
    wrap.innerHTML = `
      <button type="button" class="fp-play">\u25b6</button>
      <input type="range" class="fp-seek" min="0" max="100" value="0" step="0.1">
      <span class="fp-time">0:00</span>
    `;
    audio.parentNode.insertBefore(wrap, audio.nextSibling);

    const playBtn = wrap.querySelector('.fp-play');
    const seek = wrap.querySelector('.fp-seek');
    const timeEl = wrap.querySelector('.fp-time');

    function fmt(s) {
      if (!isFinite(s) || s < 0) return '0:00';
      const m = Math.floor(s / 60);
      const sec = Math.floor(s % 60);
      return m + ':' + String(sec).padStart(2, '0');
    }

    playBtn.onclick = () => {
      restoreAudio(audio);
      setMediaSession(audio);
      if (audio.paused) {
        audio.play().catch(() => {});
      } else {
        audio.pause();
      }
    };
    audio.onplay = () => { playBtn.textContent = '\u23f8'; setMediaSession(audio); };
    audio.onpause = () => { playBtn.textContent = '\u25b6'; };

    audio.ontimeupdate = () => {
      if (!audio.duration) return;
      seek.value = (audio.currentTime / audio.duration) * 100;
      timeEl.textContent = fmt(audio.currentTime) + ' / ' + fmt(audio.duration);
    };
    const key = 'mayday-audio-' + (audio.dataset.audioId || audio.dataset.deferredSrc || '');
    audio.onloadedmetadata = () => {
      timeEl.textContent = '0:00 / ' + fmt(audio.duration);
      const saved = Number(localStorage.getItem(key) || 0);
      if (saved > 1 && audio.duration && saved < audio.duration - 1) audio.currentTime = saved;
    };
    const remember = () => {
      if (audio.currentTime > 0) localStorage.setItem(key, String(Math.floor(audio.currentTime)));
    };
    audio.addEventListener('timeupdate', remember);
    audio.addEventListener('pause', remember);
    audio.addEventListener('ended', () => localStorage.removeItem(key));

    seek.oninput = () => {
      restoreAudio(audio);
      if (audio.duration) audio.currentTime = (seek.value / 100) * audio.duration;
    };
  }

  function openBook(header) {
    const list = header.nextElementSibling;
    if (!list || !list.classList.contains('audio-book-chapters')) return;
    const isOpen = list.style.display !== 'none';
    list.style.display = isOpen ? 'none' : 'block';
    const arrow = header.querySelector('.abh-arrow');
    if (arrow) arrow.textContent = isOpen ? '\u25b6' : '\u25bc';
    if (isOpen) {
      list.querySelectorAll('audio').forEach(a => { try { a.pause(); } catch (e) {} });
    } else {
      list.querySelectorAll('audio').forEach(makePlayer);
    }
  }

  function hookBookHeaders() {
    document.querySelectorAll('.audio-book-header').forEach(header => {
      if (header.dataset.hooked) return;
      header.dataset.hooked = '1';
      header.addEventListener('click', (e) => {
        e.stopPropagation();
        openBook(header);
      });
    });
  }

  function init() {
    deferAll();
    hookBookHeaders();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  let timer;
  new MutationObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      deferAll();
      hookBookHeaders();
    }, 100);
  }).observe(document.body, { childList: true, subtree: true });
})();
