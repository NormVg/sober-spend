import { PAGES, SITE_URL } from '~~/shared/content/site';

/** The sitemap search engines read: every public page with its last change. */
export default defineEventHandler((event) => {
  setHeader(event, 'content-type', 'application/xml; charset=utf-8');
  const urls = PAGES.map(
    (p) => `  <url><loc>${SITE_URL}${p.path}</loc><lastmod>${p.updated}</lastmod></url>`,
  ).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
});
