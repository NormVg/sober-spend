<template>
  <svg
    :viewBox="`0 0 ${n + 2} ${n + 2}`"
    class="qr"
    role="img"
    :aria-label="label"
    shape-rendering="crispEdges">
    <rect :width="n + 2" :height="n + 2" :fill="bg" />
    <path :d="path" :fill="fg" transform="translate(1 1)" />
  </svg>
</template>

<script setup lang="ts">
import createQr from 'qrcode-generator';

/** A real, scannable QR code: dark modules on a light field so any camera can read it. */
const props = withDefaults(
  defineProps<{ value: string; label: string; fg?: string; bg?: string }>(),
  {
    fg: '#0B0909',
    bg: '#FFD3DE',
  },
);
const qr = computed(() => {
  const q = createQr(0, 'M');
  q.addData(props.value);
  q.make();
  return q;
});
const n = computed(() => qr.value.getModuleCount());
const path = computed(() => {
  let d = '';
  for (let y = 0; y < n.value; y++)
    for (let x = 0; x < n.value; x++) if (qr.value.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  return d;
});
</script>

<style scoped>
.qr {
  display: block;
  width: 100%;
  height: auto;
  border-radius: 8px;
}
</style>
