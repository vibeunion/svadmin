<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';
  import { useTranslation } from '@svadmin/core/i18n';
  import ConfirmDialog from './ConfirmDialog.svelte';
  import { Input } from './ui/input/index.js';
  import { Textarea } from './ui/textarea/index.js';
  import { Label } from './ui/label/index.js';
  import { useConfirmDialogController } from '../confirm-dialog.svelte.js';

  const i18n = useTranslation();
  const controller = useConfirmDialogController();
  const current = $derived(controller.current);
  const promptFieldId = $props.id();

  let loading = $state(false);
  let error = $state('');
  let promptValue = $state('');
  let lastRequestId = $state<number | null>(null);

  $effect(() => {
    const nextId = current?.id ?? null;
    if (nextId !== lastRequestId) {
      lastRequestId = nextId;
      loading = false;
      error = '';
      promptValue = current?.prompt?.defaultValue ?? '';
    }
  });

  function validatePromptValue(): string | null {
    const promptConfig = current?.prompt;
    if (!promptConfig) return null;
    const trimmed = promptValue.trim();
    if ((promptConfig.required ?? true) && trimmed.length === 0) {
      return promptConfig.requiredMessage
        ?? (i18n.locale.toLowerCase().startsWith('zh') ? '请填写必填内容' : 'This field is required');
    }
    if (promptConfig.maxLength !== undefined && promptValue.length > promptConfig.maxLength) {
      return i18n.locale.toLowerCase().startsWith('zh')
        ? `最多输入 ${promptConfig.maxLength} 个字符`
        : `Maximum ${promptConfig.maxLength} characters`;
    }
    const customError = promptConfig.validate?.(promptValue);
    return customError ? customError : null;
  }

  async function handleConfirm() {
    const req = current;
    if (!req || loading) return;
    if (req.kind === 'prompt' && req.prompt) {
      const validationError = validatePromptValue();
      if (validationError) {
        error = validationError;
        return;
      }
      const submitted = promptValue.trim();
      if (!req.prompt.onConfirm) {
        controller.resolveCurrent(submitted);
        return;
      }
      loading = true;
      error = '';
      try {
        await req.prompt.onConfirm(submitted);
        if (controller.current?.id === req.id) {
          loading = false;
          controller.resolveCurrent(submitted);
        }
      } catch (err) {
        if (controller.current?.id === req.id) {
          loading = false;
          error = err instanceof Error && err.message ? err.message : i18n.t('common.operationFailed');
        }
      }
      return;
    }

    if (!req.onConfirm) {
      controller.resolveCurrent();
      return;
    }
    loading = true;
    error = '';
    try {
      await req.onConfirm();
      if (controller.current?.id === req.id) {
        loading = false;
        controller.resolveCurrent();
      }
    } catch (err) {
      if (controller.current?.id === req.id) {
        loading = false;
        error = err instanceof Error && err.message ? err.message : i18n.t('common.operationFailed');
      }
    }
  }

  async function handleAlternate() {
    const req = current;
    if (!req || loading) return;
    if (!req.onAlternate) {
      controller.alternateCurrent();
      return;
    }
    loading = true;
    error = '';
    try {
      await req.onAlternate();
      if (controller.current?.id === req.id) {
        loading = false;
        controller.alternateCurrent();
      }
    } catch (err) {
      if (controller.current?.id === req.id) {
        loading = false;
        error = err instanceof Error && err.message ? err.message : i18n.t('common.operationFailed');
      }
    }
  }

  function handleCancel() {
    if (loading) return;
    controller.cancelCurrent();
  }

  function handlePromptKeydown(event: KeyboardEvent) {
    if (event.isComposing) return;
    const isMultiline = Boolean(current?.prompt?.multiline);
    if (event.key === 'Enter' && (!isMultiline || event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      void handleConfirm();
    }
  }
</script>

{#if current}
  <ConfirmDialog
    open={true}
    {loading}
    {error}
    {...definedOptions({
      title: current.title,
      message: current.message,
      content: current.content,
      confirmText: current.confirmText,
      okText: current.okText,
      cancelText: current.cancelText,
      alternateText: current.alternateText,
      alternateVariant: current.alternateVariant,
      variant: current.variant,
    })}
    onconfirm={() => void handleConfirm()}
    onalternate={current.alternateText ? () => void handleAlternate() : undefined}
    oncancel={handleCancel}
  >
    {#if current.kind === 'prompt' && current.prompt}
      <div class="flex flex-col gap-2">
        {#if current.prompt.label}
          <Label for={promptFieldId}>{current.prompt.label}</Label>
        {/if}
        {#if current.prompt.multiline}
          <Textarea
            id={promptFieldId}
            bind:value={promptValue}
            rows={current.prompt.rows ?? 4}
            maxlength={current.prompt.maxLength}
            placeholder={current.prompt.placeholder}
            disabled={loading}
            aria-invalid={error ? 'true' : undefined}
            oninput={() => { if (error) error = ''; }}
            onkeydown={handlePromptKeydown}
          />
        {:else}
          <Input
            id={promptFieldId}
            bind:value={promptValue}
            maxlength={current.prompt.maxLength}
            placeholder={current.prompt.placeholder}
            disabled={loading}
            aria-invalid={error ? 'true' : undefined}
            oninput={() => { if (error) error = ''; }}
            onkeydown={handlePromptKeydown}
          />
        {/if}
      </div>
    {/if}
  </ConfirmDialog>
{/if}
