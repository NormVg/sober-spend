/**
 * Split: a bill lying on the table, cut into equal slices. Where the pointer sits along the
 * bill sets how many ways it is split, two to six; the slices slide apart or close up,
 * staggered outwards from the cut nearest the pointer, and the slice under it is bright:
 * your share. Every slice keeps its piece of the print rows, so the cuts read as cuts.
 * The slider is the gap between slices.
 */
const {
  Cam, clamp, fit, open, proj, prism, put, rings, facing, seg, solid, unproj,
  tdone, tset, tval, tween, disposer, mk, pointer, register,
} = HL;

const L = 176, D = 66, H = 7, R = 5, B = 1.6, MAX = 6, MIN = 2, REST = 3;
const X0 = -L / 2, Y0 = -D / 2;
const ROWS = [-20, -13, -6, 1, 8];

/** The slots' targets for n slices with gap g: [x0, x1] each; unused slots close up at the far end. */
function layout(n, g) {
  const total = L + (n - 1) * g, w = L / n, start = -total / 2;
  const out = [];
  for (let i = 0; i < MAX; i++) {
    if (i < n) { const a = start + i * (w + g); out.push([a, a + w]); }
    else out.push([start + total, start + total]);
  }
  return out;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gap = value, n = REST, mine = 0;

  // fitted to the widest pose: six slices at the largest gap
  const C = Cam(45, 0.5, 1.62);
  const wide = (L + (MAX - 1) * 14) / 2;
  fit(C, [[-wide, Y0, 0], [wide, -Y0, 0], [-wide, -Y0, 0], [wide, Y0, 0], [-wide, Y0, H], [wide, Y0, H]], 200, 172);
  const P = proj(C), front = facing(C);

  const g = mk("g", {}, svg);
  // the cut guides on the table, behind the slices
  const guides = mk("path", { class: "nf dash" }, g);
  const slots = [];
  for (let i = 0; i < MAX; i++) {
    const s = solid(g);
    const rows = mk("path", { class: "nf lo" }, s.g), total = mk("path", { class: "nf" }, s.g);
    const t = layout(REST, gap)[i];
    slots.push({ s, rows, total, a: tween(t[0]), b: tween(t[1]), drawn: "" });
  }

  function drawSlot(sl, a, b) {
    const key = a.toFixed(2) + b.toFixed(2);
    if (key === sl.drawn) return;
    sl.drawn = key;
    if (b - a < 2) { sl.s.g.setAttribute("display", "none"); return; }
    sl.s.g.removeAttribute("display");
    const [ring, inner] = rings(a, Y0, b, -Y0, Math.min(R, (b - a) / 2.2), Math.min(B, (b - a) / 4));
    put(sl.s, prism(P, front, ring, inner, 0, H));
    // its piece of the print: rows running across the whole bill, cut where the slice ends
    const lo = a + 4, hi = b - 4, along = (u0, u1, y) => (hi - lo > 2 ? seg(P(Math.max(u0, lo), y, H), P(Math.min(u1, hi), y, H)) : "");
    sl.rows.setAttribute("d", ROWS.map((y, k) => along(a + 4, b - 4 - (k % 2) * 6, y)).join(""));
    sl.total.setAttribute("d", along(a + 4, b - 4, 21));
  }

  function draw(now) {
    let moving = false;
    const cuts = [];
    slots.forEach((sl, i) => {
      const a = tval(sl.a, now), b = tval(sl.b, now);
      if (!tdone(sl.a, now) || !tdone(sl.b, now)) moving = true;
      drawSlot(sl, a, b);
      if (i > 0 && i < n) cuts.push(a);
    });
    guides.setAttribute("d", cuts.map((x) => open([P(x - gap / 2, Y0 - 10, 0), P(x - gap / 2, -Y0 + 10, 0)])).join(""));
    return moving;
  }

  const B2 = register(stage, (_dt, now) => draw(now));
  bag.add(B2.unregister);

  /** Splits n ways; the motion spreads out from slice `from`. */
  function apply(from) {
    const now = performance.now(), t = layout(n, gap);
    slots.forEach((sl, i) => {
      const delay = Math.abs(i - from) * 40;
      tset(sl.a, t[i][0], now, delay); tset(sl.b, t[i][1], now, delay);
      sl.s.sil.classList.toggle("hi", i === mine);
      sl.total.classList.toggle("hi", i === mine);
    });
    B2.wake();
  }

  function setPoint(p) {
    if (!p) { n = REST; mine = 0; read.textContent = "rest"; apply(0); return; }
    // the pointer on the table, which never moves: its place along the bill sets the ways
    const [x, y] = unproj(C, p[0], p[1], 0);
    if (Math.abs(y) > D * 1.6) { setPoint(null); return; }
    const f = clamp((x - X0) / L, 0, 0.999);
    const ways = MIN + Math.floor(f * (MAX - MIN + 1));
    const slice = clamp(Math.floor(f * ways), 0, ways - 1);
    if (ways === n && slice === mine) return;
    n = ways; mine = slice;
    read.textContent = `${n} ways`;
    apply(slice);
  }

  bag.add(pointer(stage, { move: setPoint, leave: () => setPoint(null) }));
  bag.add(() => svg.replaceChildren());
  apply(0);

  return {
    set: (v) => { gap = clamp(v, 0, 14); apply(mine); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "split",
  means: "A bill cut into equal slices: where the pointer sits along it sets how many ways, and your slice is bright.",
  rules: [1, 2, 3, 5],
  range: [3, 7, 14],
  tour: [[130, 190], [215, 175], [290, 140], null],
  mount,
});
