<template>
  <label class="search" :class="{ raised }">
    <AppIcon name="search" :size="17" />
    <input
      :value="modelValue"
      type="search"
      :placeholder="placeholder"
      :aria-label="placeholder"
      autocomplete="off"
      spellcheck="false"
      @input="$emit('update:modelValue', ($event.target as HTMLInputElement).value)"
      @keydown.esc.stop="$emit('update:modelValue', '')" />
    <button
      v-if="modelValue"
      type="button"
      class="clear"
      aria-label="Clear search"
      @click="$emit('update:modelValue', '')">
      <AppIcon name="close" :size="12" />
    </button>
  </label>
</template>

<script setup lang="ts">
/** Filters the list under it as you type; Esc or the clear button empties it. */
defineProps<{ modelValue: string; placeholder: string; raised?: boolean }>();
defineEmits<{ 'update:modelValue': [value: string] }>();
</script>

<style scoped>
.search {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 42px;
  padding: 0 10px 0 12px;
  border-radius: 14px;
  background: var(--surface);
  color: var(--muted);
}
.search.raised {
  background: var(--surface-high);
}
.search:focus-within {
  outline: 2px solid var(--rule);
  outline-offset: 1px;
}
input {
  flex: 1;
  min-width: 0;
  border: 0;
  background: transparent;
  color: var(--text);
  font: inherit;
  font-weight: 500;
  font-size: 15px;
  outline: none;
}
input::placeholder {
  color: var(--faint);
}
input::-webkit-search-cancel-button {
  display: none;
}
.clear {
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border: 0;
  border-radius: 999px;
  background: var(--muted);
  color: var(--ink);
  cursor: pointer;
}
</style>
