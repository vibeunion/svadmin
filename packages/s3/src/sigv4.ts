import { hmac } from '@noble/hashes/hmac.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';
import { AwsClient, AwsV4Signer } from 'aws4fetch';

export { AwsClient, AwsV4Signer };

const EMPTY_PAYLOAD_HASH = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
const LITERAL_PAYLOAD_TOKENS = new Set([
  'UNSIGNED-PAYLOAD',
  'STREAMING-AWS4-HMAC-SHA256-PAYLOAD',
  'STREAMING-UNSIGNED-PAYLOAD-TRAILER',
]);

export function awsUriEncode(value: string): string {
  return encodeURIComponent(value).replace(/[!'()*]/gu, (char) =>
    `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

/** Encode an object key without encoding the `/` separators. */
export function encodeObjectKey(key: string): string {
  return key.split('/').map((segment) => awsUriEncode(segment)).join('/');
}

export type AwsV4ExtraHeaders =
  | Readonly<Record<string, string | readonly string[]>>
  | Iterable<readonly [string, string]>;

export interface AwsV4SignInput {
  method: string;
  host: string;
  canonicalUri: string;
  query: readonly (readonly [string, string])[];
  region: string;
  service?: string;
  accessKeyId: string;
  secretAccessKey: string;
  sessionToken?: string;
  now: Date;
  /** 请求体载荷：支持 UTF-8 字符串、原始二进制字节（Uint8Array / ArrayBuffer）以及 `'UNSIGNED-PAYLOAD'` */
  payload?: string | Uint8Array | ArrayBuffer;
  extraHeaders?: AwsV4ExtraHeaders;
}

export interface AwsV4SignedRequest {
  headers: Record<string, string>;
  canonicalQuery: string;
  canonicalRequest: string;
  signature: string;
}

export interface AwsFetchClientOptions {
  accessKeyId: string;
  secretAccessKey: string;
  sessionToken?: string;
  region?: string;
  service?: string;
  retries?: number;
}

/**
 * 创建基于 `aws4fetch` 的跨运行时异步请求签名客户端（适用于 Fetch / Request / Workers 场景）。
 */
export function createAwsFetchClient(options: AwsFetchClientOptions): AwsClient {
  return new AwsClient({
    accessKeyId: options.accessKeyId,
    secretAccessKey: options.secretAccessKey,
    ...(options.sessionToken !== undefined ? { sessionToken: options.sessionToken } : {}),
    region: options.region ?? 'us-east-1',
    service: options.service ?? 's3',
    ...(options.retries !== undefined ? { retries: options.retries } : {}),
  });
}

function timestamps(now: Date): { amzDate: string; dateStamp: string } {
  const amzDate = now.toISOString().replace(/[-:]/gu, '').replace(/\.\d{3}/u, '');
  return { amzDate, dateStamp: amzDate.slice(0, 8) };
}

function sha256HexBytes(value: Uint8Array): string {
  return bytesToHex(sha256(value));
}

function sha256HexText(value: string): string {
  return bytesToHex(sha256(utf8ToBytes(value)));
}

function hmacSha256(key: string | Uint8Array, value: string): Uint8Array {
  const keyBytes = typeof key === 'string' ? utf8ToBytes(key) : key;
  return hmac(sha256, keyBytes, utf8ToBytes(value));
}

/** 规范化单个请求头的值：去除首尾空白并将内部连续空白折叠为单个空格（遵循 AWS SigV4 规范）。 */
function normalizeHeaderValue(value: string): string {
  return value.trim().replace(/[ \t]+/gu, ' ');
}

/** 计算载荷哈希：对 Uint8Array / ArrayBuffer 直接哈希原始字节，避免 UTF-8 解码损坏二进制内容。 */
function resolvePayloadHash(payload: AwsV4SignInput['payload']): string {
  if (payload === undefined) {
    return EMPTY_PAYLOAD_HASH;
  }
  if (typeof payload === 'string') {
    if (payload.length === 0) return EMPTY_PAYLOAD_HASH;
    if (LITERAL_PAYLOAD_TOKENS.has(payload)) return payload;
    return sha256HexText(payload);
  }
  const bytes = payload instanceof Uint8Array ? payload : new Uint8Array(payload);
  return bytes.byteLength === 0 ? EMPTY_PAYLOAD_HASH : sha256HexBytes(bytes);
}

function isHeaderTupleIterable(
  headers: AwsV4ExtraHeaders,
): headers is Iterable<readonly [string, string]> {
  return Symbol.iterator in headers;
}

/**
 * 归并额外请求头：大小写折叠（lowercase）后对同名重复请求头先规范化空白再用英文逗号拼接，防止后者覆盖前者。
 */
function collectExtraHeaders(extraHeaders: AwsV4ExtraHeaders): Map<string, string> {
  const grouped = new Map<string, string[]>();
  const appendValue = (rawName: string, rawVal: string): void => {
    const lowerName = rawName.trim().toLowerCase();
    if (lowerName.length === 0) return;
    const normalized = normalizeHeaderValue(rawVal);
    const existing = grouped.get(lowerName);
    if (existing) {
      existing.push(normalized);
    } else {
      grouped.set(lowerName, [normalized]);
    }
  };

  if (isHeaderTupleIterable(extraHeaders)) {
    for (const [name, value] of extraHeaders) {
      appendValue(name, value);
    }
  } else {
    for (const [name, value] of Object.entries(extraHeaders)) {
      if (typeof value === 'string') {
        appendValue(name, value);
      } else {
        for (const item of value) {
          appendValue(name, item);
        }
      }
    }
  }

  const merged = new Map<string, string>();
  for (const [name, values] of grouped) {
    merged.set(name, values.join(','));
  }
  return merged;
}

export function canonicalQueryString(query: readonly (readonly [string, string])[]): string {
  return query
    .map(([key, value]) => [awsUriEncode(key), awsUriEncode(value)] as const)
    .sort((left, right) => {
      if (left[0] < right[0]) return -1;
      if (left[0] > right[0]) return 1;
      if (left[1] < right[1]) return -1;
      if (left[1] > right[1]) return 1;
      return 0;
    })
    .map(([key, value]) => `${key}=${value}`)
    .join('&');
}

/**
 * 使用纯 `@noble/hashes`（零 Node 原生模块与全局字节缓冲依赖）计算 AWS Signature Version 4 签名。
 * GET 与 HEAD 默认使用空载荷哈希；二进制载荷可直接传入 `Uint8Array` 或 `ArrayBuffer`。
 */
export function signAwsV4(input: AwsV4SignInput): AwsV4SignedRequest {
  const service = input.service ?? 's3';
  const { amzDate, dateStamp } = timestamps(input.now);
  const payloadHash = resolvePayloadHash(input.payload);
  const headers = new Map<string, string>();

  if (input.extraHeaders) {
    for (const [name, value] of collectExtraHeaders(input.extraHeaders)) {
      headers.set(name, value);
    }
  }

  // 核心安全签名头始终以显式参数为准，不可被 extraHeaders 篡改或重复拼接
  headers.set('host', normalizeHeaderValue(input.host));
  headers.set('x-amz-content-sha256', payloadHash);
  headers.set('x-amz-date', amzDate);
  if (input.sessionToken !== undefined && input.sessionToken.length > 0) {
    headers.set('x-amz-security-token', normalizeHeaderValue(input.sessionToken));
  }

  const names = [...headers.keys()].sort();
  const canonicalHeaders = names.map((name) => `${name}:${headers.get(name) ?? ''}\n`).join('');
  const signedHeaders = names.join(';');
  const canonicalQuery = canonicalQueryString(input.query);
  const canonicalRequest = [
    input.method.toUpperCase(),
    input.canonicalUri,
    canonicalQuery,
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');
  const scope = `${dateStamp}/${input.region}/${service}/aws4_request`;
  const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256HexText(canonicalRequest)].join('\n');
  const dateKey = hmacSha256(`AWS4${input.secretAccessKey}`, dateStamp);
  const regionKey = hmacSha256(dateKey, input.region);
  const serviceKey = hmacSha256(regionKey, service);
  const signingKey = hmacSha256(serviceKey, 'aws4_request');
  const signature = bytesToHex(hmacSha256(signingKey, stringToSign));
  const authorization = `AWS4-HMAC-SHA256 Credential=${input.accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
  const requestHeaders: Record<string, string> = { authorization };
  for (const name of names) {
    const value = headers.get(name);
    if (value !== undefined) requestHeaders[name] = value;
  }
  return { headers: requestHeaders, canonicalQuery, canonicalRequest, signature };
}
