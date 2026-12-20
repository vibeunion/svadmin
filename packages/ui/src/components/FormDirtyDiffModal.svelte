<script lang="ts">
  import Modal from './Modal.svelte';
  import { Button } from './ui/button/index.js';
  import type { FormDirtyFieldChange } from './form-governance.js';

  export interface FormDirtyDiffModalProps {
    open?: boolean;
    id?: string | undefined;
    title?: string | undefined;
    changes: readonly FormDirtyFieldChange[];
    locale?: 'zh-CN' | 'en-US' | string | undefined;
    confirmLoading?: boolean | undefined;
    onConfirm?: (() => void | Promise<void>) | undefined;
    onCancel?: (() => void) | undefined;
    onRevertField?: ((field: string, beforeValue: unknown) => void) | undefined;
  }

  let {
    open = $bindable(false),
    id,
    title,
    changes,
    locale = 'zh-CN',
    confirmLoading = false,
    onConfirm,
    onCancel,
    onRevertField,
  }: FormDirtyDiffModalProps = $props();

  const isZh = $derived(String(locale).toLowerCase().startsWith('zh'));
  const resolvedTitle = $derived(
    title ?? (isZh ? `确认提交变更（共修改 ${changes.length} 项字段）` : `Review ${changes.length} Modified Field(s) Before Submit`),
  );
</script>

<Modal
  {id}
  bind:open
  title={resolvedTitle}
  {confirmLoading}
  okText={isZh ? '确认并提交' : 'Confirm & Submit'}
  cancelText={isZh ? '返回继续修改' : 'Keep Editing'}
  onOk={onConfirm}
  onCancel={onCancel}
>
  <div class="space-y-3" data-testid="form-dirty-diff-modal-body">
    {#if changes.length === 0}
      <p class="py-4 text-center text-sm text-muted-foreground" data-testid="form-dirty-diff-empty">
        {isZh ? '当前表单暂无任何已修改字段。' : 'No modified fields detected.'}
      </p>
    {:else}
      <div class="max-h-80 overflow-auto rounded-md border border-border">
        <table class="w-full text-left text-xs">
          <thead class="border-b border-border bg-muted/50 text-muted-foreground">
            <tr>
              <th class="px-3 py-2 font-medium">{isZh ? '字段' : 'Field'}</th>
              <th class="px-3 py-2 font-medium">{isZh ? '变更前 (旧值)' : 'Before'}</th>
              <th class="px-3 py-2 font-medium">{isZh ? '变更后 (新值)' : 'After'}</th>
              {#if onRevertField}
                <th class="px-3 py-2 text-right font-medium">{isZh ? '操作' : 'Action'}</th>
              {/if}
            </tr>
          </thead>
          <tbody class="divide-y divide-border">
            {#each changes as item (item.field)}
              <tr data-testid={`dirty-diff-row-${item.field}`}>
                <td class="px-3 py-2 font-medium text-foreground">
                  <span>{item.label}</span>
                  <span class="ml-1.5 rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                    {item.kind}
                  </span>
                </td>
                <td class="px-3 py-2 font-mono text-muted-foreground line-through">
                  {item.formattedBefore}
                </td>
                <td class="px-3 py-2 font-mono font-semibold text-primary">
                  {item.formattedAfter}
                </td>
                {#if onRevertField}
                  <td class="px-3 py-2 text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      data-testid={`dirty-diff-revert-${item.field}`}
                      onclick={() => onRevertField(item.field, item.before)}
                    >
                      {isZh ? '还原' : 'Revert'}
                    </Button>
                  </td>
                {/if}
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</Modal>
