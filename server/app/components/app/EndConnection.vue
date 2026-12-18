<template>
  <div class="end">
    <button v-if="!asking" class="b b-danger-quiet" type="button" @click="asking = true">
      <AppIcon :name="icon" :size="18" /> {{ label }}
    </button>
    <div v-else class="confirm" role="group" :aria-label="blocked ? blocked.title : title">
      <p class="q">{{ blocked ? blocked.title : title }}</p>
      <p class="meta">{{ blocked ? blocked.body : body }}</p>
      <p v-if="problem" class="problem" role="alert">{{ problem }}</p>
      <div class="acts">
        <button class="b b-quiet" type="button" @click="asking = false">
          {{ blocked ? 'Not now' : 'Cancel' }}
        </button>
        <button
          v-if="blocked"
          class="b b-primary"
          type="button"
          @click="
            asking = false;
            blocked.run();
          ">
          {{ blocked.action }}
        </button>
        <button v-else class="b b-danger" type="button" :disabled="busy" autofocus @click="go">
          {{ busy ? 'One moment…' : confirmLabel }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { IconName } from '~/utils/icons';

/**
 * Ending a connection (remove a friend, leave a group): red, and it asks first. When money is
 * still open it says so and offers the way through instead of a button that would only fail.
 */
const props = defineProps<{
  label: string;
  icon: IconName;
  title: string;
  body: string;
  confirmLabel: string;
  blocked?: { title: string; body: string; action: string; run: () => void } | null;
  run: () => Promise<void>;
}>();

const asking = ref(false);
const busy = ref(false);
const problem = ref('');

async function go() {
  busy.value = true;
  problem.value = '';
  try {
    await props.run();
    asking.value = false;
  } catch (error) {
    problem.value = error instanceof Error ? error.message : 'Something went wrong. Try again.';
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.end {
  margin-top: 36px;
}
.confirm {
  display: grid;
  gap: 8px;
  padding: 16px;
  border-radius: 16px;
  background: color-mix(in srgb, var(--danger) 10%, transparent);
}
.q {
  margin: 0;
  font-weight: 700;
  font-size: 17px;
}
.meta {
  margin: 0;
}
.problem {
  margin: 0;
  color: var(--danger);
}
.acts {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 4px;
}
</style>
