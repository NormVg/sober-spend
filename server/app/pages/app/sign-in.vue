<template>
  <div class="ui signin">
    <section class="pitch">
      <NuxtLink to="/" class="brand"><AppLogo :size="44" /><AppWordmark /></NuxtLink>
      <div class="words">
        <h1>Track your spending. Split it with friends.</h1>
        <p class="lead">
          Your own tab, month by month. When you share a bill, one balance per person across every
          trip, flat and dinner.
        </p>
        <button class="b b-primary b-wide go" type="button" :disabled="busy" @click="go">
          <AppIcon name="google" :size="20" />{{
            busy ? 'Opening Google…' : 'Continue with Google'
          }}
        </button>
        <p v-if="problem" class="meta t-danger" role="alert">{{ problem }}</p>
        <p class="meta">Friends see your name and photo, never your email.</p>
      </div>
      <p class="legal meta">
        <NuxtLink to="/privacy">Privacy</NuxtLink><NuxtLink to="/terms">Terms</NuxtLink
        ><NuxtLink to="/dmca">Copyright</NuxtLink>
      </p>
    </section>

    <section
      class="show"
      aria-label="Example: dinner on a Goa trip, 3,600 split three ways. Aman and Riya owe you 2,400.">
      <div class="stack" aria-hidden="true">
        <div class="paper back">
          <p class="kind small-caps">
            <AppIcon name="travel" :size="14" style="color: #7fb2ff" /><span style="color: #7fb2ff"
              >Travel</span
            >
          </p>
          <p class="what muted">Cab to the airport</p>
        </div>
        <div class="paper front" style="--paper: var(--surface-high)">
          <p class="kind small-caps">
            <AppIcon name="food" :size="14" style="color: #ffb36b" /><span style="color: #ffb36b"
              >Food</span
            ><span class="t-faint">·</span>Goa trip
          </p>
          <p class="what">Dinner at the shack</p>
          <div class="perf" />
          <div v-for="p in ['You', 'Aman', 'Riya']" :key="p" class="leader">
            <span class="who"><AppAvatar :name="p" :size="24" />{{ p }}</span
            ><span class="dots" /><b>1,200</b>
          </div>
          <div class="perf" />
          <div class="total">
            <span
              ><span class="small-caps">Total</span><br /><span class="meta"
                >split 3 ways</span
              ></span
            >
            <span class="big"><small>₹</small>3,600</span>
          </div>
        </div>
        <p class="outcome">
          <span class="dot" />Aman and Riya owe you <b class="t-owed">₹2,400</b>
        </p>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
/** Sign-in: the pitch and the one button on the left; what the app does, on paper, on the right. */
definePageMeta({ layout: false, middleware: 'session' });
useHead({ title: 'Sign in · Sober Spend', meta: [{ name: 'robots', content: 'noindex' }] });
const busy = ref(false);
const problem = ref<string | null>(null);
async function go() {
  busy.value = true;
  problem.value = null;
  const { error } = await authClient.signIn.social({ provider: 'google', callbackURL: '/app' });
  // on success the page is leaving for Google: stay busy until it's gone
  if (error) {
    busy.value = false;
    problem.value = error.message || 'Couldn’t sign in with Google. Try again.';
  }
}
</script>

<style src="~/assets/css/app.css"></style>
<style scoped>
.signin {
  display: grid;
  grid-template-columns: minmax(0, 620px) minmax(0, 1fr);
  min-height: 100dvh;
}
.pitch {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 48px;
  padding: 52px clamp(24px, 6vw, 72px);
}
.brand {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  justify-self: start;
  font-size: 30px;
  text-decoration: none;
}
.words {
  display: grid;
  gap: 18px;
  max-width: 470px;
}
h1 {
  margin: 0;
  font-weight: 800;
  font-size: clamp(40px, 4.6vw, 56px);
  line-height: 1.02;
  letter-spacing: -0.05em;
  text-wrap: balance;
}
.lead {
  margin: 0;
  font-size: 18px;
  color: var(--muted);
}
.go {
  max-width: 360px;
  margin-top: 12px;
}
.meta {
  margin: 0;
}
.legal {
  display: flex;
  gap: 24px;
}
.legal a {
  color: var(--faint);
  text-decoration: none;
}
.legal a:hover {
  color: var(--muted);
}
.show {
  display: grid;
  place-items: center;
  padding: 48px;
  border-left: 1px solid var(--hairline);
}
.stack {
  width: min(460px, 100%);
}
.paper {
  margin: 0;
}
.back {
  margin: 0 -8px 0 32px;
  padding-bottom: 46px;
  opacity: 0.55;
  transform: rotate(4deg);
}
.front {
  margin-top: -40px;
  transform: rotate(-2deg);
  animation: rise 600ms var(--ease) 120ms both;
}
.kind {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0 0 6px;
}
.what {
  margin: 0;
  font-weight: 800;
  font-size: 26px;
  letter-spacing: -0.035em;
}
.what.muted {
  font-size: 20px;
  color: var(--muted);
}
.leader {
  margin: 10px 0;
}
.who {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
}
.total {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
}
.big {
  font-weight: 700;
  font-size: 48px;
  line-height: 1;
  letter-spacing: -0.045em;
  color: var(--blush);
}
.big small {
  font-size: 0.5em;
  vertical-align: 0.6em;
  margin-right: 2px;
}
.outcome {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 34px 0 0 4px;
  font-weight: 600;
  color: var(--muted);
}
.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--owed);
}
@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(10px) rotate(-2deg);
  }
}
@media (max-width: 959px) {
  .signin {
    grid-template-columns: minmax(0, 1fr);
  }
  .pitch {
    padding: 28px 22px 36px;
    gap: 36px;
  }
  /* the pitch and the button first; the receipts under them */
  .pitch {
    gap: 28px;
  }
  .show {
    padding: 0 28px 56px;
    border: 0;
  }
  .legal {
    justify-content: center;
  }
}
</style>
