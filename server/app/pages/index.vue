<template>
  <div class="home">
    <!-- The tiffin rides beside the story; each chapter opens its tier. -->
    <div class="story">
      <aside class="carrier" aria-label="A tiffin carrier: one tier for each kind of money">
        <div class="carrier-inner">
          <HairlineFigure
            ref="tiffin"
            name="tiffin"
            :tour="false"
            label="A four-tier tiffin carrier. Each tier holds one kind of money: spent, shared, owed and planned.">
            <span class="tier-name">{{ tierLabel }}</span>
          </HairlineFigure>
        </div>
      </aside>

      <div class="chapters">
        <section ref="heroEl" class="hero" data-tier="-1">
          <h1>
            <span class="l1">All your money,</span>
            <span class="l2">yours and shared.</span>
          </h1>
          <p class="lede">Pay the way you already do. Tracking comes with it.</p>
          <div class="actions">
            <a :href="downloadUrl" class="cta cta-ink">Get it for Android</a>
            <NuxtLink to="/app" class="cta cta-line">Use it in your browser</NuxtLink>
          </div>
          <p class="fine">
            Free · Sign in with Google<span v-if="latest"> · v{{ latest.version }}</span>
          </p>
        </section>

        <section id="inside" ref="c0" class="chapter" data-tier="0">
          <p class="tier">Spent</p>
          <h2>Know your month.</h2>
          <p>
            Scan to pay here, and it’s tracked. Every rupee by kind, against a budget only you see.
          </p>
          <ReceiptCard class="card">
            <p class="slip-head">December so far</p>
            <p class="slip-total">₹18,240</p>
            <div class="bar" aria-hidden="true">
              <span
                v-for="k in KINDS"
                :key="k.name"
                :style="{ flex: k.amount, background: k.color }" />
            </div>
            <ul class="lines">
              <li v-for="k in KINDS" :key="k.name">
                <span><b :style="{ background: k.color }" />{{ k.name }}</span>
                <i />
                <span class="num">₹{{ k.amount.toLocaleString('en-IN') }}</span>
              </li>
            </ul>
            <p class="slip-foot"><span class="owed">₹6,760 left</span> of your ₹25,000 budget</p>
          </ReceiptCard>
        </section>

        <section ref="c1" class="chapter" data-tier="1">
          <p class="tier">Shared</p>
          <h2>Split it without the maths.</h2>
          <p>Scan a friend once. Add the bill. Shares to the paisa.</p>
          <div class="pair">
            <AppPass eyebrow="Scan to connect" name="Aman Rao" code="U-AMAN42" class="pass" />
            <ReceiptCard class="card">
              <p class="slip-head">Food · Goa trip</p>
              <p class="slip-title">Dinner at the shack</p>
              <ul class="lines">
                <li v-for="p in SPLIT" :key="p.who">
                  <span>{{ p.who }}</span>
                  <i />
                  <span class="num">₹1,200</span>
                </li>
              </ul>
              <p class="slip-foot">
                <span class="num big">₹3,600</span> · you paid, so
                <span class="owed">Aman and Riya owe you ₹2,400</span>
              </p>
            </ReceiptCard>
          </div>
        </section>

        <section ref="c2" class="chapter" data-tier="2">
          <p class="tier">Owed</p>
          <h2>One number per person.</h2>
          <p>Every trip, flat and dinner with someone, down to one balance.</p>
          <ReceiptCard class="card">
            <p class="slip-head">People · net</p>
            <ul class="people">
              <li v-for="f in PEOPLE" :key="f.name">
                <AppAvatar :name="f.name" :size="36" class="av" />
                <span class="who">{{ f.name }}</span>
                <span class="why">{{ f.why }}</span>
                <span class="num" :class="f.amount > 0 ? 'owed' : 'owe'">
                  {{ f.amount > 0 ? 'owes you' : 'you owe' }} ₹{{
                    Math.abs(f.amount).toLocaleString('en-IN')
                  }}
                </span>
              </li>
            </ul>
            <p class="slip-foot">
              <span class="num big">₹2,950</span> ·
              <span class="owed">coming to you in all</span>
            </p>
          </ReceiptCard>
        </section>

        <section ref="c3" class="chapter" data-tier="3">
          <p class="tier">Planned</p>
          <h2>See what’s coming.</h2>
          <p>Subscriptions before they renew. Things you want, before you buy.</p>
          <div class="pair">
            <ReceiptCard small>
              <p class="slip-head">Subscriptions</p>
              <ul class="lines">
                <li><span>Netflix</span><i /><span class="num">₹649</span></li>
                <li><span>Gym</span><i /><span class="num">₹1,500</span></li>
                <li><span>Phone plan</span><i /><span class="num">₹349</span></li>
              </ul>
              <p class="slip-foot">₹2,498 a month · 1 due</p>
            </ReceiptCard>
            <ReceiptCard small>
              <p class="slip-head">Wishlist</p>
              <ul class="lines">
                <li><span>Running shoes</span><i /><span class="num">₹7,999</span></li>
                <li><span>Monsoon trek</span><i /><span class="num">₹12,000</span></li>
              </ul>
              <p class="slip-foot">₹19,999 to save</p>
            </ReceiptCard>
          </div>
        </section>

        <section id="ask" ref="c4" class="chapter" data-tier="4">
          <p class="tier">Ask</p>
          <h2>Then just ask.</h2>
          <p>Ask Claude or ChatGPT about your tab. Add expenses by chat.</p>
          <div class="chat">
            <p class="q">Who owes me?</p>
            <p class="a">
              Aman owes you <span class="owed">₹2,400</span>, Riya <span class="owed">₹850</span>.
              Send them a reminder?
            </p>
          </div>
          <NuxtLink to="/ai" class="more-link">How to connect it →</NuxtLink>
        </section>
      </div>
    </div>

    <section class="screens" aria-labelledby="screens-h">
      <div class="screens-head">
        <p class="kicker">Inside the app</p>
        <h2 id="screens-h">The real thing, screen by screen.</h2>
      </div>
      <div class="marquee">
        <ul class="track">
          <li
            v-for="(sc, i) in [...SCREENS, ...SCREENS]"
            :key="i"
            :aria-hidden="i >= SCREENS.length">
            <img
              :src="`/screens/${sc.file}.webp`"
              :alt="sc.alt"
              width="390"
              height="844"
              loading="lazy" />
            <p>{{ sc.name }}</p>
          </li>
        </ul>
      </div>
    </section>

    <section id="case" class="case" aria-labelledby="case-h">
      <div class="case-in">
        <p class="kicker">For founders and investors</p>
        <h2 id="case-h">Money apps are a chore. Ours isn’t.</h2>
        <div class="thesis">
          <div>
            <h3>The gap</h3>
            <p>
              Tracking money is extra work after you pay, so people stop. Here it happens as you
              pay.
            </p>
          </div>
          <div>
            <h3>The wedge</h3>
            <p>Every split invites a friend. Your own month brings you back daily.</p>
          </div>
          <div>
            <h3>The edge</h3>
            <p>Already live in Claude and ChatGPT. Next, it pays.</p>
          </div>
        </div>

        <NuxtLink to="/investors" class="cta cta-ink">Read the full case</NuxtLink>
      </div>
    </section>

    <section id="get" class="get" aria-labelledby="get-h">
      <h2 id="get-h">Start your tab.</h2>
      <p>Free. Sign in with Google, on Android or in your browser.</p>
      <div class="actions">
        <a :href="downloadUrl" class="cta cta-ink">
          Download for Android<span v-if="latest?.apkSize" class="size">{{
            size(latest.apkSize)
          }}</span>
        </a>
        <NuxtLink to="/app" class="cta cta-line">Open the web app</NuxtLink>
        <a :href="releasesPage" class="quiet">All releases</a>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { Release } from '~~/shared/types/release';

