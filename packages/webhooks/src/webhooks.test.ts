import { describe, expect, it, mock } from 'bun:test';

function required<T>(value: T | undefined, label: string): T {
  if (value === undefined) throw new Error(`Missing ${label}`);
  return value;
}

import {
  createHmacSignature,
  verifyHmacSignature,
  Webhook,
  matchesEvent,
  createWebhookDispatcher,
} from './index.js';
import type { WebhookSubscription } from './types.js';

describe('HMAC Signature Suite', () => {
  const secret = 'whsec_test_secret_123456';
  const standardSecret = `whsec_${btoa('standard-webhook-secret-key-24b!')}`;
  const payload = JSON.stringify({ event: 'order.created', id: 'ord_123' });

  it('generates consistent sha256 signatures', async () => {
    const sig1 = await createHmacSignature(payload, secret);
    const sig2 = await createHmacSignature(payload, secret);

    expect(sig1).toMatch(/^sha256=[a-f0-9]{64}$/);
    expect(sig1).toBe(sig2);
  });

  it('verifies valid legacy sha256=<hex> signatures correctly', async () => {
    const signature = await createHmacSignature(payload, secret);
    const isValid = await verifyHmacSignature(payload, secret, signature);
    expect(isValid).toBe(true);
  });

  it('rejects tampered payload or incorrect secret', async () => {
    const signature = await createHmacSignature(payload, secret);
    const tamperedPayload = JSON.stringify({ event: 'order.created', id: 'ord_999' });

    const isValidTampered = await verifyHmacSignature(tamperedPayload, secret, signature);
    expect(isValidTampered).toBe(false);

    const isValidWrongSecret = await verifyHmacSignature(payload, 'wrong_secret', signature);
    expect(isValidWrongSecret).toBe(false);
  });

  it('rejects expired timestamp if tolerance exceeded', async () => {
    const signature = await createHmacSignature(payload, secret);
    const oldTimestamp = Date.now() - 600000; // 10 minutes ago

    const isValid = await verifyHmacSignature(payload, secret, signature, {
      timestamp: oldTimestamp,
      maxAgeMs: 300000, // 5 minutes max
    });
    expect(isValid).toBe(false);
  });

  it('never skips falsy timestamp: 0 or maxAgeMs: 0 and rejects NaN, negative, and future-skewed timestamps', async () => {
    const now = 1_798_500_000_000;
    const sigAtZero = await createHmacSignature(payload, secret, { timestamp: 0 });
    expect(await verifyHmacSignature(payload, secret, sigAtZero, {
      timestamp: 0,
      maxAgeMs: 300_000,
      nowMs: now,
    })).toBe(false);

    const sigAtNow = await createHmacSignature(payload, secret, { timestamp: now });
    expect(await verifyHmacSignature(payload, secret, sigAtNow, {
      timestamp: now,
      maxAgeMs: 0,
      nowMs: now,
    })).toBe(true);
    expect(await verifyHmacSignature(payload, secret, sigAtNow, {
      timestamp: now,
      maxAgeMs: 0,
      nowMs: now + 1,
    })).toBe(false);

    const futureTs = now + 60_000;
    const sigFuture = await createHmacSignature(payload, secret, { timestamp: futureTs });
    expect(await verifyHmacSignature(payload, secret, sigFuture, {
      timestamp: futureTs,
      maxAgeMs: 30_000,
      nowMs: now,
    })).toBe(false);

    expect(await verifyHmacSignature(payload, secret, sigAtNow, {
      timestamp: Number.NaN,
      maxAgeMs: 300_000,
    })).toBe(false);
    expect(await verifyHmacSignature(payload, secret, sigAtNow, {
      timestamp: -1,
      maxAgeMs: 300_000,
    })).toBe(false);
  });

  it('binds timestamp and webhookId into sha256=<hex> signatures and rejects tampered metadata', async () => {
    const now = Date.now();
    const boundTsSig = await createHmacSignature(payload, secret, { timestamp: now });
    expect(await verifyHmacSignature(payload, secret, boundTsSig, {
      timestamp: now,
      maxAgeMs: 60_000,
    })).toBe(true);
    expect(await verifyHmacSignature(payload, secret, boundTsSig, {
      timestamp: now + 1,
      maxAgeMs: 60_000,
    })).toBe(false);

    const boundFullSig = await createHmacSignature(payload, secret, {
      webhookId: 'msg_abc123',
      timestamp: now,
    });
    expect(await verifyHmacSignature(payload, secret, boundFullSig, {
      webhookId: 'msg_abc123',
      timestamp: now,
      maxAgeMs: 60_000,
    })).toBe(true);
    expect(await verifyHmacSignature(payload, secret, boundFullSig, {
      webhookId: 'msg_tampered',
      timestamp: now,
      maxAgeMs: 60_000,
    })).toBe(false);
    expect(await verifyHmacSignature(payload, secret, boundFullSig, {
      webhookId: 'msg_abc123',
      timestamp: now + 1000,
      maxAgeMs: 60_000,
    })).toBe(false);
  });

  it('verifies Standard Webhooks v1,<base64> signatures from both Webhook class and createHmacSignature', async () => {
    const nowDate = new Date();
    const unixSeconds = Math.floor(nowDate.getTime() / 1000);
    const webhookId = 'msg_std_001';

    const wh = new Webhook(standardSecret);
    const standardHeader = wh.sign(webhookId, nowDate, payload);
    expect(standardHeader.startsWith('v1,')).toBe(true);

    const createdHeader = await createHmacSignature(payload, standardSecret, {
      format: 'v1',
      webhookId,
      timestamp: nowDate.getTime(),
    });
    expect(createdHeader).toBe(standardHeader);

    expect(await verifyHmacSignature(payload, standardSecret, standardHeader, {
      webhookId,
      timestamp: unixSeconds,
      maxAgeMs: 300_000,
    })).toBe(true);

    expect(await verifyHmacSignature(payload, standardSecret, `v1,${btoa('0'.repeat(32))} ${standardHeader}`, {
      webhookId,
      timestamp: nowDate.getTime(),
      maxAgeMs: 300_000,
    })).toBe(true);

    // 篡改 timestamp、webhookId 或 payload 均应拒绝
    expect(await verifyHmacSignature(payload, standardSecret, standardHeader, {
      webhookId,
      timestamp: unixSeconds + 1,
      maxAgeMs: 300_000,
    })).toBe(false);
    expect(await verifyHmacSignature(payload, standardSecret, standardHeader, {
      webhookId: 'msg_other',
      timestamp: unixSeconds,
      maxAgeMs: 300_000,
    })).toBe(false);
    expect(await verifyHmacSignature(`${payload} `, standardSecret, standardHeader, {
      webhookId,
      timestamp: unixSeconds,
      maxAgeMs: 300_000,
    })).toBe(false);
  });

  it('supports key rotation arrays and rejects empty string / empty array secrets', async () => {
    const oldSecret = `whsec_${btoa('retired-webhook-secret-key-0001!')}`;
    const currentSecret = `whsec_${btoa('current-webhook-secret-key-0002!')}`;
    const now = Date.now();

    const oldSig = await createHmacSignature(payload, oldSecret, {
      format: 'v1',
      webhookId: 'msg_rot_1',
      timestamp: now,
    });
    const newSig = await createHmacSignature(payload, currentSecret, {
      webhookId: 'msg_rot_2',
      timestamp: now,
    });

    expect(await verifyHmacSignature(payload, [currentSecret, oldSecret], oldSig, {
      webhookId: 'msg_rot_1',
      timestamp: now,
      maxAgeMs: 60_000,
    })).toBe(true);
    expect(await verifyHmacSignature(payload, [currentSecret, oldSecret], newSig, {
      webhookId: 'msg_rot_2',
      timestamp: now,
      maxAgeMs: 60_000,
    })).toBe(true);
    expect(await verifyHmacSignature(payload, ['unrelated_1', 'unrelated_2'], newSig, {
      webhookId: 'msg_rot_2',
      timestamp: now,
      maxAgeMs: 60_000,
    })).toBe(false);

    const legacySig = await createHmacSignature(payload, secret);
    expect(await verifyHmacSignature(payload, '', legacySig)).toBe(false);
    expect(await verifyHmacSignature(payload, [], legacySig)).toBe(false);
    expect(await verifyHmacSignature(payload, [''], legacySig)).toBe(false);
  });
});

