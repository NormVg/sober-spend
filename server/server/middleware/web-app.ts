import { getRequestURL, setHeader, type H3Event } from 'h3';

/**
 * The Expo web app is exported into public/app (`pnpm web:build` at the repo root). Its files
 * are served as static assets; every other /app/... path is an in-app route (e.g. a scanned
 * /app/connect/G-XXXX link), so answer it with the app's index.html and let the router take over.
 */
let html: string | null = null;

async function appShell(event: H3Event): Promise<string> {
  if (html && !import.meta.dev) return html;
  const res = await fetch(new URL('/app/index.html', getRequestURL(event)));
  if (!res.ok) throw createError({ statusCode: 502, message: 'The web app isn’t built yet.' });
  html = await res.text();
  return html;
}

export default defineEventHandler(async (event) => {
  const path = event.path.split('?')[0] ?? '';
  if (path !== '/app' && !path.startsWith('/app/')) return;
  if (/\.[a-z0-9]+$/i.test(path)) return; // a real file: served statically
  setHeader(event, 'content-type', 'text/html; charset=utf-8');
  setHeader(event, 'cache-control', 'no-cache');
  return appShell(event);
});
