/**
 * Net: one column per friend, standing in the ledger line. Each group you share is one block:
 * above the line when it's coming to you, hanging below when you owe. Point at a friend and
 * their blocks fold into one, as tall as what's left: one number per person. At rest, Riya's
 * column is bright: up on the trip, down on the flat. The slider is the height of a rupee.
 */
const {
  Cam, clamp, fit, poly, proj, prism, put, rings, rrect, ringAt, facing, solid, open, run,
  tdone, tset, tval, tween, disposer, mk, pointer, register,
} = HL;

// amounts in rupees, one per group; the column's net is their sum
const FRIENDS = [
  { id: "aman", parts: [2400] },
  { id: "riya", parts: [1130, -280] },
  { id: "kabir", parts: [-320] },
  { id: "meera", parts: [600, -600] },
];
const REST = 1; // riya: the column that nets
const W = 30, R = 6, B = 1.6, STEP = 50, GAP = 2.4, FLAT = 1.6;
/** Half the opening at the line: blocks above start over it, blocks below hang under it. */
const SLOT = 3;
const xOf = (i) => (i - (FRIENDS.length - 1) / 2) * STEP;

/** Each block's [z0, z1] at rest: positives stacked up from the line, negatives down from it. */
function restSpans(parts, k) {
  let up = SLOT, down = -SLOT;
  return parts.map((v) => {
    const h = Math.abs(v) * k;
    if (v >= 0) { const s = [up, up + h]; up += h + GAP; return s; }
    const s = [down - h, down]; down -= h + GAP; return s;
  });
}
/** Folded: every block lands on the net block, so the column reads as one. */
function netSpan(parts, k) {
  const net = parts.reduce((s, v) => s + v, 0) * k;
  return net > 0 ? [SLOT, SLOT + net] : net < 0 ? [net - SLOT, -SLOT] : [-FLAT / 2, FLAT / 2];
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let k = value, picked = -1;

  // fitted to the tallest pose at the slider's far end: Aman's 2,400 at the largest scale
  const C = Cam(45, 0.5, 1.72);
  const top = 2400 * 0.028 + SLOT, bottom = -(600 * 0.028 + SLOT);
  const x0 = xOf(0) - W / 2 - 14, x1 = xOf(FRIENDS.length - 1) + W / 2 + 14, y0 = -W / 2 - 14, y1 = W / 2 + 14;
  fit(C, [[x0, y0, top], [x1, y1, bottom], [x0, y1, bottom], [x1, y0, top], [x0, y0, bottom], [x1, y1, top]], 200, 160);
  const P = proj(C), front = facing(C);

  const g = mk("g", {}, svg);
  // the ledger line: a dashed plane round the row, behind everything
  mk("path", { class: "nf dash", d: poly(rrect(x0, y0, x1, y1, 12, 4).map((s) => P(s.u, s.v, 0))) }, g);

  const cols = FRIENDS.map((f, i) => {
    const cx = xOf(i);
    const [ring, inner] = rings(cx - W / 2, -W / 2, cx + W / 2, W / 2, R, B);
    const make = (j) => {
      const s = restSpans(f.parts, k)[j];
      return { j, s: solid(g), z0: tween(s[0]), z1: tween(s[1]), drawn: "" };
    };
    // below the line first; then the line itself crossing the column; then what stands above it
    const idx = f.parts.map((_, j) => j);
    const below = idx.filter((j) => f.parts[j] < 0).map(make);
    const [lr] = rings(cx - W / 2 - 4, -W / 2 - 4, cx + W / 2 + 4, W / 2 + 4, R + 3, 1);
    mk("path", { class: "nf dash", d: open(ringAt(P, run(lr, front), 0)) }, g);
    const above = idx.filter((j) => f.parts[j] >= 0).map(make);
    return { f, cx, ring, inner, blocks: [...below, ...above] };
  });

  function draw(now) {
    let moving = false;
    for (const c of cols) for (const b of c.blocks) {
      let z0 = tval(b.z0, now), z1 = tval(b.z1, now);
      if (!tdone(b.z0, now) || !tdone(b.z1, now)) moving = true;
      if (z1 - z0 < FLAT) z1 = z0 + FLAT;
      const key = z0.toFixed(2) + z1.toFixed(2);
      if (key === b.drawn) continue;
      b.drawn = key;
      put(b.s, prism(P, front, c.ring, c.inner, z0, z1));
    }
    return moving;
  }
  const loop = register(stage, (_dt, now) => draw(now));
  bag.add(loop.unregister);

  /** Folds the picked column, unfolds the rest; blocks move outward from the line. */
  function apply() {
    const now = performance.now(), lit = picked < 0 ? REST : picked;
    cols.forEach((c, i) => {
      const rest = restSpans(c.f.parts, k), folded = netSpan(c.f.parts, k);
      c.blocks.forEach((b, n) => {
        const t = i === picked ? folded : rest[b.j];
        const delay = Math.abs(n - c.blocks.length / 2) * 40;
        tset(b.z0, t[0], now, delay); tset(b.z1, t[1], now, delay);
        b.s.sil.classList.toggle("hi", i === lit);
      });
    });
    loop.wake();
  }

  // hit test against the rest pose: each column's screen x at the line, within the figure's band
  const centres = cols.map((c) => P(c.cx, 0, 0)[0]);
  const spacing = Math.abs(centres[1] - centres[0]);
  const band = [P(x0, y0, top)[1] - 12, P(x1, y1, bottom)[1] + 12];
  function setPoint(p) {
    let next = -1;
    if (p && p[1] > band[0] && p[1] < band[1]) {
      let best = Infinity;
      centres.forEach((sx, i) => { const d = Math.abs(sx - p[0]); if (d < best) { best = d; next = i; } });
      if (best > spacing * 0.75) next = -1;
    }
    if (next === picked) return;
    picked = next;
    read.textContent = picked < 0 ? "rest" : cols[picked].f.id;
    apply();
  }

  bag.add(pointer(stage, { move: setPoint, leave: () => setPoint(null) }));
  bag.add(() => svg.replaceChildren());
  read.textContent = "rest";
  apply();

  return {
    set: (v) => { k = clamp(v, 0.012, 0.028); apply(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "net",
  means: "A column per friend in the ledger line: groups above are owed to you, below you owe. Point at one and it folds to one number.",
  rules: [1, 2, 4, 5],
  range: [0.012, 0.019, 0.028],
  tour: [[118, 140], [178, 160], [262, 195], null],
  mount,
});
