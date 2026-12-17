---
title: 自动保存
description: 支持防抖、状态追踪与未保存离开拦截的表单自动保存机制
---

`useForm` 为编辑模式表单提供内置自动保存能力，支持可配置防抖延迟、提交前数据转换与响应式保存状态追踪。

## 基础配置

```typescript
const form = useForm({
  resource: 'posts',
  action: 'edit',
  id: 42,
  autoSave: {
    enabled: true,
    debounce: 1000, // 毫秒（默认：1000）
    onFinish: (values) => {
      // 可选：保存前转换或补充字段
      return { ...values, updatedAt: new Date().toISOString() };
    },
  },
});
```

## 配置项说明

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `false` | 在 `action === 'edit'` 时启用防抖自动保存 |
| `debounce` | `number` | `1000` | 触发更新请求前的防抖等待时间（毫秒） |
| `onFinish` | `(values) => values` | `undefined` | 可选的保存前字段转换函数 |

## 触发自动保存

在表单值变更时调用 `triggerAutoSave`，或将其接入自定义受控输入组件：

```svelte
<script lang="ts">
  const form = useForm({
    resource: 'posts',
    action: 'edit',
    id: 42,
    autoSave: { enabled: true, debounce: 800 },
  });
</script>

<input
  value={String(form.values.title ?? '')}
  oninput={(e) => {
    form.setFieldValue('title', e.currentTarget.value);
    form.triggerAutoSave();
  }}
/>
```

## 状态指示与失败提示

`form.autoSave` 暴露响应式状态（`'idle' | 'saving' | 'saved' | 'error'`），推荐直接在表单页眉或操作栏旁渲染内联状态提示，避免高频保存时反复弹出 Toast：

```svelte
{#if form.autoSave.status === 'saving'}
  <span role="status">正在保存草稿...</span>
{:else if form.autoSave.status === 'saved'}
  <span role="status">✓ 更改已自动保存</span>
{:else if form.autoSave.status === 'error'}
  <span role="alert">自动保存失败，下次编辑时将重试</span>
{/if}
```

## 行为与边界约束

- **仅限编辑模式**：自动保存仅在 **`edit`** 模式下生效（`create` 与 `clone` 模式自动跳过，避免生成半成品记录）。
- **防抖合并**：连续快速输入会合并为防抖窗口结束后的一次 `update` 请求。
- **状态自动归位**：`saved` 状态在 2 秒后自动重置为 `idle`，保持界面安静。
- **离开保护联动**：在存在待保存修改或处于 `saving` 状态时，`AutoForm` 与 `EditPage` 的路由离开守卫仍会生效直至保存完成。
- **本机崩溃恢复与离线队列**：`useForm({ autoSave })` 面向在线编辑态的服务端防抖提交；若需防刷新/防 `401` 跳转丢失的本机长表单草稿（含版本冲突检测）或断网幂等重放发件箱，请使用 [`@svadmin/core/browser-storage`](/zh-cn/guides/browser-storage/)。
