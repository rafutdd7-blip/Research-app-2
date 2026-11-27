function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export async function sha256Hex(input: string | Uint8Array): Promise<string> {
  const encoded = typeof input === 'string' ? new TextEncoder().encode(input) : input;
  const copy = new Uint8Array(encoded);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', copy.buffer);
  return bytesToHex(new Uint8Array(digest));
}

export async function generateSha256Manifest(
  files: { path: string; content: string }[],
): Promise<{ manifestText: string; entries: { path: string; sha256: string }[] }> {
  const entries: { path: string; sha256: string }[] = [];
  for (const file of files) {
    const hash = await sha256Hex(file.content);
    entries.push({ path: file.path, sha256: hash });
  }
  const manifestText =
    entries.map((e) => `${e.sha256}  ${e.path}`).join('\n') +
    '\n# SHA-256 integrity manifest only — not external cryptographic notarization or authorship proof.\n';
  return { manifestText, entries };
}

export async function verifyChecksum(content: string, expectedSha256: string): Promise<boolean> {
  const actual = await sha256Hex(content);
  return actual.toLowerCase() === expectedSha256.trim().toLowerCase();
}

export interface EncryptedBackupEnvelope {
  format: 'ril-aes-gcm-v1';
  cipher: 'AES-GCM-256';
  kdf: 'PBKDF2-SHA256';
  iterations: number;
  saltB64: string;
  ivB64: string;
  ciphertextB64: string;
  createdAt: string;
  plaintextSha256: string;
}

async function deriveAesKey(passphrase: string, salt: Uint8Array, iterations: number): Promise<CryptoKey> {
  const keyMaterial = await globalThis.crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return globalThis.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: new Uint8Array(salt),
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function encryptPayloadAesGcm(
  plaintextJson: string,
  passphrase: string,
): Promise<EncryptedBackupEnvelope> {
  if (!passphrase || passphrase.length < 6) {
    throw new Error('Passphrase must be at least 6 characters.');
  }
  const iterations = 210000;
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(passphrase, salt, iterations);
  const cipherBuffer = await globalThis.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(plaintextJson),
  );
  const plaintextSha256 = await sha256Hex(plaintextJson);

  return {
    format: 'ril-aes-gcm-v1',
    cipher: 'AES-GCM-256',
    kdf: 'PBKDF2-SHA256',
    iterations,
    saltB64: bytesToBase64(salt),
    ivB64: bytesToBase64(iv),
    ciphertextB64: bytesToBase64(new Uint8Array(cipherBuffer)),
    createdAt: new Date().toISOString(),
    plaintextSha256,
  };
}

export async function decryptPayloadAesGcm(
  envelope: EncryptedBackupEnvelope,
  passphrase: string,
): Promise<string> {
  if (envelope.format !== 'ril-aes-gcm-v1' && envelope.cipher !== 'AES-GCM-256') {
    throw new Error('Unsupported encrypted backup format.');
  }
  const salt = base64ToBytes(envelope.saltB64);
  const iv = base64ToBytes(envelope.ivB64);
  const cipher = base64ToBytes(envelope.ciphertextB64);
  const key = await deriveAesKey(passphrase, salt, envelope.iterations || 210000);
  try {
    const plainBuffer = await globalThis.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: new Uint8Array(iv) },
      key,
      new Uint8Array(cipher),
    );
    const decoded = new TextDecoder().decode(plainBuffer);
    const digestOk = await verifyChecksum(decoded, envelope.plaintextSha256);
    if (!digestOk) {
      throw new Error('Decrypted backup failed SHA-256 integrity verification.');
    }
    return decoded;
  } catch (err) {
    if (err instanceof Error && err.message.includes('SHA-256')) throw err;
    throw new Error('Incorrect passphrase or tampered encrypted backup file.');
  }
}
