<template>
  <main>
    <!-- Hero: the receipt prints; the one line that matters lands under it. -->
    <section class="wrap hero">
      <div class="hero-copy">
        <p class="label">For friends who split things</p>
        <h1>Split the bill.<br /><span class="keep">Keep the friends.</span></h1>
        <p class="lede">
          Scan a friend’s code, add what you paid, and Sober Spend keeps one honest number per
          person — across every trip, flat and dinner.
        </p>
        <div class="ctas">
          <a href="/app" class="btn btn-primary">Open in your browser</a>
          <a href="#get" class="btn btn-quiet">Get the app</a>
        </div>
      </div>

      <ClientOnly
        ><SpikeFigure /><template #fallback><div class="spike-hold" /></template
      ></ClientOnly>
    </section>

    <!-- How it works: the steps, and the split itself, live. -->
    <section ref="howEl" class="wrap split how" :class="{ in: howIn }">
      <div class="copy">
        <p class="label reveal">How it works</p>
        <h2 class="reveal" style="--d: 60ms">Scan. Split. Settle.</h2>
        <ol class="steps">
          <li
            v-for="(step, i) in steps"
            :key="step.title"
            class="reveal"
            :style="{ '--d': `${140 + i * 70}ms` }">
            <span class="step num">{{ i + 1 }}</span>
            <div>
              <h3>{{ step.title }}</h3>
              <p>{{ step.body }}</p>
            </div>
          </li>
        </ol>
      </div>
      <ClientOnly>
        <HairlineFigure
          class="split-fig reveal"
          style="--d: 120ms"
          name="split"
          label="A ₹1,000 bill cut into equal slices. Move along it to split it more ways.">
          <template #default="{ code }">
            <div class="shares">
              <div class="shares-head">
                <span class="label">Dinner · ₹1,000</span>
                <span class="label shares-ways">{{ ways(code) }} ways</span>
              </div>
              <TransitionGroup tag="div" name="chip" class="chips">
                <span
                  v-for="(share, i) in sharesOf(ways(code))"
                  :key="i"
                  class="chip"
                  :class="{ mine: i === 0 }">
                  <span class="chip-who">{{ i === 0 ? 'you' : friends[i - 1] }}</span>
                  <span class="num">₹{{ share }}</span>
                </span>
              </TransitionGroup>
              <p class="shares-sum"><span class="pip" /> Adds up to ₹1,000.00, to the paisa.</p>
            </div>
          </template>
        </HairlineFigure>
        <template #fallback><div class="split-hold" /></template>
      </ClientOnly>
    </section>

    <!-- One balance per person: switch the group, watch the numbers move. -->
    <section ref="peopleEl" class="wrap split" :class="{ in: peopleIn }">
      <div class="copy">
        <p class="label reveal">People</p>
        <h2 class="reveal" style="--d: 60ms">One number per person.</h2>
        <p class="reveal" style="--d: 120ms">
          Riya is up ₹1,130 on the Goa trip and down ₹280 on the flat. You don’t have to do that
          maths: she owes you ₹850, full stop. Switch the view and watch it net.
        </p>
      </div>
      <div class="card people reveal" style="--d: 100ms">
        <div class="seg" role="tablist" aria-label="Show balances for">
          <span class="seg-thumb" :style="{ transform: `translateX(${groupIndex * 100}%)` }" />
          <button
            v-for="(g, i) in GROUPS"
            :key="g"
            type="button"
            role="tab"
            :aria-selected="i === groupIndex"
            :class="{ on: i === groupIndex }"
            @click="groupIndex = i">
            {{ g }}
          </button>
        </div>
        <div class="card-hero">
          <div class="label">
            {{ groupIndex === 0 ? 'Net · all friends' : `Net · ${GROUPS[groupIndex]}` }}
          </div>
          <div class="hero-num" :style="{ color: net >= 0 ? 'var(--owed)' : 'var(--owe)' }">
            <span class="sym">{{ net < 0 ? '−₹' : '₹' }}</span><GlideNum
              :value="Math.abs(net)"
              :go="peopleIn" />
          </div>
          <div class="muted small">
            ₹<GlideNum :value="comingIn" :go="peopleIn" /> coming in · ₹<GlideNum
              :value="goingOut"
              :go="peopleIn" />
            going out
          </div>
          <div class="rule draw" />
        </div>
        <TransitionGroup tag="ul" name="row" class="rows">
          <li v-for="r in rows" :key="r.name">
            <span class="avatar lg" :style="{ background: r.bg, color: r.fg }">{{
              r.name[0]
            }}</span>
            <span class="row-name">
              <strong>{{ r.name }}</strong>
              <span class="muted small">{{ r.where }}</span>
            </span>
            <span class="row-amt">
              <span
                :style="{ color: r.amount === 0 ? 'var(--muted)' : 'var(--text)' }"
                class="row-num"
                >₹<GlideNum :value="Math.abs(r.amount)" :go="peopleIn" :duration="700"
              /></span>
              <span class="small" :style="{ color: tone(r.amount) }">{{ note(r.amount) }}</span>
            </span>
          </li>
        </TransitionGroup>
      </div>
    </section>

    <!-- The pass: a camera finds it, and you're connected. -->
    <section ref="passEl" class="wrap split reverse" :class="{ in: passIn }">
      <div class="copy">
        <p class="label reveal">Connect</p>
        <h2 class="reveal" style="--d: 60ms">Scan, don’t search.</h2>
        <p class="reveal" style="--d: 120ms">
          Your code is a ticket. A friend points their camera at it and you’re in each other’s tab.
          Groups work the same way: one scan and you’ve joined the trip.
        </p>
      </div>
      <div class="pass-wrap reveal" style="--d: 100ms" @pointermove="tilt" @pointerleave="untilt">
        <div class="pass" :style="passTilt">
          <div class="pass-top">
            <span class="pass-eyebrow">Scan to split with</span>
            <span class="pass-name">Asha Verma</span>
            <div class="pass-qr">
              <QrArt />
              <span class="scan" aria-hidden="true" />
            </div>
          </div>
          <div class="pass-tear" aria-hidden="true" />
          <button
            type="button"
            class="pass-stub"
            :aria-label="`Code ${code}, copy it`"
            @click="copy">
            <span class="pass-code num">{{ code }}</span>
            <span class="pass-hint">{{ copied ? 'copied' : 'tap to copy' }}</span>
          </button>
        </div>
        <p class="found" aria-hidden="true">
          <span class="avatar" style="background: #3b2a22; color: #ffb36b">A</span>
          <span><strong>Asha added.</strong> You’re in each other’s tab.</span>
        </p>
      </div>
    </section>

    <!-- Personal tab: the month prints. -->
    <section ref="tabEl" class="wrap split" :class="{ in: tabIn }">
      <div class="copy">
        <p class="label reveal">Your tab</p>
        <h2 class="reveal" style="--d: 60ms">Your own month, too.</h2>
        <p class="reveal" style="--d: 120ms">
          Every share you owe and everything you spend alone adds up to one number for the month —
          tagged by kind, so you can see where it went.
        </p>
      </div>
      <div class="paper tab">
        <div class="tab-head print" style="--i: 0">
          <span class="label">Your share · December</span>
          <span class="muted small">Day 13 of 31</span>
        </div>
        <div class="perf print" style="--i: 1" />
        <ul class="tab-lines">
          <li v-for="(e, i) in month" :key="e.what" class="leader print" :style="{ '--i': i + 2 }">
            <span class="tab-what">
              <strong>{{ e.what }}</strong>
              <span class="small" :style="{ color: e.color }"
                >{{ e.kind }}<span class="muted"> · {{ e.meta }}</span></span
              >
            </span>
            <span class="dots" />
            <span class="num tab-amt">{{ e.amount }}</span>
          </li>
          <li class="tab-more muted small print" :style="{ '--i': month.length + 2 }">
            + 19 more this month
          </li>
        </ul>
        <div class="perf print" :style="{ '--i': month.length + 3 }" />
        <div class="tab-total print" :style="{ '--i': month.length + 4 }">
          <div>
            <div class="label">Total</div>
            <div class="muted small">23 receipts</div>
          </div>
          <div class="tab-sum">
            <span class="sym">₹</span><GlideNum :value="18240" :go="tabTotal" :duration="1100" />
          </div>
        </div>
        <p class="tab-note print" :style="{ '--i': month.length + 5 }">
          That’s about ₹1,400 a day so far.
        </p>
      </div>
    </section>

    <!-- Get it. -->
    <section id="get" class="wrap get">
      <div class="paper get-paper">
        <p class="label">Get Sober Spend</p>
        <h2>Free. Sign in with Google.</h2>
        <p class="lead">
          Works in the browser on any phone, iPhone included. Same app, same account.
        </p>
        <div class="ctas">
          <a href="/app" class="btn btn-primary">Open in your browser</a>
          <a v-if="androidUrl" :href="androidUrl" class="btn btn-quiet">Download for Android</a>
        </div>
        <p class="fine-print">
          <span v-if="!androidUrl">Android app coming soon.</span>
          <span>On iPhone, tap Share, then Add to Home Screen.</span>
        </p>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
