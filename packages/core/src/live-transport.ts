import { Type, type Static } from 'typebox';
import { checkExact } from './schema-validation';
import { snapshotPlainData, type JsonValue } from './plain-data';
import { definedOptions } from './defined-options';

const eventFields = {
  type: Type.Union([Type.Literal('INSERT'), Type.Literal('UPDATE'), Type.Literal('DELETE')]),
  resource: Type.String({ minLength: 1 }),
  payload: Type.Record(Type.String(), Type.Unknown()),
};
const eventSchema = Type.Object(eventFields, { additionalProperties: false });
const namedEventSchema = Type.Object({
  ...eventFields, resource: Type.Optional(eventFields.resource),
}, { additionalProperties: false });
export type LiveEvent = Static<typeof eventSchema>;

export function snapshotLiveEvent(value: unknown): LiveEvent | undefined {
  try {
    const event = snapshotPlainData(value);
    return checkExact(eventSchema, event) ? event : undefined;
  } catch { return undefined; }
}

/** Only a checked event envelope crosses the transport; business payloads stay unknown. */
export function decodeLiveMessage(data: unknown, channel?: string): LiveEvent | undefined {
  if (typeof data !== 'string') return undefined;
  try {
    const parsed: unknown = JSON.parse(data);
    const value: unknown = snapshotPlainData(parsed);
    if (channel === undefined) return checkExact(eventSchema, value) ? value : undefined;
    if (!checkExact(namedEventSchema, value) || (value.resource !== undefined && value.resource !== channel)) return undefined;
    const event = { ...value, resource: channel };
    return checkExact(eventSchema, event) ? event : undefined;
  } catch { return undefined; }
}

export function notifyLiveObserver<T>(callback: ((value: T) => unknown) | undefined, value: T): void {
  try { void Promise.resolve(callback?.(value)).catch(() => {}); }
  catch { /* Observers do not own transport delivery or cleanup. */ }
}

export function readLiveOptions(value: unknown, allowed: readonly string[]): Record<string, unknown> {
  try {
    if (typeof value !== 'object' || value === null || Object.getOwnPropertySymbols(value).length) throw new TypeError();
    const prototype: unknown = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) throw new TypeError();
    const entries: [string, unknown][] = Object.entries(Object.getOwnPropertyDescriptors(value)).map(([key, descriptor]) => {
      if (!allowed.includes(key) || !descriptor.enumerable || !('value' in descriptor)) throw new TypeError();
      const input: unknown = descriptor.value;
      if (input === undefined) throw new TypeError();
      return [key, input];
    });
    return Object.fromEntries(entries);
  } catch { throw new TypeError('Invalid live options'); }
}

export interface ResolvedLiveReconnectConfig {
  enabled: boolean;
  maxRetries: number;
  baseDelayMs: number;
  maxDelayMs: number;
  jitter: boolean | number;
  heartbeatIntervalMs: number | undefined;
  headers: Record<string, string> | undefined;
  maxOfflineQueue: number;
  broadcastChannelName: string | undefined;
}

export function validateHeadersRecord(value: unknown, errorMessage: string): Record<string, string> | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'object' || value === null || Array.isArray(value) || Object.getOwnPropertySymbols(value).length) {
    throw new TypeError(errorMessage);
  }
  const proto: unknown = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) {
    throw new TypeError(errorMessage);
  }
  const headers: Record<string, string> = {};
  for (const [key, descriptor] of Object.entries(Object.getOwnPropertyDescriptors(value))) {
    if (!descriptor.enumerable || !('value' in descriptor) || typeof descriptor.value !== 'string') {
      throw new TypeError(errorMessage);
    }
    headers[key] = descriptor.value;
  }
  return headers;
}

function isValidDelayInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= 2_147_483_647;
}

function isValidRetryCount(value: unknown): value is number {
  return typeof value === 'number' && (value === Infinity || (Number.isSafeInteger(value) && value >= 0));
}

function isValidOfflineQueueSize(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= 10_000;
}

export function validateBroadcastChannelName(value: unknown, errorMessage: string): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || !value.trim()) throw new TypeError(errorMessage);
  return value.trim();
}

export function validateOfflineQueueLimit(value: unknown, errorMessage: string): number | undefined {
  if (value === undefined) return undefined;
  if (!isValidOfflineQueueSize(value)) throw new TypeError(errorMessage);
  return value;
}

