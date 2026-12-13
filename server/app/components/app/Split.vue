<template>
  <div class="split" :class="{ open: !!openId }">
    <nav class="list" :aria-label="label"><slot name="list" /></nav>
    <section class="detail">
      <NuxtLink :to="back" class="back b b-ghost"
        ><AppIcon name="back" :size="18" /> {{ label }}</NuxtLink
      >
      <slot name="detail" />
    </section>
  </div>
</template>

<script setup lang="ts">
/**
 * A list beside the open item. On a desktop both show; on a phone the list is the page,
 * and an open item takes the screen with a way back.
 */
defineProps<{ label: string; openId?: string; back: string }>();
</script>

<style scoped>
.split {
  display: grid;
  grid-template-columns: 340px minmax(0, 1fr);
  gap: 48px;
  align-items: start;
}
.list {
  position: sticky;
  top: 24px;
  max-height: calc(100dvh - 48px);
  overflow-y: auto;
}
.back {
  display: none;
}
@media (max-width: 959px) {
  .split {
    display: block;
  }
  .list {
    position: static;
    max-height: none;
  }
  .split:not(.open) .detail,
  .split.open .list {
    display: none;
  }
  .back {
    display: inline-flex;
    margin: 0 0 12px -12px;
  }
}
</style>
