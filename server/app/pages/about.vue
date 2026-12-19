<template>
  <div class="doc">
    <p class="kicker">About</p>
    <h1>What is Sober Spend?</h1>
    <ReceiptCard class="answer">
      <p>
        Sober Spend is a free money app for India. It tracks what you spend, splits bills with
        friends, settles up over UPI, and answers questions through Claude or ChatGPT.
      </p>
    </ReceiptCard>

    <h2>What it does</h2>
    <ul>
      <li><b>Spent:</b> your month by category, against a budget only you see.</li>
      <li><b>Shared:</b> split bills with friends and groups, to the paisa.</li>
      <li><b>Owed:</b> one balance per person; money you lend or borrow.</li>
      <li><b>Planned:</b> subscriptions and a wishlist.</li>
      <li><b>Ask:</b> connect Claude or ChatGPT to your tab.</li>
    </ul>

    <h2>Quick facts</h2>
    <ReceiptCard class="facts">
      <dl>
        <div>
          <dt>Price</dt>
          <dd>Free</dd>
        </div>
        <div>
          <dt>Platforms</dt>
          <dd>Android app, web app (works on iPhone in Safari)</dd>
        </div>
        <div>
          <dt>Sign in</dt>
          <dd>Google</dd>
        </div>
        <div>
          <dt>Currencies</dt>
          <dd>Indian rupee, US dollar</dd>
        </div>
        <div>
          <dt>Payments</dt>
          <dd>UPI, through the UPI app you already use</dd>
        </div>
        <div>
          <dt>AI</dt>
          <dd>Claude and ChatGPT, through a connector you approve</dd>
        </div>
        <div>
          <dt>Made by</dt>
          <dd>TaoHQ</dd>
        </div>
      </dl>
    </ReceiptCard>

    <h2>Who it is for</h2>
    <p>
      Anyone who shares rent, trips or dinners with friends and wants to know their own month too.
    </p>

    <div class="actions">
      <NuxtLink to="/" class="cta">Get the app</NuxtLink>
      <NuxtLink to="/blog" class="link">Read the guides</NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'site' });
useSiteSeo({
  title: 'What is Sober Spend? | Expense tracker and bill splitter',
  description:
    'Sober Spend is a free money app for India: track spending, split bills with friends, settle up over UPI, and ask Claude or ChatGPT about your money.',
  path: '/about',
  jsonLd: [
    appJsonLd(),
    orgJsonLd(),
    breadcrumbJsonLd([
      { name: 'Home', path: '/' },
      { name: 'About', path: '/about' },
    ]),
  ],
});
</script>

<style scoped>
.doc {
  max-width: 760px;
  margin: 0 auto;
  padding: 56px var(--pad) 0;
}
.kicker,
dt {
  font-weight: 600;
  font-size: 13px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
  margin: 0 0 12px;
}
h1 {
  font-weight: 800;
  font-variation-settings: 'opsz' 96;
  font-size: clamp(40px, 7vw, 68px);
  line-height: 1;
  letter-spacing: -0.035em;
  margin: 0 0 28px;
}
h2 {
  font-weight: 800;
  font-variation-settings: 'opsz' 96;
  font-size: clamp(24px, 3.4vw, 32px);
  margin: 48px 0 14px;
}
p,
li,
dd {
  font-size: 18px;
  line-height: 1.6;
}
.answer p {
  margin: 0;
}
ul {
  padding-left: 22px;
}
dl {
  margin: 0;
  display: grid;
  gap: 14px;
}
dl div {
  display: grid;
  grid-template-columns: 130px 1fr;
  gap: 12px;
  align-items: baseline;
}
dt {
  margin: 0;
}
dd {
  margin: 0;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: center;
  margin-top: 40px;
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
@media (max-width: 520px) {
  dl div {
    grid-template-columns: 1fr;
    gap: 2px;
  }
}
</style>
