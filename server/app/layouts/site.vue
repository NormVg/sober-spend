<template>
  <div class="ss">
    <header class="top">
      <NuxtLink to="/" class="mark" aria-label="Sober Spend home">
        <img src="/logo-loader.svg" alt="" width="36" height="36" class="mark-logo" />
        <span>sober<i>.</i>spend</span>
      </NuxtLink>
      <nav aria-label="Main">
        <NuxtLink to="/#inside" class="hide-sm">Features</NuxtLink>
        <NuxtLink to="/ai" class="hide-xs">Ask AI</NuxtLink>
        <NuxtLink to="/blog">Guides</NuxtLink>
        <NuxtLink to="/about" class="hide-sm">About</NuxtLink>
        <NuxtLink to="/investors" class="hide-sm">Investors</NuxtLink>
        <NuxtLink to="/app" class="pill">Open&nbsp;<span class="hide-xs">the&nbsp;</span>app</NuxtLink>
      </nav>
    </header>

    <slot />

    <SiteFooter />
  </div>
</template>

<script setup lang="ts">
/**
 * The public site: the homepage and the guides. Dark, as the app is, with the looping logo in
 * the bar and the shared footer. Pages read the palette from the variables on `.ss`.
 */
useHead({
  link: [
    {
      rel: 'stylesheet',
      href: 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,200..800&display=swap',
    },
  ],
  bodyAttrs: { class: 'ss-body' },
});
</script>

<style>
body.ss-body {
  background: #0b0909;
}
.ss {
  /* Dark, as the app is: ink ground, blush for the one loud thing. */
  --bg: #0b0909;
  --fg: #ffd3de;
  --paper: #151012;
  --muted: #b8a3ab;
  --hair: #33262b;
  --rasp: #ff5c93;
  --owed: #8be3b4;
  --owe: #ff8a73;
  --display: 'Bricolage Grotesque', system-ui, sans-serif;
  background: var(--bg);
  color: var(--fg);
  font-family: var(--display);
  font-variation-settings: 'opsz' 14;
  min-height: 100vh;
  overflow-x: clip;
}
.ss .footer {
  margin-top: 112px;
}
</style>

<style scoped>
.top {
  position: sticky;
  top: 0;
  z-index: 100;
  isolation: isolate;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad)));
  background: var(--bg);
  border-bottom: 1px solid var(--hair);
}
.mark {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--fg);
  text-decoration: none;
  font-weight: 800;
  font-size: 20px;
  letter-spacing: -0.03em;
}
.mark-logo {
  display: block;
  width: 36px;
  height: 36px;
}
.mark i {
  color: var(--rasp);
  font-style: normal;
}
nav {
  display: flex;
  align-items: center;
  gap: 26px;
  font-size: 15px;
  font-weight: 600;
}
nav a {
  white-space: nowrap;
  color: var(--fg);
  text-decoration: none;
}
nav a.router-link-active:not(.pill) {
  color: var(--rasp);
}
nav a:not(.pill):hover {
  text-decoration: underline;
  text-underline-offset: 4px;
}
.pill {
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 16px;
  border-radius: 999px;
  border: 1.5px solid var(--fg);
}
a:focus-visible {
  outline: 2px solid var(--rasp);
  outline-offset: 3px;
}
@media (max-width: 760px) {
  .hide-sm {
    display: none;
  }
  nav {
    gap: 14px;
    font-size: 14px;
  }
  .pill {
    padding: 0 12px;
  }
  .mark {
    font-size: 18px;
  }
}
@media (max-width: 420px) {
  .hide-xs {
    display: none;
  }
}
</style>
