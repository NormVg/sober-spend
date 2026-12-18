/**
 * QR codes carry a web link, so anyone's camera can open it: with the app installed it's
 * handled in-app; without it (iPhone, for now) it opens the web app at the join screen.
 * Format: https://soberspend.taohq.org/app/connect/<CODE>, where CODE is a user code (U-…)
 * or group invite (G-…). The older soberspend://connect/<CODE> deep link is still accepted.
 */
import { cardCode } from '@/domain/upi';

export const LINK_ORIGIN = 'https://soberspend.taohq.org';
const WEB_PATH = /^https?:\/\/[^/]+\/app\/connect\//i;
const APP_PREFIX = 'soberspend://connect/';
const CODE = /^[UG]-[A-Z0-9]{4,12}$/;

export function encodeConnectPayload(code: string): string {
  return `${LINK_ORIGIN}/app/connect/${code}`;
}

/** Accepts a scanned link (web or app) or a typed code. Returns the normalized code or null. */
export function parseConnectPayload(raw: string): string | null {
  // A person's card QR is a UPI payment code with their friend code in its note.
  const fromCard = cardCode(raw);
  if (fromCard) return fromCard;
  let value = raw.trim();
  if (value.toLowerCase().startsWith(APP_PREFIX)) value = value.slice(APP_PREFIX.length);
  else if (WEB_PATH.test(value)) value = value.replace(WEB_PATH, '').split(/[?#/]/)[0] ?? '';
  value = value.toUpperCase().replace(/\s+/g, '');
  if (/^[UG][A-Z0-9]{4,12}$/.test(value)) value = `${value[0]}-${value.slice(1)}`;
  return CODE.test(value) ? value : null;
}
