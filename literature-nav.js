// Literature page accordion: paper / PDF / audio open one at a time
(function () {
  function init() {
    const page = document.querySelector('.lit-page');
    if (!page || page.dataset.accordionAdded) return;

    const blocks = Array.from(page.querySelectorAll('.lit-block'));
    if (blocks.length < 2) return;

    blocks.forEach((block, i) => {
      const heading = block.querySelector('h2.subhead, h2, .subhead');
      if (!heading) return;

      // Wrap content after heading
      const content = document.createElement('div');
      content.className = 'lit-accordion-content';
      let next = heading.nextSibling;
      while (next) {
        const current = next;
        next = next.nextSibling;
        content.appendChild(current);
      }
      block.appendChild(content);

      // Make heading a button
      heading.classList.add('lit-accordion-header');
      heading.setAttribute('role', 'button');
      heading.setAttribute('tabindex', '0');
      heading.setAttribute('aria-expanded', 'false');

      function toggle() {
        const isOpen = block.classList.contains('open');
        // Close all
        blocks.forEach(b => {
          b.classList.remove('open');
          const h = b.querySelector('.lit-accordion-header');
          if (h) h.setAttribute('aria-expanded', 'false');
        });
        // Open this one if it was closed
        if (!isOpen) {
          block.classList.add('open');
          heading.setAttribute('aria-expanded', 'true');
        }
      }

      heading.addEventListener('click', toggle);
      heading.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggle();
        }
      });

      // Start closed
      block.classList.remove('open');
    });

    // Open the first one by default so something is visible
    if (blocks[0]) {
      blocks[0].classList.add('open');
      const h = blocks[0].querySelector('.lit-accordion-header');
      if (h) h.setAttribute('aria-expanded', 'true');
    }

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
