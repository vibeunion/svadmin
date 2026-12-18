import { isValidScopeToken, type BrowserStorageLike } from './idb-engine';
import type { JsonValue } from './plain-data';

/** Optional WebCrypto-compatible encryption hook for sensitive or classified local payloads. */
export interface DraftPayloadCipher {
  readonly keyId: string;
  encrypt(plaintextUtf8: Uint8Array): Promise<{
    readonly ivBase64: string;
    readonly ciphertextBase64: string;
  }>;
  decrypt(encrypted: {
    readonly ivBase64: string;
    readonly ciphertextBase64: string;
    readonly keyId: string;
  }): Promise<Uint8Array>;
}

export interface StoredCipherBox {
  readonly kind: 'encrypted';
  readonly keyId: string;
  readonly ivBase64: string;
  readonly ciphertextBase64: string;
}

export interface StoredPlainBox {
  readonly kind: 'plain';
  readonly data: JsonValue;
}

export type StoredPayloadBox = StoredPlainBox | StoredCipherBox;

export function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isValidPayloadCipher(cipher: unknown): cipher is DraftPayloadCipher {
  if (!isPlainRecord(cipher)) return false;
  return (
    isValidScopeToken(cipher['keyId'], 128)
    && typeof cipher['encrypt'] === 'function'
    && typeof cipher['decrypt'] === 'function'
  );
}

export function isStoredPayloadBox(candidate: unknown): candidate is StoredPayloadBox {
  if (!isPlainRecord(candidate)) return false;
  if (candidate['kind'] === 'plain') {
    return 'data' in candidate;
  }
  return (
    candidate['kind'] === 'encrypted'
    && typeof candidate['keyId'] === 'string'
    && typeof candidate['ivBase64'] === 'string'
    && typeof candidate['ciphertextBase64'] === 'string'
  );
}

export async function sealPayloadBox(
  data: JsonValue,
  cipher: DraftPayloadCipher | undefined,
): Promise<{ readonly ok: true; readonly box: StoredPayloadBox } | { readonly ok: false }> {
  if (!cipher) {
    return { ok: true, box: { kind: 'plain', data } };
  }
  try {
    const encoded = new TextEncoder().encode(JSON.stringify(data));
    const encrypted = await cipher.encrypt(encoded);
    return {
      ok: true,
      box: {
        kind: 'encrypted',
        keyId: cipher.keyId,
        ivBase64: encrypted.ivBase64,
        ciphertextBase64: encrypted.ciphertextBase64,
      },
    };
  } catch {
    return { ok: false };
  }
}

export async function openPayloadBox(
  box: StoredPayloadBox,
  cipher: DraftPayloadCipher | undefined,
): Promise<
  | { readonly ok: true; readonly data: unknown }
  | { readonly ok: false; readonly reason: 'evict' | 'cipher-failed' }
> {
  if (cipher) {
    if (box.kind !== 'encrypted') {
      return { ok: false, reason: 'evict' };
    }
    try {
      const plainBytes = await cipher.decrypt({
        ivBase64: box.ivBase64,
        ciphertextBase64: box.ciphertextBase64,
        keyId: box.keyId,
      });
      return { ok: true, data: JSON.parse(new TextDecoder().decode(plainBytes)) };
    } catch {
      return { ok: false, reason: 'cipher-failed' };
    }
  }
  if (box.kind !== 'plain') {
    return { ok: false, reason: 'evict' };
  }
  return { ok: true, data: box.data };
}

export interface SequencedWalRecord {
  readonly seq: number;
  readonly box: StoredPayloadBox;
}

export function writeEmergencyWalSlot<TRecord extends SequencedWalRecord>(
  storage: BrowserStorageLike | null,
  key: string,
  record: TRecord,
  maxBytes: number,
): boolean {
  if (!storage || maxBytes <= 0 || record.box.kind !== 'plain') return false;
  try {
    const serialized = JSON.stringify(record);
    if (new TextEncoder().encode(serialized).byteLength > maxBytes) return false;
    storage.setItem(key, serialized);
    return true;
  } catch {
    return false;
  }
}

export function readEmergencyWalSlot<TRecord extends SequencedWalRecord>(
  storage: BrowserStorageLike | null,
  key: string,
  guard: (candidate: unknown) => candidate is TRecord,
): TRecord | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!guard(parsed)) {
      storage.removeItem(key);
      return null;
    }
    return parsed;
  } catch {
    try {
      storage.removeItem(key);
    } catch {
      // Ignore storage cleanup errors.
    }
    return null;
  }
}

export function removeEmergencyWalSlot<TRecord extends SequencedWalRecord>(
  storage: BrowserStorageLike | null,
  key: string,
  guard: (candidate: unknown) => candidate is TRecord,
  maxSeq?: number,
): void {
  if (!storage) return;
  try {
    if (maxSeq !== undefined) {
      const existing = readEmergencyWalSlot(storage, key, guard);
      if (existing && existing.seq > maxSeq) return;
    }
    storage.removeItem(key);
  } catch {
    // Ignore storage cleanup errors.
  }
}
