// A PIN that keeps children out of Settings. It is checked in the browser, so
// it deters casual changes; it does not stop someone using developer tools.

export const PIN_PATTERN = /^\d{4,8}$/;
const MAX_TRIES = 5;
const LOCK_MS = 60_000;

const toHex = (bytes) => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');

async function hashPin(pin, salt) {
  const text = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', text.encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: text.encode(salt), iterations: 300_000 }, key, 256,
  );
  return toHex(new Uint8Array(bits));
}

export async function createPin(pin) {
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
  return { salt, hash: await hashPin(pin, salt), fails: 0, lockedUntil: 0 };
}

// Returns whether the PIN matched, and the record to save afterwards.
export async function checkPin(record, pin, now = Date.now()) {
  if (now < record.lockedUntil) return { ok: false, record };
  if (await hashPin(pin, record.salt) === record.hash) {
    return { ok: true, record: { ...record, fails: 0, lockedUntil: 0 } };
  }
  const fails = record.fails + 1;
  return {
    ok: false,
    record: fails >= MAX_TRIES
      ? { ...record, fails: 0, lockedUntil: now + LOCK_MS }
      : { ...record, fails },
  };
}
