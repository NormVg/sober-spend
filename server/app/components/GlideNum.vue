<template>
  <span class="num">{{ inr(shown) }}</span>
</template>

<script setup lang="ts">
/** A rupee figure that glides to its value once `go` is true, and to every new value after. */
const props = withDefaults(defineProps<{ value: number; go: boolean; duration?: number }>(), {
  duration: 900,
});
const shown = useGlide(
  () => props.value,
  toRef(() => props.go),
  props.duration,
);
</script>
