/**
 * Month: December laid flat, one tile a day, Monday first. Each day so far carries its receipts,
 * a stack as tall as what they cost; the days still to come are dim, empty tiles. Point at a
 * day and its stack lifts and fans, one slip from the next. At rest today is bright: the 13th.
 * The slider is how far a picked stack lifts.
 */
const {
  Cam, clamp, fit, proj, prism, put, rings, facing, solid, hull,
  tdone, tset, tval, tween, disposer, mk, pointer, register,
} = HL;

// what each day of December so far cost, one amount per receipt, in rupees
const DAYS = [
  [1140, 90], [860], [], [640, 210], [1200, 280, 540], [1600, 300, 720], [3400],
  [1180, 30], [999, 260], [340], [1500, 900], [480, 620], [921, 30],
];
const TODAY = 13, LEAD = 1; // the 1st is a Tuesday: one empty cell before it
const CELL = 26, TILE = 21, SLIP = 15, K = 0.006, MIN = 1.3, GAP = 1, SPREAD = 3.6;
const cellOf = (d) => { const c = d - 1 + LEAD; return [(c % 7 - 3) * CELL, (Math.floor(c / 7) - 2) * CELL]; };
/** A slip's small, fixed offset in its pile, so a stack reads as paper, not a block. */
const jog = (d, i) => [((d * 7 + i * 5) % 5 - 2) * 0.7, ((d * 3 + i * 11) % 5 - 2) * 0.7];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value, picked = -1;

  // fitted to the highest pose: the 7th's stack lifted and fanned at the slider's far end
  const C = Cam(45, 0.5, 1.66);
  const tall = 3400 * K + 24 + SPREAD * 2, x0 = -3.5 * CELL, x1 = 3.5 * CELL, y0 = -2.5 * CELL, y1 = 2.5 * CELL;
  fit(C, [[x0, y0, 0], [x1, y1, 0], [x0, y1, 0], [x1, y0, 0], [x0, y0, tall], [x1, y0, tall]], 200, 172);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // paint from the far corner to the near one: ascending x + y, each tile before its slips
  const days = Array.from({ length: 31 }, (_, i) => i + 1)
    .map((d) => ({ d, c: cellOf(d) }))
    .sort((a, b) => a.c[0] + a.c[1] - (b.c[0] + b.c[1]));
  const by = {};
  for (const day of days) {
    const [cx, cy] = day.c, h = TILE / 2;
    const tile = solid(g);
    const [ring, inner] = rings(cx - h, cy - h, cx + h, cy + h, 3.5, 1.2);
    put(tile, prism(P, front, ring, inner, -2, 0));
    if (day.d > TODAY) { tile.sil.classList.add("lo"); tile.cr.classList.add("lo"); }
    let z = 0;
    const slips = (DAYS[day.d - 1] || []).map((amt, i) => {
      const t = Math.max(MIN, amt * K), [jx, jy] = jog(day.d, i), s = SLIP / 2;
      const [sr, si] = rings(cx + jx - s, cy + jy - s, cx + jx + s, cy + jy + s, 2.5, 0.9);
      const slip = { s: solid(g), sr, si, z0: z, t, lift: tween(0), drawn: "" };
      z += t + GAP;
      return slip;
    });
    // its rest silhouette, from the tile to the top of the stack: what the pointer is tested against
    const area = hull([z, 0].flatMap((zz) => [[-h, -h], [h, -h], [h, h], [-h, h]].map(([u, v]) => P(cx + u, cy + v, zz))));
    by[day.d] = { ...day, tile, slips, area };
  }

  function draw(now) {
    let moving = false;
    for (const day of days) for (const [i, sl] of by[day.d].slips.entries()) {
      const up = tval(sl.lift, now);
      if (!tdone(sl.lift, now)) moving = true;
      const z0 = sl.z0 + up * (lift + i * SPREAD), key = z0.toFixed(2);
      if (key === sl.drawn) continue;
      sl.drawn = key;
      put(sl.s, prism(P, front, sl.sr, sl.si, z0, z0 + sl.t));
    }
    return moving;
  }
  const loop = register(stage, (_dt, now) => draw(now));
  bag.add(loop.unregister);

  /** Lifts the picked day's stack, slip by slip outward from the bottom; lowers the rest. */
  function apply() {
    const now = performance.now(), lit = picked < 0 ? TODAY : picked;
    for (const day of days) {
      const it = by[day.d];
      it.slips.forEach((sl, i) => {
        tset(sl.lift, day.d === picked ? 1 : 0, now, i * 40);
        sl.s.sil.classList.toggle("hi", day.d === lit);
      });
      // an empty day lights its tile instead; a day still to come gives up its dim stroke while lit
      const tileLit = day.d === lit && !it.slips.length;
      it.tile.sil.classList.toggle("hi", tileLit);
      if (day.d > TODAY) it.tile.sil.classList.toggle("lo", !tileLit);
    }
    loop.wake();
  }

  /** The point inside a polygon of screen points, by crossings. */
  const inside = (p, poly) => {
    let hit = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [ax, ay] = poly[i], [bx, by2] = poly[j];
      if (ay > p[1] !== by2 > p[1] && p[0] < ((bx - ax) * (p[1] - ay)) / (by2 - ay) + ax) hit = !hit;
    }
    return hit;
  };
  function setPoint(p) {
    let next = -1;
    // the nearest day whose rest silhouette holds the pointer: the last painted wins
    if (p) for (const day of days) if (inside(p, by[day.d].area)) next = day.d;
    if (next === picked) return;
    picked = next;
    read.textContent = picked < 0 ? "rest" : String(picked).padStart(2, "0");
    apply();
  }

  bag.add(pointer(stage, { move: setPoint, leave: () => setPoint(null) }));
  bag.add(() => svg.replaceChildren());
  read.textContent = "rest";
  apply();

  return {
    set: (v) => { lift = clamp(v, 6, 24); for (const d of days) for (const sl of by[d.d].slips) sl.drawn = ""; loop.wake(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "month",
  means: "December laid flat: each day so far carries its receipts, stacked as tall as they cost. Point at a day to lift its stack.",
  rules: [1, 2, 4, 5],
  range: [6, 14, 24],
  tour: [[200, 120], [150, 170], [260, 160], null],
  mount,
});
