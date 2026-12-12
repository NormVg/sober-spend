<template>
  <svg :viewBox="`0 0 ${N} ${N}`" class="qr" aria-hidden="true" shape-rendering="crispEdges">
    <rect v-for="(c, i) in cells" :key="i" :x="c[0]" :y="c[1]" width="1" height="1" />
  </svg>
</template>

<script setup lang="ts">
// A decorative QR (version 3 layout, seeded data, not a real code): finder squares, timing
// lines and an alignment square, so the pass reads like the app's without leading anywhere.
const N = 29;
let seed = 11;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const on = new Set<string>();
const reserved = new Set<string>();
const key = (x: number, y: number) => `${x},${y}`;
const square = (x0: number, y0: number, size: number, core: number) => {
  for (let i = 0; i < size; i++)
    for (let j = 0; j < size; j++) {
      const ring = i === 0 || j === 0 || i === size - 1 || j === size - 1;
      const c0 = (size - core) / 2;
      const inCore = i >= c0 && i < c0 + core && j >= c0 && j < c0 + core;
      if (ring || inCore) on.add(key(x0 + i, y0 + j));
    }
};
// finders, with their white separators reserved
for (const [x, y] of [
  [0, 0],
  [N - 7, 0],
  [0, N - 7],
] as const) {
  square(x, y, 7, 3);
  for (let i = -1; i <= 7; i++) for (let j = -1; j <= 7; j++) reserved.add(key(x + i, y + j));
}
// alignment square
square(N - 9, N - 9, 5, 1);
for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) reserved.add(key(N - 9 + i, N - 9 + j));
// timing lines
for (let i = 8; i < N - 8; i++) {
  if (i % 2 === 0) on.add(key(i, 6)).add(key(6, i));
  reserved.add(key(i, 6)).add(key(6, i));
}
// data
for (let x = 0; x < N; x++)
  for (let y = 0; y < N; y++) if (!reserved.has(key(x, y)) && rand() > 0.5) on.add(key(x, y));

const cells = [...on].map((k) => k.split(',').map(Number) as [number, number]);
</script>

<style scoped>
.qr {
  display: block;
  width: 100%;
  height: auto;
  fill: var(--ink);
}
</style>
