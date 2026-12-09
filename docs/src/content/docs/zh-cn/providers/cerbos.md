---
title: Cerbos 权限策略提供器
description: 基于 Cerbos Policy Decision Point (PDP) 的细粒度属性权限控制适配器
---

`@svadmin/cerbos` 实现了 SVAdmin 的 `AccessControlProvider` 契约，将按钮级、字段级与路由级权限评估委托给云原生 Cerbos 策略决策点（PDP）。

## 安装依赖

```bash
bun add @svadmin/cerbos @cerbos/http
```

## 配合官方 Cerbos 客户端使用

```typescript
import { GRPC as Cerbos } from '@cerbos/grpc';
import { createCerbosAccessControl } from '@svadmin/cerbos';
import { setAccessControlProvider } from '@svadmin/core';

const cerbosClient = new Cerbos('localhost:3593', { tls: false });

const accessControlProvider = createCerbosAccessControl({
  client: cerbosClient,
  principal: () => ({
    id: 'user-42',
    roles: ['editor'],
    attr: {
      department: 'Marketing',
    },
  }),
});

setAccessControlProvider(accessControlProvider);
```

## 轻量 HTTP PDP 模式

如果希望直接请求 Cerbos HTTP REST 接口而无需引入额外 gRPC 客户端依赖：

```typescript
import { createCerbosAccessControl } from '@svadmin/cerbos';

const accessControlProvider = createCerbosAccessControl({
  apiUrl: 'http://localhost:3592',
  token: 'optional-bearer-token',
  principal: () => ({
    id: 'user-42',
    roles: ['admin'],
  }),
});
```

## 动态资源属性上下文

每次权限校验都支持动态透传记录 ID 与附加属性：

```typescript
const { can, reason } = await accessControlProvider.can({
  resource: 'expense_report',
  action: 'approve',
  params: { id: 'rep-109', amount: 12000 },
});
```
