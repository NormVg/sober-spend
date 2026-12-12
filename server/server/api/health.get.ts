/** Liveness check for the Sober Spend server and its database. GET /api/health */
export default defineEventHandler(async (event) => {
  const started = Date.now();
  try {
    const rows = (await useDb()`select version() as version`) as { version: string }[];
    return {
      ok: true,
      service: 'sober-spend-server',
      database: {
        ok: true,
        latencyMs: Date.now() - started,
        version: rows[0]?.version.split(' on ')[0],
      },
      time: new Date().toISOString(),
    };
  } catch (error) {
    setResponseStatus(event, 503);
    return {
      ok: false,
      service: 'sober-spend-server',
      database: { ok: false, error: error instanceof Error ? error.message : 'Unknown error' },
      time: new Date().toISOString(),
    };
  }
});