definePageMeta({ layout: 'site' });
useSiteSeo({
  title: 'Sober Spend: expense tracker and bill splitter for India',
  description:
    'Track what you spend, split bills with friends, settle up over UPI, and ask Claude or ChatGPT about your money. Free on Android and the web.',
  path: '/',
  jsonLd: [appJsonLd(), orgJsonLd()],
});

const { androidUrl, githubRepo } = useRuntimeConfig().public;
/** Real screens of the web app, from a demo account with made-up people. */
const SCREENS = [
  {
    file: 'home',
    name: 'Your month',
    alt: 'Home: this month’s spending, ₹26,879, with each expense below.',
  },
  {
    file: 'people',
    name: 'One balance per person',
    alt: 'People: Riya, Zoya, Kabir and Aman, each with one balance.',
  },
  {
    file: 'add',
    name: 'Add in seconds',
    alt: 'Add an expense: amount, who it’s split with, and its kind.',
  },
  {
    file: 'groups',
    name: 'Trips and flats',
    alt: 'Groups: Goa trip and Flat 302, with what you get back.',
  },
  {
    file: 'subs',
    name: 'Subscriptions',
    alt: 'Subscriptions: Netflix, gym and phone plan, ₹2,498 a month.',
  },
  {
    file: 'wish',
    name: 'Wishlist',
    alt: 'Wishlist: running shoes and a monsoon trek, ₹19,999 in all.',
  },
  {
    file: 'code',
    name: 'Scan to connect',
    alt: 'Your code: a QR pass friends scan to split or pay.',
  },
  { file: 'you', name: 'You', alt: 'You: your pass, name and UPI ID.' },
];
const { data: releases } = await useFetch<Release[]>('/api/releases', { default: () => [] });
const latest = computed(() => releases.value.find((r) => r.apkUrl) ?? null);
const downloadUrl = computed(() => latest.value?.apkUrl ?? androidUrl ?? '');
const releasesPage = `https://github.com/${githubRepo}/releases`;
const size = (bytes: number | null) => (bytes ? `${(bytes / 1_048_576).toFixed(0)} MB` : '');

