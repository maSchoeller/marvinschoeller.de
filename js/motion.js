(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  const figs = [...document.querySelectorAll('.fig, .limits ul')];
  const hero = document.getElementById('knoten');

  if (!('IntersectionObserver' in window) || reduce) {
    figs.forEach((f) => f.classList.add('in'));
    if (hero) hero.classList.add('is-done');
    return;
  }

  root.classList.add('anim');

  /* Diagramme: spielen einmal ab, sobald sie im Bild sind */
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.3 });
  figs.forEach((f) => io.observe(f));

  /* Wiederholen, wenn jemand die Zeile berührt */
  document.querySelectorAll('.row').forEach((row) => {
    const fig = row.querySelector('.fig');
    let last = 0;
    const again = (e) => {
      if (e.pointerType !== 'mouse' || !fig.classList.contains('in') || performance.now() - last < 3000) return;
      last = performance.now();
      fig.classList.remove('in');
      void fig.getBoundingClientRect();
      requestAnimationFrame(() => fig.classList.add('in'));
    };
    row.addEventListener('pointerenter', again);
  });

  /* Hero: Knäuel wird Linie */
  if (!hero) return;
  const svg = hero.querySelector('svg');
  const ns = 'http://www.w3.org/2000/svg';
  const nodes = [...svg.querySelectorAll('.node')];
  const P1 = nodes.map((n) => [+n.getAttribute('cx'), +n.getAttribute('cy')]);
  const P0 = [[410, 70], [90, 300], [300, 140], [150, 80], [480, 260], [240, 330], [60, 150], [370, 310], [500, 130]];
  const tangle = [[0,2],[2,6],[6,4],[4,1],[1,3],[3,8],[8,5],[5,0],[7,2],[7,3],[1,8],[6,7],[4,3]];
  const gT = svg.querySelector('#tangle');
  const tl = tangle.map(([a, b]) => { const l = document.createElementNS(ns, 'line'); l.setAttribute('class', 'edge-t'); gT.appendChild(l); return [l, a, b]; });
  const chain = [...svg.querySelectorAll('.edge-c')].map((l) => [l, +l.dataset.a, +l.dataset.b]);
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const band = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a)));
  const pos = [];
  const draw = (k) => {
    const e = ease(band(k, 0.12, 0.8));
    nodes.forEach((n, i) => {
      const x = P0[i][0] + (P1[i][0] - P0[i][0]) * e, y = P0[i][1] + (P1[i][1] - P0[i][1]) * e;
      pos[i] = [x, y]; n.setAttribute('cx', x); n.setAttribute('cy', y);
    });
    const set = (arr, op) => arr.forEach(([l, a, b]) => {
      l.setAttribute('x1', pos[a][0]); l.setAttribute('y1', pos[a][1]); l.setAttribute('x2', pos[b][0]); l.setAttribute('y2', pos[b][1]);
      l.style.opacity = op;
    });
    set(tl, 0.55 * (1 - band(k, 0.45, 0.85)));
    set(chain, band(k, 0.8, 1));
    nodes.forEach((n, i) => { if (i > 4) n.style.opacity = 1 - band(k, 0.55, 0.9); });
    svg.querySelectorAll('.guide').forEach((g) => { g.style.opacity = band(k, 0.9, 1); });
  };
  let raf = 0, running = false;
  const play = () => {
    if (running) return;
    running = true; hero.classList.remove('is-done');
    const t0 = performance.now(), dur = 3200;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur);
      draw(k);
      if (k < 1) raf = requestAnimationFrame(step);
      else { running = false; hero.classList.add('is-done'); svg.querySelectorAll('[style]').forEach((el) => el.removeAttribute('style')); nodes.forEach((n, i) => { n.setAttribute('cx', P1[i][0]); n.setAttribute('cy', P1[i][1]); }); }
    };
    draw(0);
    raf = requestAnimationFrame(step);
  };
  draw(0);
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); setTimeout(play, 500); } }, { threshold: 0.3 }).observe(hero);
  const btn = document.getElementById('nochmal');
  if (btn) btn.addEventListener('click', () => { cancelAnimationFrame(raf); running = false; play(); });
})();
