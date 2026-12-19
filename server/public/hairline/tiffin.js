/**
 * Tiffin: a four-tier tiffin carrier between two rails, a lid and a knob on top, the handle
 * across. Each tier holds one kind of money as coin stacks: spent (uneven stacks), shared
 * (three equal ones), owed (two), planned (one thin stack). Point at a tier and everything
 * above it lifts, staggered outwards from it, so you look inside. At rest the owed tier is
 * half open and bright. The slider is how far the stack lifts.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, proj, prism, put, rings, ringAt, rrect, run, solid,
  tween, tset, tval, tdone, disposer, mk, pointer, reflect, register,
} = HL;

const N = 4, R = 46, H = 20, B = 2.2, LIDH = 6, KR = 7, KH = 5;
const RY = R + 6, RW = 2.6, MAXLIFT = 36, ZR = N * H + LIDH + MAXLIFT + 10, HB = 4;
const NAMES = ["spent", "shared", "owed", "planned"];
const REST_TIER = 2, REST_OPEN = 0.8, STEP = 45;
/** Coin stacks in each tier, bottom tier first: [x, y, height]. */
const COINS = [
  [[-16, -12, 13], [8, -18, 8], [14, 6, 16], [-8, 14, 6]],
  [[-18, 2, 11], [2, -14, 11], [12, 12, 11]],
  [[-8, -8, 15], [12, 10, 7]],
  [[0, 0, 4]],
];