const KINDS = [
  { name: 'Food', amount: 6200, color: '#E07A1F' },
  { name: 'Travel', amount: 4010, color: '#3E6FD8' },
  { name: 'Bills', amount: 2190, color: '#B8901A' },
  { name: 'Fun', amount: 1460, color: '#C2407A' },
  { name: 'Other', amount: 4380, color: '#7A6870' },
];
const SPLIT = [{ who: 'You' }, { who: 'Aman' }, { who: 'Riya' }];
const PEOPLE = [
  { name: 'Aman', why: 'Goa trip', amount: 2400 },
  { name: 'Riya', why: 'Goa trip, the flat', amount: 850 },
  { name: 'Kabir', why: 'Cab home', amount: -300 },
];

/** What the label under the tiffin says for each chapter. */
const TIER_NAMES = ['Spent', 'Shared', 'Owed', 'Planned', 'Ask'];
const current = ref(-1);
const tierLabel = computed(() => (current.value < 0 ? '' : (TIER_NAMES[current.value] ?? '')));

/* Scroll opens the tier for the chapter in view: the figure's own tiers, in viewBox points. */
const TIER_AT: [number, number][] = [
  [200, 276],
  [200, 246],
  [200, 216],
  [200, 187],
  [200, 187],
];
const tiffin = ref<{ point: (at: [number, number] | null) => void } | null>(null);
const heroEl = ref<HTMLElement | null>(null);
const c0 = ref<HTMLElement | null>(null);
const c1 = ref<HTMLElement | null>(null);
const c2 = ref<HTMLElement | null>(null);
const c3 = ref<HTMLElement | null>(null);
const c4 = ref<HTMLElement | null>(null);
let watcher: IntersectionObserver | null = null;

onMounted(() => {
  watcher = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const t = Number((e.target as HTMLElement).dataset.tier);
        current.value = t;
        tiffin.value?.point(t < 0 ? null : (TIER_AT[t] ?? null));
      }
    },
    { rootMargin: '-45% 0px -45% 0px' },
  );
  for (const el of [heroEl, c0, c1, c2, c3, c4]) if (el.value) watcher.observe(el.value);
});
onBeforeUnmount(() => watcher?.disconnect());
</script>

