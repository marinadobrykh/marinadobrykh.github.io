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

/* Анимации. Без них сайт полностью работает: см. проверку .anim в index.html */
(() => {
  'use strict';
  const root = document.documentElement;
  const $ = (s, p = document) => p.querySelector(s);
  const $$ = (s, p = document) => [...p.querySelectorAll(s)];
  const moving = window.motionOn !== false;
  if (moving) root.classList.add('anim');

  /* ---------- Ползунок «До / После»: можно взять рукой или стрелками ---------- */
  $$('[data-compare]').forEach((tablet) => {
    const screen = $('.tablet__scr', tablet);
    const grip = $('.grip', tablet);
    let held = false;
    let back;
    const set = (share) => {
      const s = Math.min(0.96, Math.max(0.04, share));
      tablet.classList.add('is-manual');
      tablet.style.setProperty('--x', (s * 552 - 276).toFixed(1));
      grip.setAttribute('aria-valuenow', Math.round(s * 100));
    };
    const current = () => (parseFloat(getComputedStyle(tablet).getPropertyValue('--x')) + 276) / 552;
    const fromEvent = (e) => { const r = screen.getBoundingClientRect(); set((e.clientX - r.left) / r.width); };
    const release = () => {
      held = false;
      clearTimeout(back);
      back = setTimeout(() => { tablet.classList.remove('is-manual'); tablet.style.removeProperty('--x'); }, 6000);
    };
    screen.addEventListener('pointerdown', (e) => { if (e.button) return; held = true; clearTimeout(back); screen.setPointerCapture(e.pointerId); fromEvent(e); });
    screen.addEventListener('pointermove', (e) => { if (held) fromEvent(e); });
    screen.addEventListener('pointerup', release);
    screen.addEventListener('pointercancel', release);
    grip.addEventListener('keydown', (e) => {
      const step = { ArrowLeft: -0.05, ArrowRight: 0.05 }[e.key];
      if (!step) return;
      e.preventDefault();
      set(current() + step);
      release();
    });
  });

  if (!moving) {
    /* В системе анимации отключены: уважаем это, но даём включить их для сайта */
    window.siteReady = true;
    const ask = document.createElement('button');
    ask.type = 'button';
    ask.className = 'motion-on';
    ask.textContent = 'Включить анимацию';
    ask.addEventListener('click', () => {
      try { localStorage.setItem('motion', 'on'); } catch (e) { /* запомнить нельзя, просто включим */ }
      window.motionOn = true;
      ask.remove();
      run();
    });
    document.body.append(ask);
    return;
  }
  run();

  function run() {
  root.classList.add('anim');

  /* ---------- Сцены играют, только пока видны ---------- */
  const live = new IntersectionObserver((list) => list.forEach((e) => e.target.classList.toggle('is-live', e.isIntersecting)), { threshold: 0.15 });
  $$('[data-live]').forEach((el) => live.observe(el));

  /* ---------- Заголовки по буквам ---------- */
  const split = (el) => {
    const original = el.innerHTML;
    const label = el.innerText.replace(/\s+/g, ' ').trim();
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((word) => {
            if (!word) return;
            if (/^\s+$/.test(word)) { frag.append(' '); return; }
            [...word].forEach((c) => {
              const s = document.createElement('span');
              s.className = 'ch';
              s.style.setProperty('--i', i++);
              s.textContent = c;
              frag.append(s);
            });
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    };
    if (el.matches('.dash')) { // внутри flex-строки буквам нужна общая обёртка
      const wrap = document.createElement('span');
      wrap.append(...el.childNodes);
      el.append(wrap);
    }
    el.setAttribute('aria-label', label);
    walk(el);
    el.classList.add('is-split');
    // когда буквы встали на место, возвращаем обычный текст
    el.restore = () => setTimeout(() => { el.innerHTML = original; el.removeAttribute('aria-label'); }, i * 3 + 400);
  };
  const titles = $$('.profile__role, .work__title, .concepts .dash, .bio .dash, .tools h3, .role h3');
  titles.forEach((el) => { el.dataset.split = ''; split(el); });

  /* ---------- Сегментные цифры перебирают значения ---------- */
  const SEG = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgecd', 'abc', 'abcdefg', 'abcdfg'];
  const show = (svg, num) => {
    const rects = $$('rect', svg);
    [...num].forEach((d, i) => rects.slice(i * 7, i * 7 + 7).forEach((r) => r.classList.toggle('on', SEG[d].includes(r.dataset.s))));
  };
  const count = (svg, delay) => {
    const final = svg.dataset.num;
    const steps = 9;
    for (let n = 0; n <= steps; n++) {
      setTimeout(() => show(svg, n === steps ? final : final.replace(/\d/g, () => Math.floor(Math.random() * 10))), delay + n * 45);
    }
  };

  /* ---------- Что и как появляется ---------- */
  const mark = (sel, kind, step = 0, start = 0) => $$(sel).forEach((el, i) => {
    el.dataset.r = kind;
    if (step || start) el.style.setProperty('--d', start + i * step + 'ms');
  });
  mark('.nav', 'down');
  mark('.profile', 'up', 0, 0);
  mark('.skill', 'pop', 60, 300);
  mark('.work', 'up');
  mark('.themes li', 'soft', 12);
  mark('.bio, .how, .role, .tools', 'up');
  mark('.bio__text, .bio__dog, .tools > p', 'soft', 0, 0);
  mark('.step', 'soft', 20, 0);
  mark('.step__ok', 'pop', 20, 80);
  mark('.tools__apps li', 'pop', 35, 120);
  mark('.role__win', 'soft', 0, 40);
  mark('.contacts', 'soft', 0, 30);

  const seen = new IntersectionObserver((list) => list.forEach((e) => {
    if (!e.isIntersecting) return;
    const el = e.target;
    seen.unobserve(el);
    el.classList.add('is-in');
    if (el.restore) el.restore();
    if (el.matches('.seg')) count(el, 80);
    if (el.matches('.skill')) {
      el.addEventListener('transitionend', () => {
        if (el.classList.contains('is-float')) return;
        el.style.setProperty('--fd', -Math.random() * 2 + 's');
        el.removeAttribute('data-r');
        el.classList.add('is-float');
      });
    }
  }), { rootMargin: '0px 0px 6% 0px' });
  $$('[data-r], [data-split], .seg').forEach((el) => seen.observe(el));

  /* ---------- Перекат букв в меню ---------- */
  $$('.nav__link, .nav__cv, .nav__cta > span').forEach((el) => {
    const host = el.closest('a, button');
    const text = el.textContent;
    host.setAttribute('aria-label', text);
    const roll = document.createElement('span');
    roll.className = 'roll';
    [...text].forEach((c, i) => {
      const s = document.createElement('i');
      s.style.setProperty('--i', i);
      s.textContent = c;
      roll.append(s);
    });
    if (el === host) el.replaceChildren(roll);
    else { roll.classList.add(...el.classList); el.replaceWith(roll); }
  });

  /* ---------- Ленты концептов: едут сами, можно тянуть ---------- */
  const tapes = $$('[data-tape]').map((box) => {
    const list = $('ul', box);
    const items = [...list.children];
    const dir = Number(box.dataset.tape);
    // копии, чтобы лента не кончалась
    for (let n = 0; n < 2; n++) {
      items.forEach((li) => {
        const copy = li.cloneNode(true);
        copy.setAttribute('aria-hidden', 'true');
        $('img', copy).alt = '';
        list.append(copy);
      });
    }
    box.classList.add('is-run');
    const t = { box, list, dir, period: 0, x: 0, v: 0, goal: 1, rate: 1, drag: false, on: false };
    t.cells = [...list.children];
    t.measure = () => {
      const old = t.period;
      t.step = list.children[1].offsetLeft - list.children[0].offsetLeft;
      t.w = list.children[0].offsetWidth;
      t.h = box.offsetHeight;
      t.period = list.children[items.length].offsetLeft - list.children[0].offsetLeft;
      if (old) t.x *= t.period / old;
      else if (dir > 0) t.x = -t.period * 0.1;
    };
    t.measure();
    let px = 0;
    let pt = 0;
    box.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      t.drag = true; t.v = 0; px = e.clientX; pt = e.timeStamp;
      box.setPointerCapture(e.pointerId);
      box.classList.add('is-drag');
    });
    box.addEventListener('pointermove', (e) => {
      if (!t.drag) return;
      const dx = e.clientX - px;
      t.x += dx;
      t.v = t.v * 0.6 + (dx / Math.max(1, e.timeStamp - pt)) * 0.4;
      px = e.clientX; pt = e.timeStamp;
    });
    const end = () => { t.drag = false; t.v = Math.max(-1.2, Math.min(1.2, t.v)); box.classList.remove('is-drag'); };
    box.addEventListener('pointerup', end);
    box.addEventListener('pointercancel', end);
    box.addEventListener('dragstart', (e) => e.preventDefault());
    box.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') t.goal = 0.2; });
    box.addEventListener('pointerleave', () => { t.goal = 1; });
    box.addEventListener('focus', () => { if (box.matches(':focus-visible')) t.goal = 0; });
    box.addEventListener('blur', () => { t.goal = 1; });
    box.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: 1, ArrowRight: -1 }[e.key];
      if (d) { e.preventDefault(); t.v = d * 1.1; }
    });
    new IntersectionObserver(([e]) => { t.on = e.isIntersecting; box.classList.toggle('is-on', t.on); if (t.on) start(); }, { rootMargin: '100px' }).observe(box);
    return t;
  });
  addEventListener('resize', () => tapes.forEach((t) => t.measure()));

  /* Веер: экраны собраны в колоду, при прокрутке раскрываются в ленту, а в ленте лежат по дуге */
  const ease = (v) => 1 - Math.pow(1 - v, 3);
  let lastY = scrollY;
  let push = 0;
  function fan(t, top) {
    const W = innerWidth;
    const H = innerHeight;
    const open = ease(Math.min(1, Math.max(0, (H * 0.92 - top) / (H * 0.62))));
    const off = 1 - open;
    const reach = Math.max(W * 0.5, t.w * 1.6);
    t.cells.forEach((li, i) => {
      const from = (i * t.step + t.x + t.w / 2 - W / 2) / reach; // 0 в центре, ±1 у края
      // за краем экрана не рисуем
      const hide = Math.abs(from) > 2.6 || Math.abs(from * reach) * (1 - off) > W / 2 + t.w * 1.3;
      if (hide !== li.gone) { li.gone = hide; li.style.visibility = hide ? 'hidden' : ''; }
      if (hide) return;
      const c = Math.max(-1.25, Math.min(1.25, from));
      const x = -from * reach * off * (1 - 0.16 * Math.min(1, Math.abs(c)));
      const y = off * (t.h * 0.1 + c * c * t.h * 0.1);
      const z = -c * c * 90 * open - off * Math.abs(c) * 60;
      const level = 50 - Math.round(Math.abs(from) * 12);
      if (level !== li.level) li.style.zIndex = li.level = level;
      li.style.transform = `perspective(1300px) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateY(${(-c * 20 * open).toFixed(2)}deg) rotateZ(${(c * 26 * off).toFixed(2)}deg)`;
    });
  }

  let running = false;
  let last = 0;
  function start() { if (!running) { running = true; last = 0; requestAnimationFrame(tick); } }
  function tick(now) {
    const dt = last ? Math.min(50, now - last) : 16;
    last = now;
    let any = false;
    // быстрая прокрутка подталкивает ленты
    push += (Math.abs(scrollY - lastY) - push) * 0.18;
    lastY = scrollY;
    const tops = tapes.map((t) => (t.on ? t.box.getBoundingClientRect().top : 0)); // сначала читаем, потом пишем
    tapes.forEach((t, n) => {
      if (!t.on || !t.period) return;
      any = true;
      t.rate += (t.goal - t.rate) * Math.min(1, dt / 350);
      if (!t.drag) {
        // круг за 66 секунд, как в Figma
        t.x += t.dir * (t.period / 66000) * dt * t.rate + t.dir * push * 0.22 + t.v * dt;
        t.v *= Math.pow(0.995, dt);
        if (Math.abs(t.v) < 0.005) t.v = 0;
      }
      t.x = ((t.x % t.period) - t.period) % t.period;
      t.list.style.transform = `translate3d(${t.x.toFixed(2)}px, 0, 0)`;
      fan(t, tops[n]);
    });
    if (any) requestAnimationFrame(tick);
    else running = false;
  }

  window.siteReady = true;
  window.motionReady = true;
  document.dispatchEvent(new Event('motion:on'));
  }
})();

