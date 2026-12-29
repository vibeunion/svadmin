import { Webhook, WebhookVerificationError } from 'standardwebhooks';

export { Webhook, WebhookVerificationError };

export interface HmacSignatureOptions {
  /** Webhook 消息 ID；与 timestamp 同时提供时绑定 `${webhookId}.${timestamp}.${payload}` */
  webhookId?: string;
  /** 时间戳（毫秒，或 Standard Webhooks v1 下的 Unix 秒）；提供时绑定至 HMAC 消息防止篡改重放 */
  timestamp?: number;
  /** 输出签名格式：默认 'sha256'（`sha256=<hex>`），'v1' 输出 Standard Webhooks `v1,<base64>` */
  format?: 'sha256' | 'v1';
  /** Standard Webhooks 密钥编码：'raw' 为 UTF-8 原始字节，'base64' 为 `whsec_<base64>` 标准编码 */
  secretEncoding?: 'raw' | 'base64';
}

export interface VerifyHmacOptions {
  /** 最大允许消息有效期（毫秒）；显式检查 undefined，确保 maxAgeMs: 0 不会被跳过 */
  maxAgeMs?: number;
  /** 消息时间戳（毫秒，或 v1 格式下的 Unix 秒）；显式检查 undefined，确保 timestamp: 0 不会被跳过 */
  timestamp?: number;
  /** Webhook 消息 ID（如 webhook-id 请求头），提供时参与 HMAC 载荷绑定 */
  webhookId?: string;
  /** 当前时间基准（毫秒），默认 Date.now() */
  nowMs?: number;
  /** 最大允许的未来时钟偏移（毫秒），默认等于 maxAgeMs */
  maxFutureSkewMs?: number;
  /** Standard Webhooks v1 密钥编码提示 */
  secretEncoding?: 'raw' | 'base64';
}

const UNIX_MS_THRESHOLD = 1e11;
const STANDARD_WEBHOOK_PREFIX = 'whsec_';

function getSubtleCrypto(): SubtleCrypto {
  const cryptoObj = typeof globalThis.crypto !== 'undefined' ? globalThis.crypto : undefined;
  if (!cryptoObj?.subtle) {
    throw new Error('Web Crypto API (crypto.subtle) is required for webhook HMAC verification');
  }
  return cryptoObj.subtle;
}

/** 复制字节到独立的 ArrayBuffer，满足严格 TypeScript BufferSource 类型约束。 */
function toBufferBytes(bytes: Uint8Array): Uint8Array<ArrayBuffer> {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy;
}

function bytesToHex(bytes: Uint8Array): string {
  let hex = '';
  for (const b of bytes) {
    hex += b.toString(16).padStart(2, '0');
  }
  return hex;
}

function hexToBytes32(hex: string): Uint8Array<ArrayBuffer> | null {
  if (!/^[0-9a-f]{64}$/i.test(hex)) return null;
  const bytes = new Uint8Array(32);
  for (let i = 0; i < 64; i += 2) {
    bytes[i / 2] = Number.parseInt(hex.slice(i, i + 2), 16);
  }
  return bytes;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const b of bytes) {
    binary += String.fromCharCode(b);
  }
  return btoa(binary);
}

