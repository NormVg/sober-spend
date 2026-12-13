<template>
  <!-- eslint-disable-next-line vue/no-v-html -- trusted, generated artwork (utils/icons.ts) -->
  <svg
    class="icon"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    v-html="markup" />
</template>

<script setup lang="ts">
/** A Reicon icon by what it means in the app. Outline, or filled for an active state. */
const props = withDefaults(defineProps<{ name: IconName; size?: number; filled?: boolean }>(), {
  size: 20,
  filled: false,
});
const markup = computed(() => {
  const art = ICONS[props.name] as { O: string; F?: string };
  return (props.filled && art.F) || art.O;
});
</script>

<style scoped>
.icon {
  flex: none;
  display: block;
}
</style>
