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


// Add "Читать" button next to download buttons in literature
(function () {
  function addReadButtons() {
    if (!location.search.includes('page=literature') && !location.search.includes('page=newcomer')) return;
    document.querySelectorAll('.lit-block .download-button').forEach(btn => {
      if (btn.dataset.readAdded) return;
      btn.dataset.readAdded = '1';
      const text = (btn.textContent || '').trim();
      const isAudio = /аудио/i.test(text);
      const label = isAudio ? 'Слушать' : 'Читать';

      const wrap = document.createElement('div');
      wrap.className = 'lit-actions';
      btn.parentNode.insertBefore(wrap, btn);
      wrap.appendChild(btn);

      const readBtn = document.createElement('button');
      readBtn.type = 'button';
      readBtn.className = 'read-button';
      readBtn.textContent = label;
      readBtn.addEventListener('click', async (e) => {
        e.preventDefault();
        e.stopPropagation();
        // For audio use the player src; for PDF trigger the same download flow but open instead
        if (isAudio) {
          const block = btn.closest('.lit-block');
          const audio = block?.querySelector('audio');
          if (audio) {
            audio.scrollIntoView({ behavior: 'smooth', block: 'center' });
            audio.play().catch(() => {});
            return;
          }
        }
        // For PDF: temporarily hijack the download to open in new tab
        const origCreate = document.createElement.bind(document);
        let opened = false;
        const origAnchorClick = HTMLAnchorElement.prototype.click;
        HTMLAnchorElement.prototype.click = function () {
          if (!opened && this.href && (this.href.startsWith('blob:') || this.href.includes('supabase'))) {
            opened = true;
            window.open(this.href, '_blank');
            HTMLAnchorElement.prototype.click = origAnchorClick;
            return;
          }
          return origAnchorClick.apply(this, arguments);
        };
        btn.click();
        setTimeout(() => { HTMLAnchorElement.prototype.click = origAnchorClick; }, 3000);
      });
      wrap.appendChild(readBtn);
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', addReadButtons);
  } else {
    addReadButtons();
  }
  new MutationObserver(addReadButtons).observe(document.body, { childList: true, subtree: true });
})();