/** A run of points ordered left to right on screen. */
const LR = (pts) => (pts[0][0] <= pts[pts.length - 1][0] ? pts : pts.slice().reverse());

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value;

  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-RY, -RY, 0], [RY, RY, 0], [0, -RY, ZR + HB], [0, RY, ZR + HB], [-R, R, 0], [R, -R, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const outer = rrect(-R, -R, R, R, R, 14), inner = rrect(-R + B, -R + B, R - B, R - B, R - B, 14);
  const lidRing = rrect(-R - 1, -R - 1, R + 1, R + 1, R + 1, 14);
  const lidIn = rrect(-R + 0.8, -R + 0.8, R - 0.8, R - 0.8, R - 0.8, 14);
  const [knob, knobIn] = rings(-KR, -KR, KR, KR, KR, 1.2);
  const fIn = run(inner, front), fOut = run(outer, front), bIn = run(inner, (q) => !front(q));

  const g = mk("g", {}, svg);
  reflect(svg, g, P, front, outer, 0, 14);

  // the back rail, behind everything
  const rail = (y) => rings(-RW, y - RW, RW, y + RW, RW, 0.8);
  const back = solid(g);
  put(back, prism(P, front, ...rail(-RY), 2, ZR));

  /** One tier: its far body, the coins inside, then its near wall over them. */
  const tiers = COINS.map((coins) => {
    const grp = mk("g", {}, g);
    const body = mk("path", { class: "sil" }, grp), rim = mk("path", { class: "nf" }, grp);
    const seam = mk("path", { class: "nf lo" }, grp);
    const stacks = coins.map(([x, y, h]) => {
      const s = solid(grp), bands = mk("path", { class: "nf lo" }, grp);
      return { x, y, h, s, bands, ring: rings(x - 6, y - 6, x + 6, y + 6, 6, 1) };
    });
    const fill = mk("path", { class: "fo" }, grp), lip = mk("path", { class: "nf lo" }, grp);
    const topF = mk("path", { class: "nf lo" }, grp), inF = mk("path", { class: "nf" }, grp);
    const edge = mk("path", { class: "nf sil" }, grp);
    return { body, rim, seam, stacks, fill, lip, topF, inF, edge, t: tween(0), z: -1 };
  });

  const lid = solid(g), knobS = solid(g);
  const lidT = tween(0);
  const frontRail = solid(g);
  put(frontRail, prism(P, front, ...rail(RY), 2, ZR));
  const handle = solid(g);
  put(handle, prism(P, front, ...rings(-RW, -RY - RW, RW, RY + RW, RW, 0.8), ZR, ZR + HB));

  function drawTier(tr, z0) {
    if (tr.z === z0) return;
    tr.z = z0;
    const z1 = z0 + H;
    tr.body.setAttribute("d", poly(hull(ringAt(P, outer, z0).concat(ringAt(P, outer, z1)))));
    tr.rim.setAttribute("d", poly(ringAt(P, inner, z1)));
    tr.seam.setAttribute("d", open(ringAt(P, bIn, z0 + 2)));
    for (const st of tr.stacks) {
      const zb = z0 + 2;
      put(st.s, prism(P, front, st.ring[0], st.ring[1], zb, zb + st.h));
      const fr = run(st.ring[0], front);
      let d = "";
      for (let k = 3; k < st.h; k += 3) d += open(ringAt(P, fr, zb + k));
      st.bands.setAttribute("d", d);
    }
    const iF = LR(ringAt(P, fIn, z1)), oT = LR(ringAt(P, fOut, z1)), oB = LR(ringAt(P, fOut, z0));
    tr.fill.setAttribute("d", poly([...iF, oT[oT.length - 1], ...oB.slice().reverse(), oT[0]]));
    tr.lip.setAttribute("d", open(LR(ringAt(P, fOut, z1 - 4))));
    tr.topF.setAttribute("d", open(oT));
    tr.inF.setAttribute("d", open(iF));
    tr.edge.setAttribute("d", open([oT[0], ...oB, oT[oT.length - 1]]));
  }

  let lidZ = -1;
  function drawLid(z) {
    if (z === lidZ) return;
    lidZ = z;
    put(lid, prism(P, front, lidRing, lidIn, z, z + LIDH));
    put(knobS, prism(P, front, knob, knobIn, z + LIDH, z + LIDH + KH));
  }

  /** Heights from the bottom up: each tier sits on the one below, or higher if it is lifted. */
  function draw(now) {
    let floor = 0;
    tiers.forEach((tr, i) => {
      const z = Math.max(i * H + tval(tr.t, now), floor);
      drawTier(tr, Math.round(z * 100) / 100);
      floor = z + H;
    });
    drawLid(Math.round(Math.max(N * H + tval(lidT, now), floor) * 100) / 100);
  }

  const L = register(stage, (_dt, now) => {
    draw(now);
    return tiers.some((tr) => !tdone(tr.t, now)) || !tdone(lidT, now);
  });
  bag.add(L.unregister);

  // hit bands: the closed stack's front edge, tier by tier. They never move, and nothing draws them.
  const c = R * Math.SQRT1_2;
  const yAt = (z) => P(c, c, z)[1];
  const cx = P(0, 0, 0)[0], half = P(R, -R, 0)[0] - cx;
  function hit([x, y]) {
    if (Math.abs(x - cx) > half + 4) return -1;
    if (y > yAt(0) + 6 || y < yAt(ZR + HB) - 10) return -1;
    return clamp(Math.floor((yAt(0) - y) / (yAt(0) - yAt(H))), 0, N - 1);
  }

  let act = null;
  /** Opens tier a by `amount` (everything above it lifts); a < 0 goes back to rest. */
  function setActive(a) {
    const open = a < 0 ? REST_TIER : a, amount = a < 0 ? lift * REST_OPEN : lift;
    const key = a + ":" + amount;
    if (key === act) return;
    act = key;
    const now = performance.now();
    tiers.forEach((tr, i) => {
      tset(tr.t, i > open ? amount : 0, now, Math.abs(i - open) * STEP);
      const on = i === open;
      tr.body.classList.toggle("hi", on); tr.body.classList.toggle("sil", !on);
      tr.edge.classList.toggle("hi", on); tr.edge.classList.toggle("sil", !on);
    });
    tset(lidT, amount, now, (N - open) * STEP);
    read.textContent = a < 0 ? "rest" : NAMES[a];
    L.wake();
  }

  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { lift = v; const a = act; act = null; setActive(a && !a.startsWith("-") ? Number(a.split(":")[0]) : -1); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "tiffin",
  means: "A tiffin of money, one tier each for spent, shared, owed and planned: point at one and the stack lifts to show it.",
  rules: [1, 2, 5, 6],
  range: [18, 26, 36],
  tour: [[200, 250], [200, 150], [200, 205], null],
  mount,
});
