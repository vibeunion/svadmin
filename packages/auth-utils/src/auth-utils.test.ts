/**
 * @svadmin/auth-utils — Unit Tests
 */
import { ok } from 'node:assert/strict';
import { describe, test, expect } from 'bun:test';
import {
  hashArgon2id,
  hashArgon2idSync,
  hashPassword,
  hashPbkdf2Phc,
  verifyArgon2id,
  verifyArgon2idSync,
  verifyPassword,
  verifyPbkdf2Phc,
} from './password';
import { createSessionManager } from './session';
import { generateSecret, generateTOTP, verifyTOTP, generateQRUri, parseQRUri } from './totp';

const SESSION_SECRET = 'test-secret-key-at-least-32-chars!!';

function base64urlEncodeJson(value: unknown): string {
  const json = JSON.stringify(value);
  const bytes = new TextEncoder().encode(json);
  const binary = Array.from(bytes, byte => String.fromCodePoint(byte)).join('');
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function signSessionPayload(payload: unknown): Promise<string> {
  const encoded = base64urlEncodeJson(payload);
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(SESSION_SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(encoded));
  const signatureHex = Array.from(new Uint8Array(signature), byte => byte.toString(16).padStart(2, '0')).join('');
  return `${encoded}.${signatureHex}`;
}

// ─── Password ────────────────────────────────────────────────

describe('password', () => {
  test('hashPassword → verifyPassword (correct)', async () => {
    const hash = await hashPassword('test-password-123');
    expect(hash).toBeTruthy();
    expect(typeof hash).toBe('string');

    const valid = await verifyPassword('test-password-123', hash);
    expect(valid).toBe(true);
  });

  test('hashPassword → verifyPassword (wrong password)', async () => {
    const hash = await hashPassword('correct-password');
    const valid = await verifyPassword('wrong-password', hash);
    expect(valid).toBe(false);
  });

  test('hash format includes algorithm prefix', async () => {
    const hash = await hashPassword('test', { algorithm: 'pbkdf2' });
    expect(hash.startsWith('pbkdf2:')).toBe(true);
  });

  test('verifies PBKDF2 hashes and rejects a different password', async () => {
    const hash = await hashPassword('correct-password', { algorithm: 'pbkdf2' });
    expect(await verifyPassword('correct-password', hash)).toBe(true);
    expect(await verifyPassword('incorrect-password', hash)).toBe(false);
  });

  test('different passwords produce different hashes', async () => {
    const h1 = await hashPassword('password-1', { algorithm: 'pbkdf2' });
    const h2 = await hashPassword('password-2', { algorithm: 'pbkdf2' });
    expect(h1).not.toBe(h2);
  });

  test('same password produces different hashes (salt)', async () => {
    const h1 = await hashPassword('same-password', { algorithm: 'pbkdf2' });
    const h2 = await hashPassword('same-password', { algorithm: 'pbkdf2' });
    expect(h1).not.toBe(h2); // different salt each time
  });

  test('supports cross-runtime Argon2id PHC hashing & verification when Bun.password is unavailable, while bcrypt fails explicitly', async () => {
    const bunNativeArgonHash = await hashPassword('cross-runtime-pass', {
      algorithm: 'argon2id',
      memoryCost: 4096,
      timeCost: 2,
    });
    expect(bunNativeArgonHash.startsWith('$argon2id$v=19$')).toBe(true);

    // 直接使用 @noble/hashes 验证 Bun.password 生成的 PHC 字符串
    expect(await verifyArgon2id('cross-runtime-pass', bunNativeArgonHash)).toBe(true);
    expect(verifyArgon2idSync('cross-runtime-pass', bunNativeArgonHash)).toBe(true);
    expect(await verifyArgon2id('wrong-pass', bunNativeArgonHash)).toBe(false);

    const bunRuntime: unknown = Reflect.get(globalThis, 'Bun');
    ok(typeof bunRuntime === 'object' && bunRuntime !== null);
    const originalPasswordApi: unknown = Reflect.get(bunRuntime, 'password');
    Reflect.set(bunRuntime, 'password', undefined);

    let nobleArgonHash: string | undefined;
    try {
      // Bun.password 不可用时，argon2id 自动走 @noble/hashes 生成与验证 PHC 哈希
      nobleArgonHash = await hashPassword('noble-only-pass', {
        algorithm: 'argon2id',
        memoryCost: 4096,
        timeCost: 2,
      });
      expect(nobleArgonHash.startsWith('$argon2id$v=19$m=4096,t=2,p=1$')).toBe(true);
      expect(await verifyPassword('noble-only-pass', nobleArgonHash)).toBe(true);
      expect(await verifyPassword('wrong', nobleArgonHash)).toBe(false);

      // 在无 Bun.password 环境下同样可验证此前由 Bun.password 生成的 $argon2id$ 哈希
      expect(await verifyPassword('cross-runtime-pass', bunNativeArgonHash)).toBe(true);

      // bcrypt 仍要求 Bun.password
      await expect(hashPassword('test', { algorithm: 'bcrypt' })).rejects.toThrow('requires Bun.password');

      const fallbackHash = await hashPassword('test', { algorithm: 'auto' });
      expect(fallbackHash.startsWith('pbkdf2:')).toBe(true);
    } finally {
      Reflect.set(bunRuntime, 'password', originalPasswordApi);
    }

    // 恢复 Bun.password 后，原生验证器同样可以验证 @noble/hashes 生成的 PHC 哈希
    if (nobleArgonHash === undefined) throw new Error('argon2id hash was not generated');
    expect(await verifyPassword('noble-only-pass', nobleArgonHash)).toBe(true);

    const syncArgon = hashArgon2idSync('sync-pass', { memoryCost: 1024, timeCost: 1 });
    expect(await verifyPassword('sync-pass', syncArgon)).toBe(true);
    expect(await hashArgon2id('async-pass', { memoryCost: 1024, timeCost: 1 })).toMatch(/^\$argon2id\$v=19\$/);
  });

  test('supports PBKDF2-SHA256 PHC hashes via @noble/hashes', async () => {
    const phc = await hashPbkdf2Phc('pbkdf2-phc-secret', 5_000);
    expect(phc.startsWith('$pbkdf2-sha256$i=5000$')).toBe(true);
    expect(await verifyPbkdf2Phc('pbkdf2-phc-secret', phc)).toBe(true);
    expect(await verifyPassword('pbkdf2-phc-secret', phc)).toBe(true);
    expect(await verifyPassword('wrong-secret', phc)).toBe(false);
  });

  test('rejects malformed native password results at the runtime boundary', async () => {
    const bunRuntime: unknown = Reflect.get(globalThis, 'Bun');
    ok(typeof bunRuntime === 'object' && bunRuntime !== null);
    const originalPasswordApi: unknown = Reflect.get(bunRuntime, 'password');
    Reflect.set(bunRuntime, 'password', { hash: async () => 42, verify: async () => 'true' });
    try {
      await expect(hashPassword('test')).rejects.toThrow('Invalid Bun.password.hash response');
      await expect(verifyPassword('test', 'argon2:fixture')).rejects.toThrow('Invalid Bun.password.verify response');
    } finally {
      Reflect.set(bunRuntime, 'password', originalPasswordApi);
    }
  });

  test('malformed PBKDF2 and Argon2id PHC hashes are rejected without throwing', async () => {
    const malformedHashes = [
      'pbkdf2:',
      'pbkdf2:abc:00:00',
      'pbkdf2:310000:00:00',
      `pbkdf2:1000001:${'00'.repeat(32)}:${'00'.repeat(64)}`,
      `pbkdf2:310000:${'00'.repeat(32)}:${'00'.repeat(64)}:extra`,
    ];

    for (const hash of malformedHashes) {
      await expect(verifyPassword('test', hash)).resolves.toBe(false);
    }

    const malformedArgonPhc = [
      '$argon2id$',
      '$argon2id$v=99$m=4096,t=2,p=1$c2FsdHNhbHQ$aGFzaGhhc2hoYXNoaGFzaA',
      '$argon2id$v=19$m=999999999,t=2,p=1$c2FsdHNhbHQ$aGFzaGhhc2hoYXNoaGFzaA',
      '$argon2id$v=19$m=4096,t=2$c2FsdHNhbHQ$aGFzaGhhc2hoYXNoaGFzaA',
    ];
    for (const badPhc of malformedArgonPhc) {
      expect(await verifyArgon2id('test', badPhc)).toBe(false);
    }
  });
});

// ─── Session ─────────────────────────────────────────────────

describe('session', () => {
  const sessions = createSessionManager(SESSION_SECRET);

  test('create produces 3-part HS256 compact JWS and verify decodes claims', async () => {
    const token = await sessions.create({ userId: 'user-123', role: 'admin' });
    expect(typeof token).toBe('string');
    expect(token.split('.')).toHaveLength(3);

    const payload = await sessions.verify(token);
    expect(payload).not.toBeNull();
    ok(payload);
    expect(payload.sub).toBe('user-123');
    expect(payload['role']).toBe('admin');
  });

  test('create rejects missing, empty, or whitespace-only userId / sub', async () => {
    await expect(sessions.create({})).rejects.toThrow(/non-empty userId or sub/);
    await expect(sessions.create({ userId: '' })).rejects.toThrow(/non-empty userId or sub/);
    await expect(sessions.create({ userId: '   ' })).rejects.toThrow(/non-empty userId or sub/);
    await expect(sessions.create({ sub: '\t\n' })).rejects.toThrow(/non-empty userId or sub/);
    await expect(sessions.create({ userId: 123 })).rejects.toThrow(/non-empty userId or sub/);
  });

  test('verifies valid legacy 2-part <base64url>.<hex> tokens for backward compatibility', async () => {
    const now = Math.floor(Date.now() / 1000);
    const legacyToken = await signSessionPayload({
      sub: 'legacy-user-42',
      role: 'editor',
      iat: now,
      exp: now + 3600,
    });
    expect(legacyToken.split('.')).toHaveLength(2);

    const verified = await sessions.verify(legacyToken);
    expect(verified).not.toBeNull();
    ok(verified);
    expect(verified.sub).toBe('legacy-user-42');
    expect(verified['role']).toBe('editor');
  });

  test('verify rejects tampered token', async () => {
    const token = await sessions.create({ userId: 'user-123' });
    const tampered = token.replace(/^./, 'X');
    const payload = await sessions.verify(tampered);
    expect(payload).toBeNull();
  });

  test('verify rejects expired token', async () => {
    const shortSession = createSessionManager(SESSION_SECRET, { ttl: -1 });
    const token = await shortSession.create({ userId: 'user-123' });
    const payload = await shortSession.verify(token);
    expect(payload).toBeNull();
  });

  test('verify rejects malformed token', async () => {
    expect(await sessions.verify('not-a-valid-token')).toBeNull();
    expect(await sessions.verify('')).toBeNull();
    expect(await sessions.verify('a.b.c')).toBeNull();
    expect(await sessions.verify('.')).toBeNull();
    expect(await sessions.verify('a.')).toBeNull();
    expect(await sessions.verify('.b')).toBeNull();
    expect(await sessions.verify('a.b.c.d')).toBeNull();
  });

  test('generateId produces hex string', () => {
    const id = sessions.generateId();
    expect(id).toMatch(/^[0-9a-f]{64}$/);
  });

  test('create protects registered claims from custom data overrides', async () => {
    const now = Math.floor(Date.now() / 1000);
    const protectedSessions = createSessionManager(SESSION_SECRET, { ttl: 60 });
    const token = await protectedSessions.create({
      userId: 'trusted-user',
      sub: 'attacker',
      iat: 0,
      exp: 0,
    });

    const payload = await protectedSessions.verify(token);
    expect(payload).not.toBeNull();
    ok(payload);
    expect(payload.sub).toBe('trusted-user');
    expect(payload.iat).toBeGreaterThanOrEqual(now);
    expect(payload.exp).toBeGreaterThanOrEqual(now + 59);
  });

  test('verify rejects signed payloads with missing or invalid registered claims', async () => {
    const now = Math.floor(Date.now() / 1000);
    const invalidPayloads = [
      { sub: 'user-123', iat: now, exp: 0 },
      { sub: 'user-123', iat: now, exp: 'never' },
      { sub: 'user-123', iat: 'now', exp: now + 60 },
      { sub: 123, iat: now, exp: now + 60 },
      { sub: '   ', iat: now, exp: now + 60 },
      { sub: 'user-123', iat: now },
      null,
      [],
    ];

    for (const payload of invalidPayloads) {
      const token = await signSessionPayload(payload);
      expect(await sessions.verify(token)).toBeNull();
    }
  });
});

// ─── TOTP ────────────────────────────────────────────────────

describe('totp', () => {
  test('generateSecret produces base32 string', () => {
    const secret = generateSecret();
    expect(secret).toBeTruthy();
    expect(secret).toMatch(/^[A-Z2-7]+$/);
    expect(secret.length).toBeGreaterThan(20);
  });

  test('generateTOTP produces 6-digit string and matches RFC 6238 Appendix B test vector', async () => {
    const secret = generateSecret();
    const code = await generateTOTP(secret);
    expect(code).toMatch(/^\d{6}$/);

    // RFC 6238 Appendix B: ASCII "12345678901234567890" -> Base32 "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ"
    const rfcSecret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';
    const rfcCode = await generateTOTP(rfcSecret, {
      digits: 8,
      period: 30,
      algorithm: 'SHA-1',
      timestamp: 59_000,
    });
    expect(rfcCode).toBe('94287082');
    expect(await verifyTOTP('94287082', rfcSecret, {
      digits: 8,
      period: 30,
      algorithm: 'SHA-1',
      window: 0,
      timestamp: 59_000,
    })).toBe(true);
  });

  test('verifyTOTP validates correct code', async () => {
    const secret = generateSecret();
    const code = await generateTOTP(secret);
    const valid = await verifyTOTP(code, secret);
    expect(valid).toBe(true);
  });

  test('verifyTOTP rejects wrong code', async () => {
    const secret = generateSecret();
    const valid = await verifyTOTP('000000', secret);
    expect(typeof valid).toBe('boolean');
    expect(await verifyTOTP('notdigits', secret)).toBe(false);
  });

  test('strictly rejects invalid Base32 secrets instead of silently stripping characters', async () => {
    const invalidSecrets = [
      '',
      '!@#$',
      '0189',
      'JBSWY3DP!@#$',
      'JBSWY3DP0189',
      'JBSW Y3DP',
      'JBSW-Y3DP',
      '====',
      'JBSWY2==',
      'JBSWY=',
      'A',
    ];

    for (const badSecret of invalidSecrets) {
      await expect(generateTOTP(badSecret)).rejects.toThrow(/Invalid Base32 secret/);
      await expect(verifyTOTP('123456', badSecret)).rejects.toThrow(/Invalid Base32 secret/);
      expect(() => generateQRUri(badSecret, 'user@example.com', 'MyApp')).toThrow(/Invalid Base32 secret/);
    }
  });

  test('generateQRUri and parseQRUri round-trip otpauth:// URI via otpauth', () => {
    const secret = generateSecret();
    const uri = generateQRUri(secret, 'user@example.com', 'MyApp', {
      digits: 6,
      period: 30,
      algorithm: 'SHA-256',
    });
    expect(uri).toContain('otpauth://totp/');
    expect(uri).toContain('MyApp');
    expect(uri).toContain('user%40example.com');
    expect(uri).toContain(secret);

    const parsed = parseQRUri(uri);
    expect(parsed).toEqual({
      secret,
      accountName: 'user@example.com',
      issuer: 'MyApp',
      digits: 6,
      period: 30,
      algorithm: 'SHA-256',
    });
  });

  test('different secrets produce independently valid codes', async () => {
    const s1 = generateSecret();
    const s2 = generateSecret();
    const c1 = await generateTOTP(s1);
    const c2 = await generateTOTP(s2);

    expect(s1).not.toBe(s2);
    expect(c1).toMatch(/^\d{6}$/);
    expect(c2).toMatch(/^\d{6}$/);
  });
});
