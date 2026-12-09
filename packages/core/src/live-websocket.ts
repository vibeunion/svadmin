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
  validateOfflineQueueLimit,
} from './live-transport';

export interface WebSocketLiveProviderOptions {
  url: string;
  /** Optional transport factory for Node ws or another WebSocket-compatible client. */
  webSocketFactory?: WebSocketFactory;
  /** Retry delay in milliseconds; defaults to 3000. */
  reconnectDelay?: number;
  /** Consecutive failed reconnects; defaults to Infinity. */
  maxReconnects?: number;
  reconnect?: LiveProviderReconnectOptions;
  maxOfflineQueue?: number;
  broadcastChannelName?: string;
  onOpen?: () => void;
  onClose?: (event: CloseEvent) => void;
  onError?: (event: Event) => void;
}

export interface WebSocketLike {
  onopen: ((event: Event) => void) | null;
  onmessage: ((event: MessageEvent<unknown>) => void) | null;
  onclose: ((event: CloseEvent) => void) | null;
  onerror: ((event: Event) => void) | null;
  send(data: string): void;
  close(): void;
}

export type WebSocketFactory = (url: string) => WebSocketLike;

function configuration(options: unknown) {
  const input = readLiveOptions(options, [
    'url', 'webSocketFactory', 'reconnectDelay', 'maxReconnects',
    'reconnect', 'maxOfflineQueue', 'broadcastChannelName', 'onOpen', 'onClose', 'onError',
  ]);
  const url = input['url'];
  const factory = input['webSocketFactory'];
  const reconnectDelay = input['reconnectDelay'] === undefined ? 3000 : input['reconnectDelay'];
  const maxReconnects = input['maxReconnects'] === undefined ? Infinity : input['maxReconnects'];
  if (typeof url !== 'string' || !url || typeof reconnectDelay !== 'number' ||
    !Number.isSafeInteger(reconnectDelay) || reconnectDelay < 0 || reconnectDelay > 2_147_483_647 ||
    typeof maxReconnects !== 'number' || (maxReconnects !== Infinity && (!Number.isSafeInteger(maxReconnects) || maxReconnects < 0)) ||
    (factory !== undefined && typeof factory !== 'function')) {
    throw new TypeError('Invalid WebSocket live options');
  }
  const hasReconnectObj = input['reconnect'] !== undefined;
  const reconnect = parseLiveReconnectOptions(
    input['reconnect'],
    {
      maxRetries: maxReconnects,
      baseDelayMs: reconnectDelay,
      maxDelayMs: hasReconnectObj ? 30_000 : 2_147_483_647,
      jitter: hasReconnectObj,
    },
    'Invalid WebSocket live options',
  );
  const topQueueLimit = validateOfflineQueueLimit(input['maxOfflineQueue'], 'Invalid WebSocket live options');
  const topBroadcast = validateBroadcastChannelName(input['broadcastChannelName'], 'Invalid WebSocket live options');
  const onOpen = captureLiveObserver(input['onOpen']);
  const onClose = captureLiveObserver(input['onClose']);
  const onError = captureLiveObserver(input['onError']);
  return {
    url,
    webSocketFactory: factory as WebSocketFactory | undefined,
    reconnect,
    maxOfflineQueue: topQueueLimit ?? reconnect.maxOfflineQueue,
    broadcastChannelName: topBroadcast ?? reconnect.broadcastChannelName,
    onOpen,
    onClose,
    onError,
  };
}

function readControlFrameType(data: unknown): 'PING' | 'PONG' | undefined {
  if (typeof data !== 'string') return undefined;
  try {
    const parsed: unknown = JSON.parse(data);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return undefined;
    const rawType = Reflect.get(parsed, 'type');
    if (typeof rawType !== 'string') return undefined;
    const upper = rawType.toUpperCase();
    if (upper === 'PING' || upper === 'PONG') return upper;
    return undefined;
  } catch {
    return undefined;
  }
}

