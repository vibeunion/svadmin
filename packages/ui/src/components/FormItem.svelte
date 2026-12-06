<script lang="ts">
  import { onDestroy, type Snippet } from 'svelte';
  import {
    useOptionalDeclarativeFormContext,
    type FormColSpec,
    type FormRule,
  } from './form-context.svelte.js';
  import { cn } from '../utils.js';

  interface Props {
    field?: string | undefined;
    name?: string | undefined;
    label?: string | Snippet | undefined;
    rules?: FormRule[] | undefined;
    required?: boolean | undefined;
    help?: string | Snippet | undefined;
    extra?: string | Snippet | undefined;
    validateStatus?: 'success' | 'warning' | 'error' | 'validating' | undefined;
    feedback?: boolean | undefined;
    labelCol?: FormColSpec | undefined;
    wrapperCol?: FormColSpec | undefined;
    noStyle?: boolean | undefined;
    class?: string | undefined;
    children?: Snippet<[{
      value: unknown;
      error: string | undefined;
      invalid: boolean;
      setValue: (next: unknown) => void;
      validate: () => Promise<string | undefined>;
    }]>;
  }

  let {
    field,
    name,
    label,
    rules = [],
    required = false,
    help,
    extra,
    validateStatus,
    feedback = false,
    labelCol: itemLabelCol,
    wrapperCol: itemWrapperCol,
    noStyle = false,
    class: className = '',
    children,
  }: Props = $props();

  const formCtx = useOptionalDeclarativeFormContext();
  const resolvedField = $derived(field ?? name);
  const resolvedLayout = $derived(formCtx?.layout() ?? 'vertical');
  const resolvedLabelAlign = $derived(formCtx?.labelAlign() ?? 'left');
  const resolvedRequiredSymbol = $derived(formCtx?.requiredSymbol() ?? true);
  const resolvedLabelCol = $derived(itemLabelCol ?? formCtx?.labelCol());
  const resolvedWrapperCol = $derived(itemWrapperCol ?? formCtx?.wrapperCol());

  let registeredError = $state<string | undefined>(undefined);
  const effectiveError = $derived(
    resolvedField ? (formCtx?.getError(resolvedField) ?? registeredError) : registeredError,
  );
  const effectiveStatus = $derived(validateStatus ?? (effectiveError ? 'error' : undefined));
  const hasRequiredMark = $derived(
    required || rules.some((r) => r.required) || (resolvedField ? (formCtx?.getRules(resolvedField).some((r) => r.required) ?? false) : false),
  );
  const currentValue = $derived(resolvedField && formCtx ? formCtx.getModel()[resolvedField] : undefined);

  let unregister: (() => void) | undefined;
  $effect(() => {
    unregister?.();
    unregister = undefined;
    if (!resolvedField || !formCtx) return;
    unregister = formCtx.registerField({
      name: resolvedField,
      getRules: () => rules,
      getRequired: () => required,
      setError: (err) => { registeredError = err; },
      getInitialValue: () => undefined,
    });
  });
  onDestroy(() => unregister?.());

  function setValue(next: unknown): void {
    if (!resolvedField || !formCtx) return;
    formCtx.setFieldValue(resolvedField, next);
  }

  async function validate(): Promise<string | undefined> {
    if (!resolvedField || !formCtx) return undefined;
    return formCtx.validateField(resolvedField);
  }

  const labelWidthStyle = $derived(
    resolvedLayout === 'horizontal' && resolvedLabelCol?.span
      ? `width:${Math.round((resolvedLabelCol.span / 24) * 100)}%;flex:0 0 auto;`
      : undefined,
  );
  const wrapperWidthStyle = $derived(
    resolvedLayout === 'horizontal' && resolvedWrapperCol?.span
      ? `width:${Math.round((resolvedWrapperCol.span / 24) * 100)}%;flex:0 0 auto;`
      : undefined,
  );
</script>

{#if noStyle}
  {@render children?.({
    value: currentValue,
    error: effectiveError,
    invalid: Boolean(effectiveError) || effectiveStatus === 'error',
    setValue,
    validate,
  })}
{:else}
  <div
    data-svadmin-component="FormItem"
    data-field={resolvedField}
    data-validate-status={effectiveStatus}
    data-feedback={feedback ? 'true' : undefined}
    class={cn(
      'svadmin-form-item',
      resolvedLayout === 'horizontal' ? 'flex items-start gap-4' : 'flex flex-col gap-1.5',
      className,
    )}
  >
    {#if label}
      <div
        class={cn(
          'svadmin-form-item__label flex min-h-8 items-center text-sm text-foreground',
          resolvedLabelAlign === 'right' && 'justify-end text-right',
        )}
        style={labelWidthStyle}
      >
        {#if hasRequiredMark && resolvedRequiredSymbol !== false && (typeof resolvedRequiredSymbol !== 'object' || resolvedRequiredSymbol.position !== 'end')}
          <span class="me-1 text-destructive" aria-hidden="true">*</span>
        {/if}
        {#if typeof label === 'string'}
          <span>{label}</span>
        {:else}
          {@render label()}
        {/if}
        {#if hasRequiredMark && typeof resolvedRequiredSymbol === 'object' && resolvedRequiredSymbol.position === 'end'}
          <span class="ms-1 text-destructive" aria-hidden="true">*</span>
        {/if}
      </div>
    {/if}

    <div class="svadmin-form-item__control min-w-0 flex-1 space-y-1" style={wrapperWidthStyle}>
      <div>
        {@render children?.({
          value: currentValue,
          error: effectiveError,
          invalid: Boolean(effectiveError) || effectiveStatus === 'error',
          setValue,
          validate,
        })}
      </div>
      {#if effectiveError}
        <p class="svadmin-form-item__error text-xs text-destructive" role="alert">{effectiveError}</p>
      {:else if help}
        <p class="svadmin-form-item__help text-xs text-muted-foreground">
          {#if typeof help === 'string'}{help}{:else}{@render help()}{/if}
        </p>
      {/if}
      {#if extra}
        <div class="svadmin-form-item__extra text-xs text-muted-foreground">
          {#if typeof extra === 'string'}{extra}{:else}{@render extra()}{/if}
        </div>
      {/if}
    </div>
  </div>
{/if}
