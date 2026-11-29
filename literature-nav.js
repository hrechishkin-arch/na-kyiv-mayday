// Literature page sub-navigation: makes paper / PDF / audio blocks clearly visible
(function () {
  function init() {
    const page = document.querySelector('.lit-page');
    if (!page || page.dataset.navAdded) return;

    const blocks = Array.from(page.querySelectorAll('.lit-block'));
    if (blocks.length < 2) return;

    const labels = blocks.map((block, i) => {
      const h = block.querySelector('h2, .subhead');
      return (h && h.textContent.trim()) || ['Бумажные', 'PDF', 'Аудио'][i] || 'Раздел';
    });

    // Give blocks ids for scrolling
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
          // highlight active
          nav.querySelectorAll('.lit-subnav-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
        }
      });
      nav.appendChild(btn);
    });

    // Insert after the main heading / intro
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

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Also run after possible client-side navigation
  const observer = new MutationObserver(() => {
    if (document.querySelector('.lit-page') && !document.querySelector('.lit-page').dataset.navAdded) {
      init();
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
})();