export function parseLiveReconnectOptions(
  value: unknown,
  defaults: { maxRetries: number; baseDelayMs: number; maxDelayMs: number; jitter: boolean | number },
  errorMessage: string,
): ResolvedLiveReconnectConfig {
  if (value === undefined) {
    return {
      enabled: defaults.maxRetries > 0,
      maxRetries: defaults.maxRetries,
      baseDelayMs: defaults.baseDelayMs,
      maxDelayMs: defaults.maxDelayMs,
      jitter: defaults.jitter,
      heartbeatIntervalMs: undefined,
      headers: undefined,
      maxOfflineQueue: 100,
      broadcastChannelName: undefined,
    };
  }
  const input = readLiveOptions(value, [
    'enabled', 'retryCount', 'retryInterval', 'maxRetries',
    'baseDelayMs', 'maxDelayMs', 'jitter', 'heartbeatIntervalMs', 'headers',
    'maxOfflineQueue', 'broadcastChannelName',
  ]);
  const enabled = input['enabled'] === undefined ? true : input['enabled'];
  if (typeof enabled !== 'boolean') throw new TypeError(errorMessage);
  const rawMaxRetries = input['maxRetries'] ?? input['retryCount'] ?? defaults.maxRetries;
  const rawBaseDelay = input['baseDelayMs'] ?? input['retryInterval'] ?? defaults.baseDelayMs;
  const rawMaxDelay = input['maxDelayMs'] ?? defaults.maxDelayMs;
  const rawJitter = input['jitter'] ?? defaults.jitter;
  const rawHeartbeat = input['heartbeatIntervalMs'];
  const rawOfflineQueue = input['maxOfflineQueue'] ?? 100;
  const validJitter = typeof rawJitter === 'boolean'
    || (typeof rawJitter === 'number' && Number.isFinite(rawJitter) && rawJitter >= 0 && rawJitter <= 1);
  if (
    !isValidRetryCount(rawMaxRetries)
    || !isValidDelayInt(rawBaseDelay)
    || !isValidDelayInt(rawMaxDelay)
    || !validJitter
    || (rawHeartbeat !== undefined && !isValidDelayInt(rawHeartbeat))
    || !isValidOfflineQueueSize(rawOfflineQueue)
  ) {
    throw new TypeError(errorMessage);
  }
  const headers = validateHeadersRecord(input['headers'], errorMessage);
  const broadcastChannelName = validateBroadcastChannelName(input['broadcastChannelName'], errorMessage);
  return {
    enabled,
    maxRetries: enabled ? rawMaxRetries : 0,
    baseDelayMs: rawBaseDelay,
    maxDelayMs: rawMaxDelay,
    jitter: rawJitter,
    heartbeatIntervalMs: rawHeartbeat,
    headers,
    maxOfflineQueue: rawOfflineQueue,
    broadcastChannelName,
  };
}

export function computeLiveReconnectDelay(
  attempt: number,
  baseDelayMs: number,
  maxDelayMs: number,
  jitter: boolean | number,
): number {
  const safeAttempt = Math.min(Math.max(0, attempt), 30);
  const expDelay = Math.min(maxDelayMs, baseDelayMs * (2 ** safeAttempt));
  if (jitter === false || jitter === 0) return expDelay;
  const factor = jitter === true ? 0.5 : jitter;
  const minRatio = Math.max(0, 1 - factor);
  return Math.min(maxDelayMs, Math.round(expDelay * (minRatio + Math.random() * factor)));
}

export function captureLiveObserver(value: unknown): ((event: unknown) => unknown) | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'function') throw new TypeError('Invalid live observer');
  return event => value(event);
}

function subscription(value: unknown) {
  try {
    const fields = readLiveOptions(value, ['resource', 'liveParams', 'callback']);
    const resource = fields['resource'];
    const callback = fields['callback'];
    if (typeof resource !== 'string' || resource.length === 0 || typeof callback !== 'function') throw new TypeError();
    const liveParams = fields['liveParams'] === undefined ? undefined : snapshotPlainData(fields['liveParams']);
    if (liveParams !== undefined && !checkExact(eventFields.payload, liveParams)) throw new TypeError();
    return { resource, ...definedOptions({ liveParams }), callback: (event: LiveEvent): unknown => callback(event) };
  } catch { throw new TypeError('Invalid live subscription'); }
}

