/**
 * Search and AI-engine metadata for one public page: title, description, canonical URL, the
 * social card, and schema.org JSON-LD. Every public page calls it once, so they all agree.
 */
import { SITE_URL } from '~~/shared/content/site';

export { SITE_URL };
const OG_IMAGE = `${SITE_URL}/og-watermark.png`;

type Seo = {
  title: string;
  description: string;
  /** The page's path, e.g. `/blog/split-rent`. */
  path: string;
  type?: 'website' | 'article';
  jsonLd?: Record<string, unknown>[];
};

export function useSiteSeo({ title, description, path, type = 'website', jsonLd = [] }: Seo) {
  const url = `${SITE_URL}${path}`;
  useSeoMeta({
    title,
    description,
    ogTitle: title,
    ogDescription: description,
    ogUrl: url,
    ogType: type,
    ogImage: OG_IMAGE,
    twitterCard: 'summary_large_image',
    twitterTitle: title,
    twitterDescription: description,
    twitterImage: OG_IMAGE,
  });
  useHead({
    link: [{ rel: 'canonical', href: url }],
    script: jsonLd.map((data) => ({
      type: 'application/ld+json',
      innerHTML: JSON.stringify({ '@context': 'https://schema.org', ...data }),
    })),
  });
}

/** The app itself, as search engines and AI answers describe it. */
export function appJsonLd(): Record<string, unknown> {
  return {
    '@type': 'SoftwareApplication',
    name: 'Sober Spend',
    url: SITE_URL,
    applicationCategory: 'FinanceApplication',
    operatingSystem: 'Android, Web',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
    description:
      'A personal expense tracker with bill splitting for friends. Track spending by category against a private budget, split bills with friends and groups, see one balance per person, settle up over UPI, track subscriptions and a wishlist, and ask Claude or ChatGPT about your money.',
    publisher: { '@type': 'Organization', name: 'TaoHQ', url: 'https://taohq.org' },
  };
}

export function orgJsonLd(): Record<string, unknown> {
  return {
    '@type': 'Organization',
    name: 'TaoHQ',
    url: 'https://taohq.org',
    logo: `${SITE_URL}/logo.png`,
    sameAs: ['https://github.com/NormVg/sober-spend'],
  };
}

export function breadcrumbJsonLd(trail: { name: string; path: string }[]): Record<string, unknown> {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((t, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: t.name,
      item: `${SITE_URL}${t.path}`,
    })),
  };
}

export function faqJsonLd(faq: { q: string; a: string }[]): Record<string, unknown> {
  return {
    '@type': 'FAQPage',
    mainEntity: faq.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}
