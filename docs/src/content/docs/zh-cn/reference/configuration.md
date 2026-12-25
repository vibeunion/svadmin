---
title: 配置参考
description: svadmin 完整配置参考
---

## AdminApp 属性

| 属性 | 类型 | 必填 | 默认值 |
|------|------|------|--------|
| `dataProvider` | `DataProvider \| Record<string, DataProvider>` | ✅ | — |
| `providerBundle` | `ProviderBundle` | — | — |
| `authProvider` | `AuthProvider` | — | — |
| `accessControlProvider` | `AccessControlProvider` | — | — |
| `auditLogProvider` | `AuditLogProvider` | — | — |
| `organizationProvider` | `OrganizationProvider` | — | — |
| `identityGovernanceProvider` | `IdentityGovernanceProvider` | — | — |
| `sessionProvider` | `SessionProvider` | — | — |
| `credentialProvider` | `CredentialProvider` | — | — |
| `liveProvider` | `LiveProvider` | — | — |
| `chatProvider` | `ChatProvider` | — | — |
| `agentProvider` | `AgentProvider` | — | — |
| `taskProvider` | `TaskProvider` | — | — |
| `tenantAdapter` | `TenantAdapter` | — | — |
| `resources` | `ResourceDefinition[]` | ✅ | — |
| `routerProvider` | `RouterProvider` | — | Hash 路由 |
| `title` | `string` | — | `'Admin'` |
| `defaultTheme` | `'light' \| 'dark' \| 'system'` | — | `'system'` |
| `themeConfig` | `ThemeConfig` | — | — |
| `initialPreferences` | `Partial<UiPreferences>` | — | — |
| `navigation` | `'side' \| 'top' \| 'mix' \| 'split'` | — | `'side'` |
| `keepAliveTabs` | `boolean` | — | `true` |
| `enableLockScreen` | `boolean` | — | `true` |
| `getInitialState` | `() => Promise<Record<string, unknown>> \| Record<string, unknown>` | — | — |
| `access` | `(initialState) => Record<string, boolean>` | — | — |
| `menuLoader` | `(context) => Promise<MenuEntry[]> \| MenuEntry[]` | — | — |
| `pageRoutes` | `Record<string, PageRouteEntry \| Snippet>` | — | — |
| `isolateRouteErrors` | `boolean` | — | `true` |
| `devtoolsEnabled` | `boolean` | — | `DEV` |

顶层未传 `dataProvider` 时，`providerBundle.dataProvider` 可满足必填数据源。为便于渐进迁移，顶层 Provider 属性会覆盖 `providerBundle` 内同名字段。企业 Provider 按组件树隔离；缺失时，对应的内置设置操作保持不可用，不会使用演示数据伪造持久化。

Provider 契约只定义 UI 与后端的边界。后端仍必须对每次调用强制执行授权和租户范围。敏感变更应在服务端原子地完成业务持久化与审计持久化；将 `writeAuditEntry()` 与远程业务调用分开执行，不会自动获得分布式事务能力。

企业 Provider 方法会收到当前 `AdminApp` 组件树的 `EnterpriseRequestContext`。`writeAuditEntry()` 会严格失败关闭，必须配置 `AuditLogProvider`；它不能替代在同一后端事务中同时提交敏感变更和审计记录。

## 审计校验契约

远程审计实现应通过 `withValidatedAuditProvider(transport)` 接入。
`AuditLogTransport.create` 和 `get` 返回 `Promise<unknown>`；包装器先校验
输入和返回记录，再暴露 `AuditLogProvider`。全局注册也会自动包装。
审计记录只允许追加，旧的 `update` 方法已移除。

`writeAuditEntry` 接受 `AuditDraft`，不允许调用方提供 `id` 或 `timestamp`。
它生成规范 UTC 时间戳、复制纯 JSON 数据、等待 Handler 完成，并用原始输入
核对持久化 Provider 的回执。服务端可以添加生成字段，但不能修改已提交的值。
非法或未确认的写入会抛出不含原始数据的 `AuditError`；
`writeMayHaveSucceeded` 表示不能假定已经回滚或盲目重试。
尽力投递的 `audit` 只记录脱敏后的失败信息，不提供持久化成功确认。

迁移变更：

- 登录、退出事件可省略 `resource`，不能使用空字符串占位。
- `tenantId`、`requestId`、`traceId`、`mutationId`、`outcome` 保留为明确的
  事件字段；`details` 不再被改名为 `data`。
- 缺失可选字段必须省略，不能显式传入 `undefined`。嵌套值必须是纯 JSON；
  日期对象、访问器、循环引用和非有限数字都会被拒绝。
- Supabase 审计 Handler 在 `audit_log.details` 中保存完整校验事件，同时保留
  `action`、`resource`、`record_id`、`user_id`、`created_at` 索引列。
  数字记录 ID `0` 保存为 `"0"`。读取旧 details-only 格式的代码必须迁移；
  适配器不会自动重写历史数据。
