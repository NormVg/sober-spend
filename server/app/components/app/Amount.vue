<template>
  <label class="amount">
    <span class="small-caps">{{ label }}</span>
    <span class="row">
      <span class="sym">{{ CURRENCIES[code].symbol }}</span>
      <input
        :value="modelValue"
        class="num-input"
        inputmode="decimal"
        autocomplete="off"
        size="1"
        placeholder="0"
        :autofocus="autofocus"
        :aria-label="`${label}, in ${CURRENCIES[code].label}s`"
        @input="onInput" />
    </span>
  </label>
</template>

<script setup lang="ts">
/** The amount, typed big: digits and one decimal point only, at most two decimals. */
withDefaults(defineProps<{ modelValue: string; label?: string; autofocus?: boolean }>(), {
  label: 'Amount',
  autofocus: false,
});
const emit = defineEmits<{ 'update:modelValue': [value: string] }>();
const { code } = useCurrency();
function onInput(e: Event) {
  const el = e.target as HTMLInputElement;
  let v = el.value.replace(/[^0-9.]/g, '');
  const [whole, ...rest] = v.split('.');
  if (rest.length) v = `${whole}.${rest.join('').slice(0, 2)}`;
  if (v !== el.value) el.value = v;
  emit('update:modelValue', v);
}
</script>

<style scoped>
.amount {
  display: grid;
  gap: 6px;
}
.row {
  display: flex;
  align-items: baseline;
  gap: 6px;
  padding-bottom: 10px;
  border-bottom: 4px solid #331720;
  transition: border-color 200ms var(--ease);
}
.row:focus-within {
  border-color: var(--rule);
}
.sym {
  font-weight: 700;
  font-size: 30px;
  color: var(--muted);
}
.num-input {
  flex: 1;
  width: 100%;
  min-width: 0;
  border: 0;
  outline: none;
  background: transparent;
  font-weight: 700;
  font-size: 56px;
  line-height: 1.1;
  letter-spacing: -0.045em;
  color: var(--blush) !important;
  font-variant-numeric: tabular-nums;
}
.num-input::placeholder {
  color: var(--faint);
}
</style>
