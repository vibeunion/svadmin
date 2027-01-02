/**
 * WebAuthn 凭据与扩展字段序列化工具。
 *
 * 将原本依赖根仓库补丁 `@supabase/auth-js` 才具备的二进制安全序列化逻辑
 * 内聚至 `@svadmin/supabase`，确保 npm / pnpm 下游消费者在未打补丁环境中
 * 也能获得一致的运行时校验与编码语义。
 */

/** 支持 base64url 编码的字节数组函数签名。 */
export type WebAuthnByteEncoder = (bytes: Uint8Array<ArrayBuffer>) => string;

/** 扩展字段 JSON 输出类型（兼容 WebAuthn Level 3 与 `hmacCreateSecret`）。 */
export type WebAuthnExtensionResultsJSON = AuthenticationExtensionsClientOutputsJSON & {
  hmacCreateSecret?: boolean;
};

/** 带有原生 `toJSON` 返回类型的注册凭据契约。 */
export interface RegistrationCredential extends PublicKeyCredential {
  readonly response: AuthenticatorAttestationResponse;
  readonly authenticatorAttachment: string | null;
  toJSON(): RegistrationResponseJSON;
}

/** 带有原生 `toJSON` 返回类型的认证凭据契约。 */
export interface AuthenticationCredential extends PublicKeyCredential {
  readonly response: AuthenticatorAssertionResponse;
  readonly authenticatorAttachment: string | null;
  toJSON(): AuthenticationResponseJSON;
}

/** 可序列化的注册凭据（兼容缺少原生 `toJSON()` 的旧版浏览器）。 */
export type SerializableRegistrationCredential = Pick<
  RegistrationCredential,
  'id' | 'response' | 'getClientExtensionResults' | 'authenticatorAttachment'
> & { toJSON?: () => RegistrationResponseJSON };

/** 可序列化的认证凭据（兼容缺少原生 `toJSON()` 的旧版浏览器）。 */
export type SerializableAuthenticationCredential = Pick<
  AuthenticationCredential,
  'id' | 'response' | 'getClientExtensionResults' | 'authenticatorAttachment'
> & { toJSON?: () => AuthenticationResponseJSON };

const ALLOWED_EXTENSION_KEYS = ['appid', 'credProps', 'hmacCreateSecret', 'largeBlob', 'prf'] as const;
const ALLOWED_CRED_PROPS_KEYS = ['rk'] as const;
const ALLOWED_LARGE_BLOB_KEYS = ['supported', 'written', 'blob'] as const;
const ALLOWED_PRF_KEYS = ['enabled', 'results'] as const;
const ALLOWED_PRF_RESULTS_KEYS = ['first', 'second'] as const;

function invalidExtensionResults(): never {
  throw new TypeError('Invalid WebAuthn extension results');
}

function readPlainObject(value: unknown, allowedKeys: readonly string[]): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return invalidExtensionResults();
  }
  const prototype: unknown = Object.getPrototypeOf(value);
  if (prototype !== null && prototype !== Object.prototype) {
    return invalidExtensionResults();
  }
  const entries: Array<[string, unknown]> = [];
  for (const key of Reflect.ownKeys(value)) {
    if (typeof key !== 'string' || !allowedKeys.includes(key)) {
      return invalidExtensionResults();
    }
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !('value' in descriptor) || !descriptor.enumerable) {
      return invalidExtensionResults();
    }
    const field: unknown = descriptor.value;
    entries.push([key, field]);
  }
  return Object.fromEntries(entries);
}

function readOptionalBoolean(value: unknown): boolean | undefined {
  if (value === undefined || typeof value === 'boolean') return value;
  return invalidExtensionResults();
}

function encodeBinaryField(value: unknown, encode: WebAuthnByteEncoder): string {
  if (value instanceof ArrayBuffer) {
    return encode(new Uint8Array(value));
  }
  if (ArrayBuffer.isView(value) && value.buffer instanceof ArrayBuffer) {
    return encode(new Uint8Array(value.buffer, value.byteOffset, value.byteLength));
  }
  return invalidExtensionResults();
}

function normalizeAuthenticatorAttachment(value: string | null): AuthenticatorAttachment | undefined {
  if (value === null) return undefined;
  if (value === 'platform' || value === 'cross-platform') return value;
  throw new TypeError('Invalid WebAuthn authenticator attachment');
}

/**
 * 将字节数组编码为无填充的 RFC 4648 §5 base64url 字符串。
 * 采用固定分块拼接字符串，避免单次大字符串拼接或参数展开带来内存峰值与栈压力。
 */
