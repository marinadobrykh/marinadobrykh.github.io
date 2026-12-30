(() => {
  'use strict';

  /* Меню: подсветка текущего раздела */
  const links = [...document.querySelectorAll('.nav__link')];
  const sections = [...document.querySelectorAll('[data-section]')];
  let queued = false;
  const spy = () => {
    queued = false;
    const line = innerHeight * 0.4;
    const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
    let current = sections[0];
    for (const s of sections) if (s.getBoundingClientRect().top <= line) current = s;
    if (atEnd) current = sections[sections.length - 1];
    for (const a of links) {
      const on = a.hash === '#' + current.id;
      a.classList.toggle('is-active', on);
      if (on) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    }
  };
  const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(spy); } };
  addEventListener('scroll', onScroll, { passive: true });
  let resizing;
  addEventListener('resize', () => {
    document.documentElement.classList.add('is-resizing');
    clearTimeout(resizing);
    resizing = setTimeout(() => document.documentElement.classList.remove('is-resizing'), 200);
    onScroll();
  });
  spy();

  /* Дымка снизу: у самого конца страницы уходит, чтобы последние блоки были чёткими */
  const mist = document.querySelector('.mist');
  if (mist) {
    let last = '';
    const fade = () => {
      const rest = document.documentElement.scrollHeight - innerHeight - scrollY;
      const out = Math.round((1 - Math.min(1, Math.max(0, rest / 220))) * 100) + '%';
      if (out !== last) mist.style.setProperty('--mist', last = out);
    };
    addEventListener('scroll', fade, { passive: true });
    addEventListener('resize', fade);
    fade();
  }
})();