/** Each resource uses one checked parameter set until its last subscriber leaves. */
export function createWebSocketLiveProvider(options: WebSocketLiveProviderOptions): LiveProvider & {
  disconnect: () => void;
  getStatus: () => 'connecting' | 'connected' | 'disconnected';
  getOfflineQueueSize: () => number;
} {
  const {
    url,
    webSocketFactory,
    reconnect,
    maxOfflineQueue,
    broadcastChannelName,
    onOpen,
    onClose,
    onError,
  } = configuration(options);
  const subscribers = createLiveSubscribers();
  const offlineQueue = createLiveOfflineQueue(maxOfflineQueue);
  const broadcastRelay = createLiveBroadcastRelay(broadcastChannelName, (event) => {
    subscribers.notify(event, () => !subscribers.empty);
  });
  let ws: WebSocketLike | null = null;
  let reconnectAttempts = 0;
  let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
  let heartbeatTimer: ReturnType<typeof setTimeout> | undefined;
  let awaitingPong = false;
  let status: 'connecting' | 'connected' | 'disconnected' = 'disconnected';

  function clearHeartbeat() {
    if (heartbeatTimer !== undefined) { clearTimeout(heartbeatTimer); heartbeatTimer = undefined; }
    awaitingPong = false;
  }
  function scheduleHeartbeat(socket: WebSocketLike) {
    const interval = reconnect.heartbeatIntervalMs;
    if (!interval || interval <= 0 || ws !== socket) return;
    if (heartbeatTimer !== undefined) clearTimeout(heartbeatTimer);
    heartbeatTimer = setTimeout(() => {
      heartbeatTimer = undefined;
      if (ws !== socket) return;
      if (awaitingPong) {
        clearHeartbeat();
        ws = null;
        status = 'disconnected';
        close(socket);
        scheduleReconnect();
        return;
      }
      awaitingPong = true;
      send(socket, { type: 'PING' });
      if (ws === socket) scheduleHeartbeat(socket);
    }, interval);
  }
  function scheduleReconnect() {
    if (subscribers.empty || ws || !reconnect.enabled || reconnectAttempts >= reconnect.maxRetries) return;
    if (reconnectTimer !== undefined) clearTimeout(reconnectTimer);
    const attempt = reconnectAttempts;
    reconnectAttempts += 1;
    const delay = computeLiveReconnectDelay(attempt, reconnect.baseDelayMs, reconnect.maxDelayMs, reconnect.jitter);
    reconnectTimer = setTimeout(() => { reconnectTimer = undefined; connect(); }, delay);
  }
  function close(socket: WebSocketLike) {
    try { socket.close(); } catch { /* A retired transport cannot own current state. */ }
  }
  function send(socket: WebSocketLike, message: object): boolean {
    if (ws !== socket) return false;
    try {
      socket.send(JSON.stringify(message));
      return true;
    } catch {
      clearHeartbeat();
      ws = null;
      status = 'disconnected';
      close(socket);
      scheduleReconnect();
      return false;
    }
  }
  function connect() {
    if (ws || subscribers.empty || (!webSocketFactory && typeof WebSocket === 'undefined')) return;
    if (reconnectTimer !== undefined) { clearTimeout(reconnectTimer); reconnectTimer = undefined; }
    status = 'connecting';
    let socket: WebSocketLike;
    try { socket = webSocketFactory ? webSocketFactory(url) : new WebSocket(url); }
    catch { status = 'disconnected'; scheduleReconnect(); return; }
    ws = socket;
    const current = () => ws === socket;
    socket.onopen = () => {
      if (!current()) return;
      status = 'connected';
      for (const channel of subscribers.channels()) send(socket, { type: 'SUBSCRIBE', ...channel });
      if (current()) {
        const pending = offlineQueue.drain();
        for (let i = 0; i < pending.length; i += 1) {
          const item = pending[i];
          if (!item) continue;
          if (!send(socket, item)) {
            for (let j = i; j < pending.length; j += 1) {
              const rem = pending[j];
              if (rem) offlineQueue.enqueue(rem);
            }
            break;
          }
          broadcastRelay.post(item);
        }
      }
      if (current()) {
        reconnectAttempts = 0;
        clearHeartbeat();
        scheduleHeartbeat(socket);
        notifyLiveObserver(onOpen, undefined);
      }
    };
    socket.onmessage = message => {
      if (!current()) return;
      awaitingPong = false;
      const data: unknown = message.data;
      const control = readControlFrameType(data);
      if (control === 'PONG') return;
      if (control === 'PING') {
        send(socket, { type: 'PONG' });
        return;
      }
      const event = decodeLiveMessage(data);
      if (event) {
        subscribers.notify(event, current);
        broadcastRelay.post(event);
      }
    };
    socket.onclose = event => {
      if (!current()) return;
      clearHeartbeat();
      ws = null;
      status = 'disconnected';
      scheduleReconnect();
      notifyLiveObserver(onClose, event);
    };
    socket.onerror = event => {
      if (current()) notifyLiveObserver(onError, event);
    };
  }
  function disconnect() {
    if (reconnectTimer !== undefined) { clearTimeout(reconnectTimer); reconnectTimer = undefined; }
    clearHeartbeat();
    reconnectAttempts = 0;
    offlineQueue.clear();
    broadcastRelay.close();
    const previous = ws;
    ws = null;
    status = 'disconnected';
    if (previous) close(previous);
  }

  return {
    subscribe(params) {
      const entry = subscribers.add(params);
      broadcastRelay.open();
      if (!ws) connect();
      else if (entry.first && status === 'connected') {
        const channel = subscribers.channels().find(channel => channel.resource === entry.resource);
        if (channel) send(ws, { type: 'SUBSCRIBE', ...channel });
      }
      let active = true;
      return () => {
        if (!active) return;
        active = false;
        if (entry.remove() && ws && status === 'connected') send(ws, { type: 'UNSUBSCRIBE', resource: entry.resource });
        if (subscribers.empty) disconnect();
      };
    },
    publish(event) {
      const checked = snapshotLiveEvent(event);
      if (!checked) throw new TypeError('Invalid live event');
      if (ws && status === 'connected') {
        if (send(ws, checked)) {
          broadcastRelay.post(checked);
        } else {
          offlineQueue.enqueue(checked);
        }
        return;
      }
      offlineQueue.enqueue(checked);
    },
    disconnect,
    getStatus: () => status,
    getOfflineQueueSize: () => offlineQueue.size,
  };
}
