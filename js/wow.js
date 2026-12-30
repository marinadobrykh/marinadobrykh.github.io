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
      ball.style.width = ball.style.height = d + 'px';
      // к концу поворот становится нулевым, чтобы клубок лёг точно как на картинке
      const turn = ((s - total) / (size / 2)) * 57.3;
      ball.style.transform = `translate3d(${(x - d / 2).toFixed(1)}px, ${(y - d / 2).toFixed(1)}px, 0) rotate(${turn.toFixed(1)}deg)`;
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