/* Клубок с ниткой и глаза. Веер концептов живёт в motion.js, вместе с лентами */
(() => {
  'use strict';
  const $ = (s, p = document) => p.querySelector(s);
  const $$ = (s, p = document) => [...p.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  let begun = false;

  /* ================= Глаза на карточках под NDA ================= */
  function eyes() {
    const all = $$('.work--1, .work--2, .work--3').map((card, n) => {
      const art = $('.work__art', card);
      const box = document.createElement('div');
      box.className = 'work__art';
      art.replaceWith(box);
      art.style.cssText = 'display:block;width:100%;height:auto';
      art.classList.remove('work__art');
      const eye = document.createElement('div');
      eye.className = 'eye is-shut';
      eye.setAttribute('aria-hidden', 'true');
      eye.innerHTML = `<svg viewBox="0 0 120 120" fill="none" stroke="#101012" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round">
        <defs><clipPath id="lid${n}"><path d="M29 62Q60 28 91 62Q60 92 29 62Z"/></clipPath></defs>
        <g class="eye__open"><path d="M38 41l-5-7M60 34v-9M82 41l5-7"/><g clip-path="url(#lid${n})"><g class="eye__ball"><circle cx="60" cy="61" r="14.5" fill="#31ac55" stroke="none"/><circle cx="60" cy="61" r="7.5" fill="#101012" stroke="none"/><circle cx="65" cy="56" r="3" fill="#fff" stroke="none"/></g></g><path d="M29 62Q60 28 91 62Q60 92 29 62Z"/></g>
        <g class="eye__shut"><path d="M38.3 54Q60 77 81.700 54M45.500 62l-3.500 7M60 66.500v8.500M74.500 62l3.500 7"/></g></svg>`;
      box.append(art, eye);
      return { card, eye, ball: $('.eye__ball', eye), open: false };
    });
    const look = (o, x, y) => { o.ball.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; };
    const set = (o, open) => {
      if (o.open === open) return;
      o.open = open;
      o.eye.classList.toggle('is-shut', !open);
      if (!open) setTimeout(() => { if (!o.open) look(o, 0, 0); }, 250);
    };

    all.forEach((o) => {
      // мышь: навели на карточку — глаз открылся и следит, увели — закрылся
      o.card.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') set(o, true); });
      o.card.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') set(o, false); });
      o.card.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        set(o, true);
        const r = o.eye.getBoundingClientRect();
        const dx = e.clientX - r.left - r.width / 2;
        const dy = e.clientY - r.top - r.height / 2;
        const d = Math.hypot(dx, dy) || 1;
        const k = Math.min(1, d / 200);
        look(o, (dx / d) * 15 * k, (dy / d) * 8 * k);
      });
      // изредка моргает, пока открыт
      const blink = () => {
        if (o.open) {
          o.eye.classList.add('is-shut');
          setTimeout(() => { if (o.open) o.eye.classList.remove('is-shut'); }, 190);
        }
        setTimeout(blink, 2600 + Math.random() * 2600);
      };
      setTimeout(blink, 3000);
    });

    // телефон: наведения нет, поэтому глаз открыт, пока он в средней части экрана
    if (matchMedia('(hover: none)').matches) {
      const io = new IntersectionObserver((l) => l.forEach((e) => set(all.find((o) => o.eye === e.target), e.isIntersecting)), { rootMargin: '-28% 0px -28% 0px' });
      all.forEach((o) => io.observe(o.eye));
      setInterval(() => all.forEach((o) => { if (o.open) look(o, (Math.random() - 0.5) * 28, (Math.random() - 0.5) * 12); }), 1300);
    }
  }

  /* ================= Клубок и нитка ================= */
  function yarn() {
    const page = $('.page');
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.classList.add('thread');
    svg.setAttribute('aria-hidden', 'true');
    const probe = document.createElementNS(NS, 'path');
    const ball = document.createElement('div');
    ball.className = 'yarn';
    ball.innerHTML = '<img src="assets/img/yarn.webp" width="200" height="200" alt="">';
    const dogImg = $('.bio__dog');
    const dog = document.createElement('div');
    dog.className = 'bio__dog dogbox';
    dogImg.replaceWith(dog);
    ['data-r', 'style'].forEach((a) => { if (dogImg.hasAttribute(a)) { dog.setAttribute(a, dogImg.getAttribute(a)); dogImg.removeAttribute(a); } });
    dogImg.className = 'dogpic';
    dogImg.style.cssText = 'display:block;width:100%;height:auto';
    dog.append(dogImg);
    if (dog.dataset.r) new IntersectionObserver((l, o) => l.forEach((e) => { if (e.isIntersecting) { dog.classList.add('is-in'); o.disconnect(); } })).observe(dog);
    page.append(svg, ball);
    document.documentElement.classList.add('has-thread');

    let pts = [];      // точки нитки: x, y, длина от начала
    let knots = [];    // [положение на странице, длина]
    let chunks = [];
    let size = 0;      // диаметр клубка
    let endSize = 0;
    let big = 0;       // размер картинки клубка: рисуется один раз, дальше только масштаб
    let total = 0;
    let shown = 0;
    let drawn = -1;
    let W = 3;

    // координаты без учёта сдвигов анимации появления
    const top = (el) => { let y = 0; for (let n = el; n && n !== page; n = n.offsetParent) y += n.offsetTop; return y; };
    const left = (el) => { let x = 0; for (let n = el; n && n !== page; n = n.offsetParent) x += n.offsetLeft; return x; };
    const rect = (el) => { const x = left(el), y = top(el); return { l: x, t: y, r: x + el.offsetWidth, b: y + el.offsetHeight }; };

    function build() {
      const works = $$('.work').map(rect);
      const con = rect($('.concepts'));
      const tapes = $$('.tape').map(rect);
      const bio = rect($('.bio'));
      const d = rect(dog);
      const dw = dog.offsetWidth;
      const full = page.offsetWidth;
      const prof = rect($('.profile'));
      const wide = prof.r < works[0].l;
      const gap = works[1].t - works[0].b;
      const mr = full - works[0].r;
      const gutter = wide ? works[0].l - prof.r : works[0].l;
      size = clamp(Math.min(gutter, mr) * 1.15, 18, 66);
      W = clamp(size / 9, 2.4, 6);
      endSize = dw * 0.1263;
      big = Math.max(size, endSize);
      ball.style.width = ball.style.height = big + 'px';
      const inL = Math.max(size * 0.42, wide ? works[0].l - gutter / 2 : gutter / 2);
      const inR = Math.min(full - size * 0.42, works[0].r + mr / 2);
      const edge = Math.max(size * 0.42, bio.l / 2);
      const home = { x: d.l + dw * 0.1048, y: d.t + dog.offsetHeight * 0.8203 };

      // повороты: [y перехода, x куда, высота промежутка]
      const turns = [];
      let side = 0;
      for (let i = 0; i < works.length - 1; i++) { side ^= 1; turns.push([works[i].b + (works[i + 1].t - works[i].b) / 2, side ? inR : inL, gap]); }
      const last = works[works.length - 1];
      turns.push([last.b + (con.t - last.b) * 0.5, edge, con.t - last.b]);
      turns.push([(tapes[0].b + tapes[1].t) / 2, full - edge, tapes[1].t - tapes[0].b]);
      // шпиц справа от текста (планшет): клубок падает к нему сверху, а не катится по буквам
      const drop = d.l - bio.l > 120;
      turns.push([(con.b + bio.t) / 2, drop ? home.x : edge, bio.t - con.b]);

      let x = inL;
      // нитка приходит из-за края экрана: на компьютере сверху, на телефоне и планшете слева между карточками
      const gy = (prof.b + works[0].t) / 2;
      const r0 = clamp(works[0].t - prof.b, 14, 46);
      let y = wide ? -20 : gy;
      let p = wide ? `M${x} ${y}` : `M${-size} ${gy}L${Math.min(0, x - r0)} ${gy}Q${x} ${gy} ${x} ${gy + r0}`;
      const marks = [];
      const measure = () => { probe.setAttribute('d', p); return probe.getTotalLength(); };
      for (const [ty, tx, g] of turns) {
        if (Math.abs(tx - x) < 60) continue;
        const dir = Math.sign(tx - x) || 1;
        const r = Math.min(Math.max(g * 0.5, 14), 46, Math.abs(tx - x) / 3);
        p += `L${x} ${ty - r}`;
        const s1 = measure();
        p += `Q${x} ${ty} ${x + dir * r} ${ty}`;
        const mid = (x + tx) / 2;
        const loop = Math.min(g * 0.42, 44);
        if (loop > 18) { // петля, как у нитки на картинке
          p += `C${mid - dir * loop} ${ty + loop * 0.5} ${mid + dir * loop * 1.7} ${ty + loop * 0.5} ${mid + dir * loop * 0.9} ${ty - loop * 0.55}`
            + `C${mid + dir * loop * 0.3} ${ty - loop * 1.25} ${mid - dir * loop * 0.9} ${ty - loop * 0.5} ${mid} ${ty + loop * 0.25}`
            + `C${mid + dir * loop * 0.9} ${ty + loop} ${tx - dir * r * 3} ${ty} ${tx - dir * r} ${ty}`;
        } else p += `L${tx - dir * r} ${ty}`;
        p += `Q${tx} ${ty} ${tx} ${ty + r}`;
        marks.push([ty, r, s1, measure()]);
        x = tx; y = ty;
      }
      p += drop ? `L${home.x} ${home.y}` : `L${x} ${home.y - 70}C${x} ${home.y - 10} ${home.x - 20} ${home.y - 20} ${home.x} ${home.y}`;
      total = measure();

      // точки и куски
      pts = [];
      const n = Math.ceil(total / 5);
      for (let i = 0; i <= n; i++) { const q = probe.getPointAtLength((total * i) / n); pts.push([q.x, q.y, (total * i) / n]); }
      svg.setAttribute('width', full);
      svg.setAttribute('height', page.offsetHeight);
      svg.replaceChildren();
      chunks = [];
      for (let i = 0; i < pts.length - 1; i += 50) {
        const part = pts.slice(i, i + 51);
        const c = { from: part[0][2], to: part[part.length - 1][2], part, full: part.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`), state: '', els: [] };
        for (const cls of ['y1', 'y2']) {
          const l = document.createElementNS(NS, 'polyline');
          l.classList.add(cls);
          l.setAttribute('stroke-width', cls === 'y1' ? W : W * 0.62);
          if (cls === 'y2') { l.setAttribute('stroke-dasharray', `${W * 0.95} ${W * 0.6}`); l.setAttribute('stroke-dashoffset', c.from % (W * 1.55)); }
          svg.append(l);
          c.els.push(l);
        }
        chunks.push(c);
      }

      // прокрутка -> длина. На переходах между карточками клубок едет вбок
      const vh = innerHeight;
      const reach = document.documentElement.scrollHeight - vh + vh * 0.62;
      const lean = Math.min(120, vh * 0.13);
      knots = [[works[0].t - vh * 0.1, 0]];
      marks.forEach(([ty, , s1, s2]) => { knots.push([ty - lean, s1], [ty + lean, s2]); });
      knots.push([Math.min(home.y, reach - 40), total]);
      for (let i = 1; i < knots.length; i++) knots[i][0] = Math.max(knots[i][0], knots[i - 1][0] + 1);
      drawn = -1;
      wake();
    }

    const target = () => {
      const y = scrollY + innerHeight * 0.62;
      if (y <= knots[0][0]) return 0;
      for (let i = 1; i < knots.length; i++) {
        if (y <= knots[i][0]) {
          const [a, sa] = knots[i - 1];
          const [b, sb] = knots[i];
          return sa + ((sb - sa) * (y - a)) / (b - a);
        }
      }
      return total;
    };

    function draw(s) {
      for (const c of chunks) {
        const state = s >= c.to ? 'full' : s <= c.from ? 'none' : 'part';
        if (state === c.state && state !== 'part') continue;
        c.state = state;
        let v = '';
        if (state === 'full') v = c.full.join(' ');
        else if (state === 'part') v = c.full.slice(0, Math.max(1, Math.ceil((s - c.from) / (total / (pts.length - 1))) + 1)).join(' ');
        c.els.forEach((l) => l.setAttribute('points', v));
      }
      const f = clamp((s / total) * (pts.length - 1), 0, pts.length - 1);
      const i = Math.floor(f);
      const a = pts[i];
      const b = pts[Math.min(i + 1, pts.length - 1)];
      const x = a[0] + (b[0] - a[0]) * (f - i);
      const y = a[1] + (b[1] - a[1]) * (f - i);
      const near = clamp((s - total + 160) / 160, 0, 1);
      const d = size + (endSize - size) * near;
      // к концу поворот становится нулевым, чтобы клубок лёг точно как на картинке
      const turn = ((s - total) / (size / 2)) * 57.3;
      ball.style.transform = `translate3d(${(x - big / 2).toFixed(1)}px, ${(y - big / 2).toFixed(1)}px, 0) scale(${(d / big).toFixed(4)}) rotate(${turn.toFixed(1)}deg)`;
      const home = s > total - 1.5;
      if (home !== dog.classList.contains('is-home')) dog.classList.toggle('is-home', home);
      ball.style.visibility = home ? 'hidden' : '';
    }

    let busy = false;
    let last = 0;
    function frame(now) {
      const dt = last ? Math.min(50, now - last) : 16;
      last = now;
      const goal = target();
      shown += (goal - shown) * (1 - Math.exp(-dt / 130));
      if (Math.abs(goal - shown) < 0.4) shown = goal;
      if (shown !== drawn) { draw(shown); drawn = shown; }
      if (shown !== goal) requestAnimationFrame(frame);
      else busy = false;
    }
    function wake() { if (!busy) { busy = true; last = 0; requestAnimationFrame(frame); } }

    addEventListener('scroll', wake, { passive: true });
    let queued = false;
    const again = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        build();
        shown = target();
        draw(shown);
        drawn = shown;
      });
    };
    new ResizeObserver(again).observe(page);
    addEventListener('resize', again);
    build();
  }

  function begin() {
    if (begun) return;
    begun = true;
    eyes();
    yarn();
  }
  document.addEventListener('motion:on', begin);
  if (window.motionReady) begin();
})();

/* Экраны концептов: короткие зацикленные видео из assets/video. Играют, только пока экран виден */
(() => {
  'use strict';
  const where = {};        // на какой секунде остановился каждый концепт
  const near = new Set();  // экраны рядом с окном: у них есть видео
  let most = innerWidth < 700 ? 2 : 4; // сколько видео играет одновременно

  // Играют экраны ближе к середине окна. Если устройство не успевает, их становится меньше, остальные замирают
  const pick = () => {
    const w = innerWidth;
    const h = innerHeight;
    const seen = [...near].filter((li) => li.live).map((li) => {
      const b = li.getBoundingClientRect();
      const share = Math.max(0, Math.min(b.right, w) - Math.max(b.left, 0)) * Math.max(0, Math.min(b.bottom, h) - Math.max(b.top, 0)) / (b.width * b.height);
      return { v: li.live, share, far: Math.hypot((b.left + b.width / 2 - w / 2) / w, (b.top + b.height / 2 - h / 2) / h) };
    }).sort((a, b) => a.far - b.far);
    let left = document.hidden ? 0 : most;
    seen.forEach((o) => {
      const go = left > 0 && o.share > 0.2;
      if (go) left--;
      if (go && o.v.paused) o.v.play().catch(() => { /* браузер не разрешил: остаётся картинка */ });
      if (!go && !o.v.paused) o.v.pause();
    });
  };
  /* Следим за плавностью, пока страницу листают или играют видео. Не успевает: сначала убираем размытие снизу, потом часть видео */
  let frames = 0;
  let from = 0;
  let timer = 0;
  let moved = 0;
  const count = (t) => {
    if (!near.size && t - moved > 600) { timer = 0; return; }
    if (!from) from = t;
    frames++;
    if (t - from > 800) {
      const fps = (frames * 1000) / (t - from);
      if (t - from < 3000 && fps < 45) {
        const root = document.documentElement.classList;
        if (!root.contains('is-weak')) root.add('is-weak');
        else if (most > 1) most--;
      }
      frames = 0; from = t;
      if (near.size) pick();
    }
    timer = requestAnimationFrame(count);
  };
  const watch = () => { if (!timer) { from = 0; frames = 0; timer = requestAnimationFrame(count); } };

  const on = (li) => {
    if (li.live) return;
    const id = li.dataset.v;
    const v = document.createElement('video');
    v.muted = true; v.loop = true; v.playsInline = true;
    v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    v.setAttribute('aria-hidden', 'true');
    v.tabIndex = -1;
    v.disablePictureInPicture = true;
    v.src = `assets/video/${id}.mp4`;
    v.addEventListener('loadedmetadata', () => { if (where[id]) v.currentTime = where[id] % v.duration; });
    v.addEventListener('playing', () => v.classList.add('is-on'), { once: true });
    li.live = v;
    li.append(v);
    near.add(li);
    pick();
    watch();
  };
  const off = (li) => {
    const v = li.live;
    if (!v) return;
    if (v.classList.contains('is-on')) where[li.dataset.v] = v.currentTime;
    li.live = null;
    near.delete(li);
    v.pause();
    v.removeAttribute('src');
    v.load();
    v.remove();
  };

  let started = false;
  const start = () => {
    if (started || !document.documentElement.classList.contains('anim')) return;
    if (navigator.connection && navigator.connection.saveData) return; // экономия трафика
    started = true;
    setTimeout(() => addEventListener('scroll', () => { moved = performance.now(); watch(); }, { passive: true }), 2500); // не во время загрузки
    const io = new IntersectionObserver((list) => list.forEach((e) => (e.isIntersecting ? on : off)(e.target)), { rootMargin: '0px 60px' });
    document.querySelectorAll('.tape li[data-v]').forEach((li) => io.observe(li));
    document.addEventListener('visibilitychange', () => { from = 0; frames = 0; pick(); });
  };
  start();
  document.addEventListener('motion:on', () => setTimeout(start));
})();