- 数据库拒绝不再视为投递成功。经过校验的拒绝返回 `WRITE_REJECTED`；
  非法回执、超时和传输异常返回 `WRITE_OUTCOME_UNKNOWN`。

这些检查只验证数据契约，不替代后端授权、保留策略、数据库只追加约束，
也不保证业务变更与审计写入的原子性。

## 资源定义

```typescript
interface ResourceDefinition {
  name: string;               // URL 段（例如 'posts'）
  label: string;              // 显示名称（例如 '博客文章'）
  icon?: string;              // 侧边栏图标
  primaryKey?: string;        // 默认：'id'
  fields: FieldDefinition[];
  defaultSort?: Sort;
  pageSize?: number;          // 默认：10
  canCreate?: boolean;        // 默认：true
  canEdit?: boolean;
  canDelete?: boolean;
  canShow?: boolean;
  meta?: Record<string, unknown> & {
    dataProviderName?: string;  // 用于多 Provider 场景
  };
}
```

## 字段定义

```typescript
interface FieldDefinition {
  key: string;
  label: string;
  type: 'text' | 'number' | 'boolean' | 'date' | 'select' | 'multiselect'
    | 'tags' | 'textarea' | 'richtext' | 'image' | 'images' | 'json'
    | 'relation' | 'color' | 'url' | 'email' | 'phone';
  required?: boolean;
  searchable?: boolean;
  sortable?: boolean;
  width?: string;
  showInList?: boolean;
  showInForm?: boolean;
  showInCreate?: boolean;
  showInEdit?: boolean;
  showInShow?: boolean;
  options?: { label: string; value: string | number }[];
  defaultValue?: unknown;
  resource?: string;       // 关联资源（关系字段）
  optionLabel?: string;
  optionValue?: string;
  validate?: (value: unknown) => string | null;
}
```

## 主题配置

使用 `themeConfig` 选择配色预设和布局风格。UI 默认布局是 `clean-flat`；
`default` 是显式退回。

```svelte
<AdminApp
  {dataProvider}
  {resources}
  defaultTheme="system"
  themeConfig={{
    colorPreset: 'default',
    layoutPreset: 'clean-flat',
  }}
/>
```

`ThemeConfig` 支持以下选项：

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `strategy` | `'standard' \| 'dark-first'` | `'standard'` | 控制暗色模式添加 `.dark`，还是亮色模式添加 `.light` |
| `colorPreset` | `ColorPreset \| string` | `'default'` | 内置或注册的配色预设；已持久化或显式选择的主题优先 |
| `layoutPreset` | `'default' \| 'clean-flat'` | `'clean-flat'` | 应用外壳的布局风格。`'default'` 表示显式退回 |
| `cssOverrides` | `Record<string, string>` | — | 注入 `<html>` 的 CSS 变量 |
| `disableColorScheme` | `boolean` | `false` | 跳过内置的 `color-scheme` 属性 |

内置 9 套配色预设，默认是内置配色：

| 主题 | ID | 预览色 |
|------|----|--------|
| 默认 | `default` | `#165DFF` |
| Neutral | `neutral` | `#71717a` |
| Indigo | `indigo` | `#4f46e5` |
| Blue | `blue` | `#3b82f6` |
| Green | `green` | `#22c55e` |
| Rose | `rose` | `#f43f5e` |
| Orange | `orange` | `#f97316` |
| Violet | `violet` | `#8b5cf6` |
| Stripe | `stripe` | `#635bff` |

内置强调色预设的 id 是 `default`。已持久化或配置中引用的旧 id（例如历史版本保存的值）在运行时会归一化到 `default`，因此陈旧配置会降级到内置配色，而不会让文档停留在未知的 `data-theme` 上并丢失全部 tokens。自定义预设改名时，请同步更新自身的 `themeConfig`。

可使用 `registerColorPreset()` 添加自定义预设，或使用
`setColorTheme()`/`getColorThemes()` 在运行时切换。

`registerColorTheme({ name, label, color })` 会从一个品牌色推导 10 级 OKLCH 色阶，
并注册明暗两套 token（primary、ring、sidebar、chart-1…5），前景色按对比度自动选择。
需要持久化或分享配色时使用 `exportColorThemes()` 与 `importColorThemes(document)`；
文档带版本号并严格校验：非颜色值、未知 CSS 变量、重名和不支持的版本都会在写入前被拒绝。

设计工具的 token 也能直接接入：`parseDtcgTheme(document)` 支持 DTCG
（`$value` / `$type`、嵌套分组、`{alias}` 引用），`presetFromDtcg({ name, color, document })`
会把文档合并到生成的色板上。`auditThemeContrast(preset)` 返回决定可读性的
WCAG AA/AAA 对比度；`bun run check:theme-contrast` 会在色板回退或快照漂移时失败。

