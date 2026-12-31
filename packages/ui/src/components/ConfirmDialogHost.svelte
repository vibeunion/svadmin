<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';
  import { useTranslation } from '@svadmin/core/i18n';
  import ConfigProvider from './ConfigProvider.svelte';
  import ConfirmDialog from './ConfirmDialog.svelte';
  import { Input } from './ui/input/index.js';
  import { Textarea } from './ui/textarea/index.js';
  import { Label } from './ui/label/index.js';
  import { readRememberedPromptValue, useConfirmDialogController, writeRememberedPromptValue } from '../confirm-dialog.svelte.js';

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
      promptValue = readRememberedPromptValue(current?.prompt?.rememberKey, current?.prompt?.defaultValue ?? '');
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
    if (promptConfig.minLength !== undefined && trimmed.length > 0 && trimmed.length < promptConfig.minLength) {
      return promptConfig.minLengthMessage
        ?? (i18n.locale.toLowerCase().startsWith('zh')
          ? `至少输入 ${promptConfig.minLength} 个字符`
          : `Minimum ${promptConfig.minLength} characters`);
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
        writeRememberedPromptValue(req.prompt.rememberKey, submitted);
        controller.resolveCurrent(submitted);
        return;
      }
      loading = true;
      error = '';
      try {
        await req.prompt.onConfirm(submitted);
        if (controller.current?.id === req.id) {
          loading = false;
          writeRememberedPromptValue(req.prompt.rememberKey, submitted);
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

{#snippet renderActiveConfirm(req: typeof current)}
  {#if req}
    <ConfirmDialog
      open={true}
      {loading}
      {error}
      {...definedOptions({
        title: req?.title,
        message: req?.message,
        content: req?.content,
        confirmText: req?.confirmText,
        okText: req?.okText,
        cancelText: req?.cancelText,
        alternateText: req?.alternateText,
        alternateVariant: req?.alternateVariant,
        variant: req?.variant,
      })}
      onconfirm={() => void handleConfirm()}
      onalternate={req?.alternateText ? () => void handleAlternate() : undefined}
      oncancel={handleCancel}
    >
      {#if req?.kind === 'prompt' && req?.prompt}
        <div class="flex flex-col gap-2">
          {#if req?.prompt?.label}
            <Label for={promptFieldId}>{req?.prompt?.label}</Label>
          {/if}
          {#if req?.prompt?.multiline}
            <Textarea
              id={promptFieldId}
              bind:value={promptValue}
              rows={req?.prompt?.rows ?? 4}
              maxlength={req?.prompt?.maxLength}
              placeholder={req?.prompt?.placeholder}
              disabled={loading}
              aria-invalid={error ? 'true' : undefined}
              oninput={() => { if (error) error = ''; }}
              onkeydown={handlePromptKeydown}
            />
          {:else}
            <Input
              id={promptFieldId}
              bind:value={promptValue}
              maxlength={req?.prompt?.maxLength}
              placeholder={req?.prompt?.placeholder}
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
{/snippet}

{#if current}
  {#if current.scopeConfig}
    <ConfigProvider
      {...definedOptions({
        theme: current.scopeConfig.resolvedScheme ?? current.scopeConfig.theme,
        colorPreset: current.scopeConfig.colorPreset || undefined,
        density: current.scopeConfig.density,
        direction: current.scopeConfig.direction,
        locale: current.scopeConfig.locale,
        zIndex: current.scopeConfig.zIndex,
        localeMessages: current.scopeConfig.localeMessages,
      })}
    >
      {@render renderActiveConfirm(current)}
    </ConfigProvider>
  {:else}
    {@render renderActiveConfirm(current)}
  {/if}
{/if}
