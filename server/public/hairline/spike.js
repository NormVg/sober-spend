/**
 * Spike: a bill spike on a heavy round base, seven receipts pushed down onto
 * it and fanned the way they land. The slip under the pointer rides up the
 * spike and swings round to face you; the ones above it lift to make room,
 * staggered outwards from it. Each slip has its print rows and a torn end; the
 * one on top carries the bright total at rest. The slider is the stagger, in ms.
 */
const {
  Cam,
  circ,
  clamp,
  fillet,
  fit,
  hull,
  open,
  poly,
  proj,
  rad,
  ringAt,
  seg,
  tdone,
  tset,
  tval,
  tween,
  disposer,
  mk,
  pointer,
  register,
} = HL;

const N = 7,
  GZ = 8,
  Z0 = 12,
  OPEN = 30,
  RISE = 15,
  READ = -45;
const W = 21,
  TOP = -11,
  LEN = 64,
  TEETH = 6,
  TK = 1.3;
const BR = 27,
  BH = 8,
  RR = 1.7,
  TIP = Z0 + (N - 1) * GZ + OPEN + 22;
// the fan as they landed: not even, not symmetric
const REST = [-118, -84, -61, -22, 6, 41, 63];

/** A receipt's outline in its own plane, the hole at (0, 0): a strip with a torn end, corners filleted. */
const SHAPE = (() => {
  const pts = [
    [-W, TOP],
    [W, TOP],
    [W, LEN],
  ];
  for (let k = 1; k < TEETH * 2; k++) pts.push([W - (k * W) / TEETH, LEN + (k % 2 ? 4 : 0)]);
  pts.push([-W, LEN]);
  return fillet(
    pts,
    pts.map((_, i) => (i < 2 ? 3 : 0.6)),
  );
})();
const ROWS = [
  [8, 16],
  [14, 10],
  [20, 14],
  [26, 8],
  [32, 12],
];

