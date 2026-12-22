export function createTileMotion(board, tiles) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let layer, animations = [], generation = 0;
  function clear() {
    generation++;
    for (const a of animations) a.cancel();
    animations = [];
    layer?.remove(); layer = null;
    for (const tile of tiles) tile.classList.remove('pending');
  }
  async function animate(plan) {
    clear();
    if (reduced.matches || !plan) return;
    const token = generation;
    layer = document.createElement('div');
    layer.className = 'motion-layer';
    layer.setAttribute('aria-hidden', 'true');
    board.append(layer);
    const origin = layer.getBoundingClientRect();
    const rects = tiles.map(t => t.getBoundingClientRect());
    const moving = plan.tiles.filter(t => t.from !== t.to || plan.merged.includes(t.to));
    for (const to of new Set(moving.map(t => t.to))) tiles[to].classList.add('pending');
    for (const t of moving) {
      const from = rects[t.from], to = rects[t.to];
      const ghost = document.createElement('div');
      ghost.className = 'tile-ghost' + (t.value > 2048 ? ' high' : ''); ghost.dataset.value = String(t.value); ghost.textContent = t.value;
      Object.assign(ghost.style, { left: (from.left - origin.left) + 'px', top: (from.top - origin.top) + 'px',
        width: from.width + 'px', height: from.height + 'px' });
      layer.append(ghost);
      animations.push(ghost.animate([{ transform:'translate(0,0)' },
        { transform:'translate(' + (to.left - from.left) + 'px,' + (to.top - from.top) + 'px)' }],
        { duration:150, easing:'cubic-bezier(.2,.7,.25,1)', fill:'forwards' }));
    }
    await Promise.all(animations.map(a => a.finished.catch(() => {})));
    if (token !== generation) return;
    layer.remove(); layer = null; animations = [];
    for (const tile of tiles) tile.classList.remove('pending');
    const pop = [...plan.merged, plan.spawned].filter(i => i >= 0);
    for (const i of new Set(pop)) {
      animations.push(tiles[i].animate([{ transform:'scale(.78)' }, { transform:'scale(1.09)', offset:.65 },
        { transform:'scale(1)' }], { duration:plan.merged.includes(i) ? 190 : 170, easing:'ease-out' }));
    }
  }
  const onChange = () => { if (reduced.matches) clear(); };
  reduced.addEventListener('change', onChange);
  window.addEventListener('resize', clear);
  window.visualViewport?.addEventListener('resize', clear);
  function destroy() {
    clear();
    reduced.removeEventListener('change', onChange);
    window.removeEventListener('resize', clear);
    window.visualViewport?.removeEventListener('resize', clear);
  }
  return { animate, clear, destroy };
}
