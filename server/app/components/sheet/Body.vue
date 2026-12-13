<template>
  <form class="body" novalidate @submit.prevent="$emit('submit')">
    <div class="scroll"><slot /></div>
    <footer v-if="$slots.footer" class="foot"><slot name="footer" /></footer>
  </form>
</template>

<script setup lang="ts">
/** A sheet's form: the fields scroll, the main action stays pinned at the bottom. Enter submits. */
defineEmits<{ submit: [] }>();
</script>

<style scoped>
.body {
  display: flex;
  flex-direction: column;
  min-height: 0;
  flex: 1;
}
.scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: 24px;
  padding: 12px 26px 26px;
}
.foot {
  display: grid;
  gap: 10px;
  padding: 14px 26px calc(20px + env(safe-area-inset-bottom));
  border-top: 1px solid var(--hairline);
}
</style>
