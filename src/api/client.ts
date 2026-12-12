import { mockApi } from './mock/server';
import type { Api } from './types';

/** The single backend entry point. Swap `mockApi` for a real HTTP client when it exists. */
export const api: Api = mockApi;