`MenuItem.icon` 与资源定义中的图标名通过图标注册表解析。默认集合来自
`@lucide/svelte`，可用 `@svadmin/ui/icons` 的 `registerIcons()` 扩展或覆盖，
并用 `setIconMissHandler()` 观察未注册的名称，而不是静默渲染为空。雪碧图与
远程 SVG 通过 `registerIconSources()` 注册，并用 `<Icon name>` 渲染：

```svelte
<script>
  import { Icon, registerIconSources } from '@svadmin/ui';
  registerIconSources({ report: { type: 'sprite', url: '/icons/sprite.svg', symbolPrefix: 'ui-' } });
</script>

<Icon name="report" label="Report" />
```

Schema 表单可以直接声明排版：字段上的 `layout: { type: 'grid', columns: 2 }`，
或每个分组首个字段上的 `{ type: 'section', title }` / `{ type: 'steps', step, title }`。
`resolveSchemaFormLayout(schema)` 返回分组计划；排版不影响校验与提交数据。

## 应用级默认值

`ConfigProvider` 用来一次性设置应用默认值。子组件通过 `useComponentConfig()` 读取，后续变更会像 `locale` 和 `componentSize` 一样继续传递。

| 属性 | 作用 |
|------|------|
| `componentDefaults` | 类型受控的全局默认值，支持 `Button`、`Input`、`Table`（AutoTable）、`Form`（AutoForm）、`Empty`（EmptyState）和 `Pagination`（ListPagination）。组件显式属性优先；未知组件名不会作为无约束全局 prop 注入。Select、Badge、Tag 仍跟随 `componentSize` 和 `density`。 |
| `cssOverrides` | 作用域级 CSS 自定义变量覆盖（`Record<string, string>`），仅作用于当前 `ConfigProvider` 子树。 |
| `localeMessages` | 作用域级组件文案覆盖表，优先于 `@svadmin/core` 全局词条合并。 |
| `empty` | 空状态的默认标题、说明和插图。 |
| `pagination` | 默认页大小、每页条数选项、摘要、简洁模式和跳页。 |
| `getPopupContainer` | 弹出层和浮层的挂载元素或选择器。回调会收到 Dropdown、Popover、Dialog、Sheet、Tooltip 的触发器或锚点，因此 `node?.closest(...)` 能看到源码树。默认是 `document.body`。 |

## 自定义路由与直接访问

资源的列表、新建、编辑、详情和克隆路由已经经过 `ResourceAccessGuard`。`pageRoutes` 默认不会。路由省略 `access` 时，`AdminApp` 继承与当前路径最匹配的菜单项，并使用该项的 `meta.resource` 和 `meta.action`（省略 action 时为 `list`）。更具体的菜单项如果没有 `meta.resource`，则保持公开。`access: false` 让路由保持公开，即使父级菜单受保护。

```svelte
<AdminApp
  {dataProvider}
  {resources}
  {accessControlProvider}
  menu={[
    { name: 'reports', label: 'Reports', href: '/reports', meta: { resource: 'reports', action: 'list' } },
  ]}
  pageRoutes={[
    { path: '/reports', component: ReportsPage },
    { path: '/reports/:id', component: ReportPage, access: { resource: 'reports', action: 'show', idParam: 'id' } },
  ]}
/>
```

打开 `#/reports` 会检查 `reports:list`。打开 `#/reports/42` 会按 id `42` 检查 `reports:show`。这些检查只影响界面展示，后端仍须执行同一策略。

## 国际化 (I18n)

`@svadmin/core` 内置了基于 `useTranslation` 的轻量级多语言系统。在组件中建议保留返回对象，并在模板中通过属性访问，让 Svelte 在渲染时读取最新值：

```svelte
<script>
  import { useTranslation, addTranslations } from '@svadmin/core';

  const i18n = useTranslation();

  addTranslations('ja-JP', { 'common.test': 'テスト' });
</script>

<h1>{i18n.t('common.save')}</h1>
<p>当前语言: {i18n.locale}</p>
<button onclick={() => i18n.setLocale('ja-JP')}>切到日语</button>
```

## Zero-FOUC 主题无闪屏水合与 Tailwind CSS v4 样式入口

- **默认布局预设**：`DEFAULT_ADMIN_LAYOUT_PRESET` 默认为 `'clean-flat'`（`@svadmin/ui`）；仅在需要传统描边控件风格时显式传入 `themeConfig={{ layoutPreset: 'classic' }}`。
- **Zero-FOUC 无闪屏水合**：通过 `@svadmin/ui/zero-fouc-theme` 与 `@svadmin/ui/ui-preferences` 在首帧绘制前同步恢复持久化的品牌色预设、亮暗模式、密度档位与 RTL 方向。
- **7 大自包含 `./tailwind.css` 样式入口**：在 `src/app.css` 中主引入 `@svadmin/ui/tailwind.css`，并按需追加已挂载扩展包的 `@svadmin/{ui-enterprise,ai-elements,surface,editor,flow,dock}/tailwind.css`。
