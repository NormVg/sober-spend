import { httpApi } from './http';
import type { Api } from './types';

/** The single backend entry point: the Sober Spend server. */
export const api: Api = httpApi;
