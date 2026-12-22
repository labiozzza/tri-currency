const WIDTH = 50.4;
const HEIGHT = 36;
const FEET = {
  idle: [290, 290, 290], run: [290, 290, 290, 290, 290],
  jump: [290, 290, 290, 290], play: [291, 292, 292, 292]
};
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const center = s => (s.left + s.right) / 2;
const onSurface = (s, x) => x >= s.left && x <= s.right;

// Platforms use the measured top edges of visible elements. The inset keeps
// the feet inside the edge even when the sprite faces the other way.
export function measureSurfaces(root = document) {
  return [...root.querySelectorAll('[data-perch]')].flatMap(el => {
    const r = el.getBoundingClientRect();
    const left = Math.max(r.left + 10, 10);
    const right = Math.min(r.right - 10, innerWidth - 10);
    if (right < left || r.top < HEIGHT + 2 || r.top > innerHeight - 3 || !r.width || !r.height) return [];
    return [{ id: el.dataset.perch, left, right, y: r.top, rect: r }];
  });
}

export function jumpPlan(from, to, surfaces) {
  const startX = clamp(center(to), from.left, from.right);
  const endX = clamp(startX, to.left, to.right);
  const dx = endX - startX;
  const dy = to.y - from.y;
  if (Math.abs(dx) > 150 || Math.abs(dy) > 150 || (Math.abs(dx) < 2 && Math.abs(dy) < 2)) return null;
  const height = Math.max(18, Math.abs(dx) * 0.24, -dy + 16, dy / 2 + 14);
  if (height > 170) return null;
  // Reject landings on an intervening top edge on the descending arc.
  const point = t => ({ x: startX + dx * t, y: from.y + dy * t - 4 * height * t * (1 - t) });
  let prev = point(0);
  for (let i = 1; i <= 40; i++) {
    const next = point(i / 40);
    for (const s of surfaces) {
      if (s.id === from.id || s.id === to.id) continue;
      if (prev.y < s.y && next.y >= s.y && onSurface(s, next.x)) return null;
    }
    prev = next;
  }
  return { startX, endX, height, duration: Math.max(420, Math.hypot(dx, dy) * 4.2, Math.sqrt(height) * 62), point };
}

