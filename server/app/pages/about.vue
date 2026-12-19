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

    <h2>Why it exists</h2>
    <p>
      Most people pay for almost everything by UPI now, but nothing shows them their month. And the
      money they share with friends lives in a different app, a spreadsheet, or a chat thread.
    </p>
    <p>
      The fix is simple: pay through Sober Spend. Scan the QR here, save, and your UPI app opens to
      pay. That is about the same taps as paying directly, and the expense is already on your month.
    </p>
    <p>
      Sober Spend puts both in one place: your own spending first, and splitting when you share
      something. Your share of a bill counts as your spending; the rest shows as owed to you.
    </p>

    <h2>What it does</h2>
    <div class="feats">
      <ReceiptCard v-for="f in FEATURES" :key="f.k" small>
        <p class="kicker">{{ f.k }}</p>
        <p class="ft">{{ f.t }}</p>
        <p class="fd">{{ f.d }}</p>
      </ReceiptCard>
    </div>

    <h2>How it works</h2>
    <ol class="steps">
      <li><b>Sign in with Google</b> on Android or in your browser.</li>
      <li><b>Set a monthly budget</b> if you want one. Only you see it.</li>
      <li>
        <b>Add friends by QR code.</b> Each account and group has one; scanning it connects you.
      </li>
      <li><b>Add what you spend,</b> or scan a shop’s UPI QR, save it, and pay in your UPI app.</li>
      <li><b>Settle up</b> when a balance is worth paying. The amount is filled in for you.</li>
    </ol>

    <h2>Your privacy</h2>
    <ul>
      <li>Friends see only the expenses and payments between you.</li>
      <li>Friends see your name and photo, never your email.</li>
      <li>
        Your budget, wishlist and subscriptions are only for you, and for AI apps you choose to
        connect.
      </li>
      <li>Sign-in is through Google, so Sober Spend never sees your password.</li>
      <li>It does not read your SMS or link to your bank.</li>
    </ul>

    <h2>Quick facts</h2>
    <ReceiptCard class="facts">
      <dl>
        <div v-for="f in FACTS" :key="f[0]">
          <dt>{{ f[0] }}</dt>
          <dd>{{ f[1] }}</dd>
        </div>
      </dl>
    </ReceiptCard>

    <h2>Questions</h2>
    <details v-for="f in FAQ" :key="f.q" class="faq">
      <summary>{{ f.q }}</summary>
      <p>{{ f.a }}</p>
    </details>

    <div class="actions">
      <NuxtLink to="/" class="cta">Get the app</NuxtLink>
      <NuxtLink to="/blog" class="link">Read the guides</NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'site' });

const FEATURES = [
  { k: 'Spent', t: 'Your month', d: 'Spending by category, against a budget only you see.' },
  {
    k: 'Shared',
    t: 'Split bills',
    d: 'With friends or groups, equal or exact shares, to the paisa.',
  },
  {
    k: 'Owed',
    t: 'One number per person',
    d: 'Every group and loan with someone, as one balance.',
  },
  { k: 'Paid', t: 'UPI built in', d: 'Scan any UPI QR, pay in your UPI app, and it is recorded.' },
  { k: 'Lent', t: 'Gave and got', d: 'Loans and paybacks, recorded without counting as spending.' },
  {
    k: 'Planned',
    t: 'Subscriptions',
    d: 'What renews and when. Each renewal lands on your month.',
  },
  {
    k: 'Wanted',
    t: 'Wishlist',
    d: 'Things you want, with what is left of your budget beside them.',
  },
  { k: 'Ask', t: 'Claude and ChatGPT', d: 'Ask about your money, or add expenses by chat.' },
];
const FACTS = [
  ['Price', 'Free'],
  ['Platforms', 'Android app, web app (works on iPhone in Safari)'],
  ['Sign in', 'Google'],
  ['Currencies', 'Indian rupee, US dollar'],
  ['Payments', 'UPI, through the UPI app you already use'],
  ['AI', 'Claude and ChatGPT, through a connector you approve'],
  ['Made by', 'TaoHQ'],
];
const FAQ = [
  { q: 'Is Sober Spend free?', a: 'Yes, on Android and the web.' },
  { q: 'Is there an iPhone app?', a: 'Not yet. The web app works in Safari on iPhone.' },
  {
    q: 'Does it move my money?',
    a: 'No. Payments happen in your own UPI app. Sober Spend records them.',
  },
  {
    q: 'Do my friends need an account?',
    a: 'Yes, to split with them. They can sign in on the web without installing anything.',
  },
  {
    q: 'Can I delete my account?',
    a: 'Yes, from the app or from the delete-account page. Your data is removed.',
  },
];

useSiteSeo({
  title: 'What is Sober Spend? | Expense tracker and bill splitter',
  description:
    'Sober Spend is a free money app for India: track spending, split bills with friends, settle up over UPI, and ask Claude or ChatGPT about your money.',
  path: '/about',
  jsonLd: [
    appJsonLd(),
    orgJsonLd(),
    faqJsonLd(FAQ),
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
.feats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}
.feats .kicker {
  font-size: 12px;
  margin-bottom: 6px;
}
.ft {
  font-weight: 800;
  font-size: 20px;
  margin: 0 0 4px;
}
.fd {
  font-size: 15px;
  line-height: 1.5;
  color: var(--muted);
  margin: 0;
}
.steps li {
  margin: 10px 0;
}
.faq {
  border-bottom: 1px solid var(--hair);
  padding: 12px 0;
}
summary {
  font-weight: 700;
  font-size: 18px;
  cursor: pointer;
  min-height: 44px;
  display: flex;
  align-items: center;
}
.faq p {
  margin: 4px 0 0;
  color: var(--muted);
}
@media (max-width: 520px) {
  .feats {
    grid-template-columns: 1fr;
  }
  dl div {
    grid-template-columns: 1fr;
    gap: 2px;
  }
}
</style>