describe('matchesEvent Pattern Matcher', () => {
  it('matches exact event names', () => {
    expect(matchesEvent('user.created', 'user.created')).toBe(true);
    expect(matchesEvent('user.created', 'user.updated')).toBe(false);
  });

  it('matches wildcards', () => {
    expect(matchesEvent('*', 'any.event')).toBe(true);
    expect(matchesEvent('order.*', 'order.paid')).toBe(true);
    expect(matchesEvent('order.*', 'order.refund.requested')).toBe(true);
    expect(matchesEvent('order.*', 'customer.created')).toBe(false);
  });
});

describe('Webhook Dispatcher', () => {
  const subscriptions: WebhookSubscription[] = [
    {
      id: 'sub-1',
      url: 'https://api.example.com/webhooks/orders',
      secret: 'secret-1',
      events: ['order.*'],
      active: true,
      headers: { 'X-Custom-Tenant': 'tenant-alpha' },
    },
    {
      id: 'sub-2',
      url: 'https://api.example.com/webhooks/all',
      secret: 'secret-2',
      events: ['*'],
      active: true,
    },
    {
      id: 'sub-inactive',
      url: 'https://api.example.com/webhooks/inactive',
      secret: 'secret-3',
      events: ['order.*'],
      active: false,
    },
  ];

  it('dispatches to active and matching subscriptions only', async () => {
    const fetchMock = mock().mockResolvedValue(
      new Response(JSON.stringify({ received: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const dispatcher = createWebhookDispatcher({
      fetchFn: fetchMock as unknown as typeof fetch,
    });

    const results = await dispatcher.dispatch('order.created', { orderId: '1001' }, subscriptions);

    expect(results).toHaveLength(2);
    expect(results.every((r) => r.success)).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // Verify headers sent to sub-1
    const sub1Call = fetchMock.mock.calls.find((call) => call[0] === required(subscriptions[0], 'subscription 0').url);
    expect(sub1Call).toBeDefined();
    const headers = required(required(sub1Call, 'sub1 call')[1], 'sub1 init').headers;
    expect(headers['X-Svadmin-Event']).toBe('order.created');
    expect(headers['X-Custom-Tenant']).toBe('tenant-alpha');
    expect(headers['X-Svadmin-Signature']).toMatch(/^sha256=/);
  });

  it('retries on 500 server error up to maxRetries', async () => {
    let attemptCount = 0;
    const fetchMock = mock().mockImplementation(() => {
      attemptCount++;
      if (attemptCount < 3) {
        return Promise.resolve(new Response('Internal Server Error', { status: 500 }));
      }
      return Promise.resolve(new Response('OK', { status: 200 }));
    });

    const dispatcher = createWebhookDispatcher({
      fetchFn: fetchMock as unknown as typeof fetch,
      maxRetries: 3,
      backoffBaseMs: 1, // fast backoff for tests
    });

    const results = await dispatcher.dispatch(
      'order.created',
      { orderId: '1002' },
      [required(subscriptions[0], 'subscription 0')],
    );

    expect(required(results[0], 'result 0').success).toBe(true);
    expect(required(results[0], 'result 0').attempts).toBe(3);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('supports sending test ping to endpoint', async () => {
    const fetchMock = mock().mockResolvedValue(new Response('Pong', { status: 200 }));
    const dispatcher = createWebhookDispatcher({
      fetchFn: fetchMock as unknown as typeof fetch,
    });

    const result = await dispatcher.ping(required(subscriptions[0], 'subscription 0'));
    expect(result.success).toBe(true);
    expect(result.event).toBe('ping');

    const firstCall = required(fetchMock.mock.calls[0], 'first call');
    const firstInit = required(firstCall[1], 'first init');
    const sentBody = JSON.parse(firstInit.body);
    expect(sentBody.event).toBe('ping');
    expect(sentBody.data.hook_id).toBe('sub-1');
  });
});
