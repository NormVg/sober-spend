<template>
  <main>
    <!-- Hero: the receipt prints; the one line that matters lands under it. -->
    <section class="wrap hero">
      <div class="hero-copy">
        <p class="label">Your money, in one place</p>
        <h1>Know your money.<br /><span class="keep">Split it with friends.</span></h1>
        <p class="lede">
          Your own tab, month by month. When you share a bill, Sober Spend keeps one honest number
          per person across every trip, flat and dinner.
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
        <h2 class="reveal" style="--d: 60ms">Track. Split. Settle.</h2>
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
              <!-- Six seats, always: the card keeps its height from two ways to six. -->
              <div class="chips">
                <span
                  v-for="(who, i) in SEATS"
                  :key="who"
                  class="chip"
                  :class="{ mine: i === 0, out: i >= ways(code) }">
                  <span class="chip-who">{{ who }}</span>
                  <span class="num">{{
                    i < ways(code) ? `₹${sharesOf(ways(code))[i]}` : 'not in'
                  }}</span>
                </span>
              </div>
              <p class="shares-sum"><span class="pip" /> Adds up to ₹1,000.00, to the paisa.</p>
            </div>
          </template>
        </HairlineFigure>
        <template #fallback><div class="split-hold" /></template>
      </ClientOnly>
    </section>

    <!-- One balance per person: point at a friend and their groups fold into one number. -->
    <section ref="peopleEl" class="wrap split" :class="{ in: peopleIn }">
      <div class="copy">
        <p class="label reveal">Shared money</p>
        <h2 class="reveal" style="--d: 60ms">One number per person.</h2>
        <p class="reveal" style="--d: 120ms">
          Split bills without the clutter. Riya is up ₹1,130 on the Goa trip and down ₹280 on the
          flat. You don’t have to do that maths: she owes you ₹850, full stop. Point at a friend and
          watch their groups fold into one.
        </p>
      </div>
      <ClientOnly>
        <HairlineFigure
          class="fig reveal"
          style="--d: 120ms"
          name="net"
          label="A column for each friend on a ledger line: what they owe you stands above it, what you owe hangs below. Pointing at a friend folds their column into one block.">
          <template #default="{ code }">
            <div class="cap">
              <div class="cap-head">
                <span class="label">{{ friend(code).name }}</span>
                <span class="label faint"
                  >{{ friend(code).parts.length }}
                  {{ friend(code).parts.length === 1 ? 'group' : 'groups' }}</span
                >
              </div>
              <ul class="cap-lines">
                <li v-for="[where, amount] in friend(code).parts" :key="where" class="leader">
                  <span class="muted">{{ where }}</span>
                  <span class="dots" />
                  <span class="num" :style="{ color: tone(amount) }"
                    >{{ amount < 0 ? '−' : '+' }}₹{{ inr(Math.abs(amount)) }}</span
                  >
                </li>
              </ul>
              <div class="cap-total">
                <span class="small" :style="{ color: tone(netOf(code)) }">{{
                  note(netOf(code))
                }}</span>
                <span
                  class="num cap-num"
                  :style="{ color: netOf(code) ? tone(netOf(code)) : 'var(--muted)' }"
                  ><span class="sym">₹</span>{{ inr(Math.abs(netOf(code))) }}</span
                >
              </div>
            </div>
          </template>
        </HairlineFigure>
        <template #fallback><div class="split-hold" /></template>
      </ClientOnly>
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

    <!-- Personal tab: the month, day by day. -->
    <section ref="tabEl" class="wrap split" :class="{ in: tabIn }">
      <div class="copy">
        <p class="label reveal">Your tab</p>
        <h2 class="reveal" style="--d: 60ms">Your own month, first.</h2>
        <p class="reveal" style="--d: 120ms">
          Everything you spend, alone or with friends, adds up to one number for the month, day by
          day, so you can see where it went.
        </p>
        <div class="month-total reveal" style="--d: 180ms">
          <span class="label">December so far</span>
          <span class="num month-num"
            ><span class="sym">₹</span><GlideNum :value="18240" :go="tabIn" :duration="1100"
          /></span>
          <span class="muted small">23 receipts · about ₹1,400 a day</span>
        </div>
      </div>
      <ClientOnly>
        <HairlineFigure
          class="fig reveal"
          style="--d: 120ms"
          name="month"
          label="December laid flat, a tile a day. Each day so far carries its receipts, stacked as tall as they cost. Pointing at a day lifts its stack.">
          <template #default="{ code }">
            <div class="cap">
              <div class="cap-head">
                <span class="label">{{ dayTitle(dayOf(code)) }}</span>
                <span class="label faint">{{ dayCount(dayOf(code)) }}</span>
              </div>
              <ul class="cap-lines">
                <li v-for="([what, amount], i) in dayLines(dayOf(code))" :key="i" class="leader">
                  <span :class="what ? 'muted' : 'faint'">{{ what || ' ' }}</span>
                  <span v-if="amount" class="dots" />
                  <span v-if="amount" class="num">₹{{ inr(amount) }}</span>
                </li>
              </ul>
              <div class="cap-total">
                <span class="small muted">{{
                  dayOf(code) > TODAY ? 'still to come' : 'that day'
                }}</span>
                <span class="num cap-num"
                  ><span class="sym">₹</span>{{ inr(dayTotal(dayOf(code))) }}</span
                >
              </div>
            </div>
          </template>
        </HairlineFigure>
        <template #fallback><div class="split-hold" /></template>
      </ClientOnly>
    </section>

    <!-- In your AI app: the connector. -->
    <section ref="aiEl" class="wrap split reverse" :class="{ in: aiIn }">
      <div class="copy">
        <p class="label reveal">In your AI app</p>
        <h2 class="reveal" style="--d: 60ms">Ask Claude where your money went.</h2>
        <p class="reveal" style="--d: 120ms">
          Add Sober Spend as a connector in Claude, ChatGPT or any app that speaks MCP. Sign in with
          Google, choose what it may do, then ask about your month, or paste a bill and have it
          split.
        </p>
        <div class="connector reveal" style="--d: 180ms">
          <span class="label">Connector address</span>
          <div class="addr">
            <code>{{ MCP_URL }}</code>
            <button type="button" class="btn btn-quiet addr-copy" @click="copyAddr">
              {{ addrCopied ? 'Copied' : 'Copy' }}
            </button>
          </div>
          <div class="add-to">
            <a class="btn btn-primary" href="/claude" target="_blank" rel="noopener"
              >Add to Claude</a
            >
            <a
              class="btn btn-quiet"
              href="/chatgpt"
              target="_blank"
              rel="noopener"
              @click="copyAddr"
              >Add to ChatGPT</a
            >
          </div>
          <p class="add-note">
            ChatGPT: the address is copied; paste it under Settings → Connectors → Create.
          </p>
        </div>
      </div>
      <div class="paper chat reveal" style="--d: 100ms">
        <p class="turn">
          <span class="label">You</span>
          What did I spend on food this month?
        </p>
        <div class="perf" />
        <p class="turn answer">
          <span class="label">Claude · Sober Spend</span>
          ₹4,820 across 12 food expenses. Your biggest was the Goa dinner at ₹1,200. Riya still owes
          you <span class="num owed">₹1,650</span>.
        </p>
      </div>
    </section>

    <!-- Get it. The ticket carries the download and, torn off below, the releases. -->
    <section id="get" class="wrap get">
      <div class="paper get-paper">
        <p class="label">Get Sober Spend</p>
        <h2>Free. Sign in with Google.</h2>
        <p class="lead">
          Works in the browser on any phone, iPhone included. Same app, same account.
        </p>
        <div class="ctas">
          <a href="/app" class="btn btn-primary">Open in your browser</a>
          <a v-if="downloadUrl" :href="downloadUrl" class="btn btn-quiet" rel="noopener">
            Download for Android
          </a>
        </div>
        <p class="fine-print">
          <span v-if="latest">
            Android {{ latest.version }} · {{ size(latest.apkSize) }} APK, straight from GitHub.
          </span>
          <span v-else-if="!downloadUrl">Android app coming soon.</span>
          <span>On iPhone, tap Share, then Add to Home Screen.</span>
        </p>

        <template v-if="releases.length">
          <div class="perf" aria-hidden="true" />
          <div class="releases">
            <div class="releases-head">
              <p class="label">Releases</p>
              <a :href="releasesPage" rel="noopener" class="releases-all">
                All releases <span aria-hidden="true">→</span>
              </a>
            </div>
            <a
              v-for="release in releases.slice(0, 4)"
              :key="release.tag"
              class="release"
              :href="release.apkUrl ?? release.url"
              rel="noopener">
              <span class="release-tag">{{ release.tag }}</span>
              <span class="release-get" aria-hidden="true">
                {{ release.apkUrl ? 'Download' : 'View' }} →
              </span>
              <span class="release-meta">
                <template v-if="release.apkSize">{{ size(release.apkSize) }} · </template>
                {{ date(release.publishedAt) }}
                <template v-if="release.prerelease"> · preview</template>
              </span>
            </a>
          </div>
        </template>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
