/* ADONIS – civilizacao.js: janela "Ver mais" com abas (páginas de civilização) */
(() => {
  'use strict';
  const modal = document.querySelector('.civ-modal');
  const openers = document.querySelectorAll('[data-civ-open]');
  if (!modal || !openers.length) return;

  const tabs = [...modal.querySelectorAll('[role="tab"]')];
  const panels = [...modal.querySelectorAll('.civ-tab')];
  const closeBtn = modal.querySelector('[data-civ-close]');
  let opener = null;

  const select = (i) => {
    tabs.forEach((t, k) => t.setAttribute('aria-selected', String(k === i)));
    panels.forEach((p, k) => { p.hidden = k !== i; });
  };
  const open = (from) => {
    opener = from;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    select(0);
    closeBtn.focus();
  };
  const close = () => {
    modal.hidden = true;
    document.body.style.overflow = '';
    if (opener) opener.focus();
  };

  openers.forEach((b) => b.addEventListener('click', () => open(b)));
  tabs.forEach((t, i) => t.addEventListener('click', () => select(i)));
  closeBtn.addEventListener('click', close);
  modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) close(); });
})();
