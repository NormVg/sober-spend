<template>
  <span class="money" :class="[size, tone]" :aria-label="formatMoney(minor, code)">
    <span v-if="symbol" class="sym">{{ CURRENCIES[code].symbol }}</span>{{ whole
    }}<span v-if="fraction" class="frac">{{ fraction }}</span>
  </span>
</template>

<script setup lang="ts">
/**
 * An amount, set like the app's numerals: Bricolage bold, tight, the symbol and decimals small.
 * `animate` counts up to it when it appears or changes.
 */
const props = withDefaults(
  defineProps<{
    minor: number;
    size?: 'hero' | 'large' | 'medium' | 'row' | 'small';
    tone?: 'blush' | 'text' | Tone;
    symbol?: boolean;
    animate?: boolean;
  }>(),
  { size: 'row', tone: 'text', symbol: false, animate: false },
);
const { code } = useCurrency();
const shown = ref(props.animate ? 0 : props.minor);
let frame = 0;
function run(to: number) {
  cancelAnimationFrame(frame);
  if (!props.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    shown.value = to;
    return;
  }
  const from = shown.value;
  const start = performance.now();
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / 560);
    const e = 1 - Math.pow(1 - t, 5);
    // whole units while counting, the exact amount at the end
    shown.value = t < 1 ? Math.round((from + (to - from) * e) / 100) * 100 : to;
    if (t < 1) frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
}
onMounted(() => run(props.minor));
watch(() => props.minor, run);
onBeforeUnmount(() => cancelAnimationFrame(frame));

const digits = computed(() => formatDigits(shown.value, code.value));
const whole = computed(() => digits.value.replace(/\.\d+$/, ''));
const fraction = computed(() => digits.value.match(/\.\d+$/)?.[0] ?? '');
</script>

<style scoped>
.money {
  font-weight: 700;
  letter-spacing: -0.035em;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  line-height: 1;
}
.sym,
.frac {
  font-size: 0.5em;
  letter-spacing: 0;
}
.sym {
  margin-right: 0.08em;
  vertical-align: 0.6em;
}
.hero {
  font-size: clamp(56px, 7vw, 84px);
  letter-spacing: -0.05em;
}
.large {
  font-size: clamp(44px, 5vw, 56px);
  letter-spacing: -0.045em;
}
.medium {
  font-size: 40px;
}
.row {
  font-size: 22px;
}
.small {
  font-size: 18px;
}
.blush {
  color: var(--blush);
}
.text {
  color: var(--text);
}
.owed {
  color: var(--owed);
}
.owe {
  color: var(--owe);
}
.settled {
  color: var(--settled);
}
.muted {
  color: var(--muted);
}
.faint {
  color: var(--faint);
}
</style>
