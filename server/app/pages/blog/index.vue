<template>
  <div class="list">
    <h1>Guides</h1>
    <p class="lede">Splitting bills, tracking spending, and getting more from Sober Spend.</p>
    <section v-for="k in KINDS" :key="k.kind">
      <h2>{{ k.title }}</h2>
      <div class="grid">
        <NuxtLink v-for="a in byKind(k.kind)" :key="a.slug" :to="`/blog/${a.slug}`" class="item">
          <ReceiptCard small>
            <p class="kicker">{{ a.kind }}</p>
            <p class="t">{{ a.h1 }}</p>
            <p class="d">{{ a.description }}</p>
          </ReceiptCard>
        </NuxtLink>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ARTICLES, type Article } from '~~/shared/content/articles';

definePageMeta({ layout: 'site' });
const KINDS: { kind: Article['kind']; title: string }[] = [
  { kind: 'Guide', title: 'How to' },
  { kind: 'Comparison', title: 'Comparisons' },
  { kind: 'List', title: 'Best apps' },
];
const byKind = (k: Article['kind']) => ARTICLES.filter((a) => a.kind === k);

useSiteSeo({
  title: 'Guides: splitting bills, tracking spending | Sober Spend',
  description:
    'Guides on splitting bills with friends and flatmates, tracking UPI spending and subscriptions, and comparisons of expense and bill splitting apps.',
  path: '/blog',
  jsonLd: [
    {
      '@type': 'CollectionPage',
      name: 'Sober Spend guides',
      url: `${SITE_URL}/blog`,
      hasPart: ARTICLES.map((a) => ({
        '@type': 'Article',
        headline: a.h1,
        url: `${SITE_URL}/blog/${a.slug}`,
      })),
    },
    breadcrumbJsonLd([
      { name: 'Home', path: '/' },
      { name: 'Guides', path: '/blog' },
    ]),
  ],
});
</script>

<style scoped>
.list {
  max-width: var(--max);
  margin: 0 auto;
  padding: 56px var(--pad) 0;
}
h1 {
  font-weight: 800;
  font-variation-settings: 'opsz' 96;
  font-size: clamp(44px, 7vw, 80px);
  letter-spacing: -0.035em;
  margin: 0;
}
.lede {
  font-size: 18px;
  color: var(--muted);
  margin: 12px 0 0;
}
h2 {
  font-weight: 600;
  font-size: 13px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
  margin: 56px 0 16px;
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}
.item {
  text-decoration: none;
  color: inherit;
  transition: transform 110ms ease-out;
}
.item:active {
  transform: scale(0.98);
}
.item:focus-visible {
  outline: 2px solid var(--rasp);
  outline-offset: 3px;
}
.kicker {
  font-weight: 600;
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
  margin: 0 0 8px;
}
.t {
  font-weight: 800;
  font-size: 21px;
  line-height: 1.2;
  letter-spacing: -0.01em;
  margin: 0 0 8px;
}
.d {
  font-size: 15px;
  line-height: 1.5;
  color: var(--muted);
  margin: 0;
}
</style>
