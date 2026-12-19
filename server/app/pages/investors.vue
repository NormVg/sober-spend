<template>
  <div class="doc">
    <p class="kicker">For founders and investors</p>
    <h1>Money apps are a chore. Ours isn’t.</h1>

    <div class="thesis">
      <ReceiptCard small>
        <p class="kicker">The gap</p>
        <p>Tracking is extra work after you pay, so people stop. Here it happens as you pay.</p>
      </ReceiptCard>
      <ReceiptCard small>
        <p class="kicker">The wedge</p>
        <p>Every split invites a friend. Your own month brings you back daily.</p>
      </ReceiptCard>
      <ReceiptCard small>
        <p class="kicker">The edge</p>
        <p>Already live in Claude and ChatGPT. Next, it pays.</p>
      </ReceiptCard>
    </div>

    <h2>The core idea</h2>
    <p class="big">Track every payment in about the same taps as just paying.</p>
    <ReceiptCard class="taps">
      <table>
        <thead>
          <tr>
            <th scope="col">Pay in a UPI app</th>
            <th scope="col">Pay through Sober Spend</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Open the app</td>
            <td>Open Sober Spend</td>
          </tr>
          <tr>
            <td>Scan the QR</td>
            <td>Scan the QR</td>
          </tr>
          <tr>
            <td>Enter the amount</td>
            <td>Enter the amount, pick a kind, save</td>
          </tr>
          <tr>
            <td>Enter your PIN</td>
            <td>Your UPI app opens. Enter your PIN</td>
          </tr>
          <tr>
            <td class="dim">A line in a payment list</td>
            <td class="owed">On your month, by kind, split if shared</td>
          </tr>
        </tbody>
      </table>
    </ReceiptCard>
    <div class="cols">
      <p>
        People quit expense trackers because writing things down after paying is extra work. Here
        the record is made while you pay, so it stays complete without reading SMS or linking a
        bank.
      </p>
      <p>
        A complete record is what makes the rest work: a budget you can trust, balances with
        friends, and an AI that can answer “how did I do this month?”. As a UPI app of its own, the
        extra taps go to zero.
      </p>
    </div>

    <h2>The problem</h2>
    <div class="cols">
      <p>
        People in India pay for almost everything by UPI now. But the apps around that money are
        built for banks, not for people. They show a list of payments, not a picture of your month.
      </p>
      <p>
        Splitting a bill, tracking a loan to a friend, or checking a budget means a second app, a
        spreadsheet, or a chat thread. Each takes too many taps, so most people stop doing it.
      </p>
    </div>

    <h2>What we built</h2>
    <ul class="built">
      <li><b>Your month.</b> Spending by category against a private budget.</li>
      <li><b>Splits.</b> Friends and groups, equal or exact shares, to the paisa.</li>
      <li><b>One balance per person,</b> across every group and loan.</li>
      <li><b>UPI built in.</b> Scan any QR, pay in your UPI app, and it is recorded.</li>
      <li><b>Subscriptions and a wishlist,</b> so you see money before it goes.</li>
      <li>
        <b>An AI connector.</b> Claude and ChatGPT read and change your tab, with your approval.
      </li>
    </ul>

    <h2>How it grows</h2>
    <div class="cols">
      <p>
        Every split needs the other person on the app. Friends join by scanning a QR code, so each
        shared bill brings in someone new.
      </p>
      <p>
        Splitting is occasional. Your own month is daily. That is what brings people back between
        trips and dinners.
      </p>
    </div>

    <h2>Why AI changes this</h2>
    <div class="cols">
      <p>
        People already ask AI assistants about everything else. Money is next, but an assistant
        needs a trusted place to read the numbers and act on them.
      </p>
      <p>
        Sober Spend is that place today, for reading and recording. The next step is letting an
        agent pay, inside limits the person sets.
      </p>
    </div>

    <h2>Live today</h2>
    <dl class="facts">
      <div>
        <dt>v{{ version }}</dt>
        <dd>Live on Android and the web</dd>
      </div>
      <div>
        <dt>2</dt>
        <dd>AI apps it already works in: Claude and ChatGPT</dd>
      </div>
    </dl>

    <h2>Where it goes next</h2>
    <div class="bets">
      <div>
        <p class="bet">A UPI app of its own.</p>
        <p>Pay from Sober Spend. Every payment lands on your tab by itself.</p>
      </div>
      <div>
        <p class="bet">Payments by your AI agent.</p>
        <p>Agents pay through Sober Spend, inside limits you set.</p>
      </div>
    </div>
    <ul class="next">
      <li>iPhone app</li>
      <li>Shared budgets for trips and flats</li>
    </ul>

    <div class="actions">
      <a :href="contactHref" class="cta">Talk to us</a>
      <NuxtLink to="/" class="link">See the product</NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Release } from '~~/shared/types/release';

