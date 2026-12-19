import { ARTICLES } from './articles';

/** Every public page, for the sitemap and llms.txt. The web app (/app) is never listed. */
export const SITE_URL = 'https://soberspend.taohq.org';
export const PAGES: { path: string; title: string; updated: string }[] = [
  {
    path: '/',
    title: 'Sober Spend: expense tracker and bill splitter for India',
    updated: '2026-12-19',
  },
  { path: '/about', title: 'What is Sober Spend?', updated: '2026-12-19' },
  { path: '/ai', title: 'Sober Spend in Claude and ChatGPT', updated: '2026-12-19' },
  { path: '/investors', title: 'Sober Spend for investors', updated: '2026-12-19' },
  { path: '/blog', title: 'Guides', updated: '2026-12-19' },
  ...ARTICLES.map((a) => ({ path: `/blog/${a.slug}`, title: a.title, updated: a.updated })),
  { path: '/privacy', title: 'Privacy policy', updated: '2026-12-19' },
  { path: '/terms', title: 'Terms', updated: '2026-12-19' },
];
