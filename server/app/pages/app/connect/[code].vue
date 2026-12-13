<template>
  <AppPage title="Connecting">
    <div class="connect">
      <p v-if="flow.problem.value" class="meta t-owe" role="alert">{{ flow.problem.value }}</p>
      <AppSkeleton v-else :rows="1" />
      <div v-if="flow.problem.value" class="acts">
        <NuxtLink to="/app" class="b b-quiet">Go to your tab</NuxtLink>
        <button class="b b-primary" type="button" @click="sheet.open('scan')">
          <AppIcon name="scan" :size="18" /> Try another code
        </button>
      </div>
    </div>
  </AppPage>
</template>

<script setup lang="ts">
/** A join link (a scanned pass opens here): add the friend or join the group, then open it. */
definePageMeta({ layout: 'ledger', middleware: 'session' });
useHead({ title: 'Connecting' });
const route = useRoute();
const sheet = useSheet();
const flow = useConnectFlow();
onMounted(() => void flow.run(String(route.params.code ?? '')));
</script>

<style scoped>
.connect {
  display: grid;
  gap: 18px;
  max-width: 560px;
}
.meta {
  margin: 0;
  font-size: 17px;
}
.acts {
  display: flex;
  gap: 8px;
}
</style>