/** Slip i at angle th (degrees) and height z: its paths. */
function pose(P, th, z) {
  const c = Math.cos(rad(th)),
    s = Math.sin(rad(th));
  const w = (u, v, dz = 0) => P(u * c - v * s, u * s + v * c, z + dz);
  return {
    back: poly(SHAPE.map(([u, v]) => w(u, v, -TK))),
    face: poly(SHAPE.map(([u, v]) => w(u, v))),
    hole: poly(circ(2.6, 12).map((q) => w(q.u, q.v))),
    rows: ROWS.map(
      ([v, half]) => seg(w(-W + 6, v), w(-W + 6 + half * 1.6, v)) + seg(w(W - 11, v), w(W - 6, v)),
    ).join(''),
    total: seg(w(-W + 6, 46), w(W - 6, 46)) + seg(w(W - 16, 52), w(W - 6, 52)),
  };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;

  // fitted with the top slip lifted and every slip at full reach, so no pose leaves the frame
  const C = Cam(45, 0.5, 2.05);
  const reach = [];
  for (const th of REST.concat(READ)) {
    const c = Math.cos(rad(th)),
      s = Math.sin(rad(th));
    for (const [u, v] of [
      [-W, TOP],
      [W, TOP],
      [-W, LEN + 4],
      [W, LEN + 4],
    ])
      for (const z of [Z0, Z0 + (N - 1) * GZ + OPEN]) reach.push([u * c - v * s, u * s + v * c, z]);
  }
  fit(
    C,
    reach.concat([
      [0, 0, TIP],
      [-BR, -BR, 0],
      [BR, BR, 0],
    ]),
    200,
    166,
  );
  const P = proj(C);

  const g = mk('g', {}, svg);
  // the base: a heavy disc, a rim crease, and the collar the spike stands in
  const base = circ(BR, 40),
    rim = circ(BR - 2.2, 40),
    collar = circ(4.2, 16);
  mk('path', { d: poly(hull(ringAt(P, base, 0).concat(ringAt(P, base, BH)))), class: 'sil' }, g);
  mk('path', { d: poly(ringAt(P, rim, BH)), class: 'nf lo' }, g);
  mk(
    'path',
    { d: poly(hull(ringAt(P, collar, BH).concat(ringAt(P, collar, BH + 3)))), class: 'sil' },
    g,
  );

  const rod = circ(RR, 12);
  const piece = (z0, z1) => poly(hull(ringAt(P, rod, z0).concat(ringAt(P, rod, z1))));
  const below = mk('path', { class: 'sil' }, g);

  const slips = [];
  for (let i = 0; i < N; i++) {
    const grp = mk('g', {}, g);
    const back = mk('path', { class: 'lo' }, grp),
      face = mk('path', { class: 'sil' }, grp);
    const rows = mk('path', { class: 'nf lo' }, grp),
      total = mk('path', { class: 'nf' + (i === N - 1 ? ' hi' : '') }, grp);
    const hole = mk('path', { class: 'nf lo' }, grp);
    // the spike above this slip, up to the next one (or the tip): painted over this slip, under the next
    const up = mk('path', { class: 'sil' }, grp);
    slips.push({
      back,
      face,
      rows,
      total,
      hole,
      up,
      a: tween(REST[i]),
      z: tween(Z0 + i * GZ),
      drawn: '',
    });
  }
  const tip = mk('path', { class: 'sil' }, g);

  // hit test on the rest pose: the slip whose resting centre is nearest the pointer, within reach
  const centre = (i) => {
    const th = rad(REST[i]),
      m = LEN / 2.4;
    return P(-Math.sin(th) * m, Math.cos(th) * m, Z0 + i * GZ);
  };
  const centres = slips.map((_, i) => centre(i)),
    hub = P(0, 0, Z0 + 3 * GZ);
  function hit([x, y]) {
    if (Math.hypot(x - hub[0], (y - hub[1]) * 1.4) > 150) return -1;
    let best = -1,
      d = 1e9;
    centres.forEach((c, i) => {
      const e = Math.hypot(x - c[0], y - c[1]);
      if (e < d) {
        d = e;
        best = i;
      }
    });
    return best;
  }

  function draw(now) {
    let moving = false,
      last = BH + 3;
    const zs = slips.map((s) => tval(s.z, now));
    below.setAttribute('d', piece(BH + 3, zs[0]));
    slips.forEach((s, i) => {
      const th = tval(s.a, now),
        z = zs[i],
        key = th.toFixed(2) + z.toFixed(2);
      if (!tdone(s.a, now) || !tdone(s.z, now)) moving = true;
      if (key === s.drawn) return;
      s.drawn = key;
      const q = pose(P, th, z);
      s.back.setAttribute('d', q.back);
      s.face.setAttribute('d', q.face);
      s.rows.setAttribute('d', q.rows);
      s.total.setAttribute('d', q.total);
      s.hole.setAttribute('d', q.hole);
      s.up.setAttribute('d', piece(z, i < N - 1 ? zs[i + 1] - TK : z + 6));
      last = z;
    });
    const top = zs[N - 1];
    tip.setAttribute(
      'd',
      poly(hull(ringAt(P, rod, top + 6).concat([P(0, 0, Math.max(TIP, top + 24))]))),
    );
    return moving || last < 0;
  }

  const B = register(stage, (_dt, now) => draw(now));
  bag.add(B.unregister);

  let act = -1;
  /** Pulls slip a up the spike (-1 lets it settle). The stagger spreads out from the slip pulled, or the one let go. */
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(),
      from = a >= 0 ? a : act;
    act = a;
    slips.forEach((s, i) => {
      const delay = Math.abs(i - from) * stag;
      const z = Z0 + i * GZ + (a < 0 ? 0 : i > a ? OPEN : i === a ? RISE : 0);
      tset(s.a, i === a ? READ : REST[i], now, delay);
      tset(s.z, z, now, delay);
      s.face.classList.toggle('hi', i === a);
      s.total.classList.toggle('hi', a < 0 ? i === N - 1 : i === a);
    });
    read.textContent = a < 0 ? 'rest' : String(N - a).padStart(2, '0');
    B.wake();
  }

  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => {
      stag = clamp(v, 0, 120);
    },
    destroy: bag.dispose,
  };
}

hairline({
  name: 'spike',
  means:
    'Receipts on a bill spike: the slip under the pointer rides up and turns to face you, and the ones above it lift away.',
  rules: [1, 2, 5, 9],
  range: [0, 45, 90],
  tour: [[150, 190], [250, 150], [200, 105], null],
  mount,
});
