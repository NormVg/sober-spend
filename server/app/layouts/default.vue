<template>
  <div class="site">
    <header class="wrap nav">
      <NuxtLink to="/" class="wordmark" aria-label="Sober Spend home">
        <AppLogo :size="34" />
        <span>sobe<span class="r">r</span><span class="dot">.</span>spend</span>
      </NuxtLink>
      <nav aria-label="Main">
        <NuxtLink to="/privacy">Privacy</NuxtLink>
        <a :href="getAppHref" class="btn btn-primary nav-cta">Open the app</a>
      </nav>
    </header>

    <slot />

    <SiteFooter />
  </div>
</template>

<script setup lang="ts">
const getAppHref = '/app';
</script>

<style scoped>
.nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 84px;
}
.nav nav {
  display: flex;
  align-items: center;
  gap: 22px;
}
.nav nav a:not(.btn) {
  color: var(--muted);
  text-decoration: none;
  font-weight: 600;
}
.nav nav a:not(.btn):hover {
  color: var(--text);
}
.nav-cta {
  height: 44px;
  padding: 0 20px;
  font-size: 15px;
}
.wordmark {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-weight: 800;
  font-size: 26px;
  letter-spacing: -0.04em;
  color: var(--blush);
  text-decoration: none;
}
.wordmark.small {
  font-size: 22px;
}
/* The font sets the period under the r's arm, touching the s: move it 0.06em left
   (on top of the -0.04em tracking: taken from the r, given back after the dot) so it sits optically centred. */
.dot {
  color: var(--rule);
  letter-spacing: 0.02em;
}
.r {
  letter-spacing: -0.1em;
}
@media (max-width: 560px) {
  .nav nav a:not(.btn) {
    display: none;
  }
}
</style>
