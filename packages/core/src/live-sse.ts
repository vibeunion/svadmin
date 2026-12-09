import type { LiveProvider, LiveProviderReconnectOptions } from './live.svelte';
import {
  captureLiveObserver,
  computeLiveReconnectDelay,
  createLiveBroadcastRelay,
  createLiveOfflineQueue,
  createLiveSubscribers,
  decodeLiveMessage,
  notifyLiveObserver,
  parseLiveReconnectOptions,
  readLiveOptions,
  snapshotLiveEvent,
  validateBroadcastChannelName,
  validateHeadersRecord,
  validateOfflineQueueLimit,
} from './live-transport';
import { Type } from 'typebox';
import { checkExact } from './schema-validation';
import { snapshotPlainData } from './plain-data';

export interface SSELiveProviderOptions {
  url: string;
  eventSourceInit?: EventSourceInit;
  headers?: Record<string, string>;
  fetchImpl?: typeof fetch;
  reconnect?: LiveProviderReconnectOptions;
  maxOfflineQueue?: number;
  broadcastChannelName?: string;
  onOpen?: () => void;
  onError?: (event: Event) => void;
}

const initSchema = Type.Object({ withCredentials: Type.Optional(Type.Boolean()) }, { additionalProperties: false });
function checkedInit(value: unknown) {
  if (value === undefined) return undefined;
  try {
    const init = snapshotPlainData(value);
    if (checkExact(initSchema, init)) return init;
  } catch { /* Configuration reflection cannot leak into connection callbacks. */ }
  throw new TypeError('Invalid SSE initialization');
}

function configuration(options: unknown) {
  const input = readLiveOptions(options, [
    'url', 'eventSourceInit', 'headers', 'fetchImpl', 'reconnect',
    'maxOfflineQueue', 'broadcastChannelName', 'onOpen', 'onError',
  ]);
  const url = input['url'];
  if (typeof url !== 'string' || !url) throw new TypeError('Invalid SSE live options');
  const eventSourceInit = checkedInit(input['eventSourceInit']);
  const topHeaders = validateHeadersRecord(input['headers'], 'Invalid SSE live options');
  const fetchImpl = input['fetchImpl'];
  if (fetchImpl !== undefined && typeof fetchImpl !== 'function') {
    throw new TypeError('Invalid SSE live options');
  }
  const reconnect = parseLiveReconnectOptions(
    input['reconnect'],
    { maxRetries: Infinity, baseDelayMs: 1000, maxDelayMs: 30_000, jitter: true },
    'Invalid SSE live options',
  );
  const topQueueLimit = validateOfflineQueueLimit(input['maxOfflineQueue'], 'Invalid SSE live options');
  const topBroadcast = validateBroadcastChannelName(input['broadcastChannelName'], 'Invalid SSE live options');
  const mergedHeaders = (topHeaders || reconnect.headers)
    ? { ...(reconnect.headers ?? {}), ...(topHeaders ?? {}) }
    : undefined;
  const onOpen = captureLiveObserver(input['onOpen']);
  const onError = captureLiveObserver(input['onError']);
  return {
    url,
    eventSourceInit,
    headers: mergedHeaders,
    fetchImpl: fetchImpl as typeof fetch | undefined,
    reconnect,
    maxOfflineQueue: topQueueLimit ?? reconnect.maxOfflineQueue,
    broadcastChannelName: topBroadcast ?? reconnect.broadcastChannelName,
    onOpen,
    onError,
  };
}

/**
 * Named events may omit resource, but must include type and payload.
 * Reserved message/open/error resources use default full-envelope messages.
 * Per-subscription liveParams are unsupported and rejected.
 */
