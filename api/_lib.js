// Shared helpers for the API functions. Files starting with "_" are not exposed as endpoints.
import { createHash, timingSafeEqual } from 'node:crypto';
import { list } from '@vercel/blob';

// Project ids are random lowercase letters/digits, e.g. "k3x9q2ab"
export const ID_RE = /^[a-z0-9]{4,16}$/;

// Returns null when the password is correct, otherwise a message explaining what is wrong.
export function authError(password) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) {
    return 'ADMIN_PASSWORD is not set on the server. Add it in Vercel → Settings → Environment Variables, then redeploy.';
  }
  const a = createHash('sha256').update(String(password || '')).digest();
  const b = createHash('sha256').update(expected).digest();
  return timingSafeEqual(a, b) ? null : 'Wrong password';
}

// Lists every blob under a prefix (follows pagination).
export async function listAll(prefix) {
  const out = [];
  let cursor;
  do {
    const page = await list({ prefix, cursor, limit: 1000 });
    out.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return out;
}
