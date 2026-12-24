<script lang="ts">
  import { untrack } from 'svelte';
  import { formatToolValue } from './tool/status.js';

  export interface ChatActionApprovalCardProps {
    readonly approvalId: string;
    readonly tool: string;
    readonly description: string;
    readonly input: Record<string, unknown>;
    /** 是否允许操作员在批准前内联编辑参数（默认 true）。 */
    readonly editable?: boolean;
    readonly pending?: boolean;
    readonly error?: string;
    /** 仅当操作员开启并保存内联改参时传入 `editedInput`，未改参时传入 `undefined` 以保持既有 `approveToolCall` 签名完全兼容。 */
    readonly onApprove?: (editedInput?: Record<string, unknown>) => void;
    readonly onReject?: () => void;
  }

  let {
    approvalId,
    tool,
    description,
    input,
    editable = true,
    pending = false,
    error,
    onApprove,
    onReject,
  }: ChatActionApprovalCardProps = $props();

  let editing = $state(false);
  let draftJson = $state(untrack(() => JSON.stringify(input ?? {}, null, 2)));
  let parseError = $state<string | null>(null);

  const scalarEntries = $derived.by(() => {
    try {
      const parsed = JSON.parse(draftJson) as unknown;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return [];
      return Object.entries(parsed as Record<string, unknown>).filter(
        ([, v]) => typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean',
      );
    } catch {
      return [];
    }
  });

  function updateScalarField(key: string, rawVal: string | boolean, originalKind: string): void {
    try {
      const current = JSON.parse(draftJson) as Record<string, unknown>;
      const next = { ...current };
      if (originalKind === 'boolean') {
        next[key] = Boolean(rawVal);
      } else if (originalKind === 'number') {
        const num = Number(rawVal);
        next[key] = Number.isFinite(num) ? num : 0;
      } else {
        next[key] = String(rawVal);
      }
      draftJson = JSON.stringify(next, null, 2);
      parseError = null;
    } catch {
      // JSON 处于手工编辑未闭合态时忽略快捷表单同步
    }
  }

  function handleApproveClick(): void {
    if (!editing) {
      onApprove?.(undefined);
      return;
    }
    try {
      const parsed = JSON.parse(draftJson) as unknown;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        parseError = 'Arguments payload must be a JSON object.';
        return;
      }
      parseError = null;
      onApprove?.(parsed as Record<string, unknown>);
    } catch (err) {
      parseError = err instanceof Error ? err.message : 'Invalid JSON arguments.';
    }
  }
</script>

<div
  class="rounded-lg border border-border bg-card text-card-foreground my-2 space-y-3 p-3"
  role="group"
  aria-label={description}
  data-testid="chat-action-approval-card"
  data-approval-id={approvalId}
>
  <div>
    <div class="flex items-center justify-between gap-2">
      <p class="text-sm font-medium">Approval required</p>
      {#if editable}
        <button
          type="button"
          class="inline-flex min-h-9 cursor-pointer items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 border-border bg-transparent text-foreground hover:bg-muted min-h-6 px-2 text-[11px]"
          data-testid="approval-toggle-edit"
          disabled={pending}
          onclick={() => {
            if (!editing) {
              draftJson = JSON.stringify(input ?? {}, null, 2);
              parseError = null;
            }
            editing = !editing;
          }}
        >
          {editing ? 'Cancel edit' : 'Edit args'}
        </button>
      {/if}
    </div>
    <p class="text-muted-foreground mt-1 text-xs">{description}</p>
    <p class="mt-2 text-xs font-medium">Tool: {tool}</p>

    {#if editing}
      <div class="mt-2 space-y-2" data-testid="approval-edit-panel">
        {#if scalarEntries.length > 0}
          <div class="grid gap-1.5">
            {#each scalarEntries as [fieldKey, fieldVal] (fieldKey)}
              {@const valType = typeof fieldVal}
              <label class="flex items-center justify-between gap-2 text-xs">
                <span class="font-mono text-[11px] text-muted-foreground">{fieldKey}</span>
                {#if valType === 'boolean'}
                  <input
                    type="checkbox"
                    data-approval-field={fieldKey}
                    checked={Boolean(fieldVal)}
                    disabled={pending}
                    onchange={(e) => updateScalarField(fieldKey, (e.currentTarget as HTMLInputElement).checked, 'boolean')}
                  />
                {:else}
                  <input
                    type={valType === 'number' ? 'number' : 'text'}
                    data-approval-field={fieldKey}
                    class="h-7 flex-1 rounded border border-border bg-background px-2 text-xs"
                    value={String(fieldVal)}
                    disabled={pending}
                    oninput={(e) => updateScalarField(fieldKey, (e.currentTarget as HTMLInputElement).value, valType)}
                  />
                {/if}
              </label>
            {/each}
          </div>
        {/if}
        <textarea
          class="min-h-24 w-full rounded border border-border bg-muted p-2 font-mono text-xs"
          aria-label={`Edit JSON arguments for ${tool}`}
          data-testid="approval-json-editor"
          value={draftJson}
          disabled={pending}
          oninput={(e) => {
            draftJson = (e.currentTarget as HTMLTextAreaElement).value;
            parseError = null;
          }}
        ></textarea>
        {#if parseError}
          <p class="text-xs text-destructive" role="alert" data-testid="approval-json-error">{parseError}</p>
        {/if}
      </div>
    {:else}
      <pre
        class="mt-2 max-h-48 overflow-auto rounded bg-muted p-2 text-xs"
        aria-label={`Arguments for ${tool}`}
      >{formatToolValue(input)}</pre>
    {/if}
  </div>

  <div class="flex flex-wrap gap-2">
    <button
      type="button"
      class="inline-flex min-h-9 cursor-pointer items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 border-transparent bg-primary text-primary-foreground hover:opacity-90 min-h-8 px-3 text-xs"
      aria-label={`Approve: ${description}`}
      disabled={pending}
      onclick={handleApproveClick}
    >
      {pending ? 'Submitting…' : editing ? 'Save & Approve' : 'Approve'}
    </button>
    <button
      type="button"
      class="inline-flex min-h-9 cursor-pointer items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 border-transparent bg-destructive text-primary-foreground hover:opacity-90 min-h-8 px-3 text-xs"
      aria-label={`Reject: ${description}`}
      disabled={pending}
      onclick={() => onReject?.()}
    >
      Reject
    </button>
  </div>

  {#if error}
    <p class="text-xs text-destructive" role="alert">{error}</p>
  {/if}
</div>
