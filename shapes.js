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
    blue: '#2F6BFF', green: '#4FE000', magenta: '#FF3DF2', red: '#FF3B3B',
    gold: '#FFC21A', sky: '#55C8FF', violet: '#9B5CFF'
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
    const ink = Math.min(3, 240 / size).toFixed(2);           // same line weight at every size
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

  /* Confetti: tiny shapes thrown from a point, then removed. */
  function pop(x, y, n = 9, power = 1) {
    if (isStill()) return;
    const types = ['star', 'ball', 'spark', 'tri', 'plus', 'flower'];
    for (let i = 0; i < n; i++) {
      const size = rand(14, 34);
      const s = draw(types[i % types.length], NAMES[Math.random() * NAMES.length | 0], size);
      s.classList.add('confetti');
      s.style.left = x - size / 2 + 'px';
      s.style.top = y - size / 2 + 'px';
      document.body.append(s);
      const t = i / n * TAU + rand(-.3, .3), d = rand(70, 170) * power, r = rand(-400, 400);
      const dx = Math.cos(t) * d, dy = Math.sin(t) * d;
      s.animate([
        { transform: 'translate(0,0) scale(.2)', easing: 'cubic-bezier(.1,.8,.3,1)' },
        { transform: `translate(${dx}px,${dy - 40}px) rotate(${r * .6}deg) scale(1)`, offset: .45, easing: 'cubic-bezier(.6,0,.9,.6)' },
        { transform: `translate(${dx * 1.25}px,${dy + 220}px) rotate(${r}deg) scale(.5)` }
      ], { duration: rand(800, 1300) }).onfinish = () => s.remove();
    }
  }

  /* ---------- casts: who lives where. x/y are fractions of the section ----
     [type, colour, size, x, y, options]; m:[x,y] = phone position, m:0 = skip  */

  const CASTS = {
    hero: { mode: 'float', list: [
      ['flower', 'magenta', 190, .1, .27, { eyes: 1, m: [.14, .15] }],
      ['bean', 'green', 230, .92, .2, { m: [.96, .1] }],
      ['ring', 'gold', 130, .27, .56, { m: [.08, .53] }],
      ['star', 'blue', 150, .82, .6, { front: 1, m: [.88, .49] }],
      ['cube', 'red', 104, .665, .17, { front: 1, m: [.66, .19] }],
      ['ball', 'sky', 96, .06, .62, { front: 1, eyes: 1, m: 0 }],
      ['squig', 'violet', 130, .5, .1, { m: 0 }],
      ['half', 'red', 120, .95, .82, { m: 0 }],
      ['spark', 'gold', 84, .37, .2, { front: 1, m: [.42, .13] }],
      ['pill', 'green', 110, .045, .9, { m: 0 }],
      ['tri', 'violet', 84, .72, .53, { m: 0 }]
    ] },
    about: { mode: 'float', list: [
      ['cloud', 'gold', 210, .95, .1, { m: [.92, .53] }],
      ['burst', 'sky', 120, .03, .8, { m: [.05, .97] }],
      ['clover', 'red', 90, .97, .72, { eyes: 1, m: [.92, .74] }],
      ['plus', 'violet', 70, .4, .06, { m: 0 }]
    ] },
    promo: { mode: 'pile', list: [
      ['ball', 'magenta', 210, .2, 0, { eyes: 1 }], ['flower', 'blue', 230, .5, 0], ['blob', 'red', 200, .78, 0, { eyes: 1 }],
      ['burst', 'gold', 170, .35, 0], ['ring', 'violet', 180, .65, 0], ['star', 'sky', 170, .9, 0],
      ['clover', 'gold', 140, .1, 0], ['cube', 'blue', 140, .58, 0], ['ball', 'red', 100, .43, 0],
      ['burst', 'magenta', 120, .85, 0, { m: 0 }], ['flower', 'violet', 130, .05, 0, { eyes: 1 }], ['ring', 'sky', 110, .72, 0, { m: 0 }],
      ['star', 'red', 120, .28, 0, { m: 0 }], ['ball', 'gold', 80, .52, 0], ['blob', 'sky', 150, .95, 0, { m: 0 }],
      ['clover', 'magenta', 100, .15, 0, { m: 0 }], ['ball', 'blue', 120, .38, 0, { m: 0 }], ['cube', 'red', 100, .68, 0, { m: 0 }]
    ] },
    faqs: { mode: 'float', list: [
      ['blob', 'blue', 190, .1, .72, { eyes: 1, m: [.85, .055] }],
      ['star', 'red', 120, .28, .85, { m: 0 }],
      ['ring', 'magenta', 120, .05, .3, { m: [.02, .94] }],
      ['squig', 'green', 120, .96, .12, { m: [.95, .95] }]
    ] },
    footer: { mode: 'float', list: [
      ['bean', 'magenta', 170, .3, .3, { m: [.08, .3] }],
      ['cube', 'gold', 100, .7, .7, { m: [.9, .1] }],
      ['ball', 'red', 90, .27, .8, { eyes: 1, m: [.45, .9] }]
    ] },
    projects: { mode: 'float', list: [
      ['blob', 'magenta', 220, .08, .3, { eyes: 1, m: [.1, .16] }],
      ['star', 'blue', 180, .93, .3, { m: [.88, .18] }],
      ['cloud', 'gold', 220, .88, .82, { m: [.85, .9] }],
      ['ring', 'green', 140, .06, .8, { m: [.05, .82] }],
      ['cube', 'red', 100, .27, .13, { m: 0 }],
      ['squig', 'violet', 130, .74, .12, { m: 0 }],
      ['ball', 'sky', 90, .13, .54, { eyes: 1, m: [.6, .1] }]
    ] },
    logo: { mode: 'float', list: [['burst', 'magenta', 150, .95, .06, { eyes: 1, m: [.88, .04] }], ['tri', 'gold', 110, .015, .6, { m: 0 }]] },
    branding: { mode: 'float', list: [['flower', 'gold', 170, .93, .1, { m: [.87, .05] }], ['half', 'green', 140, .02, .5, { m: 0 }]] },
    poster: { mode: 'float', list: [['star', 'gold', 170, .9, .11, { eyes: 1, m: [.85, .07] }], ['ring', 'blue', 150, .94, .78, { m: [.05, .94] }]] },
    ads: { mode: 'float', list: [['clover', 'blue', 140, .93, .07, { eyes: 1, m: [.88, .05] }], ['pill', 'green', 130, .66, .1, { m: 0 }]] },
    social: { mode: 'float', list: [['cloud', 'magenta', 220, .9, .12, { m: [.85, .06] }], ['ball', 'blue', 110, .05, .82, { eyes: 1, m: 0 }], ['plus', 'red', 90, .95, .8, { m: 0 }]] }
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
        draggable(el, b, { tap: e => this.poke(b, e), grab: () => this.front.append(el) });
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
    poke(b, e) {
      b.color = NAMES[(NAMES.indexOf(b.color) + 1 + (Math.random() * (NAMES.length - 1) | 0)) % NAMES.length];
      recolor(b.el, b.color);
      b.vq += 9; b.va += rand(-7, 7); b.vy -= this.pile ? 700 : 160;
      this.awake(); wake();
      if (e.clientX) pop(e.clientX, e.clientY, 7, .8);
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
          b.vy += 1900 * dt;
        } else {
          const tx = b.hx + Math.sin(now * .5 + b.seed) * 22 * b.depth, ty = b.hy + Math.cos(now * .62 + b.seed * 2) * 26 * b.depth;
          b.vx += ((tx - b.x) * 13 - b.vx * 1.9) * dt;
          b.vy += ((ty - b.y) * 13 - b.vy * 1.9 + scrollV * 1.5 * b.depth) * dt;
        }
        if (p && !b.held) {
          const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy) || 1, R = b.r + (pile ? 40 : 95);
          if (d < R) {
            const f = (1 - d / R) * (pile ? 5200 : 3400);
            b.vx += (dx / d * f + mouse.vx * 2.2) * dt;
            b.vy += (dy / d * f + mouse.vy * 2.2) * dt;
            b.va += clamp((dx * mouse.vy - dy * mouse.vx) / d * .02, -14, 14) * dt;
          }
        }
        const sp = Math.hypot(b.vx, b.vy);
        if (sp > 2600) { b.vx *= 2600 / sp; b.vy *= 2600 / sp; }
        b.x += b.vx * dt; b.y += b.vy * dt;
        /* faces like to stay upright, everything else tumbles */
        if (b.eyes) b.va += (-b.a * 16 - b.va * 2.6) * dt;
        else if (!pile) b.va += ((.16 + b.depth * .1) * (b.seed % 2 > 1 ? 1 : -1) - b.va) * .9 * dt;
        b.a += b.va * dt;
        b.vq += (-b.q * 260 - b.vq * 13) * dt; b.q = clamp(b.q + b.vq * dt, -.32, .32);
        /* walls */
        const L = pile ? b.r : -b.r * .3, hit = v => { if (Math.abs(v) > 160) b.vq += clamp(Math.abs(v) * .008, 0, 6); };
        if (b.x < L) { b.x = L; hit(b.vx); b.vx = Math.abs(b.vx) * .6; }
        if (b.x > W - L) { b.x = W - L; hit(b.vx); b.vx = -Math.abs(b.vx) * .6; }
        if (pile && b.y > H - b.r) {
          b.y = H - b.r; hit(b.vy); b.vy = b.vy > 90 ? -b.vy * .45 : 0;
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
          const e = -v > 80 ? 1.45 : 1, k = -v * e / m;
          a.vx -= nx * k * ma; a.vy -= ny * k * ma; b.vx += nx * k * mb; b.vy += ny * k * mb;
          const spin = clamp(((b.vx - a.vx) * -ny + (b.vy - a.vy) * nx) * .0012, -.6, .6);
          a.va += spin; b.va += spin;
          if (-v > 160) { a.vq += clamp(-v * .006, 0, 4); b.vq += clamp(-v * .006, 0, 4); }
        }
      }
    }
    read() { const r = this.host.getBoundingClientRect(); this.left = r.left; this.top = r.top; }
    frame(dt, now) {
      if (this.pile && this.quiet > 1.2) {                    // the pile is asleep until disturbed
        if (Math.abs(scrollV) < 900 && !this.nearPile()) return;
        this.quiet = 0;
      }
      if (this.pile && Math.abs(scrollV) > 900 && now - (this.shook || 0) > .5) {
        this.shook = now;
        this.bodies.forEach(b => { b.vy -= rand(120, 460); b.vx += rand(-160, 160); });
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
    letter:  { k: 120, c: 9,  reach: 150, push: 5200, spin: .05, scroll: .9 },
    folder:  { k: 130, c: 10, reach: 0,   push: 0,    spin: .05, scroll: .5 },
    pill:    { k: 110, c: 8,  reach: 90,  push: 2600, spin: .05, scroll: .4 },
    sticker: { k: 90,  c: 7,  reach: 130, push: 1800, spin: .08, scroll: .3 },
    card:    { k: 170, c: 15, reach: 0,   push: 0,    spin: .02, scroll: .25 },
    print:   { k: 150, c: 14, reach: 0,   push: 0,    spin: .03, scroll: .3, free: true }
  };
  const bouncers = [];
  let zTop = 10;
  class Bouncer {
    constructor(el) {
      Object.assign(this, { el, o: KINDS[el.dataset.bouncy], x: 0, y: 0, r: 0, s: 1, vx: 0, vy: 0, vr: 0, vs: 0, tx: 0, ty: 0, tr: 0, ts: 1, held: null, depth: rand(.6, 1.3) });
      draggable(el, this, {
        tap: () => { if (el.dataset.bouncy === 'letter') { this.vy -= 700; this.vr += rand(-9, 9); wake(); } },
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
        this.vr += ((this.tr - this.r) * 90 - this.vr * 8 + this.vx * o.spin) * t; this.r += this.vr * t;
        this.vs += ((this.ts - this.s) * 200 - this.vs * 14) * t; this.s += this.vs * t;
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
        this.v += clamp(mouse.vy * 1.6, -900, 900);
        this.cx = clamp(mouse.x / innerWidth * 100, 15, 85);
      }
      this.last = side;
      const target = clamp(-scrollV * .022, -46, 46), n = Math.max(1, Math.ceil(dt / .009)), t = dt / n;
      for (let i = 0; i < n; i++) { this.v += ((target - this.b) * 190 - this.v * 6.5) * t; this.b = clamp(this.b + this.v * t, -56, 56); }
      if (Math.abs(this.b) < .05 && Math.abs(this.v) < .5) { if (this.flat) return; this.flat = true; this.b = 0; } else this.flat = false;
      this.write();
    }
    write() {
      const d = `M-1 60Q${this.cx.toFixed(1)} ${(60 + this.b * 2).toFixed(1)} 101 60`;
      this.fill.setAttribute('d', d + 'Z'); this.line.setAttribute('d', d);
      this.fill.classList.toggle('down', this.b > 0);
    }
  }

  /* ---------- the ID badge: a pendulum on a stretchy strap ---------- */

  let badge = null;
  class Badge {
    constructor(el) {
      Object.assign(this, { el, a: 0, v: 0, l: 0, vl: 0, held: null });
      draggable(el, this);
      new IntersectionObserver(es => {
        const on = es[es.length - 1].isIntersecting;
        if (on && !this.on && !isStill()) { this.v += 1.1; this.vl += 300; }
        this.on = on; wake();
      }).observe(el);
    }
    frame(dt) {
      const r = this.el.parentElement.getBoundingClientRect(), px = r.left + r.width / 2, len = this.el.offsetHeight * .6;
      const n = Math.max(1, Math.ceil(dt / .009)), t = dt / n, h = this.held;
      let ta = 0, tl = 0;
      if (h) {
        if (h.oa === undefined) { h.oa = this.a; h.ol = this.l; }
        ta = clamp(h.oa - Math.atan2(h.dx, len + h.dy * .5), -1.1, 1.1); tl = clamp(h.ol + h.dy * .6, -70, 130);
      } else if (mouse.near) {
        const dx = px - Math.sin(this.a) * len - mouse.x, dy = r.top + len - mouse.y;
        if (Math.hypot(dx, dy) < 210) this.v -= clamp(mouse.vx * .004, -5, 5) * dt;
      }
      for (let i = 0; i < n; i++) {
        this.v += h ? ((ta - this.a) * 160 - this.v * 16) * t : (-Math.sin(this.a) * 15 - this.v * .9) * t;
        this.vl += ((tl - this.l) * 170 - this.vl * 9 + (h ? 0 : scrollV * .6)) * t;
        this.a += this.v * t; this.l = clamp(this.l + this.vl * t, -90, 140);
      }
      this.write();
    }
    write() { this.el.style.transform = `rotate(${this.a.toFixed(4)}rad) translateY(${this.l.toFixed(1)}px)`; }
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
    if (badge && badge.on) badge.frame(dt);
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
    const b = document.querySelector('.badge'); if (b) badge = new Badge(b);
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
      if (badge) { badge.a = badge.v = badge.l = badge.vl = 0; badge.write(); }
    } else { worlds.forEach(w => w.awake()); wake(); }
  }
  /* "We vibe." Everything on screen dances for a few beats. */
  function vibe() {
    if (isStill()) return;
    let beat = 0;
    const hop = () => {
      worlds.filter(w => w.on).forEach(w => { w.awake(); w.bodies.forEach((b, i) => {
        const s = (i + beat) % 2 ? 1 : -1;
        b.vy -= 420; b.vx += s * 190; b.va += s * 4; b.vq += 6;
        if ((i + beat) % 3 === 0) recolor(b.el, b.color = NAMES[(NAMES.indexOf(b.color) + 1) % NAMES.length]);
      }); });
      bouncers.forEach((b, i) => setTimeout(() => { b.vy -= 520; b.vr += (i + beat) % 2 ? 4 : -4; }, i * 28));
      if (++beat < 8) setTimeout(hop, 430);
    };
    hop(); wake();
  }

  window.Studio = { start, wake, vibe, pop, setStill, isStill, measure, bouncers, worlds, extras, mouse, clamp, rand };
})();
