<script lang="ts">
  import { onMount, type Component } from 'svelte';
  import { Loader2 } from '@lucide/svelte';
  import type { AutoFormProps } from './AutoForm.svelte';
  import type { ConfirmDirtyDiffProp } from './form-governance.js';
  import { Button } from './ui/button/index.js';

  interface Props {
    resourceName: string;
    action?: 'create' | 'edit';
    recordId?: string | number | undefined;
    schemaColumns?: 1 | 2 | 3 | 4;
    confirmDirtyDiff?: ConfirmDirtyDiffProp | undefined;
    showSaveAndContinue?: boolean;
    saveAndContinueText: string;
    cancelText: string;
    submitText: string;
    disabled?: boolean;
    onCancel: () => void;
    onCloseSuccess: () => void;
    onReset?: (() => void) | undefined;
    onFormSuccess?: (() => void) | undefined;
  }

  let {
    resourceName,
    action = 'create',
    recordId,
    schemaColumns = 1,
    confirmDirtyDiff,
    showSaveAndContinue = false,
    saveAndContinueText,
    cancelText,
    submitText,
    disabled = false,
    onCancel,
    onCloseSuccess,
    onReset,
    onFormSuccess,
  }: Props = $props();

  let AutoFormComponent = $state<Component<AutoFormProps> | null>(null);
  let formGeneration = $state(0);
  let continueAfterSuccess = false;

  onMount(async () => {
    const mod = await import('./AutoForm.svelte');
    AutoFormComponent = mod.default;
  });

  function handleAutoFormSuccess() {
    onFormSuccess?.();
    if (continueAfterSuccess) {
      continueAfterSuccess = false;
      formGeneration += 1;
      onReset?.();
      return;
    }
    onCloseSuccess();
  }
</script>

{#if !AutoFormComponent}
  <div class="flex items-center justify-center py-8 text-xs text-muted-foreground gap-2" role="status">
    <Loader2 class="h-4 w-4 animate-spin" />
  </div>
{:else}
  {#key formGeneration}
    <AutoFormComponent
      {resourceName}
      mode={action}
      {...(recordId !== undefined ? { id: recordId } : {})}
      {...(confirmDirtyDiff !== undefined ? { confirmDirtyDiff } : {})}
      columns={schemaColumns}
      showHeader={false}
      redirect={false}
      onSuccess={handleAutoFormSuccess}
    >
      {#snippet formActions({ isLoading, isDisabled, onSubmit })}
        <div class="flex w-full items-center justify-end gap-2 pt-3 border-t border-border/50">
          <Button type="button" variant="outline" size="sm" disabled={isLoading} onclick={onCancel}>
            {cancelText}
          </Button>
          {#if showSaveAndContinue}
            <Button
              type="button"
              variant="secondary"
              size="sm"
              data-svadmin-save-and-continue="true"
              disabled={isLoading || isDisabled || disabled}
              onclick={() => {
                continueAfterSuccess = true;
                onSubmit();
              }}
            >
              {saveAndContinueText}
            </Button>
          {/if}
          <Button
            type="button"
            size="sm"
            data-svadmin-schema-submit="true"
            disabled={isLoading || isDisabled || disabled}
            class="gap-1.5 min-w-20"
            onclick={() => {
              continueAfterSuccess = false;
              onSubmit();
            }}
          >
            {#if isLoading}
              <Loader2 class="h-4 w-4 animate-spin" />
            {/if}
            {submitText}
          </Button>
        </div>
      {/snippet}
    </AutoFormComponent>
  {/key}
{/if}
