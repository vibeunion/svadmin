---
title: Ably 实时通信提供器
description: 基于 Ably Realtime 频道实现分布式客户端的数据实时订阅与 TanStack Query 缓存自动失效
---

`@svadmin/ably` 实现了 SVAdmin 的 `LiveProvider` 契约：当服务端实体通过 Ably 频道广播变更事件时，前端订阅的列表与详情 Query 会自动失效并增量刷新。

## 安装依赖

```bash
bun add @svadmin/ably ably
```

## 基础用法

```typescript
import * as Ably from 'ably';
import { createAblyLiveProvider } from '@svadmin/ably';
import { setLiveProvider } from '@svadmin/core';

const client = new Ably.Realtime({
  key: 'YOUR_ABLY_API_KEY',
});

const liveProvider = createAblyLiveProvider(client, {
  channelPrefix: 'enterprise-app',
});

setLiveProvider(liveProvider);
```

## 频道名称解析

默认频道格式为 `${channelPrefix}:${resource}`。在多租户场景下，可通过自定义 `channelName` 按租户或工作区隔离频道：

```typescript
const liveProvider = createAblyLiveProvider(client, {
  channelName: (resource, liveParams) =>
    `tenant-${liveParams?.tenantId ?? 'global'}:${resource}`,
});
```

## 事件映射与服务端广播

传入的 Ably 消息会自动归一化为标准 `LiveEvent['type']`：
- `create`、`created`、`insert` -> `INSERT`
- `update`、`updated`、`patch` -> `UPDATE`
- `delete`、`deleted`、`remove` -> `DELETE`

也可以通过 `liveProvider.publish` 向指定 Ably 频道发布实时协作事件：

```typescript
liveProvider.publish?.({
  type: 'UPDATE',
  resource: 'orders',
  payload: { id: 42, status: 'shipped' },
});
```
