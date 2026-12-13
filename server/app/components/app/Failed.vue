<template>
  <div class="failed">
    <h2>Couldn’t load your tab</h2>
    <p class="meta">{{ message }}</p>
    <button class="b b-quiet" type="button" @click="$emit('retry')">
      <AppIcon name="reset" :size="18" /> Try again
    </button>
  </div>
</template>

<script setup lang="ts">
/** A load that failed: what happened, and a way to try again. */
defineProps<{ message: string }>();
defineEmits<{ retry: [] }>();
</script>

<style scoped>
.failed {
  display: grid;
  justify-items: center;
  gap: 4px;
  text-align: center;
  padding: 72px 24px;
}
h2 {
  margin: 0;
  font-weight: 800;
  font-size: 24px;
  letter-spacing: -0.03em;
}
.meta {
  margin: 0 0 16px;
}
</style>
