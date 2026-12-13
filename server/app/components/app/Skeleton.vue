<template>
  <div class="skel" role="progressbar" aria-label="Loading">
    <span class="bone" style="width: 120px; height: 12px" />
    <span class="bone" style="width: 260px; height: 56px; margin: 12px 0 36px" />
    <div v-for="i in rows" :key="i" class="row">
      <div class="w">
        <span class="bone" :style="{ width: `${55 - (i % 3) * 10}%`, height: '14px' }" />
        <span class="bone" style="width: 30%; height: 10px" />
      </div>
      <span class="bone" style="width: 72px; height: 20px" />
    </div>
  </div>
</template>

<script setup lang="ts">
/** Loading looks like the rows that are coming, breathing softly, so the page doesn't jump. */
withDefaults(defineProps<{ rows?: number }>(), { rows: 6 });
</script>

<style scoped>
.skel {
  display: grid;
  padding: 8px 0;
  animation: breathe 1.4s ease-in-out infinite alternate;
}
.bone {
  display: block;
  border-radius: 8px;
  background: var(--surface);
}
.row {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 18px 0;
  border-bottom: 1.5px solid var(--hairline);
}
.w {
  flex: 1;
  display: grid;
  gap: 8px;
}
@keyframes breathe {
  from {
    opacity: 0.5;
  }
}
</style>