const { androidUrl } = useRuntimeConfig().public;

/* How it works */
const howEl = ref<HTMLElement | null>(null);
const howIn = useInView(howEl);
const steps = [
  {
    title: 'Scan their code',
    body: 'Every person and group has a QR. One scan and you’re connected.',
  },
  { title: 'Add what you paid', body: 'Equal or exact. Whatever’s left over fills itself in.' },
  { title: 'Settle up', body: 'Pay them back however you like, then mark it in two taps.' },
];
const friends = ['Aman', 'Riya', 'Kabir', 'Meera', 'Dev'];
/** The figure reads out "4 ways"; at rest it's split three ways. */
const ways = (code: string) => Number.parseInt(code, 10) || 3;
/** ₹1,000 in paise split n ways, the leftover paise going one each to the first shares. */
function sharesOf(n: number) {
  const total = 100000;
  const base = Math.floor(total / n);
  const extra = total - base * n;
  return Array.from({ length: n }, (_, i) => ((base + (i < extra ? 1 : 0)) / 100).toFixed(2));
}

/* People */
const peopleEl = ref<HTMLElement | null>(null);
const peopleIn = useInView(peopleEl);
const GROUPS = ['Everything', 'Goa trip', 'Flat'] as const;
const groupIndex = ref(0);
type Person = { name: string; bg: string; fg: string; by: Record<string, [number, string]> };
const PEOPLE: Person[] = [
  { name: 'Aman', bg: '#232c40', fg: '#7fb2ff', by: { 'Goa trip': [2400, 'dinner, cab'] } },
  {
    name: 'Riya',
    bg: '#3b2a22',
    fg: '#ffb36b',
    by: { 'Goa trip': [1130, 'dinner, cab, petrol'], Flat: [-280, 'groceries'] },
  },
  { name: 'Kabir', bg: '#2a2340', fg: '#b9a0ff', by: { Flat: [-320, 'electricity'] } },
  { name: 'Meera', bg: '#1f3330', fg: '#6fd8e6', by: { Movies: [0, 'tickets'] } },
];
const rows = computed(() => {
  const group = GROUPS[groupIndex.value] ?? 'Everything';
  return PEOPLE.flatMap((p) => {
    if (group === 'Everything') {
      const amount = Object.values(p.by).reduce((sum, [v]) => sum + v, 0);
      return [{ ...p, amount, where: Object.keys(p.by).join(' · ') }];
    }
    const entry = p.by[group];
    return entry ? [{ ...p, amount: entry[0], where: entry[1] }] : [];
  });
});
const net = computed(() => rows.value.reduce((s, r) => s + r.amount, 0));
const comingIn = computed(() => rows.value.reduce((s, r) => s + Math.max(0, r.amount), 0));
const goingOut = computed(() => rows.value.reduce((s, r) => s - Math.min(0, r.amount), 0));
const note = (v: number) => (v > 0 ? 'owes you' : v < 0 ? 'you owe' : 'settled');
const tone = (v: number) => (v > 0 ? 'var(--owed)' : v < 0 ? 'var(--owe)' : 'var(--muted)');

