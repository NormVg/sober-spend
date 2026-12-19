<template>
  <div class="doc">
    <p class="kicker">AI connector</p>
    <h1>Sober Spend in Claude and ChatGPT</h1>
    <p class="lede">
      Connect your tab to the AI app you already use. Ask where your month went, who owes you, or
      add an expense by typing one line.
    </p>
    <div class="actions">
      <a href="/claude" class="cta">Add to Claude</a>
      <a href="/chatgpt" class="cta cta-line">Open ChatGPT connectors</a>
    </div>
    <ReceiptCard class="url" small>
      <p class="kicker">Connector address</p>
      <p class="mono">{{ MCP_URL }}</p>
      <button type="button" class="copy" @click="copy">{{ copied ? 'Copied' : 'Copy' }}</button>
    </ReceiptCard>

    <h2>What you can ask</h2>
    <div class="chats">
      <ReceiptCard v-for="c in CHATS" :key="c.q" small class="chat">
        <p class="q">{{ c.q }}</p>
        <p class="a">{{ c.a }}</p>
      </ReceiptCard>
    </div>

    <h2>How it works</h2>
    <p>
      The connector uses MCP, the Model Context Protocol: an open standard that lets AI apps use
      tools from other services. Sober Spend runs an MCP server at the address above.
    </p>
    <p>
      When you add it, your AI app sends you to Sober Spend to sign in with Google and approve
      access. The AI app then gets a key that works only for your account and only for this
      connector. Every question it answers goes through the same rules as the Sober Spend app.
    </p>

    <h2>Connect in Claude</h2>
    <ol class="steps">
      <li>
        Click <b>Add to Claude</b> above. The connector form opens with the name and address filled
        in.
      </li>
      <li>Click <b>Add</b>, then <b>Connect</b>.</li>
      <li>Sign in to Sober Spend with Google and choose what Claude may do.</li>
      <li>In a new chat, ask about your money.</li>
    </ol>
    <p class="note">
      Works in Claude on the web, desktop and mobile once added. Custom connectors depend on your
      Claude plan.
    </p>

    <h2>Connect in ChatGPT</h2>
    <ol class="steps">
      <li>Click <b>Open ChatGPT connectors</b> above, or open Settings, then Connectors.</li>
      <li>Add a custom connector. Name it Sober Spend.</li>
      <li>
        Paste the connector address: <span class="mono">{{ MCP_URL }}</span>
      </li>
      <li>Choose OAuth, save, and sign in to Sober Spend with Google when asked.</li>
    </ol>
    <p class="note">
      Custom connectors in ChatGPT depend on your plan and settings. If you do not see the option,
      check ChatGPT’s help for “custom connectors”.
    </p>

    <h2>Other AI apps</h2>
    <p>
      Any app that supports remote MCP servers with OAuth can connect, such as Cursor. Add a remote
      server with the connector address, and sign in when the app asks.
    </p>

    <h2>Everything it can do</h2>
    <ReceiptCard class="table">
      <table>
        <thead>
          <tr>
            <th scope="col">Tool</th>
            <th scope="col">What it does</th>
            <th scope="col">Access</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="t in TOOLS" :key="t[0]">
            <td class="mono">{{ t[0] }}</td>
            <td>{{ t[1] }}</td>
            <td>{{ t[2] }}</td>
          </tr>
        </tbody>
      </table>
    </ReceiptCard>

    <h2>You stay in control</h2>
    <ul>
      <li>
        <b>Read or write.</b> You choose when you approve. Read-only access can never change
        anything.
      </li>
      <li>
        <b>It asks first.</b> The AI is told to say what it will do before it adds or changes
        anything, and to delete only after you agree.
      </li>
      <li>
        <b>Same rules as the app.</b> It splits only with people you are connected to, and deletes
        only what you added.
      </li>
      <li>
        <b>It does not move money.</b> It records payments. Paying happens in your own UPI app.
      </li>
      <li>
        <b>Friends see nothing new.</b> Your budget, wishlist and subscriptions stay hidden from
        them.
      </li>
      <li>
        <b>Disconnect any time</b> in your AI app’s settings. Deleting your Sober Spend account also
        ends its access.
      </li>
    </ul>

    <h2>Questions</h2>
    <details v-for="f in FAQ" :key="f.q" class="faq">
      <summary>{{ f.q }}</summary>
      <p>{{ f.a }}</p>
    </details>

    <div class="actions end">
      <a href="/claude" class="cta">Add to Claude</a>
      <NuxtLink to="/app" class="link">Open Sober Spend</NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'site' });
const MCP_URL = `${SITE_URL}/mcp`;
const copied = ref(false);
async function copy() {
  await navigator.clipboard.writeText(MCP_URL);
  copied.value = true;
  setTimeout(() => (copied.value = false), 1600);
}

const CHATS = [
  { q: 'Who owes me?', a: 'Aman owes you ₹2,400 and Riya ₹850. You owe Kabir ₹300.' },
  {
    q: 'Where did my money go this month?',
    a: '₹18,240 so far: food ₹7,120, travel ₹4,300, bills ₹3,900. ₹6,760 left of your budget.',
  },
  {
    q: 'Add ₹840 for groceries, split with Riya.',
    a: 'Added Groceries, ₹840, split equally. Riya owes you ₹420 more.',
  },
  { q: 'What renews this week?', a: 'Netflix, ₹649, on Thursday.' },
  { q: 'What did the Goa trip cost me?', a: 'Your share was ₹9,850 across 12 expenses.' },
  { q: 'I paid Kabir back ₹300.', a: 'Recorded a payment of ₹300 to Kabir. You are settled.' },
];

