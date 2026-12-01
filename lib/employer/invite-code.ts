/**
 * Deterministic invite codes for demo mode. A code is a function of the
 * company slug and the invite email, so the same seed invite always resolves
 * to the same link and nothing has to be stored. The real backend replaces
 * this with a random code column on `invites`.
 */

/** Crockford base32: 32 symbols, no I, L, O, or U, so codes read cleanly. */
export const INVITE_CODE_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
export const INVITE_CODE_LENGTH = 10;

/** 32-bit FNV-1a. Pure integer math; identical in Node and the browser. */
function fnv1a(input: string, seed: number): number {
  let hash = (0x811c9dc5 ^ seed) >>> 0;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * 10 characters from INVITE_CODE_ALPHABET. Two independent 32-bit hashes give
 * 64 bits; each character takes 5 of them.
 */
export function inviteCode(companySlug: string, email: string): string {
  const key = `${companySlug.trim().toLowerCase()}:${normalizeEmail(email)}`;
  const a = fnv1a(key, 0);
  const b = fnv1a(key, 0x9e3779b9);
  let out = "";
  for (let i = 0; i < INVITE_CODE_LENGTH; i++) {
    // Characters 0..5 come from `a`, 6..9 from `b`; each shift takes 5 bits.
    const source = i < 6 ? a : b;
    const shift = (i < 6 ? i : i - 6) * 5;
    const idx = (source >>> shift) & 31;
    out += INVITE_CODE_ALPHABET[idx];
  }
  return out;
}

/** Uppercases and strips separators so pasted codes like "ab12-cd34ef" still match. */
export function normalizeInviteCode(raw: string): string {
  return raw.toUpperCase().replace(/[^0-9A-Z]/g, "");
}

export function isValidInviteCodeShape(code: string): boolean {
  if (code.length !== INVITE_CODE_LENGTH) return false;
  for (const ch of code) if (!INVITE_CODE_ALPHABET.includes(ch)) return false;
  return true;
}
