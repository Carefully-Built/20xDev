/**
 * Proves that a call to a public Convex function comes from this app's server.
 *
 * Both sides already hold WORKOS_API_KEY, so the server signs the payload with it
 * and Convex verifies the signature. The key itself never travels, and a proof
 * covers one payload for a short time.
 */

const PROOF_TTL_MS = 60_000;

/** Part of the signed message, so a proof for one call cannot be replayed on another. */
export const SYNC_USER_PURPOSE = 'users.syncFromServer';
export const MANAGE_ORGANIZATION_PURPOSE = 'organizations.canManageFromServer';

export interface ServerProof {
  readonly expiresAt: number;
  readonly signature: string;
}

async function importKey(secret: string, usage: 'sign' | 'verify'): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    [usage],
  );
}

/** Key order must not matter: Convex may hand arguments over in another order. */
function encodeMessage(
  purpose: string,
  payload: object,
  expiresAt: number,
): Uint8Array<ArrayBuffer> {
  const fields = Object.entries(payload)
    .filter(([, value]) => value !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : 1));

  return new TextEncoder().encode(JSON.stringify([purpose, expiresAt, fields]));
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex: string): Uint8Array<ArrayBuffer> {
  const pairs = /^(?:[0-9a-f]{2})+$/.test(hex) ? (hex.match(/../g) ?? []) : [];
  return Uint8Array.from(pairs, (pair) => Number.parseInt(pair, 16));
}

export async function signServerPayload(
  secret: string,
  purpose: string,
  payload: object,
  now: number = Date.now(),
): Promise<ServerProof> {
  const expiresAt = now + PROOF_TTL_MS;
  const key = await importKey(secret, 'sign');
  const signature = await crypto.subtle.sign(
    'HMAC',
    key,
    encodeMessage(purpose, payload, expiresAt),
  );

  return { expiresAt, signature: toHex(signature) };
}

export async function isValidServerProof(
  secret: string | undefined,
  purpose: string,
  payload: object,
  proof: ServerProof,
  now: number = Date.now(),
): Promise<boolean> {
  if (!secret || proof.expiresAt < now || proof.expiresAt > now + 2 * PROOF_TTL_MS) {
    return false;
  }

  const key = await importKey(secret, 'verify');
  return crypto.subtle.verify(
    'HMAC',
    key,
    fromHex(proof.signature),
    encodeMessage(purpose, payload, proof.expiresAt),
  );
}
