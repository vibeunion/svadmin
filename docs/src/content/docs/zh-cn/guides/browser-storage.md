---
title: 受控浏览器 IndexedDB 原语
description: "@svadmin/core 中按租户与身份物理隔离的表单草稿、幂等离线发件箱重放与认证联动擦除契约"
---

`@svadmin/core` 明确拒绝“全局透明 IndexedDB 查询缓存”。把任意 `DataProvider` 查询响应无差别落盘到浏览器本地，会带来 RBAC/ReBAC 权限撤回后的越权残留、共享终端跨租户串号、磁盘无限膨胀，以及 Safari / WebView 下 IndexedDB 连接挂死拖垮主线程等系统性隐患。

相对地，`@svadmin/core`（以及纯 TypeScript 无 Rune 依赖的子路径 `@svadmin/core/browser-storage`）提供**显式声明、契约校验驱动的受控浏览器持久化原语**，专注解决两类高价值前端可靠性场景：

1. **受控长表单草稿（`defineDraftContract` + `createScopedDraftStore`）** — 面向页面崩溃、意外刷新与 `401` 会话过期重登恢复，内置 4 态服务端版本冲突检测、`0-tick` 同步 `sessionStorage` 紧急预写日志（WAL，`<= 64 KB`）以及可选的 WebCrypto AES-GCM 载荷加密（`DraftPayloadCipher`）。
2. **幂等离线命令发件箱（`defineOutboxContract` + `createScopedOutboxStore` + `useScopedOutbox`）** — 面向弱网/断网变更队列，与 `defineCommand`（自动透传 `Idempotency-Key`）及 `@svadmin/ui` 的 `<OfflineSyncBanner>` 无缝衔接。

## 核心安全与工程不变量

`@svadmin/core/browser-storage` 创建的每一个存储实例均强制执行五项运行时防线：

| 防线维度 | 运行时机制 |
| --- | --- |
| **物理级作用域分库** | 每组 `(tenantId, actorId)` 经 FNV-1a 64 位哈希映射至独立 IndexedDB 数据库（`svadmin_idb_v1_<tenantHash>_<actorHash>`，内置 `drafts` 与 `outbox` 表）。缺失或非法的 `actorId` 在触盘前直接拒绝并返回 `invalid-identity`。 |
| **2000ms 超时熔断与僵尸句柄回收** | `indexedDB.open()` 内置 `2000ms` 超时熔断（`deleteDatabase` 为 `1500ms`）与 `onblocked` 快速失败。若底层请求在超时后迟到触发 `onsuccess`，连接句柄会被立即自动 `db.close()`，绝不阻塞后续升级或登出删库。 |
| **FIFO 串行事务与防复活代际栅栏** | 同一作用域库内的读写通过 FIFO 串行队列提交；调用 `remove()` 会在第 `0` 个微任务周期同步递增该键的 `generation` 代际号，任何早先入队或正在加密的旧 `write()` 在事务落地前都会返回 `{ ok: false, code: 'superseded' }` 并放弃写入，杜绝“提交清理后旧草稿死灰复燃”。 |
| **闭合 TypeBox 契约校验与 TTL** | 契约 Schema 经 `closeContractSchema` 递归闭合（强制 `additionalProperties: false`），读写双端均执行 `checkExact` 校验。损坏、被篡改、前端发版后字段漂移或超过 TTL 的记录会被自动驱逐并返回 `missing`。 |
| **三触发态认证联动擦除** | 内置[认证 Hook](/zh-cn/hooks/auth/) 自动接入生命周期：主动退出物理擦除作用域库；`401` 会话过期默认保留 `preserve-until-ttl` 草稿供重登恢复，同时立即擦除 `wipe-immediately` 敏感库；身份核验发现共享终端切换账号时立即物理擦除前一账号遗留库。 |

## 受控长表单草稿

### 1. 声明闭合草稿契约

使用 `defineDraftContract(name, options)` 绑定 TypeBox 对象 Schema。契约会自动递归闭合嵌套对象（`additionalProperties: false`），并支持配置 `ttlMs`（默认 7 天）、`openTimeoutMs`（默认 `2000ms`）、`onSessionExpiry`（`'preserve-until-ttl'` 或 `'wipe-immediately'`）以及可选加密器 `cipher`。

```typescript
import { Type } from 'typebox';
import {
  defineDraftContract,
  createScopedDraftStore,
  type DraftPayloadCipher,
  type ScopedStorageIdentity,
} from '@svadmin/core/browser-storage';

export const WorkReportDraftSchema = Type.Object({
  summary: Type.String({ minLength: 1 }),
  rootCause: Type.String(),
  conclusion: Type.String(),
  attachmentIds: Type.Array(Type.String()),
});

export const workReportDraftContract = defineDraftContract('lab.workReportDraft', {
  schema: WorkReportDraftSchema,
  ttlMs: 7 * 24 * 60 * 60 * 1000,
  onSessionExpiry: 'preserve-until-ttl',
});

export const workReportDrafts = createScopedDraftStore(workReportDraftContract);
```

