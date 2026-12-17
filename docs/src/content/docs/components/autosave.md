---
title: Auto Save
description: Automatic form saving with debounce, status tracking, and unsaved-change protection
---

`useForm` supports automatic saving for edit forms with configurable debounce, transformation hooks, and reactive status tracking.

## Setup

```typescript
const form = useForm({
  resource: 'posts',
  action: 'edit',
  id: 42,
  autoSave: {
    enabled: true,
    debounce: 1000, // ms (default: 1000)
    onFinish: (values) => {
      // Optional: transform or enrich values before save
      return { ...values, updatedAt: new Date().toISOString() };
    },
  },
});
```

## Configuration Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `false` | Enables debounced auto-save when `action === 'edit'` |
| `debounce` | `number` | `1000` | Delay in milliseconds before dispatching the update mutation |
| `onFinish` | `(values) => values` | `undefined` | Optional value transformer run immediately before saving |

## Triggering Auto Save

Call `triggerAutoSave` whenever form values change, or wire it from `AutoForm` / custom input handlers:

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

## Status Indicator & Error Recovery

`form.autoSave` exposes reactive status (`'idle' | 'saving' | 'saved' | 'error'`) and the latest error so you can render an unobtrusive inline status badge without firing repetitive toast alerts:

```svelte
{#if form.autoSave.status === 'saving'}
  <span role="status">Saving draft...</span>
{:else if form.autoSave.status === 'saved'}
  <span role="status">✓ All changes saved</span>
{:else if form.autoSave.status === 'error'}
  <span role="alert">Auto-save failed — retry on next edit</span>
{/if}
```

## Behavior & Guardrails

- **Edit-only**: Auto-save only executes in **`edit`** mode (automatically skipped in `create` or `clone` mode to prevent creating incomplete records).
- **Debounced batching**: Rapid keystrokes collapse into a single `update` request after the debounce window settles.
- **Auto-reset**: Status returns from `'saved'` to `'idle'` after 2 seconds so the indicator stays calm.
- **Unsaved changes guard**: While a debounced save is pending (`saving` or dirty), `AutoForm` and `EditPage` navigation guards keep preventing accidental route loss until the save completes.
- **Local crash & offline recovery**: `useForm({ autoSave })` dispatches online updates to your backend `DataProvider`. For local IndexedDB crash/`401` draft recovery with server revision conflict checks—or offline mutation queueing with `<OfflineSyncBanner>`—use [`@svadmin/core/browser-storage`](/guides/browser-storage/).