definePageMeta({ layout: 'site' });
const { legalEmail } = useRuntimeConfig().public;
const contactHref = legalEmail ? `mailto:${legalEmail}` : 'https://taohq.org';
const { data: releases } = await useFetch<Release[]>('/api/releases', { default: () => [] });
const version = computed(() => releases.value.find((r) => r.apkUrl)?.version ?? '1.0.7');

useSiteSeo({
  title: 'Sober Spend for investors',
  description:
    'Sober Spend: a money app for India that people enjoy using, live on Android, the web, Claude and ChatGPT. Next: a UPI app of its own, and payments by AI agents.',
  path: '/investors',
  jsonLd: [
    orgJsonLd(),
    breadcrumbJsonLd([
      { name: 'Home', path: '/' },
      { name: 'Investors', path: '/investors' },
    ]),
  ],
});
</script>

<style scoped>
.doc {
  max-width: var(--max);
  margin: 0 auto;
  padding: 56px var(--pad) 0;
}
.kicker {
  font-weight: 600;
  font-size: 13px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
  margin: 0 0 12px;
}
h1 {
  max-width: 16ch;
  font-weight: 800;
  font-variation-settings: 'opsz' 96;
  font-size: clamp(40px, 7vw, 84px);
  line-height: 0.98;
  letter-spacing: -0.035em;
  margin: 0 0 48px;
}
h2 {
  font-weight: 600;
  font-size: 13px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
  margin: 72px 0 0;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--hair);
}
p {
  font-size: 18px;
  line-height: 1.55;
  margin: 0;
}
.thesis {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}
.big {
  font-weight: 800;
  font-variation-settings: 'opsz' 96;
  font-size: clamp(26px, 3.6vw, 40px);
  line-height: 1.1;
  letter-spacing: -0.02em;
  margin: 24px 0;
  max-width: 22ch;
}
.taps {
  padding: 0 0 24px;
  overflow-x: auto;
  max-width: 760px;
}
.taps table {
  width: 100%;
  border-collapse: collapse;
}
.taps th,
.taps td {
  text-align: left;
  padding: 12px 18px;
  border-bottom: 1px dashed var(--hair);
  font-size: 16px;
}
.taps th {
  font-weight: 600;
  font-size: 13px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
}
.dim {
  color: var(--muted);
}
.owed {
  color: var(--owed);
  font-weight: 700;
}
.cols {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 36px;
  padding-top: 24px;
}
.cols p {
  color: var(--muted);
}
.built {
  list-style: none;
  padding: 0;
  margin: 0;
}
.built li {
  font-size: 18px;
  line-height: 1.5;
  padding: 16px 0;
  border-bottom: 1px solid var(--hair);
  color: var(--muted);
}
.built b {
  color: var(--fg);
}
.facts {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  margin: 0;
}
.facts div {
  padding: 24px 24px 0 0;
}
dt {
  font-weight: 800;
  font-variation-settings: 'opsz' 96;
  font-size: clamp(48px, 6vw, 76px);
  line-height: 1;
  letter-spacing: -0.03em;
}
dd {
  margin: 10px 0 0;
  font-size: 16px;
  color: var(--muted);
}
.bets {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 36px;
  padding-top: 24px;
}
.bets p:not(.bet) {
  color: var(--muted);
}
.bet {
  font-weight: 800;
  font-variation-settings: 'opsz' 96;
  font-size: clamp(28px, 3.4vw, 44px);
  line-height: 1.05;
  letter-spacing: -0.03em;
  margin-bottom: 10px !important;
}
.next {
  list-style: none;
  padding: 0;
  margin: 28px 0 0;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.next li {
  padding: 10px 16px;
  border: 1px solid var(--hair);
  border-radius: 999px;
  font-size: 15px;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: center;
  margin-top: 56px;
}
.cta {
  display: inline-flex;
  align-items: center;
  min-height: 48px;
  padding: 0 22px;
  border-radius: 999px;
  background: var(--fg);
  color: var(--bg);
  font-weight: 700;
  text-decoration: none;
}
.link {
  color: var(--fg);
}
@media (max-width: 760px) {
  .thesis,
  .cols,
  .facts,
  .bets {
    grid-template-columns: 1fr;
  }
}
</style>
