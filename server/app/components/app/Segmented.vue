<template>
  <div class="seg" role="radiogroup" :aria-label="label">
    <button
      v-for="o in options"
      :key="o.value"
      type="button"
      role="radio"
      :aria-checked="o.value === modelValue"
      :class="{ on: o.value === modelValue }"
      @click="$emit('update:modelValue', o.value)">
      {{ o.label }}
    </button>
  </div>
</template>

<script setup lang="ts" generic="T extends string">
/** One of a few, side by side; the chosen one sits on blush. */
defineProps<{ modelValue: T; label: string; options: { value: T; label: string }[] }>();
defineEmits<{ 'update:modelValue': [value: T] }>();
</script>

<style scoped>
.seg {
  display: inline-flex;
  gap: 4px;
  padding: 4px;
  border-radius: 999px;
  background: var(--surface);
}
button {
  height: 36px;
  padding: 0 16px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--muted) !important;
  font-weight: 700;
  font-size: 14.5px;
  cursor: pointer;
  transition:
    background-color 200ms var(--ease),
    color 200ms var(--ease);
}
button:hover:not(.on) {
  color: var(--text) !important;
}
.on {
  background: var(--blush);
  color: var(--ink) !important;
}
</style>