import type { Release } from '~~/shared/types/release';

const { androidUrl, githubRepo } = useRuntimeConfig().public;

/* The download: the newest release with an APK, or the stable GitHub address while it loads. */
const { data: releases } = await useFetch<Release[]>('/api/releases', { default: () => [] });
const releasesPage = `https://github.com/${githubRepo}/releases`;
const latest = computed(() => releases.value.find((release) => release.apkUrl) ?? null);
const downloadUrl = computed(() => latest.value?.apkUrl ?? androidUrl ?? '');
const size = (bytes: number | null) => (bytes ? `${(bytes / 1_048_576).toFixed(1)} MB` : '');
/** UTC keeps the server's render and the browser's hydration on the same date. */
const date = (iso: string) =>
  iso
    ? new Intl.DateTimeFormat('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(new Date(iso))
    : '';

/* How it works */
const howEl = ref<HTMLElement | null>(null);
const howIn = useInView(howEl);
const steps = [
  {
    title: 'Add what you spend',
    body: 'Your own tab, day by day, with every expense tagged by kind.',
  },
  {
    title: 'Split when you’re with friends',
    body: 'Scan their code, add the bill, and everyone’s share is worked out.',
  },
  { title: 'Settle up', body: 'Pay however you like, then record it. One balance per person.' },
];
const SEATS = ['you', 'Aman', 'Riya', 'Kabir', 'Meera', 'Dev'];
/** The figure reads out "4 ways"; at rest it's split three ways. */
const ways = (code: string) => Number.parseInt(code, 10) || 3;
/** ₹1,000 in paise split n ways, the leftover paise going one each to the first shares. */
function sharesOf(n: number) {
  const total = 100000;
  const base = Math.floor(total / n);
  const extra = total - base * n;
  return Array.from({ length: n }, (_, i) => ((base + (i < extra ? 1 : 0)) / 100).toFixed(2));
}

/* People: the same balances the figure draws (public/hairline/net.js). */
const peopleEl = ref<HTMLElement | null>(null);
const peopleIn = useInView(peopleEl);
type Friend = { name: string; parts: [string, number][] };
const FRIENDS: Record<string, Friend> = {
  aman: { name: 'Aman', parts: [['Goa trip', 2400]] },
  riya: {
    name: 'Riya',
    parts: [
      ['Goa trip', 1130],
      ['Flat', -280],
    ],
  },
  kabir: { name: 'Kabir', parts: [['Flat', -320]] },
  meera: {
    name: 'Meera',
    parts: [
      ['Movies', 600],
      ['Dinner', -600],
    ],
  },
};
/** At rest the figure lights Riya: the column that nets. */
const friend = (code: string): Friend => FRIENDS[code] ?? FRIENDS.riya!;
const netOf = (code: string) => friend(code).parts.reduce((s, [, v]) => s + v, 0);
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

/* Your tab: the same days the figure stacks (public/hairline/month.js). */
const tabEl = ref<HTMLElement | null>(null);
const tabIn = useInView(tabEl);
const TODAY = 13;
const DAYS: [string, number][][] = [
  [
    ['Electricity', 1140],
    ['Coffee', 90],
  ],
  [['Groceries', 860]],
  [],
  [
    ['Movie night', 640],
    ['Popcorn', 210],
  ],
  [
    ['Dinner at the shack', 1200],
    ['Cab to the airport', 280],
    ['Beach shack', 540],
  ],
  [
    ['Scooter rental', 1600],
    ['Fuel', 300],
    ['Lunch', 720],
  ],
  [['Hotel share', 3400]],
  [
    ['Groceries', 1180],
    ['Coffee', 30],
  ],
  [
    ['Internet', 999],
    ['Lunch', 260],
  ],
  [['Pharmacy', 340]],
  [
    ['Birthday gift', 1500],
    ['Drinks', 900],
  ],
  [
    ['Brunch', 480],
    ['Books', 620],
  ],
  [
    ['Groceries', 921],
    ['Coffee', 30],
  ],
];
const WEEK = ['Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Mon']; // the 1st is a Tuesday
/** The figure reads out the day ("07"); at rest it lights today. */
const dayOf = (code: string) => Number.parseInt(code, 10) || TODAY;
const dayTitle = (d: number) => `${WEEK[(d - 1) % 7]} ${d} Dec${d === TODAY ? ' · today' : ''}`;
const receipts = (d: number) => DAYS[d - 1] ?? [];
const dayTotal = (d: number) => receipts(d).reduce((s, [, v]) => s + v, 0);
const dayCount = (d: number) => {
  const n = receipts(d).length;
  return d > TODAY ? '' : `${n} ${n === 1 ? 'receipt' : 'receipts'}`;
};
/** Always three lines, so the caption keeps its height from day to day. */
const dayLines = (d: number): [string, number][] => {
  const r = receipts(d);
  const first: [string, number] = [
    d > TODAY ? 'Nothing yet.' : r.length ? '' : 'Nothing spent.',
    0,
  ];
  const lines = r.length ? [...r] : [first];
  while (lines.length < 3) lines.push(['', 0]);
  return lines;
};

/* In your AI app */
const aiEl = ref<HTMLElement | null>(null);
const aiIn = useInView(aiEl);
const MCP_URL = 'https://soberspend.taohq.org/mcp';
const addrCopied = ref(false);
async function copyAddr() {
  try {
    await navigator.clipboard.writeText(MCP_URL);
    addrCopied.value = true;
    setTimeout(() => (addrCopied.value = false), 1600);
  } catch (error) {
    console.error('[connector] Couldn’t copy the address', error);
  }
}

useHead({ title: 'Sober Spend — track your money, split with friends' });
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
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  margin-top: 14px;
}
.chip {
  display: grid;
  gap: 2px;
  min-width: 0;
  padding: 8px 12px;
  border-radius: 12px;
  background: var(--surface-high);
  box-shadow: inset 0 0 0 1.5px transparent;
  transition:
    background-color 200ms var(--ease),
    box-shadow 200ms var(--ease);
}
/* A seat outside the split: an empty outline, so it reads as "not at this table". */
.chip.out {
  background: transparent;
  outline: 1px dashed var(--faint);
  outline-offset: -1px;
}
.chip.out .chip-who {
  color: var(--faint);
}
.chip.out .num {
  color: var(--faint);
  font-weight: 600;
  font-size: 14px;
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
  line-height: 22px;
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

/* ---------- Feature splits ---------- */
.split {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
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

/* A Hairline figure with its caption: a small slip under the drawing, a fixed height so
   the section never jumps as the pointer moves. */
.fig {
  max-width: 560px;
  width: 100%;
  justify-self: center;
}
.cap {
  margin: 4px auto 0;
  max-width: 440px;
  padding: 18px 22px 20px;
  border-radius: 20px;
  background: var(--surface);
}
.cap-head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}
.cap-head .label:first-child {
  color: var(--blush);
}
.faint {
  color: var(--faint);
}
.cap-lines {
  display: grid;
  align-content: start;
  gap: 6px;
  min-height: 84px;
  margin: 14px 0 0;
  padding: 0;
  list-style: none;
}
.cap-lines li {
  display: flex;
  align-items: baseline;
  gap: 10px;
  line-height: 24px;
}
.cap-lines .dots {
  flex: 1;
  align-self: flex-end;
  margin-bottom: 7px;
}
.cap-lines .num {
  font-size: 17px;
}
.cap-total {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-top: 10px;
  padding-top: 12px;
  border-top: 1px dashed var(--faint);
}
.cap-num {
  font-size: 34px;
  line-height: 1;
  letter-spacing: -0.045em;
}
.month-total {
  display: grid;
  gap: 4px;
  margin-top: 32px;
}
.month-num {
  font-size: clamp(52px, 6vw, 76px);
  line-height: 1;
  letter-spacing: -0.05em;
  color: var(--blush);
}

/* In your AI app: the address to paste, and one exchange on a slip. */
.connector {
  display: grid;
  gap: 8px;
  margin-top: 28px;
}
.addr {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 10px;
  max-width: 460px;
  padding: 6px 6px 6px 18px;
  border-radius: 999px;
  background: var(--surface);
}
.addr code {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font: inherit;
  font-weight: 700;
  color: var(--blush);
}
.add-to {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}
.add-note {
  margin: 0;
  font-size: 14px;
  color: var(--muted);
}
.addr-copy {
  height: 42px;
  padding: 0 18px;
  border: 0;
  cursor: pointer;
  font-size: 15px;
  background: var(--surface-high);
}
.chat {
  max-width: 460px;
  width: 100%;
  justify-self: center;
}
.turn {
  display: grid;
  gap: 6px;
  margin: 0;
  font-size: 19px;
  font-weight: 600;
  text-wrap: pretty;
}
.turn.answer {
  color: var(--muted);
  font-weight: 500;
}
.owed {
  color: var(--owed);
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
/* On paper, the quiet button needs a surface that isn't the paper itself. */
.get-paper .btn-quiet {
  background: var(--surface-high);
}
.get-paper .btn-quiet:hover {
  background: #2d2328;
}
.fine-print {
  display: grid;
  gap: 2px;
  margin: 22px auto 0;
  color: var(--faint);
  font-size: 14px;
  text-wrap: balance;
}

/* The releases, torn off under the ticket. */
.releases {
  width: 100%;
  max-width: 560px;
  margin: 2px auto 0;
  text-align: left;
}
.releases-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--hairline);
}
.releases-head .label {
  margin: 0;
}
.releases-all {
  font-size: 14px;
  font-weight: 600;
  color: var(--muted);
  text-decoration: none;
  white-space: nowrap;
}
.releases-all:hover {
  color: var(--text);
}
.release {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 2px 16px;
  padding: 12px 0;
  border-bottom: 1px solid var(--hairline);
  text-decoration: none;
}
.release:last-of-type {
  padding-bottom: 2px;
  border-bottom: 0;
}
.release-tag {
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--text);
}
.release-meta {
  grid-column: 1;
  color: var(--faint);
  font-size: 14px;
  font-variant-numeric: tabular-nums;
}
.release-get {
  grid-column: 2;
  grid-row: 1 / span 2;
  align-self: center;
  color: var(--blush);
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
}
.release:hover .release-tag {
  color: var(--blush);
}
.release:hover .release-get {
  color: var(--text);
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
    grid-template-columns: minmax(0, 1fr);
  }
  .split.reverse .copy {
    order: 0;
  }
  .how ol {
    grid-template-columns: 1fr;
  }
}
</style>
