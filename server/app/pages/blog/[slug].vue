<template>
  <article v-if="a" class="doc">
    <nav class="crumbs" aria-label="Breadcrumb">
      <NuxtLink to="/">Home</NuxtLink> / <NuxtLink to="/blog">Guides</NuxtLink>
    </nav>
    <p class="kicker">{{ a.kind }} · Updated {{ date(a.updated) }}</p>
    <h1>{{ a.h1 }}</h1>
    <ReceiptCard class="answer">
      <p class="kicker">The short answer</p>
      <p>{{ a.answer }}</p>
    </ReceiptCard>

    <section v-for="b in a.blocks" :key="b.h2">
      <h2>{{ b.h2 }}</h2>
      <p v-for="t in b.p ?? []" :key="t">{{ t }}</p>
      <ul v-if="b.list">
        <li v-for="t in b.list" :key="t">{{ t }}</li>
      </ul>
      <ol v-if="b.steps" class="steps">
        <li v-for="t in b.steps" :key="t">{{ t }}</li>
      </ol>
      <ReceiptCard v-if="b.table" class="table">
        <table>
          <thead>
            <tr>
              <th v-for="h in b.table.head" :key="h" scope="col">{{ h }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in b.table.rows" :key="row[0]">
              <td v-for="(c, i) in row" :key="i">{{ c }}</td>
            </tr>
          </tbody>
        </table>
      </ReceiptCard>
    </section>

    <section v-if="a.faq.length">
      <h2>Questions</h2>
      <details v-for="f in a.faq" :key="f.q" class="faq">
        <summary>{{ f.q }}</summary>
        <p>{{ f.a }}</p>
      </details>
    </section>

    <ReceiptCard class="get">
      <p class="get-title">Try Sober Spend</p>
      <p>Free on Android and the web. Sign in with Google.</p>
      <NuxtLink to="/" class="cta">Get the app</NuxtLink>
    </ReceiptCard>

    <section>
      <h2>Keep reading</h2>
      <ul class="more">
        <li v-for="m in more" :key="m.slug">
          <NuxtLink :to="`/blog/${m.slug}`">{{ m.h1 }}</NuxtLink>
        </li>
      </ul>
    </section>
  </article>
</template>

<script setup lang="ts">
import { ARTICLES, articleBySlug } from '~~/shared/content/articles';

definePageMeta({ layout: 'site' });
const slug = String(useRoute().params.slug);
const a = articleBySlug(slug);
if (!a) throw createError({ statusCode: 404, statusMessage: 'Page not found', fatal: true });

const more = ARTICLES.filter((x) => x.slug !== slug && x.kind === a.kind)
  .concat(ARTICLES.filter((x) => x.slug !== slug && x.kind !== a.kind))
  .slice(0, 4);
const date = (iso: string) =>
  new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(iso));

const path = `/blog/${a.slug}`;
useSiteSeo({
  title: a.title,
  description: a.description,
  path,
  type: 'article',
  jsonLd: [
    {
      '@type': 'Article',
      headline: a.h1,
      description: a.description,
      dateModified: a.updated,
      datePublished: a.updated,
      mainEntityOfPage: `${SITE_URL}${path}`,
      author: { '@type': 'Organization', name: 'TaoHQ' },
      publisher: { '@type': 'Organization', name: 'TaoHQ', logo: `${SITE_URL}/logo.png` },
    },
    faqJsonLd(a.faq),
    breadcrumbJsonLd([
      { name: 'Home', path: '/' },
      { name: 'Guides', path: '/blog' },
      { name: a.h1, path },
    ]),
  ],
});
</script>

<style scoped>
.doc {
  max-width: 760px;
  margin: 0 auto;
  padding: 48px var(--pad) 0;
}
.crumbs {
  font-size: 14px;
  color: var(--muted);
  margin-bottom: 28px;
}
.crumbs a {
  color: var(--muted);
}
.kicker {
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
  font-size: clamp(36px, 6vw, 60px);
  line-height: 1;
  letter-spacing: -0.03em;
  margin: 0 0 28px;
}
h2 {
  font-weight: 800;
  font-variation-settings: 'opsz' 96;
  font-size: clamp(24px, 3.4vw, 32px);
  letter-spacing: -0.02em;
  margin: 48px 0 14px;
}
p,
li {
  font-size: 18px;
  line-height: 1.6;
}
.answer p:last-child {
  margin: 0;
}
ul,
ol {
  padding-left: 22px;
}
li {
  margin: 6px 0;
}
.table {
  padding: 0 0 24px;
  overflow-x: auto;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 16px;
}
th,
td {
  text-align: left;
  padding: 12px 16px;
  border-bottom: 1px dashed var(--hair);
  vertical-align: top;
}
th {
  font-weight: 600;
  font-size: 13px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
}
td:first-child {
  font-weight: 600;
}
.faq {
  border-bottom: 1px solid var(--hair);
  padding: 14px 0;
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
.get {
  margin-top: 56px;
}
.get-title {
  font-weight: 800;
  font-size: 26px;
  margin: 0 0 4px;
}
.cta {
  display: inline-flex;
  align-items: center;
  min-height: 48px;
  padding: 0 22px;
  margin-top: 8px;
  border-radius: 999px;
  background: var(--fg);
  color: var(--bg);
  font-weight: 700;
  text-decoration: none;
}
.more {
  list-style: none;
  padding: 0;
}
.more a {
  color: var(--fg);
}
a:focus-visible {
  outline: 2px solid var(--rasp);
  outline-offset: 3px;
}
</style>