<style scoped>
.home :deep(.hl-stage) {
  --hairline-plate: #0b0909;
  --hairline-hi: #ffd3de;
  --hairline-edge: #b8a3ab;
  --hairline-mid: #6a5660;
  --hairline-lo: #3a2c32;
  --hairline-stroke: 1.15;
}

/* Screens marquee */
.screens {
  margin-top: 96px;
  padding-bottom: 112px;
  overflow: hidden;
}
.screens-head {
  max-width: var(--max);
  margin: 0 auto 36px;
  padding: 0 var(--pad);
}
.screens-head h2 {
  font-weight: 800;
  font-variation-settings: 'opsz' 96;
  font-size: clamp(32px, 5vw, 56px);
  letter-spacing: -0.03em;
  line-height: 1;
  margin: 0;
}
.marquee {
  mask: linear-gradient(90deg, #0000, #000 6%, #000 94%, #0000);
}
.track {
  display: flex;
  gap: 28px;
  width: max-content;
  list-style: none;
  margin: 0;
  padding: 0;
  animation: slide 60s linear infinite;
}
.marquee:hover .track {
  animation-play-state: paused;
}
.track li {
  width: 230px;
  flex: none;
}
.track img {
  display: block;
  width: 100%;
  height: auto;
  border-radius: 28px;
  border: 1px solid var(--hair);
}
.track p {
  margin: 18px 0 0;
  font-weight: 600;
  font-size: 13px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
  text-align: center;
}
@keyframes slide {
  to {
    transform: translateX(calc(-50% - 14px));
  }
}
@media (prefers-reduced-motion: reduce) {
  .track {
    animation: none;
  }
  .marquee {
    overflow-x: auto;
  }
}
@media (max-width: 860px) {
  .track li {
    width: 180px;
  }
}

/* Story: figure pinned beside the chapters */
.story {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr);
  gap: clamp(24px, 5vw, 80px);
  padding: 0 var(--pad);
  max-width: var(--max);
  margin: 0 auto;
  overflow-x: clip;
}
.carrier {
  order: 2;
}
.carrier-inner {
  position: sticky;
  top: 72px;
  height: calc(100vh - 72px);
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.carrier :deep(.hl) {
  width: 120%;
  margin-left: -10%;
}
/* Scrolling opens the tiers; a resting mouse must not fight it. */
.carrier :deep(.hl-stage) {
  pointer-events: none;
  cursor: default;
}
.tier-name {
  font-family: var(--display);
  font-weight: 600;
  font-size: 13px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
  display: block;
  text-align: center;
  margin-top: 4px;
}
.chapters {
  order: 1;
}

.hero {
  min-height: calc(100vh - 72px);
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 40px 0 80px;
}
.kicker,
.tier {
  font-family: var(--display);
  font-weight: 600;
  font-size: 13px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
  margin: 0 0 16px;
}
h1 {
  margin: 0;
  font-weight: 800;
  font-variation-settings:
    'opsz' 96,
    'wdth' 75;
  font-size: clamp(56px, 8.6vw, 132px);
  line-height: 0.86;
  letter-spacing: -0.035em;
}
h1 span {
  display: block;
}
h1 .l2 {
  font-weight: 300;
  color: var(--rasp);
}
.lede {
  max-width: 34ch;
  font-size: clamp(18px, 1.5vw, 21px);
  line-height: 1.5;
  margin: 32px 0 0;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 36px;
}
.quiet {
  align-self: center;
  margin-left: 8px;
  color: var(--muted);
  font-size: 15px;
}
.quiet:hover {
  color: var(--fg);
}
/* The shared footer: closer to the page above it. */
.ss :deep(.footer) {
  margin-top: 112px;
}
.actions > * {
  flex: 0 0 auto;
  width: auto;
}
.actions.center {
  justify-content: center;
}
.cta {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-height: 52px;
  padding: 0 24px;
  border-radius: 999px;
  font-weight: 700;
  font-size: 16px;
  text-decoration: none;
  transition: transform 110ms ease-out;
}
.cta:active {
  transform: scale(0.97);
}
.cta-ink {
  background: var(--fg);
  color: var(--bg);
}
.cta-line {
  border: 1.5px solid var(--fg);
  color: var(--fg);
}
.cta-blush {
  background: var(--bg);
  color: var(--fg);
}
.size {
  font-weight: 500;
  font-size: 13px;
  opacity: 0.7;
}
.fine {
  font-size: 14px;
  color: var(--muted);
  margin-top: 18px;
}
.fine a {
  color: inherit;
}

/* Chapters */
.chapter {
  min-height: 92vh;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 60px 0;
  border-top: 1px solid var(--hair);
}
h2 {
  margin: 0 0 18px;
  font-weight: 800;
  font-variation-settings:
    'opsz' 96,
    'wdth' 80;
  font-size: clamp(40px, 5vw, 72px);
  line-height: 0.95;
  letter-spacing: -0.03em;
}
.chapter > p:not(.tier) {
  max-width: 44ch;
  font-size: 18px;
  line-height: 1.55;
  margin: 0 0 32px;
}

/* Paper */
.slip-head {
  font-family: var(--display);
  font-weight: 600;
  font-size: 13px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
  margin: 0 0 8px;
}
.slip-title {
  font-weight: 800;
  font-size: 24px;
  letter-spacing: -0.02em;
  margin: 0 0 14px;
}
.slip-total {
  font-weight: 800;
  font-size: 56px;
  letter-spacing: -0.04em;
  line-height: 1;
  margin: 0 0 16px;
}
.bar {
  display: flex;
  gap: 2px;
  height: 10px;
  border-radius: 5px;
  overflow: hidden;
  margin-bottom: 16px;
}
.lines {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 8px;
}
.lines li {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: baseline;
  gap: 8px;
  font-size: 16px;
}
.lines li > span:first-child {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.lines b {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  display: inline-block;
}
.lines i {
  border-bottom: 1.5px dotted var(--hair);
  transform: translateY(-4px);
}
.num {
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.num.big {
  font-family: var(--display);
  font-weight: 800;
  font-size: 22px;
}
.slip-foot {
  margin: 16px 0 0;
  padding-top: 14px;
  border-top: 1px dashed var(--hair);
  font-size: 15px;
  color: var(--muted);
}
.owed {
  color: var(--owed);
  font-weight: 600;
}
.owe {
  color: var(--owe);
  font-weight: 600;
}
.card {
  max-width: 440px;
}
.pass {
  max-width: 280px;
}
.pair {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  max-width: 560px;
}
/* The QR ticket keeps its own width beside the receipt. */
.pair:has(.pass) {
  display: block;
  position: relative;
  max-width: 560px;
}
/* The receipt, with the friend's pass pinned across its corner. */
.pair:has(.pass) .card {
  width: min(330px, 100%);
}
.pair .pass {
  position: absolute;
  top: 36px;
  right: -70px;
  width: 280px;
  transform: rotate(4deg) scale(0.68);
  transform-origin: top right;
  z-index: 1;
}
@media (max-width: 860px) {
  .pair:has(.pass) .card {
    width: 100%;
  }
  .pair .pass {
    position: static;
    transform: none;
    margin-bottom: 20px;
  }
}
.receipt.small .lines li {
  font-size: 14px;
}

.people {
  list-style: none;
  margin: 0 0 4px;
  padding: 0;
}
.people li {
  display: grid;
  grid-template-columns: auto 1fr auto;
  grid-template-rows: auto auto;
  column-gap: 14px;
  align-items: center;
  border-bottom-style: dashed !important;
  padding: 14px 0;
  border-bottom: 1px solid var(--hair);
}
.people .av {
  grid-row: 1 / 3;
}
.people .who {
  grid-column: 2;
  font-weight: 700;
  font-size: 18px;
}
.people .why {
  grid-row: 2;
  grid-column: 2;
  font-size: 14px;
  color: var(--muted);
}
.people .num {
  grid-row: 1 / 3;
  grid-column: 3;
  align-self: center;
  font-size: 16px;
}

.more-link {
  display: inline-block;
  margin-top: 18px;
  color: var(--fg);
  font-weight: 600;
}
.chat {
  max-width: 460px;
  display: grid;
  gap: 10px;
}
.chat p {
  margin: 0;
  padding: 14px 18px;
  border-radius: 18px;
  font-size: 16px;
  line-height: 1.5;
}
.chat .q {
  justify-self: end;
  background: var(--fg);
  color: var(--bg);
  font-weight: 600;
  border-bottom-right-radius: 4px;
}
.chat .a {
  background: var(--paper);
  border: 1px solid var(--hair);
  border-bottom-left-radius: 4px;
}

/* The case */
.case {
  background: #140e11;
  color: var(--fg);
  border-top: 1px solid var(--hair);
  padding: 112px 0;
}
.case-in {
  max-width: var(--max);
  margin: 0 auto;
  padding: 0 var(--pad);
}
.case h2 {
  max-width: 18ch;
  font-size: clamp(40px, 5.4vw, 80px);
}
.thesis {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 36px;
  margin: 56px 0 80px;
}
.thesis h3,
.built-h {
  font-family: var(--display);
  font-weight: 600;
  font-size: 13px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
  margin: 0 0 12px;
}
.built-h small {
  margin-left: 10px;
  padding: 2px 8px;
  border: 1px solid #6b4a56;
  border-radius: 999px;
  color: #c9a6b2;
  letter-spacing: 0.06em;
}
.thesis p {
  font-size: 17px;
  line-height: 1.6;
  margin: 0;
  color: #f3c9d4;
}
.facts {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0;
  margin: 0 0 80px;
  border-top: 1px solid #4a3540;
}
.facts div {
  padding: 24px 24px 0 0;
}
.facts dt {
  font-weight: 800;
  font-variation-settings:
    'opsz' 96,
    'wdth' 75;
  font-size: clamp(48px, 5vw, 76px);
  line-height: 1;
  letter-spacing: -0.03em;
}
.facts dd {
  margin: 10px 0 0;
  font-size: 15px;
  line-height: 1.45;
  color: #c9a6b2;
}
.bets {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 36px;
  margin: 0 0 28px;
  padding-top: 24px;
  border-top: 1px solid #4a3540;
}
.bets p {
  margin: 0;
  font-size: 17px;
  line-height: 1.5;
  color: #c9a6b2;
}
.bets .bet {
  font-weight: 800;
  font-variation-settings: 'opsz' 96;
  font-size: clamp(28px, 3vw, 44px);
  line-height: 1.05;
  letter-spacing: -0.03em;
  color: var(--fg);
  margin-bottom: 10px;
}
.next {
  list-style: none;
  padding: 0;
  margin: 0 0 56px;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.next li {
  padding: 10px 16px;
  border: 1px solid #6b4a56;
  border-radius: 999px;
  font-size: 15px;
}

/* Get it */
.get {
  max-width: var(--max);
  margin: 0 auto;
  padding: 112px var(--pad) 0;
}
.get h2 {
  font-size: clamp(40px, 5vw, 72px);
}
.get > p {
  font-size: 18px;
  color: var(--muted);
  margin: 0;
}

a:focus-visible,
.cta:focus-visible {
  outline: 2px solid var(--rasp);
  outline-offset: 3px;
}

/* Phones: the tiffin sits at the top of the screen, small, and still opens as you read. */
@media (max-width: 860px) {
  .top nav a:not(.pill) {
    display: none;
  }
  .story {
    grid-template-columns: 1fr;
    gap: 0;
  }
  .carrier {
    order: 0;
  }
  .carrier-inner {
    position: static;
    height: auto;
    width: min(300px, 80vw);
    margin: 8px auto 0;
  }
  .hero {
    min-height: 0;
    padding: 36px 0 56px;
  }
  .chapter {
    min-height: 0;
    padding: 56px 0;
  }
  .pair,
  .bets,
  .thesis,
  .facts {
    grid-template-columns: 1fr;
  }
}
@media (prefers-reduced-motion: reduce) {
  .cta {
    transition: none;
  }
}
</style>

<style scoped>
.people li:last-child {
  border-bottom: 0;
}
</style>
