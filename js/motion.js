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
    new IntersectionObserver(([e]) => { t.on = e.isIntersecting; if (t.on) start(); }, { rootMargin: '100px' }).observe(box);
    return t;
  });
  addEventListener('resize', () => tapes.forEach((t) => t.measure()));

  /* Веер: экраны собраны в колоду, при прокрутке раскрываются в ленту, а в ленте лежат по дуге */
  const ease = (v) => 1 - Math.pow(1 - v, 3);
  let lastY = scrollY;
  let push = 0;
  function fan(t) {
    const W = innerWidth;
    const H = innerHeight;
    const top = t.box.getBoundingClientRect().top;
    const open = ease(Math.min(1, Math.max(0, (H * 0.92 - top) / (H * 0.62))));
    const off = 1 - open;
    const reach = Math.max(W * 0.5, t.w * 1.6);
    t.cells.forEach((li, i) => {
      const from = (i * t.step + t.x + t.w / 2 - W / 2) / reach; // 0 в центре, ±1 у края
      if (Math.abs(from) > 2.6) { li.style.visibility = 'hidden'; return; }
      const c = Math.max(-1.25, Math.min(1.25, from));
      const x = -from * reach * off * (1 - 0.16 * Math.min(1, Math.abs(c)));
      const y = off * (t.h * 0.1 + c * c * t.h * 0.1);
      const z = -c * c * 90 * open - off * Math.abs(c) * 60;
      li.style.visibility = '';
      li.style.zIndex = 50 - Math.round(Math.abs(from) * 12);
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
    for (const t of tapes) {
      if (!t.on || !t.period) continue;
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
      fan(t);
    }
    if (any) requestAnimationFrame(tick);
    else running = false;
  }

  window.siteReady = true;
  window.motionReady = true;
  document.dispatchEvent(new Event('motion:on'));
  }
})();
