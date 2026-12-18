<template>
  <NuxtLayout name="focus">
    <div class="error">
      <p class="label">{{ missing ? 'Not found' : 'Something went wrong' }}</p>
      <h1>{{ missing ? 'There’s nothing at this address.' : 'This page didn’t load.' }}</h1>
      <p class="meta">
        {{
          missing ? 'The link may be old or mistyped.' : 'It’s on our side. Try again in a moment.'
        }}
      </p>
      <div class="actions">
        <button class="btn btn-primary" type="button" @click="clearError({ redirect: home })">
          {{ inApp ? 'Back to your tab' : 'Go home' }}
        </button>
      </div>
    </div>
  </NuxtLayout>
</template>

<script setup lang="ts">
import type { NuxtError } from '#app';

/**
 * Every page error, branded and plain: a 404 for an address that isn't here, one line for
 * anything else. Never the error's own message or stack, which are written for us, not you.
 */
const props = defineProps<{ error: NuxtError }>();
const missing = computed(() => props.error.statusCode === 404);
const inApp = useRoute().path.startsWith('/app');
const home = inApp ? '/app' : '/';

useHead({
  title: missing.value ? 'Not found · Sober Spend' : 'Something went wrong · Sober Spend',
});
useSeoMeta({ robots: 'noindex' });
</script>

<style scoped>
.error {
  display: grid;
  gap: 10px;
  padding-top: clamp(24px, 8vh, 80px);
}
h1 {
  margin: 0;
  font-weight: 800;
  font-size: clamp(30px, 6vw, 40px);
  line-height: 1.1;
  letter-spacing: -0.035em;
}
.meta {
  margin: 0;
  color: var(--muted);
}
.actions {
  margin-top: 18px;
}
</style>
