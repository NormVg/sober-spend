/**
 * QR codes carry a deep link, so the phone's own camera app can open Sober Spend too.
 * Format: soberspend://connect/<CODE>, where CODE is a user code (U-…) or group invite (G-…).
 */
const PREFIX = 'soberspend://connect/';
const CODE = /^[UG]-[A-Z0-9]{4,12}$/;

export function encodeConnectPayload(code: string): string {
  return `${PREFIX}${code}`;
}

/** Accepts a scanned deep link or a typed code. Returns the normalized code or null. */
export function parseConnectPayload(raw: string): string | null {
  let value = raw.trim();
  if (value.toLowerCase().startsWith(PREFIX)) value = value.slice(PREFIX.length);
  value = value.toUpperCase().replace(/\s+/g, '');
  if (/^[UG][A-Z0-9]{4,12}$/.test(value)) value = `${value[0]}-${value.slice(1)}`;
  return CODE.test(value) ? value : null;
}