/* Pass */
const passEl = ref<HTMLElement | null>(null);
const passIn = useInView(passEl);
const code = 'U-7KQ2MX';
const copied = ref(false);
async function copy() {
  try {
    await navigator.clipboard.writeText(code);
    copied.value = true;
    setTimeout(() => (copied.value = false), 1600);
  } catch (error) {
    console.error('[pass] Couldn’t copy the code', error);
  }
}
/** The ticket leans a few degrees toward the pointer. */
const passTilt = ref<Record<string, string>>({});
function tilt(e: PointerEvent) {
  if (e.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width - 0.5;
  const y = (e.clientY - r.top) / r.height - 0.5;
  passTilt.value = { transform: `perspective(900px) rotateY(${x * 10}deg) rotateX(${-y * 8}deg)` };
}
const untilt = () => (passTilt.value = {});

/* Your tab */
const tabEl = ref<HTMLElement | null>(null);
const tabIn = useInView(tabEl);
// the total counts once the lines above it have printed
const tabTotal = ref(false);
watch(tabIn, (v) => {
  if (v) setTimeout(() => (tabTotal.value = true), 850);
});
const month = [
  {
    what: 'Dinner at the shack',
    kind: 'Food',
    color: 'var(--food)',
    meta: 'Goa trip',
    amount: '1,200',
  },
  {
    what: 'Cab to the airport',
    kind: 'Travel',
    color: 'var(--travel)',
    meta: 'with Aman, Riya',
    amount: '280',
  },
  { what: 'Electricity', kind: 'Bills', color: '#f2d46b', meta: 'Flat', amount: '1,140' },
  { what: 'Coffee', kind: 'Food', color: 'var(--food)', meta: 'just you', amount: '30' },
];

useHead({ title: 'Sober Spend — split it with friends' });
</script>

<style scoped>
/* ---------- Hero ---------- */
.hero {
  display: grid;
  grid-template-columns: 1.05fr 0.95fr;
  gap: clamp(32px, 6vw, 88px);
  align-items: center;
  padding-top: clamp(24px, 6vw, 72px);
  padding-bottom: clamp(8px, 2vw, 24px);
}
h1 {
  margin: 14px 0 22px;
  font-weight: 800;
  font-size: clamp(48px, 7.4vw, 96px);
  line-height: 0.98;
  letter-spacing: -0.05em;
  color: var(--text);
  text-wrap: balance;
}
.keep {
  color: var(--blush);
}
.lede {
  max-width: 34ch;
  margin: 0 0 32px;
  color: var(--muted);
  font-size: clamp(18px, 1.6vw, 21px);
  text-wrap: pretty;
}
.ctas {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.spike-hold {
  aspect-ratio: 5 / 4;
  width: 100%;
  max-width: 520px;
}
.muted {
  color: var(--muted);
}
.small {
  font-size: 14px;
}
.sym {
  font-size: 0.45em;
  color: var(--muted);
  margin-right: 4px;
  vertical-align: 0.15em;
  letter-spacing: 0;
}

/* ---------- Motion: sections arrive when they scroll in (only with script: html.motion) ---------- */
.motion .reveal {
  opacity: 0;
  transform: translateY(14px);
}
.in .reveal {
  opacity: 1;
  transform: none;
  transition:
    opacity 600ms var(--ease) var(--d, 0ms),
    transform 600ms var(--ease) var(--d, 0ms);
}

/* ---------- How ---------- */
.steps {
  display: grid;
  gap: 22px;
  margin: 30px 0 0;
  padding: 0;
  list-style: none;
}
.steps li {
  display: grid;
  grid-template-columns: 36px 1fr;
  gap: 16px;
  align-items: start;
}
.step {
  display: inline-grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 1.5px solid var(--faint);
  color: var(--blush);
  font-size: 16px;
}
.steps h3 {
  margin: 4px 0;
  font-weight: 800;
  font-size: 22px;
  letter-spacing: -0.03em;
}
.steps p {
  margin: 0;
  color: var(--muted);
  font-size: 17px;
}
.split-fig,
.split-hold {
  max-width: 560px;
  width: 100%;
  justify-self: center;
}
.split-hold {
  aspect-ratio: 5 / 4;
}
.shares {
  margin: 4px auto 0;
  max-width: 440px;
  padding: 18px 22px;
  border-radius: 20px;
  background: var(--surface);
}
.shares-head {
  display: flex;
  justify-content: space-between;
}
.shares-ways {
  color: var(--blush);
}
.chips {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 14px;
}
.chip {
  display: grid;
  gap: 2px;
  min-width: 84px;
  padding: 8px 12px;
  border-radius: 12px;
  background: var(--surface-high);
}
.chip.mine {
  box-shadow: inset 0 0 0 1.5px var(--blush);
}
.chip-who {
  font-size: 12px;
  font-weight: 600;
  color: var(--muted);
}
.chip .num {
  font-size: 17px;
}
.shares-sum {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 14px 0 0;
  color: var(--owed);
  font-weight: 700;
  font-size: 14px;
}
.pip {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--owed);
}
.chip-enter-active,
.chip-leave-active {
  transition:
    opacity 280ms var(--ease),
    transform 280ms var(--ease);
}
.chip-enter-from,
.chip-leave-to {
  opacity: 0;
  transform: translateY(6px);
}
.chip-leave-active {
  position: absolute;
}
.chip-move {
  transition: transform 280ms var(--ease);
}

/* ---------- Feature splits ---------- */
.split {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: clamp(32px, 6vw, 96px);
  align-items: center;
  padding-top: clamp(64px, 9vw, 128px);
}
.split.reverse .copy {
  order: 2;
}
h2 {
  margin: 12px 0 16px;
  font-weight: 800;
  font-size: clamp(36px, 4.6vw, 60px);
  line-height: 1.02;
  letter-spacing: -0.045em;
  text-wrap: balance;
}
.copy p:not(.label) {
  max-width: 40ch;
  margin: 0;
  color: var(--muted);
  font-size: 19px;
  text-wrap: pretty;
}
.card {
  border-radius: 26px;
  background: var(--surface);
  padding: 30px 0 10px;
}
.card-hero {
  padding: 0 30px 6px;
}
.hero-num {
  font-size: clamp(56px, 6vw, 76px);
  line-height: 1.05;
  letter-spacing: -0.05em;
}
.rule {
  height: 3px;
  margin-top: 16px;
  border-radius: 3px;
  background: var(--rule);
}
.rows {
  margin: 8px 0 0;
  padding: 0;
  list-style: none;
}
.rows li {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px 30px;
  border-top: 1px solid var(--hairline);
}
.rows li:first-child {
  border-top: 0;
}
.avatar.lg {
  width: 40px;
  height: 40px;
  font-size: 15px;
}
.row-name {
  flex: 1;
  display: grid;
  min-width: 0;
}
.row-amt {
  display: grid;
  justify-items: end;
}
.row-amt .num {
  font-size: 24px;
}

/* People: a segmented switch whose thumb slides; rows come and go; the rule draws in. */
.people {
  padding-top: 18px;
}
.seg {
  position: relative;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  margin: 0 18px 22px;
  padding: 4px;
  border-radius: 999px;
  background: var(--ink);
}
.seg-thumb {
  position: absolute;
  top: 4px;
  bottom: 4px;
  left: 4px;
  width: calc((100% - 8px) / 3);
  border-radius: 999px;
  background: var(--surface-high);
  transition: transform 280ms var(--ease);
}
.seg button {
  position: relative;
  height: 40px;
  border: 0;
  border-radius: 999px;
  background: none;
  color: var(--muted);
  font: inherit;
  font-weight: 700;
  font-size: 14px;
  cursor: pointer;
  transition:
    color 200ms var(--ease),
    transform 110ms var(--ease);
}
.seg button.on {
  color: var(--text);
}
.seg button:active {
  transform: scale(0.97);
}
.motion .rule.draw {
  transform: scaleX(0);
  transform-origin: left;
}
.in .rule.draw {
  transform: none;
  transition: transform 900ms var(--ease) 250ms;
}
.rows {
  position: relative;
}
.rows li {
  transition: background-color 200ms var(--ease);
}
.rows li:hover {
  background: var(--surface-high);
}
.row-num {
  font-weight: 700;
  font-size: 24px;
  letter-spacing: -0.03em;
}
.row-enter-active,
.row-leave-active {
  transition:
    opacity 280ms var(--ease),
    transform 280ms var(--ease);
}
.row-enter-from,
.row-leave-to {
  opacity: 0;
  transform: translateX(-10px);
}
.row-leave-active {
  position: absolute;
  left: 0;
  right: 0;
}
.row-move {
  transition: transform 280ms var(--ease);
}

/* The pass: the app's blush ticket — QR on the paper, a torn line with punched notches, the stub. */
.pass-wrap {
  display: grid;
  place-items: center;
}
.pass {
  --notch: 24px;
  transition: transform 280ms var(--ease);
  will-change: transform;
  width: min(360px, 100%);
  border-radius: 30px;
  background: var(--blush);
  color: var(--ink);
}
.pass-top {
  display: grid;
  gap: 4px;
  padding: 28px 28px 22px;
}
.pass-eyebrow {
  font-weight: 600;
  font-size: 12px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--rule);
}
.pass-name {
  font-weight: 800;
  font-size: 40px;
  line-height: 1.05;
  letter-spacing: -0.045em;
}
.pass-qr {
  position: relative;
  width: 72%;
  margin: 22px auto 4px;
}
/* A camera finding the code: a raspberry line sweeps it, then the friend is added. */
.scan {
  position: absolute;
  left: -6%;
  right: -6%;
  top: 0;
  height: 3px;
  border-radius: 3px;
  background: var(--rule);
  opacity: 0;
}
.in .scan {
  animation: scan 5.2s var(--ease) 600ms infinite;
}
@keyframes scan {
  0% {
    top: 0;
    opacity: 0;
  }
  6% {
    opacity: 1;
  }
  38% {
    top: 100%;
    opacity: 1;
  }
  44%,
  100% {
    top: 100%;
    opacity: 0;
  }
}
.found {
  display: flex;
  align-items: center;
  gap: 10px;
  width: min(360px, 100%);
  margin: 22px 0 0;
  padding: 10px 16px 10px 10px;
  border-radius: 999px;
  background: var(--surface);
  color: var(--muted);
  font-size: 15px;
  opacity: 0;
  transform: translateY(6px);
}
.found strong {
  color: var(--text);
}
.in .found {
  animation: found 5.2s var(--ease) 600ms infinite;
}
@keyframes found {
  0%,
  40% {
    opacity: 0;
    transform: translateY(6px);
  }
  46%,
  88% {
    opacity: 1;
    transform: none;
  }
  95%,
  100% {
    opacity: 0;
    transform: translateY(-4px);
  }
}
/* The tear: a raspberry dashed line between two punched notches (holes in the page's ink). */
.pass-tear {
  position: relative;
  height: var(--notch);
  margin: 0;
  background: repeating-linear-gradient(90deg, var(--rule) 0 9px, transparent 9px 16px) center /
    calc(100% - var(--notch) * 1.6) 2px no-repeat;
}
.pass-tear::before,
.pass-tear::after {
  content: '';
  position: absolute;
  top: 0;
  width: var(--notch);
  height: var(--notch);
  border-radius: 50%;
  background: var(--ink);
}
.pass-tear::before {
  left: calc(var(--notch) / -2);
}
.pass-tear::after {
  right: calc(var(--notch) / -2);
}
.pass-stub {
  display: grid;
  justify-items: center;
  gap: 6px;
  width: 100%;
  padding: 22px 0 26px;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
  border-radius: 0 0 30px 30px;
  transition: opacity 110ms var(--ease);
}
.pass-stub:active {
  opacity: 0.6;
}
.pass-code {
  font-size: 40px;
  letter-spacing: 0.06em;
}
.pass-hint {
  font-weight: 600;
  font-size: 14px;
  color: var(--rule);
}

