<template>
  <div class="page">
    <header class="head">
      <div class="words">
        <h1>{{ title }}</h1>
        <slot name="sub" />
      </div>
      <div v-if="$slots.actions" class="acts"><slot name="actions" /></div>
    </header>
    <AppSkeleton v-if="!data && !error" />
    <AppFailed v-else-if="!data && error" :message="error.message" @retry="refresh" />
    <slot v-else />
  </div>
</template>

<script setup lang="ts">
/** A page of the web app: its title and actions, then the page once the ledger is in. */
defineProps<{ title: string }>();
const { data, error, refresh } = useLedger();
</script>

<style scoped>
.page {
  width: 100%;
  max-width: 1240px;
  margin: 0 auto;
  padding: 0 clamp(20px, 4vw, 48px) 64px;
}
.head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  padding: clamp(24px, 5vw, 44px) 0 24px;
}
.words {
  min-width: 0;
}
h1 {
  margin: 0;
  font-weight: 800;
  font-size: clamp(34px, 4vw, 46px);
  line-height: 1.05;
  letter-spacing: -0.045em;
}
.acts {
  display: flex;
  gap: 8px;
  flex: none;
}
@media (max-width: 959px) {
  .page {
    padding-bottom: 104px;
  }
  /* the actions drop under the title rather than sit on its figures */
  .head {
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 14px;
  }
  .words {
    flex: 1 1 100%;
  }
  .acts :deep(.b) {
    padding: 0 14px;
  }
  .acts :deep(.hide-sm) {
    display: none;
  }
}
</style>
