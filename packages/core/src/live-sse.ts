import type { LiveProvider, LiveProviderReconnectOptions } from './live.svelte';
import {
  captureLiveObserver,
  computeLiveReconnectDelay,
  createLiveSubscribers,
  decodeLiveMessage,
  notifyLiveObserver,
  parseLiveReconnectOptions,
  readLiveOptions,
  validateHeadersRecord,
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
  const input = readLiveOptions(options, ['url', 'eventSourceInit', 'headers', 'fetchImpl', 'reconnect', 'onOpen', 'onError']);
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
  disconnect: () => void; getStatus: () => 'connecting' | 'connected' | 'disconnected';
} {
  const { url, eventSourceInit, headers, fetchImpl, reconnect, onOpen, onError } = configuration(options);
  const subscribers = createLiveSubscribers();
  const hasCustomHeaders = Boolean(headers && Object.keys(headers).length > 0);
  let source: EventSource | null = null;
  let activeFetchController: AbortController | null = null;
  let reconnectAttempts = 0;
  let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
  let heartbeatTimer: ReturnType<typeof setTimeout> | undefined;
  let status: 'connecting' | 'connected' | 'disconnected' = 'disconnected';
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
    const delay = computeLiveReconnectDelay(attempt, reconnect.baseDelayMs, reconnect.maxDelayMs, reconnect.jitter);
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
      const data: unknown = event.data;
      const decoded = decodeLiveMessage(data, resource);
      if (decoded) subscribers.notify(decoded, current);
    };
    namedListeners.set(resource, listener);
    connection.addEventListener(resource, listener);
  }
  function disconnect() {
    clearTimers();
    reconnectAttempts = 0;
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
    if (decoded) subscribers.notify(decoded, current);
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
      notifyLiveObserver(onOpen, undefined);
    };
    connection.onmessage = message => {
      if (!current()) return;
      const data: unknown = message.data;
      const event = decodeLiveMessage(data);
      if (event) subscribers.notify(event, current);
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
    disconnect,
    getStatus: () => status,
  };
}
