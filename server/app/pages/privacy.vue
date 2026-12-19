<template>
  <main class="wrap doc">
    <p class="label">Legal</p>
    <h1>Privacy policy</h1>
    <p class="updated">Last updated 13 December 2026</p>

    <p>
      Sober Spend is a personal money tracker with bill splitting for friends. This page says what
      we collect, why, who can see it, and how to delete it. It covers the Sober Spend apps for
      Android and iOS and the service at soberspend.taohq.org, run by TaoHQ.
    </p>

    <h2>What we collect</h2>
    <ul>
      <li>
        <strong>From Google, when you sign in:</strong> your name, email address, profile photo link
        and Google account ID, plus the sign-in tokens Google issues. We don’t get your Google
        password.
      </li>
      <li>
        <strong>What you add:</strong> expenses (what for, amount, kind, who paid, how it was
        split), groups and their members, friends you connect with, and settlements.
      </li>
      <li>
        <strong>To keep you signed in:</strong> a session for each device, with its IP address and
        device type, so sessions can be secured and revoked.
      </li>
    </ul>
    <p>
      Your currency choice and other app settings stay on your phone. We don’t use advertising or
      analytics SDKs, and we don’t track you across apps or websites.
    </p>

    <h2>How we use it</h2>
    <p>
      Only to run Sober Spend: to sign you in, to show you and the people you split with the
      expenses you share, to work out balances, and to keep the service secure. We don’t sell your
      data, share it for advertising, or use it to train models.
    </p>

    <h2>Who can see what</h2>
    <ul>
      <li>
        <strong>Friends and group members</strong> see your name, your Google profile photo, your
        friend code, and the expenses and settlements you share with them. They don’t see your email
        or your personal expenses.
      </li>
      <li>
        <strong>People you haven’t connected with</strong> see nothing — not even that you use Sober
        Spend — unless they have your code.
      </li>
      <li>
        <strong>Service providers</strong> process data for us under their own security commitments:
        Vercel (hosting, Singapore region), Neon (database, Singapore region) and Google (sign-in).
      </li>
    </ul>

    <h2>AI apps you connect</h2>
    <p>
      You can connect Sober Spend to an AI app such as Claude or ChatGPT. Nothing is shared until
      you sign in from that app and approve it. Once you do, that app can read your balances, groups
      and expenses, your budget, wishlist and subscriptions, and, if you allowed it, add expenses,
      record payments and change your budget, wishlist and subscriptions for you, under the same
      rules as the Sober Spend app. What the AI app does with what it reads is covered by its own
      privacy policy. You can disconnect it in the AI app at any time; deleting your account also
      ends its access.
    </p>

    <h2>Keeping it safe</h2>
    <p>
      Everything travels over HTTPS. On your phone, your session is stored in the system’s secure
      storage (Keychain on iPhone, Keystore on Android). Sessions expire after 60 days of not being
      used.
    </p>

    <h2>How long we keep it</h2>
    <p>
      As long as you have an account. When you delete it, it’s gone right away — see below. Backups
      held by our database provider roll over within a few days.
    </p>

    <h2>Deleting your account</h2>
    <p>
      In the app: <strong>You → Settings → Delete account</strong>. Your name, email, photo, friend
      code, sign-in details, sessions, friendships, group memberships and personal expenses are
      deleted. Expenses you shared with others stay on their tabs as “Deleted user”, so their
      balances remain correct.
      <NuxtLink to="/delete-account">More on deleting your account</NuxtLink>.
    </p>

    <h2>Children</h2>
    <p>Sober Spend isn’t meant for children under 13, and we don’t knowingly collect their data.</p>

    <h2>Changes and contact</h2>
    <p>
      If this policy changes in a way that matters, we’ll update this page and the date above.
      Questions or requests about your data: reach TaoHQ through
      <a href="https://taohq.org" rel="noopener">taohq.org</a>.
    </p>
  </main>
</template>

<script setup lang="ts">
useHead({ title: 'Privacy policy — Sober Spend' });
</script>

<style src="~/assets/css/doc.css"></style>