/* The tab: a receipt — perforations, dotted leaders, the total at the foot. It prints: each
   line arrives in turn from the top, and its dotted leader runs out to the amount. */
.motion .print {
  opacity: 0;
  clip-path: inset(0 0 100% 0);
}
.in .print {
  opacity: 1;
  clip-path: inset(0 0 -20% 0);
  transition:
    opacity 360ms var(--ease) calc(var(--i) * 90ms + 150ms),
    clip-path 420ms var(--ease) calc(var(--i) * 90ms + 150ms);
}
.motion .print .dots {
  transform: scaleX(0);
  transform-origin: left;
}
.in .print .dots {
  transform: none;
  transition: transform 520ms var(--ease) calc(var(--i) * 90ms + 300ms);
}
.tab {
  padding: 26px 30px 30px;
}
.tab-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}
.tab-lines {
  display: grid;
  gap: 18px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.tab-what {
  display: grid;
  min-width: 0;
}
.tab-lines .dots {
  align-self: flex-end;
  margin-bottom: 9px;
}
.tab-amt {
  align-self: flex-end;
  font-size: 22px;
}
.tab-more {
  margin-top: -4px;
}
.tab-total {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
}
.tab-sum {
  font-size: clamp(48px, 5vw, 64px);
  line-height: 0.95;
  color: var(--blush);
  letter-spacing: -0.05em;
}
.tab-note {
  margin: 16px 0 0;
  padding-top: 14px;
  border-top: 1px solid var(--hairline);
  color: var(--muted);
  font-weight: 600;
}

/* ---------- Get ---------- */
.get {
  padding-top: clamp(72px, 10vw, 140px);
}
.get-paper {
  --paper: var(--surface);
  padding: clamp(32px, 5vw, 56px);
  text-align: center;
}
.get-paper h2 {
  margin-top: 8px;
}
.get-paper .lead {
  max-width: 34ch;
  margin: 0 auto 30px;
  color: var(--muted);
  font-size: 19px;
  text-wrap: balance;
}
.get-paper .ctas {
  justify-content: center;
}
.fine-print {
  display: grid;
  gap: 2px;
  margin: 22px auto 0;
  color: var(--faint);
  font-size: 14px;
  text-wrap: balance;
}

@media (prefers-reduced-motion: reduce) {
  .in .scan {
    animation: none;
  }
  .in .found {
    animation: none;
    opacity: 1;
    transform: none;
  }
}

/* ---------- Small screens ---------- */
@media (max-width: 880px) {
  .hero,
  .split {
    grid-template-columns: 1fr;
  }
  .split.reverse .copy {
    order: 0;
  }
  .how ol {
    grid-template-columns: 1fr;
  }
}
</style>
