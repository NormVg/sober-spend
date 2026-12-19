<template>
  <component :is="as" class="receipt" :class="{ small }"><slot /></component>
</template>

<script setup lang="ts">
/** The site's card: a paper receipt with a torn bottom edge, as the app gives money. */
withDefaults(defineProps<{ small?: boolean; as?: string }>(), { small: false, as: 'div' });
</script>

<style scoped>
.receipt {
  display: block;
  background: var(--paper);
  border: 1px solid var(--hair);
  border-bottom: 0;
  border-radius: 8px 8px 0 0;
  padding: 22px 24px 32px;
  color: var(--fg);
  /* the torn edge: a row of teeth cut from the bottom */
  mask: conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) 50% / 14px 100%;
}
.small {
  padding: 18px 18px 28px;
}
</style>
