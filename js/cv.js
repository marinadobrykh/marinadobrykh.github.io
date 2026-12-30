/* Резюме: кнопка CV открывает окно. Без скрипта она просто открывает PDF. Прямая ссылка: адрес сайта + #cv */
(() => {
  'use strict';
  const win = document.getElementById('cv-window');
  const btn = document.querySelector('[data-cv]');
  if (!win || !btn || !win.showModal) return;
  const root = document.documentElement;
  let stepped = false; // добавили шаг в историю: «Назад» на телефоне закроет окно, а не сайт

  const open = (step) => {
    if (win.open) return;
    root.style.setProperty('--bar', innerWidth - root.clientWidth + 'px');
    root.classList.add('is-locked');
    win.showModal();
    win.scrollTop = 0;
    win.querySelector('#cv-title').focus({ preventScroll: true });
    if (step) { try { history.pushState({ cv: 1 }, '', '#cv'); stepped = true; } catch (e) { stepped = false; } }
  };
  win.addEventListener('close', () => {
    root.classList.remove('is-locked');
    if (stepped) { stepped = false; history.back(); } else if (location.hash === '#cv') { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* адрес менять нельзя, не страшно */ } }
    btn.focus({ preventScroll: true });
  });
  addEventListener('popstate', () => { if (win.open) { stepped = false; win.close(); } });
  btn.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); open(true); });
  win.addEventListener('click', (e) => { if (e.target === win || e.target.closest('[data-cv-close]')) win.close(); });
  if (location.hash === '#cv') open(false);
})();
