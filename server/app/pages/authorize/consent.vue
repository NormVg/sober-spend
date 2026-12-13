<template>
  <section class="slip paper" :aria-busy="!info && !error">
    <template v-if="info">
      <p class="label">An app wants to connect</p>
      <h1>{{ info.app.name ? `“${info.app.name}”` : 'An app' }} wants to use your Sober Spend</h1>
      <p class="said">
        <template v-if="info.app.name">That’s the name the app gave itself. </template>
        Its answers go to <strong>{{ info.app.redirectHost }}</strong><template
          v-if="info.app.idHost && info.app.idHost !== info.app.redirectHost">
          , and it’s registered by <strong>{{ info.app.idHost }}</strong></template
        >. Only allow it if that’s the app you’re using.
      </p>

      <div class="perf" />
      <p class="label">It will be able to</p>
      <ul class="can">
        <li v-for="c in info.can" :key="c.scope" :class="{ write: c.scope === 'ledger:write' }">
          <span class="tick" aria-hidden="true" />{{ c.words }}
        </li>
      </ul>
      <p v-if="writes" class="note">
        It acts as you: anything it adds or deletes shows up for the people in it.
      </p>
      <div class="perf" />

      <div class="actions">
        <button type="button" class="btn btn-primary" :disabled="!!busy" @click="decide(true)">
          <span v-if="busy === 'allow'" class="spinner" aria-hidden="true" />
          {{ busy === 'allow' ? 'Connecting…' : 'Allow' }}
        </button>
        <button type="button" class="btn deny" :disabled="!!busy" @click="decide(false)">
          {{ busy === 'deny' ? 'Going back…' : 'Deny' }}
        </button>
      </div>
      <p v-if="failed" class="error" role="alert">{{ failed }}</p>
      <p class="fine">
        Signed in as {{ info.you.name }} ({{ info.you.email }}).
        <template v-if="info.app.policy">
          The app’s
          <a :href="info.app.policy" rel="noopener nofollow" target="_blank">privacy policy</a>.
        </template>
      </p>
    </template>

    <template v-else-if="error">
      <p class="label">Couldn’t connect</p>
      <h1>{{ error }}</h1>
      <p class="said">Go back to the app you were using and start connecting again.</p>
    </template>

    <div v-else class="skeleton" aria-label="Loading"><span /><span /><span class="short" /></div>
  </section>
</template>

<script setup lang="ts">
/**
 * Where Better Auth sends you to approve an AI app. Who's asking comes from the server, which
 * checks the signed request first (/api/authorize/consent). The app's name is only its own
 * claim, so the page leads with where its answers go. No logo: it could be anyone's.
 */
definePageMeta({ layout: 'focus' });
useHead({ title: 'Allow access · Sober Spend', meta: [{ name: 'robots', content: 'noindex' }] });

type Info = {
  you: { name: string; email: string };
  app: {
    name: string | null;
    site: string | null;
    redirectHost: string | null;
    idHost: string | null;
    policy: string | null;
    terms: string | null;
  };
  can: { scope: string; words: string }[];
  scopes: string[];
};

const info = ref<Info | null>(null);
const error = ref('');
const failed = ref('');
const busy = ref<'allow' | 'deny' | null>(null);
const writes = computed(() => info.value?.scopes.includes('ledger:write') ?? false);

onMounted(async () => {
  try {
    info.value = await $fetch<Info>(`/api/authorize/consent${window.location.search}`);
  } catch (e) {
    const data = (e as { data?: { data?: { code?: string; message?: string } } }).data?.data;
    if (data?.code === 'unauthorized') {
      // Signed out between pages: sign in, keeping the signed request.
      window.location.replace(`/authorize/sign-in${window.location.search}`);
      return;
    }
    error.value = data?.message ?? 'Something went wrong loading this request.';
  }
});

async function decide(accept: boolean) {
  busy.value = accept ? 'allow' : 'deny';
  failed.value = '';
  const { error: e } = await authClient.oauth2.consent({ accept });
  if (e) {
    busy.value = null;
    failed.value = e.message ?? 'That didn’t go through. Try again.';
  }
  // Otherwise the browser is on its way back to the app.
}
</script>

<style scoped>
h1 {
  margin: 10px 0 12px;
  font-weight: 800;
  font-size: clamp(26px, 5.4vw, 34px);
  line-height: 1.08;
  letter-spacing: -0.035em;
  text-wrap: balance;
}
.said {
  margin: 0;
  color: var(--muted);
  text-wrap: pretty;
}
.said strong {
  color: var(--text);
}
.can {
  display: grid;
  gap: 10px;
  margin: 12px 0 0;
  padding: 0;
  list-style: none;
}
.can li {
  display: flex;
  gap: 12px;
  align-items: baseline;
  font-weight: 600;
}
.tick {
  flex: none;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--owed);
  transform: translateY(-1px);
}
.can li.write .tick {
  background: var(--blush);
}
.note {
  margin: 14px 0 0;
  color: var(--muted);
  font-size: 15px;
}
.actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}
.actions .btn {
  justify-content: center;
  border: 0;
  cursor: pointer;
}
.actions .btn:disabled {
  cursor: default;
  opacity: 0.85;
}
.deny {
  background: transparent;
  color: #ff4d5a;
  box-shadow: inset 0 0 0 1.5px #ff4d5a55;
}
.deny:hover {
  background: #ff4d5a14;
}
.spinner {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 2px solid currentColor;
  border-right-color: transparent;
  animation: spin 0.8s linear infinite;
}
@keyframes spin {
  to {
    transform: rotate(1turn);
  }
}
.error {
  margin: 14px 0 0;
  color: #ff4d5a;
  font-weight: 600;
}
.fine {
  margin: 16px 0 0;
  color: var(--faint);
  font-size: 14px;
}
.fine a {
  color: var(--muted);
}
/* Loading: a breathing slip, not a spinner. */
.skeleton {
  display: grid;
  gap: 14px;
}
.skeleton span {
  height: 22px;
  border-radius: 8px;
  background: var(--surface-high);
  animation: breathe 1.4s var(--ease) infinite alternate;
}
.skeleton .short {
  width: 60%;
}
@keyframes breathe {
  from {
    opacity: 0.45;
  }
  to {
    opacity: 1;
  }
}
@media (prefers-reduced-motion: reduce) {
  .skeleton span,
  .spinner {
    animation: none;
  }
}
</style>
