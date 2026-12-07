import bcrypt from "bcryptjs";

const SALT_ROUNDS = 10;

export function isBcryptHash(value?: string | null): boolean {
  return Boolean(value && /^\$2[aby]\$\d{2}\$/.test(value));
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

/**
 * Verify a candidate password against a stored bcrypt hash or legacy plaintext row.
 * Returns `needsRehash: true` when matched against a legacy plaintext row so callers
 * can transparently upgrade the row to bcrypt.
 */
export async function verifyPassword(
  candidate: string,
  storedHash?: string | null
): Promise<{ valid: boolean; needsRehash: boolean }> {
  if (!storedHash) return { valid: false, needsRehash: false };
  if (isBcryptHash(storedHash)) {
    const valid = await bcrypt.compare(candidate, storedHash);
    return { valid, needsRehash: false };
  }
  const valid = storedHash === candidate;
  return { valid, needsRehash: valid };
}
