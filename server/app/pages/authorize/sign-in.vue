<template>
  <section class="slip paper">
    <p class="label">Connect an app</p>
    <h1>Sign in to Sober Spend</h1>
    <p class="muted">
      An app wants to use your Sober Spend. Sign in first; next you’ll see what it’s asking for, and
      you choose.
    </p>
    <div class="perf" />
    <button type="button" class="btn btn-primary wide" :disabled="busy" @click="signIn">
      <svg v-if="!busy" class="g" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M21.35 11.1H12v2.98h5.35c-.23 1.4-1.66 4.1-5.35 4.1-3.22 0-5.85-2.67-5.85-5.96S8.78 6.26 12 6.26c1.83 0 3.06.78 3.76 1.45l2.57-2.47C16.72 3.73 14.56 2.8 12 2.8 6.92 2.8 2.8 6.92 2.8 12s4.12 9.2 9.2 9.2c5.31 0 8.83-3.73 8.83-8.99 0-.6-.07-1.06-.15-1.51z" />
      </svg>
      <span v-if="busy" class="spinner" aria-hidden="true" />
      {{ busy ? 'Opening Google…' : 'Continue with Google' }}
    </button>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p class="fine">Use the Google account you use in the Sober Spend app.</p>
  </section>
</template>

<script setup lang="ts">
/**
 * Where Better Auth sends you when an AI app asks to connect and you're not signed in. The
 * URL carries the app's signed request; the auth client passes it along, so after Google
 * the flow carries on to consent by itself.
 */
definePageMeta({ layout: 'focus' });
useHead({ title: 'Sign in · Sober Spend', meta: [{ name: 'robots', content: 'noindex' }] });

const busy = ref(false);
const error = ref('');

async function signIn() {
  busy.value = true;
  error.value = '';
  const { error: failed } = await authClient.signIn.social({
    provider: 'google',
    callbackURL: '/app/',
  });
  if (failed) {
    busy.value = false;
    error.value = failed.message ?? 'Google sign-in didn’t start. Try again.';
  }
  // On success the browser is on its way to Google: stay busy until it leaves.
}
</script>

<style scoped>
h1 {
  margin: 10px 0 12px;
  font-weight: 800;
  font-size: clamp(30px, 6vw, 38px);
  line-height: 1.05;
  letter-spacing: -0.04em;
}
.muted {
  margin: 0;
  color: var(--muted);
  text-wrap: pretty;
}
.wide {
  width: 100%;
  justify-content: center;
  border: 0;
  cursor: pointer;
}
.wide:disabled {
  cursor: default;
  opacity: 0.85;
}
.g {
  width: 20px;
  height: 20px;
}
.spinner {
  width: 18px;
  height: 18px;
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
</style>
