<template>
  <footer class="footer">
    <div class="wrap footer-top">
      <nav aria-label="Footer">
        <NuxtLink to="/about">About</NuxtLink>
        <NuxtLink to="/ai">AI connector</NuxtLink>
        <NuxtLink to="/blog">Guides</NuxtLink>
        <NuxtLink to="/investors">Investors</NuxtLink>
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
</template>

<script setup lang="ts">
/** The site's footer: links, the line, and the wordmark set to the full width of the column. */
const year = new Date().getFullYear();
</script>

<style scoped>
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
  /* Its width is measured at the font's default optical size; a page's own setting must not change it. */
  font-variation-settings: normal;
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
</style>
