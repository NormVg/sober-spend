<template>
  <span class="stack" :aria-label="peopleCount(names.length)">
    <AppAvatar
      v-for="(n, i) in names.slice(0, 4)"
      :key="i"
      :name="n"
      :image="images?.[i]"
      :size="size"
      class="one"
      :style="{ marginLeft: i ? `${-size * 0.3}px` : 0 }" />
    <span v-if="names.length > 4" class="more">+{{ names.length - 4 }}</span>
  </span>
</template>

<script setup lang="ts">
/** A group's members as overlapping avatars. */
withDefaults(
  defineProps<{ names: string[]; images?: (string | null | undefined)[]; size?: number }>(),
  { size: 22, images: () => [] },
);
</script>

<style scoped>
.stack {
  display: inline-flex;
  align-items: center;
}
.one {
  box-shadow: 0 0 0 2px var(--ink);
}
.more {
  margin-left: 6px;
  font-size: 12px;
  color: var(--muted);
}
</style>
