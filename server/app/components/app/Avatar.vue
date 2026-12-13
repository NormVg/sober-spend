<template>
  <span
    class="avatar"
    :style="{
      width: `${size}px`,
      height: `${size}px`,
      color,
      background: `${color}29`,
      fontSize: `${Math.round(size * 0.38)}px`,
    }"
    aria-hidden="true"
    >{{ initials }}</span
  >
</template>

<script setup lang="ts">
/** A person as their initials on their steady color. */
const props = withDefaults(defineProps<{ name: string; size?: number }>(), { size: 36 });
const color = computed(() => personColor(props.name));
const initials = computed(() =>
  props.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join(''),
);
</script>

<style scoped>
.avatar {
  flex: none;
  display: inline-grid;
  place-items: center;
  border-radius: 50%;
  font-weight: 800;
  letter-spacing: -0.02em;
}
</style>