function base64ToBytes(encoded: string, expectedLength?: number): Uint8Array<ArrayBuffer> | null {
  const trimmed = encoded.trim();
  if (trimmed.length === 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(trimmed) || trimmed.length % 4 === 1) {
    return null;
  }
  const padded = trimmed.length % 4 === 0
    ? trimmed
    : `${trimmed}${'='.repeat(4 - (trimmed.length % 4))}`;
  try {
    const binary = atob(padded);
    if (expectedLength !== undefined && binary.length !== expectedLength) {
      return null;
    }
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

/** 解析 Standard Webhooks `whsec_<base64>` 密钥为原始字节。 */
function decodeStandardWebhookSecret(secret: string): Uint8Array<ArrayBuffer> | null {
  const trimmed = secret.trim();
  const rawBase64 = trimmed.startsWith(STANDARD_WEBHOOK_PREFIX)
    ? trimmed.slice(STANDARD_WEBHOOK_PREFIX.length)
    : trimmed;
  if (rawBase64.length === 0) return null;
  const decoded = base64ToBytes(rawBase64);
  return decoded && decoded.byteLength > 0 ? decoded : null;
}

function toStandardWebhookSeconds(timestamp: number): number {
  return timestamp >= UNIX_MS_THRESHOLD
    ? Math.floor(timestamp / 1000)
    : Math.floor(timestamp);
}

/**
 * 构建待签名或待验签的规范化消息字符串。
 * 当提供 webhookId / timestamp 时将元数据与 payload 绑定，防止重放或头部篡改。
 */
function buildSigningMessage(
  payload: string,
  options: { webhookId?: string | undefined; timestamp?: number | undefined; isStandardV1: boolean },
): string | null {
  const { webhookId, timestamp, isStandardV1 } = options;

  if (webhookId !== undefined && webhookId.length === 0) {
    return null;
  }
  if (timestamp !== undefined && (!Number.isFinite(timestamp) || timestamp < 0)) {
    return null;
  }

  if (isStandardV1) {
    if (timestamp === undefined) return null;
    const tsSeconds = toStandardWebhookSeconds(timestamp);
    return webhookId !== undefined
      ? `${webhookId}.${tsSeconds}.${payload}`
      : `${tsSeconds}.${payload}`;
  }

  if (webhookId !== undefined && timestamp !== undefined) {
    return `${webhookId}.${timestamp}.${payload}`;
  }
  if (timestamp !== undefined) {
    return `${timestamp}.${payload}`;
  }
  if (webhookId !== undefined) {
    return `${webhookId}.${payload}`;
  }
  return payload;
}

function resolveKeyCandidates(
  secret: string,
  isStandardV1: boolean,
  secretEncoding?: 'raw' | 'base64',
): Uint8Array<ArrayBuffer>[] {
  const encoder = new TextEncoder();
  const rawBytes = toBufferBytes(encoder.encode(secret));

  if (!isStandardV1 || secretEncoding === 'raw') {
    return [rawBytes];
  }

  const decoded = decodeStandardWebhookSecret(secret);
  if (secretEncoding === 'base64') {
    return decoded ? [decoded] : [];
  }

  // 自动兼容 Standard Webhooks `whsec_<base64>` 密钥与 UTF-8 原始字符串密钥
  if (decoded && secret.trim().startsWith(STANDARD_WEBHOOK_PREFIX)) {
    return [decoded, rawBytes];
  }
  return decoded ? [rawBytes, decoded] : [rawBytes];
}

/**
 * 计算载荷的 HMAC-SHA256 签名。
 * 默认返回兼容旧版的 `sha256=<hex>` 格式；当 `options.format === 'v1'` 时返回 Standard Webhooks `v1,<base64>` 格式。
 */
export async function createHmacSignature(
  payload: string,
  secret: string,
  options: HmacSignatureOptions = {},
): Promise<string> {
  if (typeof secret !== 'string' || secret.length === 0) {
    throw new Error('Webhook secret must be a non-empty string');
  }
  if (options.timestamp !== undefined && (!Number.isFinite(options.timestamp) || options.timestamp < 0)) {
    throw new Error('Webhook timestamp must be a finite non-negative number');
  }
  if (options.webhookId !== undefined && options.webhookId.length === 0) {
    throw new Error('Webhook ID must not be empty when provided');
  }

  const encoder = new TextEncoder();
  const isStandardV1 = options.format === 'v1';

  if (isStandardV1) {
    if (options.timestamp === undefined) {
      throw new Error('Standard Webhooks v1 signature requires a timestamp');
    }
    const tsSeconds = toStandardWebhookSeconds(options.timestamp);
    if (options.webhookId !== undefined) {
      const useBase64 = options.secretEncoding === 'base64'
        || (options.secretEncoding === undefined
          && secret.trim().startsWith(STANDARD_WEBHOOK_PREFIX)
          && decodeStandardWebhookSecret(secret) !== null);
      const wh = useBase64
        ? new Webhook(secret)
        : new Webhook(encoder.encode(secret), { format: 'raw' });
      return wh.sign(options.webhookId, new Date(tsSeconds * 1000), payload);
    }

    const keyCandidates = resolveKeyCandidates(secret, true, options.secretEncoding);
    const keyBytes = keyCandidates[0];
    if (!keyBytes) {
      throw new Error('Invalid base64 webhook secret');
    }
    const subtle = getSubtleCrypto();
    const cryptoKey = await subtle.importKey(
      'raw',
      keyBytes,
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign'],
    );
    const sigBuffer = await subtle.sign(
      'HMAC',
      cryptoKey,
      toBufferBytes(encoder.encode(`${tsSeconds}.${payload}`)),
    );
    return `v1,${bytesToBase64(new Uint8Array(sigBuffer))}`;
  }

  const message = buildSigningMessage(payload, {
    webhookId: options.webhookId,
    timestamp: options.timestamp,
    isStandardV1: false,
  });
  if (message === null) {
    throw new Error('Invalid webhook signature options');
  }

  const subtle = getSubtleCrypto();
  const cryptoKey = await subtle.importKey(
    'raw',
    toBufferBytes(encoder.encode(secret)),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signatureBuffer = await subtle.sign(
    'HMAC',
    cryptoKey,
    toBufferBytes(encoder.encode(message)),
  );
  return `sha256=${bytesToHex(new Uint8Array(signatureBuffer))}`;
}

/**
 * 使用 Web Crypto `crypto.subtle.verify` 常量时间验证 Webhook 签名。
 * 支持 `sha256=<hex>` 与 Standard Webhooks `v1,<base64>`、时间戳防重放校验以及多密钥轮换。
 */
export async function verifyHmacSignature(
  payload: string,
  secret: string | readonly string[],
  headerValue: string,
  options: VerifyHmacOptions = {},
): Promise<boolean> {
  if (typeof payload !== 'string' || typeof headerValue !== 'string') {
    return false;
  }
  const trimmedHeader = headerValue.trim();
  if (trimmedHeader.length === 0) {
    return false;
  }

  // 解析并校验密钥或密钥轮换列表：拒绝空字符串、空数组或包含非法空密钥的输入
  let secrets: readonly string[];
  if (typeof secret === 'string') {
    if (secret.length === 0) return false;
    secrets = [secret];
  } else if (Array.isArray(secret)) {
    if (secret.length === 0) return false;
    const validSecrets = secret.filter((item): item is string => typeof item === 'string' && item.length > 0);
    if (validSecrets.length === 0) return false;
    secrets = validSecrets;
  } else {
    return false;
  }

  // 解析请求头中的签名格式（sha256=<hex> 或空格分隔的 Standard Webhooks v1,<base64>）
  let isStandardV1 = false;
  const signatureCandidates: Uint8Array<ArrayBuffer>[] = [];
  if (trimmedHeader.startsWith('sha256=')) {
    const decoded = hexToBytes32(trimmedHeader.slice('sha256='.length));
    if (!decoded) return false;
    signatureCandidates.push(decoded);
  } else {
    const tokens = trimmedHeader.split(/\s+/);
    for (const token of tokens) {
      if (token.startsWith('v1,')) {
        isStandardV1 = true;
        const decoded = base64ToBytes(token.slice(3), 32);
        if (decoded) signatureCandidates.push(decoded);
      }
    }
    if (!isStandardV1 || signatureCandidates.length === 0) {
      return false;
    }
  }

  // 严格校验 timestamp 与 maxAgeMs（禁止使用 falsy 判断，确保 timestamp: 0 和 maxAgeMs: 0 均生效）
  if (options.timestamp !== undefined) {
    if (!Number.isFinite(options.timestamp) || options.timestamp < 0) {
      return false;
    }
  }
  if (options.maxAgeMs !== undefined) {
    if (!Number.isFinite(options.maxAgeMs) || options.maxAgeMs < 0) {
      return false;
    }
  }
  if (options.timestamp !== undefined && options.maxAgeMs !== undefined) {
    const now = options.nowMs ?? Date.now();
    if (!Number.isFinite(now)) return false;

    const effectiveTimestampMs = isStandardV1
      && options.timestamp > 0
      && options.timestamp < UNIX_MS_THRESHOLD
      ? options.timestamp * 1000
      : options.timestamp;

    const maxFutureSkew = options.maxFutureSkewMs ?? options.maxAgeMs;
    if (!Number.isFinite(maxFutureSkew) || maxFutureSkew < 0) {
      return false;
    }

    const age = now - effectiveTimestampMs;
    if (age > options.maxAgeMs || age < -maxFutureSkew) {
      return false;
    }
  }

  const message = buildSigningMessage(payload, {
    webhookId: options.webhookId,
    timestamp: options.timestamp,
    isStandardV1,
  });
  if (message === null) {
    return false;
  }

  const subtle = getSubtleCrypto();
  const messageBytes = toBufferBytes(new TextEncoder().encode(message));

  let matched = false;
  for (const candidateSecret of secrets) {
    const keyCandidates = resolveKeyCandidates(candidateSecret, isStandardV1, options.secretEncoding);
    for (const keyBytes of keyCandidates) {
      const cryptoKey = await subtle.importKey(
        'raw',
        keyBytes,
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['verify'],
      );
      for (const signatureBytes of signatureCandidates) {
        const isValid = await subtle.verify('HMAC', cryptoKey, signatureBytes, messageBytes);
        if (isValid) {
          matched = true;
        }
      }
    }
  }

  return matched;
}
