<template>
  <main class="wrap doc">
    <p class="label">Legal</p>
    <h1>Terms of use</h1>
    <p class="updated">Last updated 13 December 2026</p>

    <p>
      These terms cover the Sober Spend apps for Android and iOS, the web app, the AI connector, and
      the service at soberspend.taohq.org, run by TaoHQ. By using Sober Spend you agree to them. If
      you don’t, please don’t use it.
    </p>

    <h2>What Sober Spend is</h2>
    <p>
      A ledger for splitting expenses with friends and keeping track of your own. It records what
      you and the people you split with tell it, and works out who owes whom.
      <strong>It never moves money.</strong> Settling up in Sober Spend only records a payment you
      made some other way. It isn’t a bank, a payment service, or financial advice.
    </p>

    <h2>Your account</h2>
    <ul>
      <li>
        You sign in with Google and need to be old enough to have a Google account where you live.
      </li>
      <li>
        Keep your devices and Google account secure. You’re responsible for what happens under your
        account, including what apps you connect to it do on your behalf.
      </li>
      <li>One account per person, in your real name or a name your friends will recognise.</li>
    </ul>

    <h2>What you add, and who sees it</h2>
    <p>
      You keep ownership of what you add: expenses, groups, names. You let us store and show it to
      run Sober Spend: the people in a group or an expense see what’s shared with them, as the
      <NuxtLink to="/privacy">privacy policy</NuxtLink> explains. Only add amounts and descriptions
      you’re happy for those people to see, and only add people you actually split with.
    </p>

    <h2>Fair use</h2>
    <p>Don’t use Sober Spend to:</p>
    <ul>
      <li>harass, threaten or impersonate anyone, or record debts that aren’t real;</li>
      <li>break the law, or upload content you don’t have the right to share;</li>
      <li>
        get into other people’s data, probe or overload the service, scrape it, or get around its
        limits and security;
      </li>
      <li>resell or rebrand the service.</li>
    </ul>
    <p>We may suspend or remove accounts that do, and remove content that breaks these terms.</p>

    <h2>Connected apps</h2>
    <p>
      You can connect AI apps (like Claude or ChatGPT) to your account. They act with the access you
      approve: what they read, add, settle or delete is done as you. Check what an app is asking for
      before you allow it, and remember that the AI app’s own terms and privacy policy apply to what
      you share with it.
    </p>

    <h2>The service</h2>
    <p>
      We work to keep Sober Spend accurate and available, but it’s provided as it is, without
      warranties. Balances are only as right as the expenses entered, so check before you pay
      anyone. We may change, pause or end features, and we’ll say so in the app or on this site when
      a change matters to you.
    </p>
    <p>
      To the extent the law allows, TaoHQ isn’t liable for indirect or consequential losses, or for
      money lent, owed or paid between you and other people. Nothing here limits rights you have
      under consumer law that can’t be limited.
    </p>

    <h2>Leaving</h2>
    <p>
      You can stop using Sober Spend at any time and
      <NuxtLink to="/delete-account">delete your account</NuxtLink>. Some of these terms keep
      applying after that, such as the limits above.
    </p>

    <h2>Copyright</h2>
    <p>
      If you think something on Sober Spend infringes your copyright, see our
      <NuxtLink to="/dmca">copyright and DMCA policy</NuxtLink>.
    </p>

    <h2>Changes and contact</h2>
    <p>
      If we change these terms, we’ll update the date at the top and, for changes that matter, tell
      you in the app. Questions: <LegalContact />.
    </p>
  </main>
</template>

<script setup lang="ts">
useHead({ title: 'Terms of use — Sober Spend' });
</script>

<style src="~/assets/css/doc.css"></style>
