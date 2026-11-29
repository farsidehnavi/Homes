const PBKDF2_ITERATIONS = 100000;
const SALT_BYTES = 16;

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim();
  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function isHashedPassword(value?: string | null): boolean {
  if (!value) return false;
  return /^pbkdf2\$\d+\$[0-9a-f]+\$[0-9a-f]+$/i.test(value);
}

export async function hashPasswordPBKDF2(
  password: string,
  saltHex?: string,
  iterations: number = PBKDF2_ITERATIONS
): Promise<string> {
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi?.subtle) {
    throw new Error('Web Crypto API is not available in this environment.');
  }

  const saltBytes = saltHex
    ? hexToBytes(saltHex)
    : cryptoApi.getRandomValues(new Uint8Array(SALT_BYTES));
  const usedSaltHex = saltHex || bytesToHex(saltBytes);

  const encoder = new TextEncoder();
  const keyMaterial = await cryptoApi.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const derivedBits = await cryptoApi.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes.buffer as ArrayBuffer,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );

  const hashHex = bytesToHex(new Uint8Array(derivedBits));
  return `pbkdf2$${iterations}$${usedSaltHex}$${hashHex}`;
}

export async function verifyPasswordPBKDF2(
  password: string,
  storedHash: string
): Promise<boolean> {
  if (!storedHash || !isHashedPassword(storedHash)) return false;
  const parts = storedHash.split('$');
  if (parts.length !== 4) return false;

  const iterations = parseInt(parts[1], 10);
  const saltHex = parts[2];
  const expectedHashHex = parts[3];

  if (!Number.isFinite(iterations) || iterations < 1 || !saltHex || !expectedHashHex) {
    return false;
  }

  const computed = await hashPasswordPBKDF2(password, saltHex, iterations);
  const computedParts = computed.split('$');
  if (computedParts.length !== 4) return false;

  return constantTimeEqual(computedParts[3].toLowerCase(), expectedHashHex.toLowerCase());
}
