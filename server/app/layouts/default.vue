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

    <footer class="footer">
      <div class="wrap footer-top">
        <nav aria-label="Footer">
          <NuxtLink to="/privacy">Privacy policy</NuxtLink>
          <NuxtLink to="/terms">Terms</NuxtLink>
          <NuxtLink to="/dmca">Copyright</NuxtLink>
          <NuxtLink to="/delete-account">Delete your account</NuxtLink>
          <a href="https://taohq.org" rel="noopener">TaoHQ</a>
        </nav>
        <p class="fine">© {{ year }} TaoHQ. Made for knowing your money, and keeping your friends.</p>
      </div>
      <!-- The wordmark, set to the full width of the column. -->
      <div class="wrap">
        <div class="giant-box">
          <div class="giant" aria-hidden="true">
            sobe<span class="r">r</span><span class="dot">.</span>spend
          </div>
        </div>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
const getAppHref = '/app';
const year = new Date().getFullYear();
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
.footer {
  margin-top: 120px;
  border-top: 1px solid var(--hairline);
  overflow: hidden;
}
.footer-top {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px 32px;
  padding-top: 36px;
  padding-bottom: clamp(40px, 7vw, 88px);
}
/* The wordmark runs edge to edge of the column: it is 5.02em wide at this tracking,
   so its size is the column's width over that (container query units, no script). */
.giant-box {
  container-type: inline-size;
}
.giant {
  width: max-content;
  font-size: calc(100cqw / 5.02);
  font-weight: 800;
  line-height: 0.78;
  letter-spacing: -0.055em;
  color: var(--blush);
  white-space: nowrap;
  user-select: none;
  padding-bottom: 0.06em;
}
.giant .r {
  letter-spacing: -0.115em;
}
.giant .dot {
  color: var(--rule);
  letter-spacing: 0.005em;
}
.footer nav {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 26px;
}
.footer nav a {
  color: var(--muted);
  text-decoration: none;
  font-weight: 600;
}
.footer nav a:hover {
  color: var(--text);
}
.fine {
  margin: 0;
  color: var(--faint);
  font-size: 14px;
}
@media (max-width: 560px) {
  .nav nav a:not(.btn) {
    display: none;
  }
}
</style>
