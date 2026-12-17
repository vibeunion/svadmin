# Auto Save

`useForm` supports automatic saving with debounce.

## Usage

```typescript
const form = useForm({
  resource: 'posts',
  action: 'edit',
  id: 42,
  autoSave: {
    enabled: true,
    debounce: 1000, // ms, default 1000
    onFinish: (values) => values,
  },
});

// form.autoSave.status: 'idle' | 'saving' | 'saved' | 'error'
// form.triggerAutoSave() — manually trigger
```

## How It Works

1. When `autoSave.enabled` is `true` in `edit` mode, call `form.triggerAutoSave()` on input changes.
2. After the debounce period, `useForm` dispatches the update mutation.
3. `form.autoSave.status` updates reactively: `idle` -> `saving` -> `saved` (or `error`).

## Local Drafts vs. Server Auto-Save

`useForm({ autoSave })` writes directly to the backend `DataProvider` for existing (`edit`) records. When you need local browser persistence before submission—such as crash/`401` form draft recovery with server revision conflict checks or idempotent offline command replay—use `@svadmin/core/browser-storage` (`createScopedDraftStore`, `createScopedOutboxStore`, and `useScopedOutbox`). See `docs/src/content/docs/guides/browser-storage.md` for full contracts.
