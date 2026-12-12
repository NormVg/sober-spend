<template>
  <svg :viewBox="`0 0 ${N} ${N}`" class="qr" aria-hidden="true" shape-rendering="crispEdges">
    <rect v-for="(c, i) in cells" :key="i" :x="c[0]" :y="c[1]" width="1" height="1" />
  </svg>
</template>

<script setup lang="ts">
// A decorative QR-like pattern (deterministic, not a real code): three finder squares and
// seeded modules, so the pass looks like the app's without leading anywhere.
const N = 25;
let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const finder = (x: number, y: number) => {
  const out: [number, number][] = [];
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 7; j++) {
      const ring = i === 0 || i === 6 || j === 0 || j === 6;
      const core = i >= 2 && i <= 4 && j >= 2 && j <= 4;
      if (ring || core) out.push([x + i, y + j]);
    }
  return out;
};
const inFinder = (x: number, y: number) =>
  (x < 8 && y < 8) || (x >= N - 8 && y < 8) || (x < 8 && y >= N - 8);
const cells: [number, number][] = [...finder(0, 0), ...finder(N - 7, 0), ...finder(0, N - 7)];
for (let x = 0; x < N; x++)
  for (let y = 0; y < N; y++) if (!inFinder(x, y) && rand() > 0.52) cells.push([x, y]);
</script>

<style scoped>
.qr {
  width: 100%;
  height: auto;
  fill: var(--ink);
}
</style>
