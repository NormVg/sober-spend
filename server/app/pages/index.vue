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

    <!-- How it works: a real sequence, so it's numbered. -->
    <section id="how" class="wrap how">
      <p class="label">How it works</p>
      <ol>
        <li>
          <span class="step num">1</span>
          <h3>Scan their code</h3>
          <p>
            Every person and every group has a QR. Scan it once and you’re connected — no usernames,
            no phone numbers.
          </p>
        </li>
        <li>
          <span class="step num">2</span>
          <h3>Add what you paid</h3>
          <p>
            Split equally, or type the amounts you know and the rest fills itself in. Shares always
            add up to the paisa.
          </p>
        </li>
        <li>
          <span class="step num">3</span>
          <h3>Settle up</h3>
          <p>See who owes whom, pay them back however you like, and record it in two taps.</p>
        </li>
      </ol>
    </section>

    <!-- One balance per person. -->
    <section class="wrap split">
      <div class="copy">
        <p class="label">People</p>
        <h2>One number per person.</h2>
        <p>
          The Goa trip, the flat, that one dinner — Sober Spend nets it all into a single balance
          with each friend. Mint is coming to you, coral is yours to pay.
        </p>
      </div>
      <div class="card">
        <div class="card-hero">
          <div class="label">Net · all friends</div>
          <div class="num hero-num" style="color: var(--owed)"><span class="sym">₹</span>2,930</div>
          <div class="muted small">₹3,250 coming in · ₹320 going out</div>
          <div class="rule" />
        </div>
        <ul class="rows">
          <li v-for="r in balances" :key="r.name">
            <span class="avatar lg" :style="{ background: r.bg, color: r.fg }">{{
              r.name[0]
            }}</span>
            <span class="row-name">
              <strong>{{ r.name }}</strong>
              <span class="muted small">{{ r.where }}</span>
            </span>
            <span class="row-amt">
              <span class="num" :style="{ color: r.zero ? 'var(--muted)' : 'var(--text)' }">{{
                r.amount
              }}</span>
              <span class="small" :style="{ color: r.color }">{{ r.note }}</span>
            </span>
          </li>
        </ul>
      </div>
    </section>

    <!-- The pass: how people connect. -->
    <section class="wrap split reverse">
      <div class="copy">
        <p class="label">Connect</p>
        <h2>Scan, don’t search.</h2>
        <p>
          Your code is a ticket. A friend points their camera at it and you’re in each other’s tab.
          Groups work the same way: one scan and you’ve joined the trip.
        </p>
      </div>
      <div class="pass-wrap">
        <div class="pass">
          <div class="pass-top">
            <span class="pass-eyebrow">Scan to split with</span>
            <span class="pass-name">Asha Verma</span>
            <div class="pass-qr"><QrArt /></div>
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
      </div>
    </section>

    <!-- Personal tab. -->
    <section class="wrap split">
      <div class="copy">
        <p class="label">Your tab</p>
        <h2>Your own month, too.</h2>
        <p>
          Every share you owe and everything you spend alone adds up to one number for the month —
          tagged by kind, so you can see where it went.
        </p>
      </div>
      <div class="paper tab">
        <div class="tab-head">
          <span class="label">Your share · December</span>
          <span class="muted small">Day 13 of 31</span>
        </div>
        <div class="perf" />
        <ul class="tab-lines">
          <li v-for="e in month" :key="e.what" class="leader">
            <span class="tab-what">
              <strong>{{ e.what }}</strong>
              <span class="small" :style="{ color: e.color }"
                >{{ e.kind }}<span class="muted"> · {{ e.meta }}</span></span
              >
            </span>
            <span class="dots" />
            <span class="num tab-amt">{{ e.amount }}</span>
          </li>
          <li class="tab-more muted small">+ 19 more this month</li>
        </ul>
        <div class="perf" />
        <div class="tab-total">
          <div>
            <div class="label">Total</div>
            <div class="muted small">23 receipts</div>
          </div>
          <div class="num tab-sum"><span class="sym">₹</span>18,240</div>
        </div>
        <p class="tab-note">That’s about ₹1,400 a day so far.</p>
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

// The pass's stub copies its code, as in the app.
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

const balances = [
  {
    name: 'Aman',
    where: 'Goa trip · dinner',
    amount: '₹2,400',
    note: 'owes you',
    color: 'var(--owed)',
    bg: '#232c40',
    fg: '#7fb2ff',
  },
  {
    name: 'Riya',
    where: 'Goa trip · flat',
    amount: '₹850',
    note: 'owes you',
    color: 'var(--owed)',
    bg: '#3b2a22',
    fg: '#ffb36b',
  },
  {
    name: 'Kabir',
    where: 'Flat',
    amount: '₹320',
    note: 'you owe',
    color: 'var(--owe)',
    bg: '#2a2340',
    fg: '#b9a0ff',
  },
  {
    name: 'Meera',
    where: 'Movies',
    amount: '₹0',
    note: 'settled',
    color: 'var(--muted)',
    bg: '#1f3330',
    fg: '#6fd8e6',
    zero: true,
  },
];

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
  padding-bottom: clamp(56px, 8vw, 112px);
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

/* ---------- How ---------- */
.how {
  padding-top: 24px;
  padding-bottom: 24px;
}
.how ol {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 18px;
  margin: 18px 0 0;
  padding: 0;
  list-style: none;
}
.how li {
  padding: 28px;
  border-radius: 22px;
  background: var(--surface);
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
.how h3 {
  margin: 18px 0 8px;
  font-weight: 800;
  font-size: 24px;
  letter-spacing: -0.03em;
}
.how p {
  margin: 0;
  color: var(--muted);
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

/* The pass: the app's blush ticket — QR on the paper, a torn line with punched notches, the stub. */
.pass-wrap {
  display: grid;
  place-items: center;
}
.pass {
  --notch: 24px;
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
  width: 72%;
  margin: 22px auto 4px;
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

/* The tab: a receipt — perforations, dotted leaders, the total at the foot. */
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