function ordered(value: JsonValue): JsonValue {
  if (Array.isArray(value)) return value.map(ordered);
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(Object.entries(value).sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0)
    .map(([key, child]) => [key, ordered(child)]));
}

/** Each registration owns its own cleanup, even when two callbacks are identical. */
export function createLiveSubscribers() {
  type Entry = ReturnType<typeof subscription>;
  const resources = new Map<string, { paramsKey: string; input: Entry; entries: Set<Entry> }>();
  return {
    add(value: unknown, supportsParams = true) {
      const input = subscription(value);
      if (!supportsParams && input.liveParams !== undefined) throw new TypeError('SSE live parameters are unsupported');
      const paramsKey = JSON.stringify(ordered(snapshotPlainData(input.liveParams ?? null)));
      let group = resources.get(input.resource);
      if (group && group.paramsKey !== paramsKey) throw new TypeError('Conflicting live subscription parameters');
      const first = group === undefined;
      if (!group) {
        group = { paramsKey, input, entries: new Set() };
        resources.set(input.resource, group);
      }
      const owner = group;
      group.entries.add(input);
      return {
        resource: input.resource, first,
        remove() {
          if (!owner.entries.delete(input) || owner.entries.size > 0) return false;
          resources.delete(input.resource);
          return true;
        },
      };
    },
    get empty() { return resources.size === 0; },
    channels() {
      return [...resources.values()].map(({ input }) => ({
        resource: input.resource,
        ...definedOptions({ liveParams: input.liveParams === undefined ? undefined : snapshotPlainData(input.liveParams) }),
      }));
    },
    notify(event: LiveEvent, current: () => boolean) {
      const groups = new Set([resources.get(event.resource), resources.get('*')]);
      const recipients = [...groups].flatMap(group => group ? [...group.entries].map(entry => ({ group, entry })) : []);
      for (const { group, entry } of recipients) {
        if (!current()) return;
        if (!group.entries.has(entry)) continue;
        const detached = snapshotPlainData(event);
        if (checkExact(eventSchema, detached)) notifyLiveObserver(entry.callback, detached);
      }
    },
  };
}

/** 有界离线发布队列：断线期间缓存已校验事件，重连后按 FIFO 顺序自动冲刷。 */
export function createLiveOfflineQueue(maxSize: number) {
  const queue: LiveEvent[] = [];
  return {
    enqueue(event: LiveEvent): boolean {
      if (maxSize <= 0) return false;
      const checked = snapshotLiveEvent(event);
      if (!checked) return false;
      if (queue.length >= maxSize) queue.shift();
      queue.push(checked);
      return true;
    },
    drain(): LiveEvent[] {
      if (queue.length === 0) return [];
      return queue.splice(0, queue.length);
    },
    clear(): void {
      queue.length = 0;
    },
    get size(): number {
      return queue.length;
    },
  };
}

let nextRelaySenderSeq = 1;

/** SSR 安全的跨标签页 BroadcastChannel 实时事件中继器。 */
export function createLiveBroadcastRelay(
  channelName: string | undefined,
  onRemoteEvent: (event: LiveEvent) => void,
) {
  const senderId = `svadmin-live-${nextRelaySenderSeq++}`;
  let channel: BroadcastChannel | null = null;

  function open(): void {
    if (!channelName || channel || typeof BroadcastChannel !== 'function') return;
    try {
      const bc = new BroadcastChannel(channelName);
      bc.onmessage = (msgEvent: MessageEvent<unknown>) => {
        const raw: unknown = msgEvent.data;
        if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return;
        const msgSender = Reflect.get(raw, 'senderId');
        if (msgSender === senderId) return;
        const checked = snapshotLiveEvent(Reflect.get(raw, 'event'));
        if (checked) onRemoteEvent(checked);
      };
      channel = bc;
    } catch {
      channel = null;
    }
  }

  function post(event: LiveEvent): void {
    if (!channelName || typeof BroadcastChannel !== 'function') return;
    if (!channel) open();
    if (!channel) return;
    const checked = snapshotLiveEvent(event);
    if (!checked) return;
    try {
      channel.postMessage({ senderId, event: checked });
    } catch {
      // 忽略已关闭通道或跨上下文序列化异常
    }
  }

  function close(): void {
    if (!channel) return;
    try {
      channel.close();
    } catch {
      // 忽略关闭异常
    }
    channel = null;
  }

  return { open, post, close };
}
