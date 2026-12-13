<template>
  <div class="empty rise">
    <div class="fan" aria-hidden="true">
      <span
        v-for="(a, i) in art"
        :key="i"
        class="slip"
        :style="{ '--r': `${(i - 1) * 9}deg`, '--y': `${i === 1 ? -6 : 4}px` }">
        <AppIcon :name="a.icon" :size="22" :style="{ color: a.color }" />
        <i /><i class="short" />
      </span>
    </div>
    <h2>{{ title }}</h2>
    <p class="meta">{{ body }}</p>
    <div class="acts">
      <button v-if="primary" class="b b-primary" type="button" @click="primary.run">
        <AppIcon v-if="primary.icon" :name="primary.icon" :size="18" />{{ primary.label }}
      </button>
      <button v-if="secondary" class="b b-quiet" type="button" @click="secondary.run">
        <AppIcon v-if="secondary.icon" :name="secondary.icon" :size="18" />{{ secondary.label }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
type Action = { label: string; icon?: IconName; run: () => void };
/** An empty page: a fan of mini receipts, one line on what belongs here, and what to do next. */
defineProps<{
  art: { icon: IconName; color: string }[];
  title: string;
  body: string;
  primary?: Action;
  secondary?: Action;
}>();
</script>

<style scoped>
.empty {
  display: grid;
  justify-items: center;
  text-align: center;
  padding: 56px 24px;
  max-width: 460px;
  margin: 0 auto;
}
.fan {
  display: flex;
  margin-bottom: 22px;
}
.slip {
  display: grid;
  gap: 7px;
  width: 64px;
  padding: 14px 12px 16px;
  margin: 0 -6px;
  border-radius: 12px;
  background: var(--surface-high);
  transform: translateY(var(--y)) rotate(var(--r));
}
.slip i {
  height: 4px;
  border-radius: 2px;
  background: var(--faint);
  opacity: 0.6;
}
.slip i.short {
  width: 60%;
}
h2 {
  margin: 0 0 6px;
  font-weight: 800;
  font-size: 24px;
  letter-spacing: -0.03em;
}
.meta {
  margin: 0 0 22px;
  font-size: 15.5px;
}
.acts {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
}
</style>