export function bytesToBase64URL(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    const end = Math.min(offset + chunkSize, bytes.length);
    let chunk = '';
    for (let i = offset; i < end; i++) {
      chunk += String.fromCharCode(bytes[i] ?? 0);
    }
    binary += chunk;
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

/**
 * 仅序列化受支持的 WebAuthn 扩展结果，不保留底层二进制缓冲区引用。
 * 对未知字段、getter 访问器、Symbol 键及非普通对象执行 fail-closed 拒绝。
 */
export function serializeExtensionResults(
  value: unknown,
  encode: WebAuthnByteEncoder = bytesToBase64URL,
): WebAuthnExtensionResultsJSON {
  const input = readPlainObject(value, ALLOWED_EXTENSION_KEYS);
  const output: WebAuthnExtensionResultsJSON = {};
  const appid = readOptionalBoolean(input['appid']);
  const hmacCreateSecret = readOptionalBoolean(input['hmacCreateSecret']);
  if (appid !== undefined) output.appid = appid;
  if (hmacCreateSecret !== undefined) output.hmacCreateSecret = hmacCreateSecret;

  if (input['credProps'] !== undefined) {
    const props = readPlainObject(input['credProps'], ALLOWED_CRED_PROPS_KEYS);
    const rk = readOptionalBoolean(props['rk']);
    output.credProps = rk === undefined ? {} : { rk };
  }
  if (input['largeBlob'] !== undefined) {
    const blob = readPlainObject(input['largeBlob'], ALLOWED_LARGE_BLOB_KEYS);
    const serialized: AuthenticationExtensionsLargeBlobOutputsJSON = {};
    const supported = readOptionalBoolean(blob['supported']);
    const written = readOptionalBoolean(blob['written']);
    if (supported !== undefined) serialized.supported = supported;
    if (written !== undefined) serialized.written = written;
    if (blob['blob'] !== undefined) serialized.blob = encodeBinaryField(blob['blob'], encode);
    output.largeBlob = serialized;
  }
  if (input['prf'] !== undefined) {
    const prf = readPlainObject(input['prf'], ALLOWED_PRF_KEYS);
    const serialized: AuthenticationExtensionsPRFOutputsJSON = {};
    const enabled = readOptionalBoolean(prf['enabled']);
    if (enabled !== undefined) serialized.enabled = enabled;
    if (prf['results'] !== undefined) {
      const results = readPlainObject(prf['results'], ALLOWED_PRF_RESULTS_KEYS);
      const first = encodeBinaryField(results['first'], encode);
      serialized.results = results['second'] === undefined
        ? { first }
        : { first, second: encodeBinaryField(results['second'], encode) };
    }
    output.prf = serialized;
  }
  return output;
}

/** 将 WebAuthn 注册/绑定凭据序列化为可传输的 JSON 结构。 */
export function serializeCredentialCreationResponse(
  credential: SerializableRegistrationCredential,
): RegistrationResponseJSON {
  const toJson = 'toJSON' in credential ? credential.toJSON : undefined;
  if (typeof toJson === 'function') {
    return toJson.call(credential);
  }
  const authenticatorAttachment = normalizeAuthenticatorAttachment(credential.authenticatorAttachment);
  const publicKey = credential.response.getPublicKey();

  return {
    id: credential.id,
    rawId: credential.id,
    response: {
      attestationObject: bytesToBase64URL(new Uint8Array(credential.response.attestationObject)),
      clientDataJSON: bytesToBase64URL(new Uint8Array(credential.response.clientDataJSON)),
      authenticatorData: bytesToBase64URL(new Uint8Array(credential.response.getAuthenticatorData())),
      publicKeyAlgorithm: credential.response.getPublicKeyAlgorithm(),
      transports: credential.response.getTransports(),
      ...(publicKey === null || publicKey === undefined
        ? {}
        : { publicKey: bytesToBase64URL(new Uint8Array(publicKey)) }),
    },
    type: 'public-key',
    clientExtensionResults: serializeExtensionResults(credential.getClientExtensionResults(), bytesToBase64URL),
    ...(authenticatorAttachment === undefined ? {} : { authenticatorAttachment }),
  };
}

/** 将 WebAuthn 认证凭据序列化为可传输的 JSON 结构。 */
export function serializeCredentialRequestResponse(
  credential: SerializableAuthenticationCredential,
): AuthenticationResponseJSON {
  const toJson = 'toJSON' in credential ? credential.toJSON : undefined;
  if (typeof toJson === 'function') {
    return toJson.call(credential);
  }
  const authenticatorAttachment = normalizeAuthenticatorAttachment(credential.authenticatorAttachment);
  const clientExtensionResults = serializeExtensionResults(credential.getClientExtensionResults(), bytesToBase64URL);
  const assertionResponse = credential.response;

  return {
    id: credential.id,
    rawId: credential.id,
    response: {
      authenticatorData: bytesToBase64URL(new Uint8Array(assertionResponse.authenticatorData)),
      clientDataJSON: bytesToBase64URL(new Uint8Array(assertionResponse.clientDataJSON)),
      signature: bytesToBase64URL(new Uint8Array(assertionResponse.signature)),
      ...(assertionResponse.userHandle === null || assertionResponse.userHandle === undefined ? {} : {
        userHandle: bytesToBase64URL(new Uint8Array(assertionResponse.userHandle)),
      }),
    },
    type: 'public-key',
    clientExtensionResults,
    ...(authenticatorAttachment === undefined ? {} : { authenticatorAttachment }),
  };
}