若草稿包含涉密或高敏业务文本，可通过 `options.cipher` 传入基于 WebCrypto AES-GCM 的 `DraftPayloadCipher` 实现。启用 `cipher` 后会自动关闭明文 `sessionStorage` WAL 镜像，确保未加密载荷绝不落入 Web Storage。

### 2. 四态版本冲突检测读取

构造四元组 `ScopedStorageIdentity`（`{ tenantId?, actorId, scope, entityId }`），并在调用 `read(identity, serverRevision)` 时传入当前服务端记录版本指纹（如 `revision` 版本号、ETag 或 `updatedAt`），确保存储层绝不静默覆盖他人已推进的新版本数据：

```typescript
const draftIdentity: ScopedStorageIdentity = {
  tenantId: currentTenantId(),
  actorId: currentUserId(),
  scope: 'work-reports',
  entityId: String(report.id),
};

const result = await workReportDrafts.read(draftIdentity, String(report.revision));

switch (result.status) {
  case 'restored':
    // 版本完全匹配：安全回填表单并标记为未保存修改态
    hydrateForm(result.value);
    break;
  case 'conflict':
    // 服务端版本已从 result.draftRevision 推进到 result.serverRevision：
    // 弹出冲突提示条，由用户决定比对覆盖新基线或丢弃旧草稿
    promptConflictBanner({
      draft: result.value,
      draftRevision: result.draftRevision,
      serverRevision: result.serverRevision,
      savedAt: result.savedAt,
    });
    break;
  case 'missing':
    // 无本地草稿（或已过期/Schema 漂移的旧记录已被自动清理）
    break;
  case 'unavailable':
    // SSR 环境、隐私模式禁用存储、身份缺失或 2000ms IndexedDB 超时熔断，
    // 页面不抛异常，平滑退化为纯内存表单编辑
    break;
}
```

### 3. 写入与防复活清理

```typescript
// 在输入防抖或发起变更请求前写入草稿快照
await workReportDrafts.write(draftIdentity, String(report.revision), formSnapshot);

// 服务端确认提交成功或用户主动放弃草稿后清理；同步作废早先排队的旧 write()
await workReportDrafts.remove(draftIdentity);
```

在未配置 `cipher` 的明文模式下，`write()` 会在第 `0` 个微任务周期同步将 `<= 64 KB` 的信封镜像写入受作用域隔离的 `sessionStorage` WAL 槽位（`svadmin:draft-wal:v1:...`）。即使请求瞬间遇到 `401` 整页跳转或用户立刻刷新页面导致 IndexedDB 异步事务尚未 `oncomplete`，下次 `read()` 也会自动从 WAL 抢救最新快照落盘并移除临时槽位。

## 幂等离线命令发件箱与 `OfflineSyncBanner`

对于断网或弱网下不能丢失、且重放时绝不能产生重复副作用的关键业务写操作，可将 `defineCommand`、`defineOutboxContract`、`useScopedOutbox` 与 `@svadmin/ui` 的 `<OfflineSyncBanner>` 组合使用。

### 1. 定义命令契约与发件箱契约

`defineCommand` 原生支持 `CommandExecutionOptions.idempotencyKey`，执行时自动向 `DataProvider.custom` 注入 `headers: { 'Idempotency-Key': key }` 与 `meta: { idempotencyKey: key }`。配合声明式 `diagnostics.safe` 错误码映射，可在确定性业务拒绝时向 `<OfflineSyncBanner>` 输出安全、脱敏的业务诊断文案。

```typescript
import { Type } from 'typebox';
import { defineCommand } from '@svadmin/core';
import { defineOutboxContract } from '@svadmin/core/browser-storage';

const SubmitInspectionInput = Type.Object({
  orderId: Type.String({ minLength: 1 }),
  verdict: Type.Union([Type.Literal('pass'), Type.Literal('fail')]),
  note: Type.String(),
});

const SubmitInspectionOutput = Type.Object({
  acceptedAt: Type.String(),
});

export const submitInspectionCommand = defineCommand('SubmitInspection', {
  url: '/api/inspections/submit',
  method: 'post',
  input: SubmitInspectionInput,
  output: SubmitInspectionOutput,
  diagnostics: {
    safe: {
      INSPECTION_LOCKED: '该检验单已由质检负责人锁定，无法重复提交。',
      INSTRUMENT_CALIBRATION_EXPIRED: '所选检测设备已超期未检定，请更换设备。',
    },
  },
});

export const inspectionOutboxContract = defineOutboxContract('lab.inspectionOutbox', {
  commands: {
    submitInspection: submitInspectionCommand,
  },
  maxEntries: 100,
});
```

