---
title: Refine 适配器
description: 在 svadmin 中使用任意 @refinedev/* 数据源
---

`@svadmin/refine-adapter` 提供了一个通用桥接层，可以将官方 [Refine](https://refine.dev/) 的数据、认证、权限、通知、实时、路由和 i18n Provider 适配为 svadmin 契约。

## 为什么需要它？

Refine 拥有成熟的生态系统，提供了 10+ 个生产级数据源适配器，涵盖 Supabase、Hasura、Strapi、Appwrite、GraphQL、REST 等后端。svadmin 无需从头实现这些集成，可以通过该适配器直接复用。

## 安装

```bash
bun add @svadmin/refine-adapter @svadmin/core
# 加上你想要的 Refine 数据源：
bun add @refinedev/supabase
```

如果你的项目运行在 Vite 上，并且同时用了 `@svadmin/ui` 或 `@svadmin/supabase`，请把 svadmin 相关包加入 `optimizeDeps.exclude`，避免开发环境预打包后出现导出缺失之类的问题：

```ts
optimizeDeps: {
  exclude: ['@svadmin/core', '@svadmin/ui', '@svadmin/supabase'],
}
```

## 使用

```typescript
import { createRefineAdapter } from '@svadmin/refine-adapter';
import { dataProvider as createRefineSupabase } from '@refinedev/supabase';
import { createClient } from '@supabase/supabase-js';

const supabaseClient = createClient(SUPABASE_URL, SUPABASE_KEY);
const refineProvider = createRefineSupabase(supabaseClient);

// 将 Refine 数据源包装为 svadmin 格式
const dataProvider = createRefineAdapter(refineProvider);
```

然后将 `dataProvider` 传给 `<AdminApp>` 或 `setDataProvider()`：

```svelte
<AdminApp {dataProvider} {resources} title="管理后台" />
```

## 其他 Refine Provider

```typescript
import {
  createRefineAuthAdapter,
  createRefineAccessControlAdapter,
  createRefineNotificationAdapter,
  createRefineLiveAdapter,
  createRefineRouterAdapter,
  createRefineI18nAdapter,
} from '@svadmin/refine-adapter';

const authProvider = createRefineAuthAdapter(refineAuthProvider);
const accessControlProvider = createRefineAccessControlAdapter(refineAccessControlProvider);
const notificationProvider = createRefineNotificationAdapter(refineNotificationProvider);
const liveProvider = createRefineLiveAdapter(refineLiveProvider);
const routerProvider = createRefineRouterAdapter(refineRouterProvider);
const i18nProvider = createRefineI18nAdapter(refineI18nProvider);
```

## UI 仍然交给 UI 层

与 Refine 的架构一致，这个桥接包不会把 UI 组件搬进 core。Table、Upload、
DatePicker、Modal/Drawer 组合和表单校验仍由 svadmin UI 层或宿主应用负责。
Refine 自己的 UI 包也遵循同一原则：core 只拥有 hooks 和 Provider 契约，组件由
Ant Design、MUI、Mantine、Chakra 或 TanStack Table 提供。

## 工作原理

Refine 的 `DataProvider` 接口与 svadmin 的 `DataProvider` 高度一致。适配器的工作方式：

1. 绑定 5 个必需方法（`getList`、`getOne`、`create`、`update`、`deleteOne`、`getApiUrl`）。
2. 仅在底层 Refine 数据源实现了可选方法时，才附加它们（`getMany`、`createMany`、`updateMany`、`deleteMany`、`custom`）。

桥接层将排序、过滤、分页及可用的批量操作转发给所选 Provider。可执行的运算符和逻辑组取决于该 Provider 与后端版本；完成桥接不代表它支持全部 Core 运算符。

筛选能力矩阵维护 SVAdmin 自己负责翻译协议的数据源，以及有实际接入需求的 Provider。其他外部 Provider 在接入需要、执行语义验证完成后再补充，覆盖整个 Refine 生态不作为 parity 要求。

## 内置使用

如果你已经在使用 `@svadmin/*` 提供器包，则无需直接使用此包。以下包内部使用了 `@svadmin/refine-adapter`：

| svadmin 包 | 桥接目标 | Refine 包 |
|------------|---------|-----------|
| `@svadmin/supabase` | Supabase 数据/认证/实时 | `@refinedev/supabase` |
| `@svadmin/appwrite` | Appwrite 数据/认证/实时 | `@refinedev/appwrite` |
| `@svadmin/refine-adapter/strapi` | Strapi CMS | `@refinedev/strapi-v4` |
| `@svadmin/refine-adapter/hasura` | Hasura GraphQL | `@refinedev/hasura` |
| `@svadmin/refine-adapter/graphql` | 通用 GraphQL | `@refinedev/graphql` |
| `@svadmin/refine-adapter/airtable` | Airtable | `@refinedev/airtable` |
| `@svadmin/refine-adapter/medusa` | Medusa Commerce | `@refinedev/medusa` |
| `@svadmin/refine-adapter/nestjs-query` | NestJS GraphQL | `@refinedev/nestjs-query` |
| `@svadmin/refine-adapter/nestjsx-crud` | NestJS CRUD | `@refinedev/nestjsx-crud` |
| `@svadmin/simple-rest` | REST API | `@refinedev/simple-rest` |

## 直接使用

当你想使用 svadmin 尚未提供专用包的 Refine 数据源时，可以直接使用 `createRefineAdapter`：

```typescript
import { createRefineAdapter } from '@svadmin/refine-adapter';
import { dataProvider as createRefineDirectus } from '@tspvivek/refine-directus';

const directusProvider = createRefineDirectus('https://my-directus.example.com');
const dataProvider = createRefineAdapter(directusProvider);
```

## Parse Provider 迁移

`@svadmin/parse` 专用包已退役，`createParseDataProvider` 工厂与
`ParseDataProviderArgs` 类型不再提供兼容别名。移除该封装依赖，在宿主应用中按照
所安装 SDK 版本的文档和类型初始化 Parse Provider，再交给通用适配器：

```typescript
import { createRefineAdapter } from '@svadmin/refine-adapter';

// parseProvider 是宿主按所用 SDK 版本初始化后的 Provider 实例。
const dataProvider = createRefineAdapter(parseProvider);
```

上游依赖由宿主应用直接声明，SVAdmin 不再猜测其导出名称或初始化参数。使用
`defineResource` 定义 TypeBox 资源契约并调用常规严格 Hook：桥接层校验响应结构，
资源契约校验记录字段。Parse 后端行为仍需在该宿主的实际接入中验证。

## 未使用此适配器的提供器

某些 svadmin 提供器直接连接后端，不经过 Refine，因为它们使用非 Refine 后端或提供了更深层的集成：

| 包 | 原因 |
|----|------|
| `@svadmin/drizzle` | 通过 Drizzle ORM 直连数据库（无 HTTP API） |
| `@svadmin/elysia` | 通过 Eden Treaty 实现类型安全，从 Elysia 路由推断 `ResourceTypeMap` |
| `@svadmin/pocketbase` | 直接使用 PocketBase SDK，集成认证和实时订阅 |
| `@svadmin/refine-adapter/firebase` | 直接使用 Firebase SDK，支持 Firestore 序列化 |
