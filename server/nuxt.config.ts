import { ARTICLES } from './shared/content/articles';
import { fileURLToPath } from 'node:url';

const domain = fileURLToPath(new URL('../src/domain', import.meta.url));

/**
 * What every page may load. Nuxt writes its state and our head script inline, so scripts and
 * styles allow 'unsafe-inline'; fonts come from Google Fonts; photos from Google accounts (any
 * https image, so a new photo host never blanks an avatar). Sign-in is a full-page redirect to
 * Google, so it needs no script from them.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "connect-src 'self'",
  "media-src 'self' blob:",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
].join('; ');

/**
 * On every response. The full policy above is report-only until it's been watched in a
 * browser's console through sign-in, the consent page and the QR scanner; what's enforced now
 * can't break a page: no framing (clickjacking on the consent page), no <base> or plugins.
 * No Cross-Origin-Opener-Policy: AI apps open the consent page in a popup and need its opener.
 */
const SECURITY_HEADERS = {
  'content-security-policy': "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
  'content-security-policy-report-only': CSP,
  'strict-transport-security': 'max-age=63072000; includeSubDomains',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'strict-origin-when-cross-origin',
  // The web app's scanner uses the camera; nothing uses the rest.
  'permissions-policy': 'camera=(self), microphone=(), geolocation=(), payment=(), usb=()',
};

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  css: ['~/assets/css/main.css'],
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      title: 'Sober Spend — track your money, split with friends',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        {
          name: 'description',
          content:
            'Track what you spend, month by month. Split bills with friends when you share one, with one balance per person across every group.',
        },
        { name: 'theme-color', content: '#0B0909' },
        { property: 'og:title', content: 'Sober Spend — track your money, split with friends' },
        {
          property: 'og:description',
          content:
            'Track your month, and split bills with friends when you share one. One balance per person across every group.',
        },
        { property: 'og:type', content: 'website' },
        { property: 'og:site_name', content: 'Sober Spend' },
        { property: 'og:url', content: 'https://soberspend.taohq.org/' },
        { property: 'og:image', content: 'https://soberspend.taohq.org/og-watermark.png' },
        { property: 'og:image:width', content: '1200' },
        { property: 'og:image:height', content: '630' },
        {
          property: 'og:image:alt',
          content:
            'The Sober Spend logo, a rupee dropping into a cutting chai, over a faint repeating sober.spend watermark',
        },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:title', content: 'Sober Spend — track your money, split with friends' },
        {
          name: 'twitter:description',
          content:
            'Track your month, and split bills with friends when you share one. One balance per person across every group.',
        },
        { name: 'twitter:image', content: 'https://soberspend.taohq.org/og-watermark.png' },
        {
          name: 'twitter:image:alt',
          content:
            'The Sober Spend logo, a rupee dropping into a cutting chai, over a faint repeating sober.spend watermark',
        },
        { name: 'apple-mobile-web-app-title', content: 'Sober Spend' },
      ],
      // Sections start in their pre-animation state only when script runs (no flash without JS).
      script: [
        { innerHTML: "document.documentElement.classList.add('motion')", tagPosition: 'head' },
      ],
      link: [
        { rel: 'icon', href: '/favicon.ico', sizes: '48x48' },
        { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
        { rel: 'manifest', href: '/site.webmanifest' },
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400..800&display=swap',
        },
      ],
    },
  },
  // Legal pages are static; the homepage stays server-rendered so its APK link follows new releases.
  routeRules: {
    '/**': { headers: SECURITY_HEADERS },
    '/privacy': { prerender: true },
    '/delete-account': { prerender: true },
    '/terms': { prerender: true },
    '/dmca': { prerender: true },
    // The public site: static HTML for search and AI crawlers.
    '/about': { prerender: true },
    '/ai': { prerender: true },
    '/investors': { isr: 3600 },
    '/blog/**': { prerender: true },
    '/sitemap.xml': { prerender: true },
    '/llms.txt': { prerender: true },
    // The pages AI apps send you to: rendered in the browser, never indexed.
    '/authorize/**': { ssr: false, headers: { 'x-robots-tag': 'noindex' } },
    // Quick links for adding the connector. Claude opens its "Add custom connector" dialog
    // filled in; ChatGPT has no such link, so /chatgpt opens its Connectors settings to paste in.
    '/claude': {
      redirect:
        'https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=Sober%20Spend&connectorUrl=https%3A%2F%2Fsoberspend.taohq.org%2Fmcp',
    },
    '/chatgpt': { redirect: 'https://chatgpt.com/#settings/Connectors' },
    // The web app: rendered in the browser, signed in, never indexed.
    '/app/**': { ssr: false, headers: { 'x-robots-tag': 'noindex' } },
    '/app': { ssr: false, headers: { 'x-robots-tag': 'noindex' } },
  },
  runtimeConfig: {
    public: {
      /**
       * Where "Download for Android" points when `/api/releases` has nothing (GitHub down, the
       * cache cold): the stable GitHub address, which always serves the newest release's APK.
       */
      androidUrl:
        'https://github.com/NormVg/sober-spend/releases/latest/download/sober-spend-android.apk',
      /** The repository whose releases are the app's releases (read by `/api/releases`). */
      githubRepo: 'NormVg/sober-spend',
      /** Where legal notices go (copyright/DMCA, terms). Empty: the pages point to taohq.org. */
      legalEmail: '',
    },
  },
  // The app's pure domain logic (types, splits, balances) — one source of truth for both sides.
  alias: { '#domain': domain },
  nitro: {
    alias: { '#domain': domain },
    prerender: {
      ignore: ['/app'],
      // Every guide, so each one is a static page; the list lives in shared/content.
      routes: ['/blog', ...ARTICLES.map((a) => `/blog/${a.slug}`)],
    },
    // Functions run in Singapore, beside the database (Neon, ap-southeast-1): a query from
    // Washington crossed the Pacific twice. Nitro copies `functions` into each function's
    // .vc-config.json; its top-level `regions` is for edge functions only, and a vercel.json
    // "regions" is ignored by the Build Output API.
    vercel: { functions: { regions: ['sin1'] } },
  },
});
