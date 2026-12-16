// Literature page sub-navigation: paper / PDF / audio
(function () {
  function init() {
    // Skip on Новичку page
    if (location.search.includes('page=newcomer') || (document.querySelector('h1') && document.querySelector('h1').textContent.trim() === 'Новичку')) return;
    const page = document.querySelector('.lit-page');
    if (!page || page.dataset.navAdded) return;

    const blocks = Array.from(page.querySelectorAll('.lit-block'));
    if (blocks.length < 2) return;

    const labels = blocks.map((block, i) => {
      const h = block.querySelector('h2, .subhead');
      return (h && h.textContent.trim()) || ['Бумажные', 'PDF', 'Аудио'][i] || 'Раздел';
    });

    blocks.forEach((block, i) => {
      if (!block.id) block.id = 'lit-block-' + i;
    });

    const nav = document.createElement('nav');
    nav.className = 'lit-subnav';
    nav.setAttribute('aria-label', 'Разделы литературы');

    labels.forEach((label, i) => {
      const btn = document.createElement('a');
      btn.href = '#' + blocks[i].id;
      btn.className = 'lit-subnav-btn';
      btn.textContent = label;
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const target = document.getElementById(blocks[i].id);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          nav.querySelectorAll('.lit-subnav-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
        }
      });
      nav.appendChild(btn);
    });

    const intro = page.querySelector('.page-intro');
    const h1 = page.querySelector('h1');
    const insertAfter = intro || h1;
    if (insertAfter) {
      insertAfter.parentNode.insertBefore(nav, insertAfter.nextSibling);
    } else {
      page.insertBefore(nav, page.firstChild);
    }

    page.dataset.navAdded = '1';
  }

  function tryInit() {
    if (document.querySelector('.lit-page') && !document.querySelector('.lit-page').dataset.navAdded) {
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
