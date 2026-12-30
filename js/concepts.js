/* Экраны концептов: короткие зацикленные видео из assets/video. Играют, только пока экран виден */
(() => {
  'use strict';
  const where = {};        // на какой секунде остановился каждый концепт
  const near = new Set();  // экраны рядом с окном: у них есть видео
  let most = innerWidth < 700 ? 4 : 8; // сколько видео играет одновременно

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
  let frames = 0;
  let from = 0;
  let timer = 0;
  const count = (t) => {
    if (!near.size) { timer = 0; return; }
    if (!from) from = t;
    frames++;
    if (t - from > 1200) {
      const fps = (frames * 1000) / (t - from);
      if (t - from < 4000 && fps < 38) {
        if (most > 2) most = Math.max(2, Math.floor(most * 0.6));
        else document.documentElement.classList.add('is-weak'); // убираем размытие снизу
      }
      frames = 0; from = t;
      pick();
    }
    timer = requestAnimationFrame(count);
  };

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
    if (!timer) { from = 0; frames = 0; timer = requestAnimationFrame(count); }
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
    const io = new IntersectionObserver((list) => list.forEach((e) => (e.isIntersecting ? on : off)(e.target)), { rootMargin: '0px 60px' });
    document.querySelectorAll('.tape li[data-v]').forEach((li) => io.observe(li));
    document.addEventListener('visibilitychange', () => { from = 0; frames = 0; pick(); });
  };
  start();
  document.addEventListener('motion:on', () => setTimeout(start));
})();
