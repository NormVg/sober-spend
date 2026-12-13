<template>
  <main class="wrap doc">
    <p class="label">Your account</p>
    <h1>Delete your Sober Spend account</h1>
    <p class="updated">You can do it yourself, any time, in a few seconds.</p>

    <h2>In the app</h2>
    <ol>
      <li>Open Sober Spend and go to the <strong>You</strong> tab.</li>
      <li>Tap the gear (<strong>Settings</strong>) at the top.</li>
      <li>Under Account, tap <strong>Delete account</strong>.</li>
      <li>Confirm. You’re signed out and the account is deleted immediately.</li>
    </ol>

    <h2>What’s deleted</h2>
    <ul>
      <li>Your name, email address, profile photo and friend code</li>
      <li>Your Google sign-in link and every session on every device</li>
      <li>Your friendships and group memberships</li>
      <li>Your personal expenses (ones not shared with anyone)</li>
    </ul>

    <h2>What stays</h2>
    <p class="note">
      Expenses and settlements you shared with friends stay on <em>their</em> tabs, shown as
      “Deleted user”, so the amounts they owe or are owed don’t change. Nothing in them can be
      traced back to you.
    </p>

    <h2>Can’t open the app?</h2>
    <p>
      Reach TaoHQ through <a href="https://taohq.org" rel="noopener">taohq.org</a> from the email
      address on your Google account, and we’ll delete it for you within 30 days.
    </p>
  </main>
</template>

<script setup lang="ts">
useHead({ title: 'Delete your account — Sober Spend' });
</script>

<style src="~/assets/css/doc.css"></style>