const TOOLS: [string, string, string][] = [
  ['about_sober_spend', 'Facts about the app', 'Read'],
  ['get_balances', 'One balance per person, by group', 'Read'],
  ['list_expenses', 'Expenses by month, group, person or kind', 'Read'],
  ['list_payments', 'Payments between people', 'Read'],
  ['list_groups', 'Your groups and their members', 'Read'],
  ['list_people', 'Friends and people you share groups with', 'Read'],
  ['get_my_code', 'Your code and link to connect', 'Read'],
  ['get_my_plan', 'Budget, month so far, subscriptions, wishlist', 'Read'],
  ['add_expense', 'Add an expense, split or not', 'Write'],
  ['settle_up', 'Record a payment', 'Write'],
  ['delete_expense', 'Delete an expense you added', 'Write'],
  ['expense_to_payment', 'Turn a loan saved as an expense into a payment', 'Write'],
  ['set_budget', 'Set or remove your monthly budget', 'Write'],
  ['add_wish', 'Add to your wishlist', 'Write'],
  ['remove_wish', 'Remove from your wishlist', 'Write'],
  ['add_subscription', 'Add a monthly or yearly subscription', 'Write'],
  ['delete_subscription', 'Delete a subscription', 'Write'],
];

const FAQ = [
  {
    q: 'What is MCP?',
    a: 'The Model Context Protocol, an open standard for connecting AI apps to tools and data. Claude, ChatGPT and others support it.',
  },
  {
    q: 'Is it free?',
    a: 'Yes. The connector is part of Sober Spend. Your AI app’s own plan decides whether you can add custom connectors.',
  },
  {
    q: 'Can the AI see my Google account?',
    a: 'No. Sober Spend uses Google only to sign you in. The AI app gets access to your Sober Spend tab, nothing else.',
  },
  { q: 'Can it pay someone?', a: 'No. It records payments you made. It cannot send money.' },
  {
    q: 'Who can see what I ask?',
    a: 'Your conversation stays in your AI app and follows its privacy policy. Sober Spend sees only the tool calls it answers.',
  },
  {
    q: 'How do I disconnect?',
    a: 'Remove Sober Spend from the connectors in your AI app’s settings.',
  },
];

useSiteSeo({
  title: 'Connect Sober Spend to ChatGPT and Claude (MCP) | Sober Spend',
  description:
    'Ask ChatGPT or Claude about your spending, balances and budget, and add expenses by chat. How the Sober Spend MCP connector works and how to set it up.',
  path: '/ai',
  jsonLd: [
    {
      '@type': 'HowTo',
      name: 'Connect Sober Spend to Claude',
      step: [
        'Open the Sober Spend connector link in Claude.',
        'Click Add, then Connect.',
        'Sign in to Sober Spend with Google and approve access.',
        'Ask about your money in a new chat.',
      ].map((text) => ({ '@type': 'HowToStep', text })),
    },
    faqJsonLd(FAQ),
    breadcrumbJsonLd([
      { name: 'Home', path: '/' },
      { name: 'AI connector', path: '/ai' },
    ]),
  ],
});
</script>

<style scoped>
.doc {
  max-width: 820px;
  margin: 0 auto;
  padding: 56px var(--pad) 0;
}
.kicker,
th {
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
  font-size: clamp(40px, 7vw, 72px);
  line-height: 0.98;
  letter-spacing: -0.035em;
  margin: 0 0 20px;
}
h2 {
  font-weight: 800;
  font-variation-settings: 'opsz' 96;
  font-size: clamp(24px, 3.4vw, 34px);
  letter-spacing: -0.02em;
  margin: 64px 0 16px;
}
p,
li {
  font-size: 18px;
  line-height: 1.6;
}
.lede {
  font-size: 20px;
  color: var(--muted);
  max-width: 40ch;
  margin: 0;
}
.note {
  font-size: 15px;
  color: var(--muted);
}
.mono {
  font-family: ui-monospace, 'SF Mono', Menlo, monospace;
  font-size: 0.9em;
  word-break: break-all;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  margin: 28px 0;
}
.actions.end {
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
.cta-line {
  background: transparent;
  color: var(--fg);
  border: 1.5px solid var(--fg);
}
.link {
  color: var(--fg);
}
.url {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 4px 16px;
  max-width: 520px;
}
.url .kicker {
  grid-column: 1 / -1;
  margin: 0;
  font-size: 12px;
}
.url .mono {
  margin: 0;
  font-size: 17px;
}
.copy {
  min-height: 44px;
  padding: 0 16px;
  border-radius: 999px;
  border: 1px solid var(--hair);
  background: transparent;
  color: var(--fg);
  font: 600 14px var(--display);
  cursor: pointer;
}
.copy:active {
  transform: scale(0.97);
}
.chats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}
.chat .q {
  margin: 0 0 10px;
  justify-self: end;
  font-weight: 700;
  padding: 8px 14px;
  border-radius: 16px 16px 4px 16px;
  background: var(--fg);
  color: var(--bg);
  width: fit-content;
  margin-left: auto;
  font-size: 16px;
}
.chat .a {
  margin: 0;
  color: var(--muted);
  font-size: 16px;
}
.steps li {
  margin: 8px 0;
}
ul {
  padding-left: 22px;
}
li {
  margin: 8px 0;
}
.table {
  padding: 0 0 24px;
  overflow-x: auto;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 15px;
}
th,
td {
  text-align: left;
  padding: 12px 16px;
  border-bottom: 1px dashed var(--hair);
  vertical-align: top;
}
th {
  margin: 0;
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
a:focus-visible,
button:focus-visible {
  outline: 2px solid var(--rasp);
  outline-offset: 3px;
}
@media (max-width: 640px) {
  .chats {
    grid-template-columns: 1fr;
  }
}
</style>
