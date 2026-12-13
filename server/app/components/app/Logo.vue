<template>
  <img
    class="logo"
    :src="variant === 'mark' ? '/logo-transparent.svg' : '/logo-tile.svg'"
    :width="size"
    :height="size"
    :alt="label ?? ''"
    :aria-hidden="label ? undefined : 'true'"
    decoding="async" />
</template>

<script setup lang="ts">
// The Sober Spend logo: a rupee dropping into a cutting chai. `tile` (the default) carries its
// own maroon background; `mark` has none. Decorative beside the wordmark; pass `label` alone.
withDefaults(defineProps<{ size?: number; variant?: 'tile' | 'mark'; label?: string }>(), {
  size: 32,
  variant: 'tile',
  label: undefined,
});
</script>

<style scoped>
.logo {
  display: block;
  flex: none;
}
</style>
