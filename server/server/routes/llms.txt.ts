import { ARTICLES } from '~~/shared/content/articles';
import { SITE_URL } from '~~/shared/content/site';

/** llms.txt: what Sober Spend is, in plain text, with links, for AI answer engines. */
export default defineEventHandler((event) => {
  setHeader(event, 'content-type', 'text/plain; charset=utf-8');
  const guides = ARTICLES.map((a) => `- [${a.h1}](${SITE_URL}/blog/${a.slug}): ${a.answer}`).join(
    '\n',
  );
  return `# Sober Spend

> Sober Spend is a free money app for India. It tracks personal spending by category against a private budget, splits bills with friends and groups, shows one balance per person, settles up over UPI, tracks subscriptions and a wishlist, and connects to Claude and ChatGPT.

## Facts
- Price: free
- Platforms: Android app, web app (${SITE_URL}/app); works on iPhone in the browser
- Sign in: Google
- Currencies: Indian rupee (INR), US dollar (USD)
- AI connector (MCP): ${SITE_URL}/mcp, for Claude and ChatGPT, with the user's approval
- Made by: TaoHQ (https://taohq.org)

## Pages
- [Home](${SITE_URL}/)
- [What is Sober Spend?](${SITE_URL}/about)
- [AI connector for Claude and ChatGPT](${SITE_URL}/ai)
- [For investors](${SITE_URL}/investors)
- [Guides](${SITE_URL}/blog)

## Guides
${guides}
`;
});