export function startCat() {
  const el = document.querySelector('#cat');
  const img = el.querySelector('img');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const debug = location.hostname.match(/^(localhost|127\.0\.0\.1)$/) && new URLSearchParams(location.search).has('debug');
  let surfaces = [], surface, x = 0, y = 0, facing = 1, mode = 'idle';
  let phase = 'pause', until = 0, plan, target, jumpStart = 0, last = 0, raf = 0;
  let previous = '', landings = 0, reaction = false, pendingMeasure = 0, frameKey = '';
  let debugLayer;
  if (debug) {
    debugLayer = document.createElement('div');
    debugLayer.className = 'perch-debug';
    document.body.append(debugLayer);
    window.__catDebug = { snapshot: () => ({ mode, phase, x, y, surface: surface?.id,
      surfaces: surfaces.map(({ id, left, right, y }) => ({ id, left, right, y })),
      foot: { x, y }, sprite: img.getBoundingClientRect().toJSON() }) };
  }
  function paint(now) {
    const sheet = mode === 'sleep' ? 'idle' : mode === 'walk' ? 'run' : mode;
    const count = FEET[sheet].length;
    const frame = mode === 'sleep' ? 2 : mode === 'idle' ? 0 :
      Math.floor(now / (mode === 'jump' ? 105 : 95)) % count;
    const key = sheet + '-' + frame;
    if (key !== frameKey) {
      img.src = './assets/' + key + '.png';
      frameKey = key;
    }
    const foot = FEET[sheet][frame] / 300 * HEIGHT;
    el.style.transform = 'translate3d(' + (x - WIDTH / 2) + 'px,' + (y - foot) + 'px,0)';
    img.style.transform = 'scaleX(' + facing + ')';
    el.dataset.mode = mode;
    el.dataset.surface = surface?.id || '';
    el.hidden = !surface;
  }
  function measure() {
    const next = measureSurfaces();
    const changed = next.length !== surfaces.length || next.some((s, i) => {
      const old = surfaces[i];
      return !old || s.id !== old.id || Math.abs(s.y - old.y) > .5 ||
        Math.abs(s.left - old.left) > .5 || Math.abs(s.right - old.right) > .5;
    });
    if (!changed && surface) return;
    surfaces = next;
    const same = surfaces.find(s => s.id === surface?.id);
    const nearest = surfaces.slice().sort((a, b) =>
      Math.hypot(clamp(x, a.left, a.right) - x, a.y - y) -
      Math.hypot(clamp(x, b.left, b.right) - x, b.y - y))[0];
    surface = same || nearest;
    if (surface) {
      x = clamp(x || center(surface), surface.left, surface.right);
      y = surface.y + 1;
    }
    phase = 'pause'; mode = motion.matches ? 'sleep' : 'idle';
    until = performance.now() + 650;
    plan = null; target = null;
    if (debugLayer) {
      debugLayer.replaceChildren(...surfaces.map(s => {
        const line = document.createElement('i');
        Object.assign(line.style, { left: s.left + 'px', top: s.y + 'px', width: (s.right - s.left) + 'px' });
        return line;
      }));
    }
    paint(performance.now());
  }
  function scheduleMeasure() {
    if (!pendingMeasure) pendingMeasure = requestAnimationFrame(() => { pendingMeasure = 0; measure(); });
  }
  function choose() {
    const candidates = surfaces.filter(s => s.id !== surface.id)
      .map(s => ({ s, p: jumpPlan(surface, s, surfaces) })).filter(v => v.p);
    if (!candidates.length) {
      const dest = x < center(surface) ? surface.right : surface.left;
      plan = { walkTo: dest }; target = null;
    } else {
      const fresh = candidates.filter(v => v.s.id !== previous);
      const pool = fresh.length ? fresh : candidates;
      // A stable sequence makes the actual contacts reproducible in tests.
      const choice = pool[landings % pool.length];
      plan = choice.p; target = choice.s;
    }
    phase = 'walk'; mode = 'walk';
  }
  function tick(now) {
    const dt = Math.min(40, last ? now - last : 16);
    last = now;
    if (!surface) { paint(now); raf = requestAnimationFrame(tick); return; }
    if (motion.matches) {
      mode = 'sleep'; y = surface.y + 1; paint(now); raf = 0; return;
    }
    if (phase === 'pause') {
      y = surface.y + 1;
      if (reaction) { mode = 'play'; reaction = false; until = now + 700; }
      else if (now >= until) { mode = 'idle'; choose(); }
    } else if (phase === 'walk') {
      const dest = plan.walkTo ?? plan.startX;
      const delta = dest - x;
      facing = delta < 0 ? -1 : delta > 0 ? 1 : facing;
      const step = Math.min(Math.abs(delta), dt * .10);
      x += Math.sign(delta) * step; y = surface.y + 1;
      if (Math.abs(dest - x) < .1) {
        if (!target) { phase = 'pause'; mode = 'sleep'; until = now + 1400; landings++; }
        else { phase = 'jump'; mode = 'jump'; jumpStart = now; facing = plan.endX < x ? -1 : 1; }
      }
    } else if (phase === 'jump') {
      const t = Math.min(1, (now - jumpStart) / plan.duration);
      const p = plan.point(t);
      x = p.x; y = p.y + 1;
      if (t >= 1) {
        previous = surface.id; surface = target; x = clamp(x, surface.left, surface.right);
        y = surface.y + 1; landings++;
        phase = 'pause'; mode = landings % 3 === 0 ? 'sleep' : 'idle';
        until = now + (mode === 'sleep' ? 1800 : 550);
      }
    }
    paint(now);
    raf = requestAnimationFrame(tick);
  }
  function react() {
    if (motion.matches) return;
    reaction = true;
    if (phase === 'walk') { phase = 'pause'; until = performance.now() + 700; }
  }
  function restartMotion() {
    if (!raf) { last = 0; raf = requestAnimationFrame(tick); }
    scheduleMeasure();
  }
  window.addEventListener('resize', scheduleMeasure);
  window.addEventListener('scroll', scheduleMeasure, { passive: true });
  window.addEventListener('game-layout', scheduleMeasure);
  window.addEventListener('cat-react', react);
  motion.addEventListener('change', restartMotion);
  const observer = new ResizeObserver(scheduleMeasure);
  document.querySelectorAll('[data-perch]').forEach(el => observer.observe(el));
  measure();
  raf = requestAnimationFrame(tick);
  return { react, measure: scheduleMeasure, stop() { cancelAnimationFrame(raf); observer.disconnect(); } };
}
