/* ==========================================================================
   shapes.js: the living shapes
   A small spring + collision engine. No dependencies. Everything that floats,
   bounces, swings or can be thrown on the site runs in the single loop below.
   ========================================================================== */
(function () {
  'use strict';

  const root = document.documentElement;
  const NS = 'http://www.w3.org/2000/svg';
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const isStill = () => root.classList.contains('still');

  /* ---------- artwork: colour > white > colour, inked outline ---------- */

  const COLORS = {
    blue: '#7DA2FF', green: '#8FE04E', magenta: '#FF9BEF', red: '#FF8F88',
    gold: '#FFD466', sky: '#8AD9FF', violet: '#BB9BFF'
  };
  const NAMES = Object.keys(COLORS);

  const defs = document.createElementNS(NS, 'svg');
  defs.setAttribute('class', 'defs');
  defs.setAttribute('width', 0);
  defs.setAttribute('height', 0);
  defs.setAttribute('aria-hidden', 'true');
  defs.innerHTML = '<defs>' + NAMES.map(n =>
    `<linearGradient id="g-${n}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${COLORS[n]}"/>` +
    `<stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="${COLORS[n]}"/></linearGradient>`).join('') + '</defs>';
  document.body.prepend(defs);

  function polar(fn, n = 90) {
    let d = '';
    for (let i = 0; i < n; i++) {
      const t = i / n * TAU, r = fn(t);
      d += (i ? 'L' : 'M') + (Math.cos(t) * r).toFixed(1) + ' ' + (Math.sin(t) * r).toFixed(1);
    }
    return d + 'Z';
  }
  function rounded(pts, k) {
    let d = '';
    pts.forEach((p, i) => {
      const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length];
      const toward = q => {
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = Math.min(k / l, .5);
        return (p[0] + (q[0] - p[0]) * t).toFixed(1) + ' ' + (p[1] + (q[1] - p[1]) * t).toFixed(1);
      };
      d += (i ? 'L' : 'M') + toward(a) + 'Q' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ' ' + toward(b);
    });
    return d + 'Z';
  }
  const spikes = (n, R, r, k) => rounded(Array.from({ length: n * 2 }, (_, i) => {
    const t = i / (n * 2) * TAU - Math.PI / 2, q = i % 2 ? r : R;
    return [Math.cos(t) * q, Math.sin(t) * q];
  }), k);

  const PATHS = {
    star: spikes(5, 48, 23, 7),
    burst: spikes(12, 47, 36, 3),
    spark: spikes(4, 48, 15, 5),
    flower: polar(t => 39 + 8 * Math.cos(6 * t)),
    clover: polar(t => 35 + 12 * Math.cos(4 * t)),
    blob: polar(t => 40 + 4 * Math.sin(2 * t + 1) + 3 * Math.cos(3 * t)),
    bean: 'M-46-10C-48-30-28-34-12-22 4-10 8-34 26-38 46-42 52-20 42-4 32 12 26 30 6 30-16 30-44 12-46-10Z',
    cloud: 'M-48 2C-50-12-36-14-26-14-18-16-22-34-6-34 12-34 8-14 22-10 36-6 50 6 48 18 46 30 32 22 20 16 6 10-2 20-20 20-36 20-47 14-48 2Z',
    ball: polar(() => 45, 60),
    ring: polar(() => 46, 60) + polar(() => 20, 40),
    half: 'M-46 20A46 46 0 0 1 46 20Q46 24 42 24H-42Q-46 24-46 20Z',
    pill: 'M-29-19H29A19 19 0 0 1 29 19H-29A19 19 0 0 1-29-19Z',
    tri: rounded([[0, -44], [46, 36], [-46, 36]], 14),
    plus: rounded([[-15, -45], [15, -45], [15, -15], [45, -15], [45, 15], [15, 15], [15, 45], [-15, 45], [-15, 15], [-45, 15], [-45, -15], [-15, -15]], 6)
  };
  const SQUIG = 'M-38 8C-30-22-18-22-12 0S4 22 12 0 30-22 38-8';
  const EYE = x => `<g class="eye" transform="translate(${x} -3)"><ellipse rx="9.5" ry="12"/><circle class="pupil" r="5.2"/></g>`;

  function draw(type, color, size, eyes) {
    const ink = Math.min(2, 150 / size).toFixed(2);           // same line weight at every size
    const s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '-50 -50 100 100');
    s.setAttribute('class', 'shape');
    s.setAttribute('width', size);
    s.setAttribute('height', size);
    const fill = `url(#g-${color})`;
    let art;
    if (type === 'squig') {
      art = `<path d="${SQUIG}" fill="none" stroke="#000" stroke-width="22" stroke-linecap="round"/>` +
            `<path class="tint-line" d="${SQUIG}" fill="none" stroke="${COLORS[color]}" stroke-width="${22 - ink * 2}" stroke-linecap="round"/>`;
    } else if (type === 'cube') {
      art = `<g stroke="#000" stroke-width="${ink}" stroke-linejoin="round"><path fill="#fff" d="M0-46 40-23 0 0-40-23Z"/>` +
            `<path class="tint" fill="${fill}" d="M-40-23 0 0V46L-40 23Z"/><path class="tint-flat" fill="${COLORS[color]}" d="M40-23 0 0V46L40 23Z"/></g>`;
    } else {
      art = `<path class="tint" d="${PATHS[type]}" fill="${fill}" fill-rule="evenodd" stroke="#000" stroke-width="${ink}" stroke-linejoin="round"/>`;
    }
    s.innerHTML = art + (eyes ? `<g class="eyes" stroke-width="${ink}">${EYE(-12)}${EYE(12)}</g>` : '');
    return s;
  }
  function recolor(svg, color) {
    svg.querySelectorAll('.tint').forEach(p => p.setAttribute('fill', `url(#g-${color})`));
    svg.querySelectorAll('.tint-flat').forEach(p => p.setAttribute('fill', COLORS[color]));
    svg.querySelectorAll('.tint-line').forEach(p => p.setAttribute('stroke', COLORS[color]));
  }

  /* ---------- casts: who lives where. x/y are fractions of the section ----
     [type, colour, size, x, y, options]; m:[x,y] = phone position, m:0 = skip  */

  const CASTS = {
    about: { mode: 'float', list: [['cloud', 'gold', 130, .95, .09, { m: [.93, .5] }]] },
    hero: { mode: 'float', list: [
      ['flower', 'magenta', 120, .075, .3, { m: [.1, .14] }],
      ['bean', 'green', 160, .93, .3, { m: [.93, .12] }],
      ['ring', 'gold', 84, .1, .72, { m: 0 }],
      ['star', 'blue', 96, .9, .7, { m: [.9, .51] }]
    ] },
    promo: { mode: 'pile', list: [
      ['ball', 'magenta', 150, .2, 0], ['flower', 'blue', 160, .5, 0], ['blob', 'red', 140, .8, 0],
      ['ring', 'violet', 130, .65, 0], ['star', 'sky', 120, .35, 0], ['burst', 'gold', 110, .92, 0],
      ['cube', 'blue', 100, .08, 0], ['ball', 'gold', 70, .57, 0]
    ] },
    faqs: { mode: 'float', list: [['blob', 'blue', 130, .1, .72, { m: [.9, .06] }]] },
    footer: { mode: 'float', list: [['bean', 'magenta', 100, .3, .3, { m: 0 }], ['cube', 'gold', 64, .7, .68, { m: [.9, .1] }]] },
    projects: { mode: 'float', list: [
      ['blob', 'magenta', 140, .08, .24, { m: [.1, .16] }],
      ['star', 'blue', 110, .92, .22, { m: [.88, .17] }],
      ['ring', 'green', 90, .07, .82, { m: [.08, .9] }]
    ] },
    logo: { mode: 'float', list: [['burst', 'magenta', 100, .94, .07, { m: [.88, .045] }]] },
    branding: { mode: 'float', list: [['flower', 'gold', 110, .93, .1, { m: [.87, .06] }]] },
    poster: { mode: 'float', list: [['star', 'gold', 110, .92, .1, { m: [.86, .08] }]] },
    ads: { mode: 'float', list: [['clover', 'blue', 100, .93, .08, { m: [.88, .06] }]] },
    social: { mode: 'float', list: [['cloud', 'magenta', 130, .92, .09, { m: [.87, .06] }]] }
  };

  /* ---------- pointer + scroll, shared by everything ---------- */

  const mouse = { x: -9999, y: -9999, vx: 0, vy: 0, t: 0, near: false };
  let scrollV = 0, lastY = scrollY, lastMove = performance.now();
  function track(e) {
    const now = performance.now(), dt = Math.max(8, now - mouse.t);
    if (mouse.near && dt < 120) {
      mouse.vx = mouse.vx * .6 + (e.clientX - mouse.x) / dt * 400;
      mouse.vy = mouse.vy * .6 + (e.clientY - mouse.y) / dt * 400;
    } else mouse.vx = mouse.vy = 0;
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.t = lastMove = now; mouse.near = true;
  }
  const away = () => { mouse.near = false; mouse.x = mouse.y = -9999; mouse.vx = mouse.vy = 0; };
  addEventListener('pointermove', track, { passive: true });
  addEventListener('pointerdown', track, { passive: true });
  addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') away(); });
  addEventListener('pointercancel', away);
  document.addEventListener('mouseleave', away);

  /* Drag anything. Touch uses pan-y, so vertical swipes still scroll the page
     and simply flick the shape on their way past. */
  function draggable(el, body, { tap, drop, grab } = {}) {
    let sx, sy, moved = false;
    el.addEventListener('pointerdown', e => {
      if (e.button) return;
      moved = false; sx = e.clientX; sy = e.clientY;
      if (isStill()) return;
      body.held = { px: e.clientX, py: e.clientY, dx: 0, dy: 0 };
      body.wake && body.wake();
      const move = ev => {
        if (ev.pointerId !== e.pointerId) return;
        if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 6) {
          moved = true; root.classList.add('dragging'); if (grab) grab();
        }
        body.held.dx = ev.clientX - sx; body.held.dy = ev.clientY - sy;
      };
      const up = ev => {
        if (ev.pointerId !== e.pointerId) return;
        removeEventListener('pointermove', move);
        removeEventListener('pointerup', up);
        removeEventListener('pointercancel', up);
        const h = body.held; body.held = null;
        root.classList.remove('dragging');
        if (moved && drop) drop(h);
      };
      addEventListener('pointermove', move);
      addEventListener('pointerup', up);
      addEventListener('pointercancel', up);
    });
    el.addEventListener('dragstart', e => e.preventDefault());
    el.addEventListener('click', e => {
      if (moved) { e.preventDefault(); e.stopImmediatePropagation(); moved = false; return; }
      if (tap) tap(e);
    }, true);
  }

  /* ---------- worlds of loose shapes ---------- */

  const worlds = [];
  class World {
    constructor(host) {
      this.cast = CASTS[host.dataset.world];
      this.host = host;
      this.front = host.parentElement.querySelector(':scope > [data-layer="front"]') || host;
      this.pile = this.cast.mode === 'pile';
      this.bodies = [];
      this.on = false;
      this.quiet = 0;
      this.build();
      new ResizeObserver(() => this.fit()).observe(host);
      new IntersectionObserver(es => {
        this.on = es[es.length - 1].isIntersecting;
        if (this.on) { this.awake(); if (isStill()) this.settle(); wake(); }
      }, { rootMargin: '80px' }).observe(host);
    }
    build() {
      this.W = this.host.clientWidth; this.H = this.host.clientHeight;
      this.phone = this.W < 720;
      const u = this.phone ? clamp(this.W / 700, .5, .8) : clamp(this.W / 1360, .68, 1.2);
      this.bodies.forEach(b => b.el.remove());
      this.bodies = [];
      this.cast.list.forEach(([type, color, size, x, y, o = {}], i) => {
        if (this.phone && o.m === 0) return;
        if (this.phone && o.m) [x, y] = o.m;
        const px = Math.round(size * u), el = draw(type, color, px, o.eyes);
        const b = {
          el, type, color, eyes: o.eyes, size: px, r: px * (type === 'pill' || type === 'squig' ? .36 : .44),
          fx: x, fy: y, hx: x * this.W, hy: y * this.H, vx: 0, vy: 0, va: 0, q: 0, vq: 0,
          a: o.eyes ? 0 : rand(-.5, .5), seed: i * 1.7, depth: .5 + (i * .37 % 1) * .9, held: null,
          wake: () => this.awake()
        };
        b.x = b.hx; b.y = this.pile ? -px - i * px * .55 : b.hy;
        if (b.eyes) { b.pupils = el.querySelectorAll('.pupil'); el.querySelector('.eyes').style.setProperty('--blink', -i * 1.3 + 's'); }
        draggable(el, b, { tap: () => this.poke(b), grab: () => this.front.append(el) });
        (o.front ? this.front : this.host).append(el);
        this.bodies.push(b);
        this.write(b);
      });
    }
    fit() {
      const W = this.host.clientWidth, H = this.host.clientHeight;
      if (W === this.W && H === this.H) return;
      if (Math.abs(W - this.W) > 40) { this.build(); this.awake(); if (isStill()) this.settle(); wake(); return; }
      this.W = W; this.H = H;
      this.bodies.forEach(b => { b.hx = b.fx * W; b.hy = b.fy * H; });
      this.awake(); if (isStill()) this.settle(); wake();
    }
    awake() { this.quiet = 0; }
    poke(b) {
      b.color = NAMES[(NAMES.indexOf(b.color) + 1 + (Math.random() * (NAMES.length - 1) | 0)) % NAMES.length];
      recolor(b.el, b.color);
      b.vq += 2; b.va += rand(-1.2, 1.2); b.vy -= this.pile ? 220 : 60;
      this.awake(); wake();
    }
    /* Motion off: place everything where it would have come to rest. */
    settle() {
      if (this.pile) {
        this.bodies.forEach((b, i) => { b.x = b.hx; b.y = -b.size - i * b.size * .55; b.vx = b.vy = 0; });
        for (let i = 0; i < 900; i++) this.step(1 / 90, 0, null);
      } else this.bodies.forEach(b => { b.x = b.hx; b.y = b.hy; });
      this.bodies.forEach(b => { b.q = b.vx = b.vy = b.va = 0; this.write(b); });
    }
    step(dt, now, p) {
      const { W, H, pile, bodies } = this;
      for (const b of bodies) {
        if (b.held) {
          if (b.held.ox === undefined) { b.held.ox = b.x; b.held.oy = b.y; }
          b.vx += ((b.held.ox + b.held.dx - b.x) * 420 - b.vx * 30) * dt;
          b.vy += ((b.held.oy + b.held.dy - b.y) * 420 - b.vy * 30) * dt;
          b.va += b.vx * .012 * dt;
        } else if (pile) {
          b.vy += 1300 * dt;
        } else {
          const tx = b.hx + Math.sin(now * .28 + b.seed) * 7 * b.depth, ty = b.hy + Math.cos(now * .34 + b.seed * 2) * 10 * b.depth;
          b.vx += ((tx - b.x) * 9 - b.vx * 4.6) * dt;
          b.vy += ((ty - b.y) * 9 - b.vy * 4.6 + clamp(scrollV, -1500, 1500) * .16 * b.depth) * dt;
        }
        if (p && !b.held) {
          const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy) || 1, R = b.r + (pile ? 20 : 70);
          if (d < R) {
            const f = (1 - d / R) * (pile ? 1500 : 800);
            b.vx += (dx / d * f + mouse.vx * .5) * dt;
            b.vy += (dy / d * f + mouse.vy * .5) * dt;
            b.va += clamp((dx * mouse.vy - dy * mouse.vx) / d * .004, -2, 2) * dt;
          }
        }
        const sp = Math.hypot(b.vx, b.vy);
        if (sp > 2600) { b.vx *= 2600 / sp; b.vy *= 2600 / sp; }
        b.x += b.vx * dt; b.y += b.vy * dt;
        /* faces like to stay upright, everything else tumbles */
        if (b.eyes) b.va += (-b.a * 16 - b.va * 2.6) * dt;
        else if (!pile) b.va += (Math.sin(now * .22 + b.seed) * .035 - b.va) * 2 * dt;
        b.a += b.va * dt;
        b.vq += (-b.q * 260 - b.vq * 13) * dt; b.q = clamp(b.q + b.vq * dt, -.06, .06);
        /* walls */
        const L = pile ? b.r : -b.r * .3, hit = v => { if (Math.abs(v) > 160) b.vq += clamp(Math.abs(v) * .008, 0, 6); };
        if (b.x < L) { b.x = L; hit(b.vx); b.vx = Math.abs(b.vx) * .6; }
        if (b.x > W - L) { b.x = W - L; hit(b.vx); b.vx = -Math.abs(b.vx) * .6; }
        if (pile && b.y > H - b.r) {
          b.y = H - b.r; hit(b.vy); b.vy = b.vy > 90 ? -b.vy * .16 : 0;
          b.vx *= 1 - 1.6 * dt;
          if (!b.eyes) b.va += (b.vx / b.r - b.va) * 8 * dt;
        }
      }
      /* bumping into each other */
      for (let it = 0; it < (pile ? 3 : 1); it++) for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i], b = bodies[j], dx = b.x - a.x, dy = b.y - a.y, min = a.r + b.r;
        if (Math.abs(dx) > min || Math.abs(dy) > min) continue;
        const d = Math.hypot(dx, dy) || .01;
        if (d >= min) continue;
        const nx = dx / d, ny = dy / d, ma = a.held ? 0 : 1 / (a.r * a.r), mb = b.held ? 0 : 1 / (b.r * b.r), m = ma + mb || 1;
        const push = (min - d) * (pile ? .7 : .25);
        a.x -= nx * push * ma / m; a.y -= ny * push * ma / m; b.x += nx * push * mb / m; b.y += ny * push * mb / m;
        const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (v < 0) {
          const e = -v > 80 ? 1.12 : 1, k = -v * e / m;
          a.vx -= nx * k * ma; a.vy -= ny * k * ma; b.vx += nx * k * mb; b.vy += ny * k * mb;
          const spin = clamp(((b.vx - a.vx) * -ny + (b.vy - a.vy) * nx) * .0012, -.6, .6);
          a.va += spin; b.va += spin;
          if (-v > 160) { a.vq += clamp(-v * .006, 0, 4); b.vq += clamp(-v * .006, 0, 4); }
        }
      }
    }
    read() { const r = this.host.getBoundingClientRect(); this.left = r.left; this.top = r.top; }
    frame(dt, now) {
      if (this.pile && this.quiet > .8) {                    // the pile is asleep until disturbed
        if (!this.nearPile()) return;
        this.quiet = 0;
      }
      const p = mouse.near ? { x: mouse.x - this.left, y: mouse.y - this.top } : null;
      const n = Math.max(1, Math.ceil(dt / .009));
      for (let i = 0; i < n; i++) this.step(dt / n, now, p);
      let busy = 0;
      for (const b of this.bodies) { this.write(b); busy = Math.max(busy, Math.abs(b.vx) + Math.abs(b.vy), Math.abs(b.va) * 20); }
      this.quiet = busy < 45 ? this.quiet + dt : 0;
    }
    nearPile() {
      if (!mouse.near || performance.now() - mouse.t > 200) return false;
      const x = mouse.x - this.left, y = mouse.y - this.top;
      return this.bodies.some(b => Math.hypot(b.x - x, b.y - y) < b.r + 40);
    }
    write(b) {
      const s = b.size / 2;
      b.el.style.transform = `translate3d(${(b.x - s).toFixed(1)}px,${(b.y - s).toFixed(1)}px,0) rotate(${b.a.toFixed(3)}rad) scale(${(1 + b.q).toFixed(3)},${(1 - b.q).toFixed(3)})`;
      if (b.eyes) {
        b.el.classList.toggle('held', !!b.held);
        let lx = 0, ly = 2;
        if (mouse.near && this.left !== undefined) {
          const t = Math.atan2(mouse.y - this.top - b.y, mouse.x - this.left - b.x) - b.a;
          lx = Math.cos(t) * 4; ly = Math.sin(t) * 6;
        }
        b.ex = (b.ex || 0) + (lx - (b.ex || 0)) * .2; b.ey = (b.ey || 0) + (ly - (b.ey || 0)) * .2;
        b.pupils.forEach(c => c.setAttribute('transform', `translate(${b.ex.toFixed(1)} ${b.ey.toFixed(1)})`));
      }
    }
  }

  /* ---------- bouncers: real page elements on springs ---------- */

  const KINDS = {
    letter:  { k: 90,  c: 15, reach: 130, push: 750,  spin: .008, scroll: 0 },
    folder:  { k: 110, c: 17, reach: 0,   push: 0,    spin: .008, scroll: 0 },
    pill:    { k: 100, c: 16, reach: 0,   push: 0,    spin: .008, scroll: 0 },
    sticker: { k: 90,  c: 15, reach: 0,   push: 0,    spin: .01, scroll: 0 },
    card:    { k: 130, c: 20, reach: 0,   push: 0,    spin: 0, scroll: 0 },
    print:   { k: 130, c: 19, reach: 0,   push: 0,    spin: .006, scroll: 0, free: true }
  };
  const bouncers = [];
  let zTop = 10;
  class Bouncer {
    constructor(el) {
      Object.assign(this, { el, o: KINDS[el.dataset.bouncy], x: 0, y: 0, r: 0, s: 1, vx: 0, vy: 0, vr: 0, vs: 0, tx: 0, ty: 0, tr: 0, ts: 1, held: null, depth: rand(.6, 1.3) });
      draggable(el, this, {
        tap: () => { if (el.dataset.bouncy === 'letter') { this.vy -= 160; this.vr += rand(-.8, .8); wake(); } },
        drop: h => { if (this.o.free) { this.tx = clamp(this.x, -this.bx + 40, innerWidth - this.bx - 40); this.ty = this.y; this.tr = clamp(this.r, -.25, .25); } }
      });
      el.addEventListener('pointerdown', () => { if (this.o.free) el.style.zIndex = ++zTop; });
    }
    measure() {
      const t = this.el.style.transform; this.el.style.transform = 'none';
      const r = this.el.getBoundingClientRect(); this.el.style.transform = t;
      this.bx = r.left + r.width / 2; this.by = r.top + scrollY + r.height / 2;
    }
    frame(dt) {
      const top = this.by - scrollY;
      if (!this.held && (top < -400 || top > innerHeight + 400)) return false;
      const o = this.o, h = this.held;
      let ex = 0, ey = 0, k = o.k, c = o.c, gx = this.tx, gy = this.ty;
      if (h) {
        if (h.ox === undefined) { h.ox = this.x; h.oy = this.y; }
        k = 420; c = 30; gx = h.ox + h.dx; gy = h.oy + h.dy;
      } else {
        ey = scrollV * o.scroll * this.depth;
        if (o.reach && mouse.near) {
          const dx = this.bx + this.x - mouse.x, dy = top + this.y - mouse.y, d = Math.hypot(dx, dy) || 1;
          if (d < o.reach) { const f = (1 - d / o.reach) * o.push; ex = dx / d * f; ey += dy / d * f; }
        }
      }
      const moving = Math.abs(gx - this.x) + Math.abs(gy - this.y) > .05 || Math.abs(ex) + Math.abs(ey) > 2 || Math.abs(this.vx) + Math.abs(this.vy) > .5 ||
        Math.abs(this.ts - this.s) > .001 || Math.abs(this.vs) > .01 || Math.abs(this.tr - this.r) > .001 || Math.abs(this.vr) > .005;
      if (!moving) {
        if (!this.rest) { this.x = this.tx; this.y = this.ty; this.r = this.tr; this.s = this.ts; this.vx = this.vy = this.vr = this.vs = 0; this.rest = true; this.write(); }
        return false;
      }
      this.rest = false;
      const n = Math.max(1, Math.ceil(dt / .009)), t = dt / n;
      for (let i = 0; i < n; i++) {
        this.vx += ((gx - this.x) * k - this.vx * c + ex) * t; this.vy += ((gy - this.y) * k - this.vy * c + ey) * t;
        this.x += this.vx * t; this.y += this.vy * t;
        this.vr += ((this.tr - this.r) * 90 - this.vr * 15 + this.vx * o.spin) * t; this.r += this.vr * t;
        this.vs += ((this.ts - this.s) * 160 - this.vs * 23) * t; this.s += this.vs * t;
      }
      this.write();
      return true;
    }
    write() { this.el.style.transform = this.rest && !this.x && !this.y && !this.r && this.s === 1 ? '' : `translate3d(${this.x.toFixed(2)}px,${this.y.toFixed(2)}px,0) rotate(${this.r.toFixed(4)}rad) scale(${this.s.toFixed(3)})`; }
    reset() { this.x = this.tx; this.y = this.ty; this.r = this.tr; this.s = 1; this.vx = this.vy = this.vr = this.vs = 0; this.held = null; this.rest = true; this.write(); }
  }

  /* ---------- section edges: strings you can pluck ---------- */

  const edges = [];
  class Edge {
    constructor(svg) {
      this.svg = svg; this.fill = svg.querySelector('.edge-fill'); this.line = svg.querySelector('.edge-line');
      this.b = 0; this.v = 0; this.cx = 50; this.last = null;
      new IntersectionObserver(es => { this.on = es[es.length - 1].isIntersecting; if (this.on) wake(); }).observe(svg);
    }
    read() { this.y = this.svg.getBoundingClientRect().top + 60; }
    frame(dt) {
      const side = mouse.near ? Math.sign(mouse.y - this.y) : 0;
      if (side && this.last && side !== this.last && Math.abs(mouse.y - this.y) < 160) {
        this.v += clamp(mouse.vy * .4, -180, 180);
        this.cx = clamp(mouse.x / innerWidth * 100, 15, 85);
      }
      this.last = side;
      const target = clamp(-scrollV * .008, -14, 14), n = Math.max(1, Math.ceil(dt / .009)), t = dt / n;
      for (let i = 0; i < n; i++) { this.v += ((target - this.b) * 120 - this.v * 13) * t; this.b = clamp(this.b + this.v * t, -56, 56); }
      if (Math.abs(this.b) < .05 && Math.abs(this.v) < .5) { if (this.flat) return; this.flat = true; this.b = 0; } else this.flat = false;
      this.write();
    }
    write() {
      const d = `M-1 60Q${this.cx.toFixed(1)} ${(60 + this.b * 2).toFixed(1)} 101 60`;
      this.fill.setAttribute('d', d + 'Z'); this.line.setAttribute('d', d);
      this.fill.classList.toggle('down', this.b > 0);
    }
  }

  /* ---------- one loop ---------- */

  const extras = [];            // script.js registers its own springs here
  let raf = 0, prev = 0;
  function loop(t) {
    raf = 0;
    if (isStill() || document.hidden) { prev = 0; return; }
    const dt = clamp((t - prev) / 1000 || .016, .001, .034), now = t / 1000; prev = t;
    const y = scrollY; scrollV = scrollV * .75 + clamp((y - lastY) / dt, -5000, 5000) * .25; lastY = y;
    if (Math.abs(scrollV) < 1) scrollV = 0;
    const live = worlds.filter(w => w.on), strings = edges.filter(e => e.on);
    live.forEach(w => w.read()); strings.forEach(e => e.read());
    live.forEach(w => w.frame(dt, now)); strings.forEach(e => e.frame(dt));
    bouncers.forEach(b => b.frame(dt));
    extras.forEach(f => f(dt, now));
    mouse.vx *= .86; mouse.vy *= .86;
    root.classList.toggle('sleepy', performance.now() - lastMove > 14000 && !scrollV);
    raf = requestAnimationFrame(loop);
  }
  function wake() { if (!raf && !isStill()) raf = requestAnimationFrame(loop); }
  document.addEventListener('visibilitychange', wake);
  addEventListener('scroll', () => { lastMove = performance.now(); wake(); }, { passive: true });

  const measure = () => bouncers.forEach(b => b.measure());
  function start() {
    document.querySelectorAll('.world[data-world]').forEach(h => worlds.push(new World(h)));
    document.querySelectorAll('.edge').forEach(s => edges.push(new Edge(s)));
    document.querySelectorAll('[data-bouncy]').forEach(el => bouncers.push(new Bouncer(el)));
    measure();
    new ResizeObserver(measure).observe(document.body);
    if (document.fonts) document.fonts.ready.then(measure);
    wake();
  }
  function setStill(on) {
    root.classList.toggle('still', on);
    if (on) {
      worlds.forEach(w => w.settle());
      bouncers.forEach(b => b.reset());
      edges.forEach(e => { e.b = e.v = 0; e.write(); });
    } else { worlds.forEach(w => w.awake()); wake(); }
  }
  /* "We vibe." One soft wave through the title, and the shapes change colour. */
  function vibe() {
    if (isStill()) return;
    bouncers.forEach((b, i) => { if (b.el.matches('.ltr')) setTimeout(() => { b.vy -= 210; }, i * 45); });
    worlds.filter(w => w.on).forEach(w => w.bodies.forEach(b => recolor(b.el, b.color = NAMES[(NAMES.indexOf(b.color) + 1) % NAMES.length])));
    wake();
  }

  window.Studio = { start, wake, vibe, setStill, isStill, measure, bouncers, worlds, extras, mouse, clamp, rand };
})();