### 2. 使用 `useScopedOutbox` 对接 `<OfflineSyncBanner>`

在组件初始化阶段调用 `useScopedOutbox(contract, getIdentity, options?)`。它会自动监听浏览器 `online` / `offline` 事件：调用 `executeOrEnqueue` 时先完成崩溃安全的本地持久化再尝试即时单条执行；遇到断网、`5xx` / `408` / `429` 传输异常或 `401` 会话过期时暂停顺序队列保留待重放状态；遇到确定性 `4xx` 业务拒绝（如 `400`、`403`、`409`、`422`）时将条目标记为不可自动重试的 `failed` 状态并展示安全诊断文案。

```svelte
<script lang="ts">
  import { useGetIdentity, useInvalidate, useScopedOutbox } from '@svadmin/core';
  import { OfflineSyncBanner } from '@svadmin/ui';
  import { inspectionOutboxContract } from './inspectionOutbox';

  const identity = useGetIdentity();
  const invalidate = useInvalidate();

  const outbox = useScopedOutbox(
    inspectionOutboxContract,
    () => {
      const actorId = identity.data?.id;
      if (actorId === undefined) return null;
      return {
        actorId: String(actorId),
        scope: 'inspections',
        entityId: 'queue',
      };
    },
    {
      onSynced: async () => {
        await invalidate({ resource: 'inspections', invalidates: ['list', 'detail'] });
      },
    },
  );

  async function submitInspection(
    orderId: string,
    revision: number,
    verdict: 'pass' | 'fail',
    note: string,
  ) {
    await outbox.executeOrEnqueue({
      command: 'submitInspection',
      idempotencyKey: `inspection:${orderId}:r${revision}`,
      payload: { orderId, verdict, note },
      resource: 'inspections',
      action: 'submit',
    });
  }
</script>

<OfflineSyncBanner
  isOnline={outbox.isOnline}
  isSyncing={outbox.isSyncing}
  pendingMutations={outbox.pendingMutations}
  onsync={outbox.syncAll}
  onretry={outbox.retryOne}
/>
```

对相同 `idempotencyKey` 重复入队会自动就地合并最新输入载荷，并在重放时始终携带同一个 `Idempotency-Key` 请求头，方便后端精确幂等去重。

## 认证联动的三触发态擦除契约

使用 `@svadmin/core` 内置的 `useLogout`、`useOnError` 与 `useGetIdentity` 时，浏览器存储生命周期会自动联动：

1. **显式主动登出（`notifyExplicitLogout(tenantId?, actorId?)`）**：`useLogout()` 确认成功后触发。先通过 `BroadcastChannel`（`svadmin:idb-lifecycle`）通知同源兄弟标签页立即释放打开的 `IDBDatabase` 连接，再物理删除对应用户的 `svadmin_idb_v1_*` 数据库并清扫紧急 WAL 槽位（`svadmin:draft-wal:v1:*` 与 `svadmin:outbox-wal:v1:*`）。
2. **被动会话过期（`notifySessionExpired(tenantId?)`）**：`useOnError()` 捕获 `401` 触发登出流转时执行。立即物理擦除声明为 `onSessionExpiry: 'wipe-immediately'` 或已过期的数据库，同时保留 `'preserve-until-ttl'` 草稿与发件箱队列，确保用户重新登录同一账号后能无缝找回中断前的工作。
3. **身份切换核验（`notifyIdentityVerified(tenantId, actorId)`）**：`useGetIdentity()` 校验通过已认证身份时触发。自动清扫不属于当前 `actorId` 或已超过 TTL 的本地数据库，彻底杜绝实验室或运营共享工位上的跨账号残留。

未经过 `@svadmin/core` 认证 Hook 的自定义认证流程，可直接从 `@svadmin/core/browser-storage` 导入并调用 `notifyExplicitLogout`、`notifySessionExpired` 与 `notifyIdentityVerified`。

## 持久化方案选型边界

- 跨标签页同步轻量 UI 偏好（主题、面板折叠态）：使用 [`useLocalStorage`](/zh-cn/hooks/browser/)。
- 在线编辑已有记录时按防抖直接向服务端自动提交更新：使用 [`useForm({ autoSave })`](/zh-cn/components/autosave/)。
- 防崩溃 / 防 `401` 丢失的受控长表单草稿（含版本冲突检测）或断网幂等命令重放队列：使用 `@svadmin/core/browser-storage`（`createScopedDraftStore` 与 `useScopedOutbox` + [`OfflineSyncBanner`](/zh-cn/components/enterprise/)）。
