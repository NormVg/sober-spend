<template>
  <div class="focus">
    <NuxtLink to="/" class="wordmark" aria-label="Sober Spend home">
      <AppLogo :size="34" />
      <span>sobe<span class="r">r</span><span class="dot">.</span>spend</span>
    </NuxtLink>
    <main class="focus-main"><slot /></main>
  </div>
</template>

<style scoped>
/* For pages with one job (an AI app asking to connect): the wordmark, then the page, centred. */
.focus {
  display: grid;
  justify-items: center;
  align-content: start;
  gap: clamp(28px, 6vh, 56px);
  min-height: 100dvh;
  padding: clamp(28px, 7vh, 72px) var(--pad) 48px;
}
.focus-main {
  width: 100%;
  max-width: 460px;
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
.dot {
  color: var(--rule);
  letter-spacing: 0.02em;
}
.r {
  letter-spacing: -0.1em;
}
</style>