export function createSSELiveProvider(options: SSELiveProviderOptions): LiveProvider & {
  disconnect: () => void;
  getStatus: () => 'connecting' | 'connected' | 'disconnected';
  getLastEventId: () => string | undefined;
  getOfflineQueueSize: () => number;
} {
  const {
    url,
    eventSourceInit,
    headers,
    fetchImpl,
    reconnect,
    maxOfflineQueue,
    broadcastChannelName,
    onOpen,
    onError,
  } = configuration(options);
  const subscribers = createLiveSubscribers();
  const offlineQueue = createLiveOfflineQueue(maxOfflineQueue);
  const broadcastRelay = createLiveBroadcastRelay(broadcastChannelName, (event) => {
    subscribers.notify(event, () => !subscribers.empty);
  });
  const hasCustomHeaders = Boolean((headers && Object.keys(headers).length > 0) || fetchImpl);
  let source: EventSource | null = null;
  let activeFetchController: AbortController | null = null;
  let reconnectAttempts = 0;
  let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
  let heartbeatTimer: ReturnType<typeof setTimeout> | undefined;
  let status: 'connecting' | 'connected' | 'disconnected' = 'disconnected';
  let lastEventId: string | undefined;
  let serverRetryMs: number | undefined;
  const namedListeners = new Map<string, EventListener>();

  function clearTimers() {
    if (reconnectTimer !== undefined) { clearTimeout(reconnectTimer); reconnectTimer = undefined; }
    if (heartbeatTimer !== undefined) { clearTimeout(heartbeatTimer); heartbeatTimer = undefined; }
  }
  function clearHeartbeat() {
    if (heartbeatTimer !== undefined) { clearTimeout(heartbeatTimer); heartbeatTimer = undefined; }
  }
  function resetHeartbeatWatchdog(current: () => boolean, abortController: AbortController) {
    clearHeartbeat();
    const interval = reconnect.heartbeatIntervalMs;
    if (!interval || interval <= 0) return;
    heartbeatTimer = setTimeout(() => {
      heartbeatTimer = undefined;
      if (!current()) return;
      activeFetchController = null;
      status = 'disconnected';
      try { abortController.abort(); } catch { /* ignore abort errors */ }
      notifyLiveObserver(onError, new Event('error'));
      scheduleReconnect();
    }, interval);
  }
  function scheduleReconnect() {
    if (subscribers.empty || source || activeFetchController || !reconnect.enabled || reconnectAttempts >= reconnect.maxRetries) {
      return;
    }
    if (reconnectTimer !== undefined) clearTimeout(reconnectTimer);
    const attempt = reconnectAttempts;
    reconnectAttempts += 1;
    const delay = serverRetryMs !== undefined
      ? serverRetryMs
      : computeLiveReconnectDelay(attempt, reconnect.baseDelayMs, reconnect.maxDelayMs, reconnect.jitter);
    reconnectTimer = setTimeout(() => { reconnectTimer = undefined; connect(); }, delay);
  }
  function retireTransport() {
    clearHeartbeat();
    const previous = source;
    source = null;
    if (previous) {
      for (const [resource, listener] of namedListeners) previous.removeEventListener(resource, listener);
      previous.close();
    }
    namedListeners.clear();
    const controller = activeFetchController;
    activeFetchController = null;
    if (controller) {
      try { controller.abort(); } catch { /* ignore abort errors */ }
    }
    status = 'disconnected';
  }
  function addNamedListener(resource: string) {
    const connection = source;
    if (!connection || ['*', 'message', 'open', 'error'].includes(resource) || namedListeners.has(resource)) return;
    const current = () => source === connection;
    const listener: EventListener = event => {
      if (!current() || namedListeners.get(resource) !== listener || !(event instanceof MessageEvent)) return;
      if (typeof event.lastEventId === 'string' && event.lastEventId.length > 0) {
        lastEventId = event.lastEventId;
      }
      const data: unknown = event.data;
      const decoded = decodeLiveMessage(data, resource);
      if (decoded) {
        subscribers.notify(decoded, current);
        broadcastRelay.post(decoded);
      }
    };
    namedListeners.set(resource, listener);
    connection.addEventListener(resource, listener);
  }
  function flushOfflineQueue() {
    for (const queued of offlineQueue.drain()) {
      broadcastRelay.post(queued);
    }
  }
  function disconnect() {
    clearTimers();
    reconnectAttempts = 0;
    lastEventId = undefined;
    serverRetryMs = undefined;
    offlineQueue.clear();
    broadcastRelay.close();
    retireTransport();
  }
  function dispatchSseFrame(eventName: string, dataLines: string[], current: () => boolean) {
    if (dataLines.length === 0 || !current()) return;
    const payload = dataLines.join('\n');
    const isDefaultChannel = eventName === 'message' || ['*', 'open', 'error'].includes(eventName);
    let decoded;
    if (isDefaultChannel) {
      decoded = decodeLiveMessage(payload);
    } else if (subscribers.channels().some(ch => ch.resource === eventName)) {
      decoded = decodeLiveMessage(payload, eventName);
    }
    if (decoded) {
      subscribers.notify(decoded, current);
      broadcastRelay.post(decoded);
    }
  }
  async function connectFetchStream() {
    const fetchFn = fetchImpl ?? (typeof globalThis.fetch === 'function' ? globalThis.fetch : undefined);
    if (!fetchFn) { status = 'disconnected'; return; }
    const abortController = new AbortController();
    activeFetchController = abortController;
    status = 'connecting';
    const current = () => activeFetchController === abortController;
    try {
      const requestHeaders: Record<string, string> = {
        Accept: 'text/event-stream',
        'Cache-Control': 'no-cache',
        ...(lastEventId !== undefined && lastEventId !== '' ? { 'Last-Event-ID': lastEventId } : {}),
        ...(headers ?? {}),
      };
      const response = await fetchFn(url, {
        method: 'GET',
        headers: requestHeaders,
        signal: abortController.signal,
        ...(eventSourceInit?.withCredentials ? { credentials: 'include' as const } : {}),
      });
      if (!current()) return;
      if (!response.ok || !response.body) {
        activeFetchController = null;
        status = 'disconnected';
        notifyLiveObserver(onError, new Event('error'));
        scheduleReconnect();
        return;
      }
      status = 'connected';
      reconnectAttempts = 0;
      flushOfflineQueue();
      notifyLiveObserver(onOpen, undefined);
      resetHeartbeatWatchdog(current, abortController);
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let eventName = 'message';
      let dataLines: string[] = [];
      const processLine = (line: string) => {
        if (line === '') {
          dispatchSseFrame(eventName, dataLines, current);
          eventName = 'message';
          dataLines = [];
          return;
        }
        if (line.startsWith(':')) return;
        const colon = line.indexOf(':');
        const field = colon === -1 ? line : line.slice(0, colon);
        let value = colon === -1 ? '' : line.slice(colon + 1);
        if (value.startsWith(' ')) value = value.slice(1);
        if (field === 'event') eventName = value || 'message';
        else if (field === 'data') dataLines.push(value);
        else if (field === 'id' && !value.includes('\0')) lastEventId = value;
        else if (field === 'retry' && /^\d+$/.test(value)) {
          const parsedRetry = Number(value);
          if (Number.isSafeInteger(parsedRetry) && parsedRetry >= 0 && parsedRetry <= 2_147_483_647) {
            serverRetryMs = parsedRetry;
          }
        }
      };
      while (current()) {
        const { done, value } = await reader.read();
        if (!current()) break;
        resetHeartbeatWatchdog(current, abortController);
        if (done) {
          buffer += decoder.decode();
          if (buffer.length > 0) {
            for (const line of buffer.replaceAll('\r\n', '\n').replaceAll('\r', '\n').split('\n')) processLine(line);
          }
          dispatchSseFrame(eventName, dataLines, current);
          break;
        }
        buffer += decoder.decode(value, { stream: true });
        const normalized = buffer.replaceAll('\r\n', '\n').replaceAll('\r', '\n');
        const lines = normalized.split('\n');
        buffer = lines.pop() ?? '';
        for (const line of lines) processLine(line);
      }
      clearHeartbeat();
      if (current()) {
        activeFetchController = null;
        status = 'disconnected';
        scheduleReconnect();
      }
    } catch {
      clearHeartbeat();
      if (!current() || abortController.signal.aborted) return;
      activeFetchController = null;
      status = 'disconnected';
      notifyLiveObserver(onError, new Event('error'));
      scheduleReconnect();
    }
  }
  function connect() {
    if (source || activeFetchController || subscribers.empty) return;
    if (reconnectTimer !== undefined) { clearTimeout(reconnectTimer); reconnectTimer = undefined; }
    if (hasCustomHeaders) {
      void connectFetchStream();
      return;
    }
    if (typeof EventSource === 'undefined') return;
    status = 'connecting';
    let connection: EventSource;
    try { connection = new EventSource(url, eventSourceInit); }
    catch { status = 'disconnected'; scheduleReconnect(); return; }
    source = connection;
    const current = () => source === connection;
    connection.onopen = event => {
      if (!current() || event instanceof MessageEvent) return;
      status = 'connected';
      reconnectAttempts = 0;
      flushOfflineQueue();
      notifyLiveObserver(onOpen, undefined);
    };
    connection.onmessage = message => {
      if (!current()) return;
      if (typeof message.lastEventId === 'string' && message.lastEventId.length > 0) {
        lastEventId = message.lastEventId;
      }
      const data: unknown = message.data;
      const event = decodeLiveMessage(data);
      if (event) {
        subscribers.notify(event, current);
        broadcastRelay.post(event);
      }
    };
    connection.onerror = event => {
      if (!current() || event instanceof MessageEvent) return;
      if (connection.readyState === EventSource.CLOSED) {
        retireTransport();
        scheduleReconnect();
      } else {
        status = 'connecting';
      }
      notifyLiveObserver(onError, event);
    };
    for (const channel of subscribers.channels()) addNamedListener(channel.resource);
  }
  return {
    subscribe(params) {
      const entry = subscribers.add(params, false);
      broadcastRelay.open();
      if (!source && !activeFetchController) connect();
      else if (source && entry.first) addNamedListener(entry.resource);
      let active = true;
      return () => {
        if (!active) return;
        active = false;
        if (entry.remove()) {
          const listener = namedListeners.get(entry.resource);
          if (source && listener) source.removeEventListener(entry.resource, listener);
          namedListeners.delete(entry.resource);
        }
        if (subscribers.empty) disconnect();
      };
    },
    publish(event) {
      const checked = snapshotLiveEvent(event);
      if (!checked) throw new TypeError('Invalid live event');
      if (status === 'connected') {
        broadcastRelay.post(checked);
      } else {
        offlineQueue.enqueue(checked);
      }
    },
    disconnect,
    getStatus: () => status,
    getLastEventId: () => lastEventId,
    getOfflineQueueSize: () => offlineQueue.size,
  };
}
