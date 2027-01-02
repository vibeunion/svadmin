/**
 * PostgreSQL 事务会话 `savepoint` 安全包装器。
 *
 * 将原本依赖根仓库补丁 `drizzle-orm/postgres-js/session.{js,cjs}` 才具备的
 * 嵌套事务保护逻辑内聚至 `@svadmin/drizzle`，确保未打补丁的 npm / pnpm 消费端
 * 在向 `PostgresJsSession` 传入仅含 `savepoint` 的事务客户端时同样不会误调 `begin`。
 */

const wrappedSessions = new WeakSet<object>();

function isObject(value: unknown): value is Record<PropertyKey, unknown> {
  return value !== null && (typeof value === 'object' || typeof value === 'function');
}

/**
 * 幂等包装具有 `transaction` 方法的 PostgreSQL 会话对象：
 * - 若当前 `client` 提供 `savepoint` 方法，则在传入非 `undefined` 的事务 `config` 时立即抛出 `TypeError`；
 * - 并通过只读代理将底层 `begin` 分发桥接至 `savepoint`（保持 `this === currentClient`，不篡改原对象）。
 */
export function ensureSavepointSafePostgresSession<TSession>(session: TSession): TSession {
  if (!isObject(session) || wrappedSessions.has(session)) {
    return session;
  }
  const originalTransaction = session['transaction'];
  if (typeof originalTransaction !== 'function') {
    return session;
  }

  Object.defineProperty(session, 'transaction', {
    configurable: true,
    writable: true,
    value: function savepointSafeTransaction(
      this: unknown,
      callback: unknown,
      config?: unknown,
    ): unknown {
      if (!isObject(this)) {
        return Reflect.apply(originalTransaction, this, [callback, config]);
      }
      const currentClient = this['client'];
      if (isObject(currentClient) && typeof currentClient['savepoint'] === 'function') {
        if (config !== undefined) {
          throw new TypeError('Nested transactions do not accept transaction configuration');
        }
        const savepointFn = currentClient['savepoint'];
        const bridgedClient = new Proxy(currentClient, {
          get(target, prop) {
            if (prop === 'begin') {
              const descriptor = Object.getOwnPropertyDescriptor(target, prop);
              if (descriptor && !descriptor.configurable && !descriptor.writable) {
                return descriptor.value;
              }
              return (run: unknown): unknown => Reflect.apply(savepointFn, target, [run]);
            }
            const value: unknown = Reflect.get(target, prop, target);
            if (typeof value !== 'function') return value;
            const descriptor = Object.getOwnPropertyDescriptor(target, prop);
            if (descriptor && !descriptor.configurable && !descriptor.writable) {
              return value;
            }
            return value.bind(target);
          },
        });
        const bridgedSession = new Proxy(this, {
          get(target, prop, receiver) {
            if (prop === 'client') return bridgedClient;
            return Reflect.get(target, prop, receiver);
          },
        });
        return Reflect.apply(originalTransaction, bridgedSession, [callback, undefined]);
      }
      return Reflect.apply(originalTransaction, this, [callback, config]);
    },
  });
  // 仅在 defineProperty 成功后标记已包装，避免冻结对象抛错后被永久误标。
  wrappedSessions.add(session);

  return session;
}

/**
 * 幂等包装 Drizzle 数据库连接及其挂载的 `.session` 对象，
 * 使外层与嵌套 PostgreSQL 事务均走 `savepoint` 安全分发。
 */
export function ensureSavepointSafePostgresConnection<TConnection>(connection: TConnection): TConnection {
  ensureSavepointSafePostgresSession(connection);
  if (isObject(connection) && isObject(connection['session'])) {
    ensureSavepointSafePostgresSession(connection['session']);
  }
  return connection;
}
