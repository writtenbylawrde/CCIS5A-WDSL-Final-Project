/* ==========================================================================
   script.js: page behaviour (navigation, FAQ, works, viewer, cursor tag)
   The physics lives in shapes.js.
   ========================================================================== */
(function () {
  'use strict';

  const S = window.Studio, root = document.documentElement;
  const $ = (q, el = document) => el.querySelector(q);
  const $$ = (q, el = document) => [...el.querySelectorAll(q)];
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const { clamp } = S;

  S.start();
  document.addEventListener('dragstart', e => { if (e.target.closest && e.target.closest('.work, .badge')) e.preventDefault(); });

  /* ---------- opening: the title drops in letter by letter ---------- */

  if (!S.isStill() && scrollY < 200) {
    S.bouncers.forEach(b => {
      const kind = b.el.dataset.bouncy;
      if (kind === 'letter' || (kind === 'sticker' && b.el.matches('.warning'))) {
        b.y = -innerHeight * S.rand(.7, 1.3); b.r = S.rand(-1.2, 1.2);
      } else if (kind === 'folder') { b.y = innerHeight * S.rand(.4, .9); b.r = S.rand(-.5, .5); }
      else return;
      b.write();
    });
  }
  root.classList.add('ready');

  /* ---------- navigation ---------- */

  const header = $('.site-header'), menuBtn = $('.menu-btn'), nav = $('#site-nav'), list = $('ul', nav);
  const small = matchMedia('(max-width: 820px)');
  function setMenu(open, refocus) {
    menuBtn.setAttribute('aria-expanded', open);
    $('.menu-word').textContent = open ? 'Close' : 'Menu';
    header.classList.toggle('open', open);
    root.classList.toggle('menu-open', open);
    $$('main, footer, .motion-btn').forEach(el => { el.inert = open; });
    if (!open && refocus) menuBtn.focus();
  }
  menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && header.classList.contains('open')) setMenu(false, true); });
  small.addEventListener('change', () => setMenu(false));

  /* a blob that slides under whichever link you are pointing at */
  const blob = document.createElement('li');
  blob.className = 'nav-blob'; blob.setAttribute('aria-hidden', 'true'); list.append(blob);
  const slide = a => {
    if (!a || small.matches) return blob.classList.remove('on');
    const li = a.parentElement;
    blob.style.cssText = `--c:${li.style.getPropertyValue('--c')};width:${li.offsetWidth}px;transform:translateX(${li.offsetLeft}px)`;
    blob.classList.add('on');
  };
  const rest = () => slide($('[aria-current]', nav));
  $$('a', nav).forEach(a => { a.addEventListener('pointerenter', () => slide(a)); a.addEventListener('focus', () => slide(a)); });
  list.addEventListener('pointerleave', () => rest());
  nav.addEventListener('focusout', () => rest());
  addEventListener('resize', () => rest());

  if ($('#hero')) {
    const links = { hero: 'hero', about: 'about', services: 'services', faqs: 'faqs' };
    const spy = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      $$('a', nav).forEach(a => a.removeAttribute('aria-current'));
      const a = $(`a[href$="#${links[e.target.id]}"]`, nav);
      if (a) a.setAttribute('aria-current', 'location');
      if (!nav.matches(':hover')) rest();
    }), { rootMargin: '-45% 0px -54% 0px' });
    Object.keys(links).forEach(id => spy.observe(document.getElementById(id)));
  }
  if (document.fonts) document.fonts.ready.then(rest);

  const scrolled = () => root.classList.toggle('scrolled', scrollY > 90);
  addEventListener('scroll', scrolled, { passive: true }); scrolled();

  /* ---------- motion switch ---------- */

  const motionBtn = $('.motion-btn');
  const paintMotion = () => {
    const off = S.isStill();
    motionBtn.setAttribute('aria-pressed', off);
    $('span', motionBtn).textContent = off ? 'Play motion' : 'Pause motion';
    motionBtn.classList.toggle('off', off);
  };
  function setMotion(off, save) {
    S.setStill(off); paintMotion();
    if (save) try { localStorage.setItem('motion', off ? 'off' : 'on'); } catch (e) { /* private mode */ }
  }
  motionBtn.addEventListener('click', () => setMotion(!S.isStill(), true));
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', e => setMotion(e.matches));
  paintMotion();

  /* ---------- reveals ---------- */

  const seen = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
  }), { rootMargin: '0px 0px -12% 0px' });
  $$('.about-lead, .about h3, .tools li, .langs div, .promo-title, .banner, .faqs h2, .faq-item, .project h2, .logo-tile, .sheet').forEach(el => {
    el.classList.add('reveal');
    el.style.setProperty('--n', [...el.parentElement.children].indexOf(el) % 5);
    seen.observe(el);
  });

  /* ---------- small surprises ---------- */

  const vibe = $('.vibe');
  if (vibe) vibe.addEventListener('click', () => { S.vibe(); vibe.classList.add('on'); setTimeout(() => vibe.classList.remove('on'), 3600); });
  $$('.hero, .projects-hero').forEach(h => h.addEventListener('click', e => {
    if (!e.target.closest('a, button, .shape, [data-bouncy]')) S.pop(e.clientX, e.clientY, 6);
  }));
  const cta = $('.promo-cta');
  if (cta) cta.addEventListener('click', e => { const r = cta.getBoundingClientRect(); S.pop(r.left + r.width / 2, r.top + r.height / 2, 18, 1.6); });

  const flip = $('.flip-btn');
  if (flip) flip.addEventListener('click', () => {
    const on = flip.getAttribute('aria-pressed') !== 'true', card = $('.card');
    flip.setAttribute('aria-pressed', on); card.classList.toggle('flipped', on);
    $('.card-back').setAttribute('aria-hidden', !on); $('.card-front').setAttribute('aria-hidden', on);
  });

  /* ---------- FAQ ---------- */

  $$('.faq-question').forEach(btn => {
    const item = btn.closest('.faq-item');
    btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', open);
      item.classList.toggle('active', open);
    });
  });

  /* ---------- works: brand sheets unroll with scroll or pointer ---------- */

  const sheets = $$('.sheet').map(el => {
    const img = $('img', el), s = { el, img, p: 0, v: 0, over: null };
    if (finePointer) {
      el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); s.over = clamp((e.clientY - r.top - r.height * .12) / (r.height * .76), 0, 1); });
      el.addEventListener('pointerleave', () => { s.over = null; });
    }
    return s;
  });
  if (sheets.length) S.extras.push(dt => sheets.forEach(s => {
    const r = s.el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const goal = s.over !== null ? s.over : clamp((innerHeight * .55 - r.top) / (r.height + innerHeight * .1), 0, 1) * .8;
    s.p += (goal - s.p) * (1 - Math.exp(-dt * 5));
    s.img.style.transform = `translateY(${(-(s.img.offsetHeight - s.el.clientHeight) * s.p).toFixed(1)}px)`;
  }));

  /* ---------- works: ads make room for the one you point at ---------- */

  const ads = S.bouncers.filter(b => b.el.dataset.bouncy === 'card');
  const focusAd = hit => ads.forEach(b => {
    if (!hit || S.isStill()) { b.tx = b.ty = b.tr = 0; b.ts = 1; b.el.style.zIndex = ''; return; }
    if (b === hit) { b.tx = b.ty = 0; b.tr = -.03; b.ts = 1.16; b.el.style.zIndex = 5; return; }
    const dx = b.bx - hit.bx, dy = b.by - hit.by, d = Math.hypot(dx, dy) || 1, f = 34 * Math.exp(-d / 620);
    b.tx = dx / d * f; b.ty = dy / d * f; b.tr = dx / d * .05; b.ts = .95;
  });
  ads.forEach(b => {
    if (finePointer) b.el.addEventListener('pointerenter', () => { focusAd(b); S.wake(); });
    b.el.addEventListener('focus', () => { if (b.el.matches(':focus-visible')) focusAd(b); });
    b.el.addEventListener('blur', () => focusAd(null));
  });
  const wall = $('.ad-wall'); if (wall) wall.addEventListener('pointerleave', () => focusAd(null));

  /* ---------- works: the poster deck ---------- */

  const deck = $('.deck');
  let deckMoved = false;
  if (deck) {
    const stage = $('.deck-stage', deck), cards = $$('.work', stage), N = cards.length, status = $('.deck-status', deck);
    let pos = 0, vel = 0, goal = 0, drag = null, on = false, settled = false;
    const front = () => ((Math.round(goal) % N) + N) % N;
    const layout = () => {
      const W = stage.clientWidth, w = cards[0].offsetWidth, step = Math.min(w * .5, (W - w * .55) / 5.2);
      cards.forEach((c, i) => {
        let d = ((i - pos) % N + N) % N; if (d > N / 2) d -= N;
        const a = Math.abs(d), lift = drag && a < .6 ? drag.dy * .5 : 0;
        const x = Math.sign(d) * (Math.min(a, 1) * step * 1.35 + Math.max(0, a - 1) * step * .8);
        c.style.transform = `translate(-50%,-50%) translate(${x.toFixed(1)}px,${(Math.min(a, 3) ** 1.5 * 13 + lift).toFixed(1)}px) rotate(${(d * 6.5).toFixed(2)}deg) scale(${(1 - Math.min(a, 3.5) * .085).toFixed(3)})`;
        c.style.zIndex = 20 - Math.round(a * 4);
        c.style.opacity = clamp((3.5 - a) * 5, 0, 1);
        c.style.visibility = a > 3.45 ? 'hidden' : '';
      });
    };
    const mark = () => {
      const f = front();
      cards.forEach((c, i) => { c.tabIndex = i === f ? 0 : -1; c.classList.toggle('front', i === f); if (i === f) c.removeAttribute('aria-hidden'); else c.setAttribute('aria-hidden', 'true'); });
      status.textContent = `${cards[f].dataset.title} (${f + 1} of ${N})`;
      settled = false;
      if (S.isStill()) { pos = goal; layout(); }
      S.wake();
    };
    const go = n => { goal = Math.round(goal) + n; mark(); };
    $('.prev', deck).addEventListener('click', () => go(-1));
    $('.next', deck).addEventListener('click', () => go(1));
    deck.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault(); const inCards = stage.contains(document.activeElement);
      go(e.key === 'ArrowRight' ? 1 : -1); if (inCards) cards[front()].focus({ preventScroll: true });
    });
    stage.addEventListener('pointerdown', e => {
      if (e.button) return;
      deckMoved = false;
      const x0 = e.clientX, y0 = e.clientY, p0 = pos; let lx = x0, lt = e.timeStamp, v = 0;
      drag = { dy: 0 };
      const move = ev => {
        if (ev.pointerId !== e.pointerId) return;
        const dx = ev.clientX - x0;
        if (Math.abs(dx) > 6) { deckMoved = true; root.classList.add('dragging'); }
        v = v * .5 + (ev.clientX - lx) / Math.max(8, ev.timeStamp - lt) * .5; lx = ev.clientX; lt = ev.timeStamp;
        drag.dy = clamp(ev.clientY - y0, -90, 90);
        if (!S.isStill()) { pos = p0 - dx / (cards[0].offsetWidth * .75); layout(); }
      };
      const up = ev => {
        if (ev.pointerId !== e.pointerId) return;
        ['pointermove', 'pointerup', 'pointercancel'].forEach((t, i) => removeEventListener(t, i ? up : move));
        root.classList.remove('dragging'); drag = null;
        const dx = lx - x0;
        if (deckMoved) {
          const flick = -dx / (cards[0].offsetWidth * .75) - clamp(v, -2, 2) * .35;
          goal = Math.round(p0) + (Math.abs(flick) < .22 ? 0 : clamp(Math.round(flick) || Math.sign(flick), -2, 2));
          vel = -clamp(v, -2, 2) * 2; mark();
        }
      };
      addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    });
    stage.addEventListener('click', e => {
      const c = e.target.closest('.work'); if (!c) return;
      if (deckMoved) { e.preventDefault(); e.stopPropagation(); deckMoved = false; return; }
      const i = cards.indexOf(c);
      if (i !== front()) {
        e.preventDefault(); e.stopPropagation();
        let d = i - front(); if (d > N / 2) d -= N; if (d < -N / 2) d += N; go(d);
      }
    });
    new IntersectionObserver(es => { on = es[es.length - 1].isIntersecting; }).observe(stage);
    new ResizeObserver(layout).observe(stage);
    S.extras.push(dt => {
      if (!on || drag || settled) return;
      const n = Math.max(1, Math.ceil(dt / .009)), t = dt / n;
      for (let i = 0; i < n; i++) { vel += ((goal - pos) * 95 - vel * 12) * t; pos += vel * t; }
      if (Math.abs(goal - pos) < .0005 && Math.abs(vel) < .002) { pos = goal; vel = 0; settled = true; }
      layout();
    });
    mark(); layout();
  }

  /* ---------- viewer ---------- */

  const viewer = $('.viewer');
  if (viewer) {
    const stage = $('.viewer-stage', viewer), img = $('img', stage), title = $('.viewer-title', viewer);
    let set = [], at = 0, from = null;
    const SPRING = getComputedStyle(root).getPropertyValue('--spring').trim() || 'ease-out';
    const animate = (frames, opts) => {
      if (S.isStill()) return;
      try { img.animate(frames, opts); } catch (e) { img.animate(frames, { ...opts, easing: 'ease-out' }); }
    };
    const show = dir => {
      const a = set[at], t = $('img', a);
      img.width = a.dataset.w; img.height = a.dataset.h; img.alt = t.alt;
      img.style.backgroundImage = `url("${t.currentSrc || t.src}")`;        // instant preview while the large file loads
      img.src = a.getAttribute('href');
      const tall = a.dataset.h / a.dataset.w > 1.6;
      viewer.classList.toggle('tall', tall); viewer.classList.toggle('clear', !!a.closest('.logo-tile'));
      img.style.setProperty('--ar', a.dataset.w / a.dataset.h);
      stage.scrollTop = 0; stage.tabIndex = tall ? 0 : -1;
      title.textContent = `${a.dataset.title} (${at + 1} of ${set.length})`;
      if (dir) animate([{ transform: `translateX(${dir * 60}vw) rotate(${dir * 14}deg)` }, { transform: 'none' }], { duration: 750, easing: SPRING });
    };
    const step = d => { at = (at + d + set.length) % set.length; show(d); };
    const open = a => {
      const group = a.closest('.project');
      set = $$('.work', group); at = set.indexOf(a); from = a;
      viewer.style.setProperty('--c', group.style.getPropertyValue('--c'));
      const tile = a.closest('.logo-tile'); if (tile) viewer.style.setProperty('--c', getComputedStyle(tile).backgroundColor);
      viewer.showModal(); show(0);
      const r = $('img', a).getBoundingClientRect(), q = img.getBoundingClientRect(), k = r.width / q.width;
      animate([{ transformOrigin: '0 0', transform: `translate(${r.left - q.left}px,${r.top - q.top}px) scale(${k})` }, { transformOrigin: '0 0', transform: 'none' }], { duration: 700, easing: SPRING });
    };
    document.addEventListener('click', e => {
      const a = e.target.closest('.work');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault(); open(a);
    });
    $('.prev', viewer).addEventListener('click', () => step(-1));
    $('.next', viewer).addEventListener('click', () => step(1));
    $('.close', viewer).addEventListener('click', () => viewer.close());
    stage.addEventListener('click', e => { if (e.target === stage) viewer.close(); });
    viewer.addEventListener('close', () => { img.removeAttribute('src'); if (from) from.focus({ preventScroll: true }); });
    viewer.addEventListener('keydown', e => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });
    let tx = null, ty = 0;
    stage.addEventListener('touchstart', e => { tx = e.touches.length === 1 ? e.touches[0].clientX : null; ty = e.touches[0].clientY; }, { passive: true });
    stage.addEventListener('touchend', e => {
      if (tx === null) return; const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; tx = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
    });
  }

  /* ---------- cursor: a design-tool arrow (CSS) towing a little star that
                turns into a label over things you can play with ---------- */

  if (finePointer) {
    root.classList.add('has-cursor');
    const tag = document.createElement('div');
    tag.className = 'cursor-tag'; tag.setAttribute('aria-hidden', 'true');
    tag.innerHTML = '<svg viewBox="-50 -50 100 100"><path d="M0-46 13-15 46-14 20 7 29 40 0 21-29 40-20 7-46-14-13-15Z"/></svg><b></b>';
    let host = document.body; host.append(tag);
    const word = $('b', tag), star = $('svg', tag), m = S.mouse;
    let x = 0, y = 0, vx = 0, vy = 0, spin = 0, shown = false, label = '';
    const relabel = t => {
      const el = t && t.closest && t.closest('[data-tag], .shape, .ltr');
      const next = !el ? '' : el.dataset.tag || (S.isStill() ? '' : el.matches('.ltr') ? 'grab a letter' : 'throw me');
      if (next !== label) { label = next; if (next) word.textContent = next; tag.classList.toggle('talk', !!next); }
    };
    addEventListener('pointerover', e => relabel(e.target), { passive: true });
    if (viewer) {                                  // stay on top of the modal
      new MutationObserver(() => { (viewer.open ? viewer : document.body).append(tag); relabel(null); }).observe(viewer, { attributes: true, attributeFilter: ['open'] });
    }
    S.extras.push(dt => {
      if (m.near !== shown) { shown = m.near; tag.classList.toggle('on', shown); if (shown) { x = m.x; y = m.y; } }
      if (!shown) return;
      const n = Math.max(1, Math.ceil(dt / .009)), t = dt / n;
      for (let i = 0; i < n; i++) { vx += ((m.x + 20 - x) * 260 - vx * 21) * t; vy += ((m.y + 22 - y) * 260 - vy * 21) * t; x += vx * t; y += vy * t; }
      spin += (40 + Math.hypot(vx, vy) * .5) * dt;
      tag.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${clamp(vx * .012, -22, 22).toFixed(1)}deg)`;
      star.style.transform = `rotate(${spin.toFixed(0)}deg)`;
    });
  }
})();
