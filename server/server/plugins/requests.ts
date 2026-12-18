import { getResponseStatus, type H3Event } from 'h3';

/** Slower than this, a request is worth a line in the log. */
const SLOW_MS = 1500;

const started = new WeakMap<H3Event, number>();

/**
 * One log line for each API or connector request that failed on our side or was slow: method,
 * path (never the query), status, time, and who it was for. Vercel keeps every request's status
 * already; these lines add the time and the person, so a slow ledger can be traced to someone's
 * data. Nothing for the pages or for requests that went well and fast.
 */
export default defineNitroPlugin((nitro) => {
  nitro.hooks.hook('request', (event) => {
    started.set(event, Date.now());
  });
  nitro.hooks.hook('afterResponse', (event) => {
    const start = started.get(event);
    if (start === undefined) return;
    const path = event.path.split('?')[0] ?? '';
    if (!path.startsWith('/api/') && path !== '/mcp') return;
    const ms = Date.now() - start;
    const status = getResponseStatus(event);
    if (status < 500 && ms < SLOW_MS) return;
    const userId = typeof event.context.userId === 'string' ? event.context.userId : '-';
    const log = status >= 500 ? console.error : console.warn;
    log('[request] %s %s → %d in %dms · user=%s', event.method, path, status, ms, userId);
  });
});
