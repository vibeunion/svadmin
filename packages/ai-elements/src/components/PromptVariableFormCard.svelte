<script module lang="ts">
  export type PromptVariableSemanticSlot =
    | 'root'
    | 'header'
    | 'presets'
    | 'variables'
    | 'preview'
    | 'actions';

  export type PromptVariableInputKind = 'text' | 'textarea' | 'select' | 'number' | 'boolean';

  export interface PromptVariableSchemaItem {
    readonly name: string;
    readonly label?: string | undefined;
    readonly kind?: PromptVariableInputKind | undefined;
    readonly required?: boolean | undefined;
    readonly defaultValue?: string | number | boolean | undefined;
    readonly placeholder?: string | undefined;
    readonly description?: string | undefined;
    readonly options?: readonly string[] | undefined;
  }

  export interface PromptVariablePreset {
    readonly id: string;
    readonly label: string;
    readonly values: Readonly<Record<string, string | number | boolean>>;
  }

  export interface PromptVariableSummary {
    readonly totalCount: number;
    readonly requiredCount: number;
    readonly filledRequiredCount: number;
    readonly missingRequiredNames: readonly string[];
    readonly readyToRun: boolean;
  }

  const PLACEHOLDER_RE = /\{\{\s*([A-Za-z_][A-Za-z0-9_]*)\s*\}\}/gu;
  const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

  export function extractPromptTemplateVariables(template: string): string[] {
    const seen = new Set<string>();
    const ordered: string[] = [];
    for (const m of template.matchAll(PLACEHOLDER_RE)) {
      const name = m[1];
      if (name && !FORBIDDEN_KEYS.has(name) && !seen.has(name)) {
        seen.add(name);
        ordered.push(name);
      }
    }
    return ordered;
  }

  export function mergePromptVariableSchemas(
    template: string,
    explicitSchemas?: readonly PromptVariableSchemaItem[],
  ): PromptVariableSchemaItem[] {
    const extracted = extractPromptTemplateVariables(template);
    const byName = new Map<string, PromptVariableSchemaItem>();
    for (const item of explicitSchemas ?? []) {
      if (!item.name || FORBIDDEN_KEYS.has(item.name)) continue;
      byName.set(item.name, item);
    }
    const merged: PromptVariableSchemaItem[] = [];
    const added = new Set<string>();
    for (const name of extracted) {
      added.add(name);
      const explicit = byName.get(name);
      merged.push(
        explicit ?? {
          name,
          label: name,
          kind: 'text',
          required: true,
        },
      );
    }
    for (const item of explicitSchemas ?? []) {
      if (!item.name || FORBIDDEN_KEYS.has(item.name) || added.has(item.name)) continue;
      added.add(item.name);
      merged.push(item);
    }
    return merged;
  }

  function isFilledValue(val: string | number | boolean | undefined): boolean {
    if (val === undefined) return false;
    if (typeof val === 'boolean') return true;
    if (typeof val === 'number') return Number.isFinite(val);
    return val.trim().length > 0;
  }

  export function computePromptVariableSummary(
    schemas: readonly PromptVariableSchemaItem[],
    values: Readonly<Record<string, string | number | boolean>>,
  ): PromptVariableSummary {
    let requiredCount = 0;
    let filledRequiredCount = 0;
    const missingRequiredNames: string[] = [];

    for (const item of schemas) {
      if (FORBIDDEN_KEYS.has(item.name)) continue;
      const required = item.required !== false;
      if (!required) continue;
      requiredCount += 1;
      const raw = Object.hasOwn(values, item.name) ? values[item.name] : item.defaultValue;
      if (isFilledValue(raw)) {
        filledRequiredCount += 1;
      } else {
        missingRequiredNames.push(item.name);
      }
    }

    return {
      totalCount: schemas.length,
      requiredCount,
      filledRequiredCount,
      missingRequiredNames,
      readyToRun: missingRequiredNames.length === 0,
    };
  }

  export function interpolatePromptTemplate(
    template: string,
    values: Readonly<Record<string, string | number | boolean>>,
    schemas?: readonly PromptVariableSchemaItem[],
  ): string {
    const defaultsByName = new Map<string, string | number | boolean>();
    for (const item of schemas ?? []) {
      if (item.defaultValue !== undefined && !FORBIDDEN_KEYS.has(item.name)) {
        defaultsByName.set(item.name, item.defaultValue);
      }
    }
    return template.replace(PLACEHOLDER_RE, (_full, varName: string) => {
      if (FORBIDDEN_KEYS.has(varName)) return `{{${varName}}}`;
      const raw = Object.hasOwn(values, varName)
        ? values[varName]
        : defaultsByName.get(varName);
      if (!isFilledValue(raw)) return `{{${varName}}}`;
      return String(raw);
    });
  }

  export interface PromptVariableFormCardProps {
    templateId?: string | undefined;
    title: string;
    subtitle?: string | undefined;
    template: string;
    variables?: readonly PromptVariableSchemaItem[] | undefined;
    initialValues?: Readonly<Record<string, string | number | boolean>> | undefined;
    presets?: readonly PromptVariablePreset[] | undefined;
    showPreview?: boolean | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    submitLabel?: string | undefined;
    onApplyPrompt?:
      | ((
          interpolatedPrompt: string,
          values: Readonly<Record<string, string | number | boolean>>,
        ) => void)
      | undefined;
    onValuesChange?:
      | ((values: Readonly<Record<string, string | number | boolean>>) => void)
      | undefined;
    classNames?: Partial<Readonly<Record<PromptVariableSemanticSlot, string>>> | undefined;
    styles?: Partial<Readonly<Record<PromptVariableSemanticSlot, string>>> | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import { Braces, ChevronDown, Play, RotateCcw, Sparkles } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import { resolveAISemanticContext, useAIProviderContext } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    templateId,
    title,
    subtitle,
    template,
    variables,
    initialValues,
    presets = [],
    showPreview = true,
    collapsible = true,
    defaultExpanded = true,
    submitLabel,
    onApplyPrompt,
    onValuesChange,
    classNames,
    styles,
    class: className = '',
    style,
  }: PromptVariableFormCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<PromptVariableSemanticSlot>(
      aiContext,
      'PromptVariableFormCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  const resolvedSchemas = $derived(mergePromptVariableSchemas(template, variables));

  function buildSeedValues(): Record<string, string | number | boolean> {
    const seed: Record<string, string | number | boolean> = {};
    for (const item of mergePromptVariableSchemas(template, variables)) {
      if (item.defaultValue !== undefined) {
        seed[item.name] = item.defaultValue;
      } else if (item.kind === 'boolean') {
        seed[item.name] = false;
      }
    }
    if (initialValues) {
      for (const [k, v] of Object.entries(initialValues)) {
        if (!FORBIDDEN_KEYS.has(k)) seed[k] = v;
      }
    }
    return seed;
  }

  let expanded = $state(untrack(() => defaultExpanded));
  let activePresetId = $state('');
  let formValues = $state<Record<string, string | number | boolean>>(
    untrack(() => buildSeedValues()),
  );

  const summary = $derived(computePromptVariableSummary(resolvedSchemas, formValues));
  const previewText = $derived(interpolatePromptTemplate(template, formValues, resolvedSchemas));

  function updateField(name: string, val: string | number | boolean): void {
    if (FORBIDDEN_KEYS.has(name)) return;
    const next = { ...formValues, [name]: val };
    formValues = next;
    onValuesChange?.(next);
  }

  function applyPreset(preset: PromptVariablePreset): void {
    const next = { ...buildSeedValues() };
    for (const [k, v] of Object.entries(preset.values)) {
      if (!FORBIDDEN_KEYS.has(k)) next[k] = v;
    }
    activePresetId = preset.id;
    formValues = next;
    onValuesChange?.(next);
    aiContext.telemetry.onFeedback?.({
      component: 'PromptVariableFormCard',
      value: `preset:${preset.id}`,
      ...(templateId !== undefined ? { targetId: templateId } : {}),
    });
  }

  function resetFields(): void {
    const next = buildSeedValues();
    activePresetId = '';
    formValues = next;
    onValuesChange?.(next);
    aiContext.telemetry.onFeedback?.({
      component: 'PromptVariableFormCard',
      value: 'reset',
      ...(templateId !== undefined ? { targetId: templateId } : {}),
    });
  }

  function submitPrompt(): void {
    if (!summary.readyToRun) return;
    const interpolated = interpolatePromptTemplate(template, formValues, resolvedSchemas);
    onApplyPrompt?.(interpolated, { ...formValues });
    aiContext.telemetry.onFeedback?.({
      component: 'PromptVariableFormCard',
      value: 'apply_prompt',
      ...(templateId !== undefined ? { targetId: templateId } : {}),
    });
  }
</script>

<section
  aria-label={title}
  dir={aiContext.dir}
  class={cn(
    'flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-3.5 text-foreground shadow-xs',
    semantic.classes['root'],
    className,
  )}
  style={[semantic.styles['root'], style].filter(Boolean).join('; ') || undefined}
  data-svadmin-component="PromptVariableFormCard"
  data-slot="prompt-variable-root"
  data-expanded={expanded ? 'true' : 'false'}
  data-ready={summary.readyToRun ? 'true' : 'false'}
  data-testid="ai-prompt-variable-card"
>
  <header
    class={cn('flex flex-wrap items-start justify-between gap-2', semantic.classes['header'])}
    style={semantic.styles['header']}
    data-slot="prompt-variable-header"
  >
    <div class="flex min-w-0 flex-1 items-start gap-2">
      <Braces class="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex min-w-0 flex-col gap-0.5">
        <div class="flex flex-wrap items-center gap-1.5">
          <h4 class="m-0 truncate text-sm font-semibold text-foreground">{title}</h4>
          <span
            data-testid="ai-prompt-var-status-badge"
            class={cn(
              'rounded-[2px] px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums',
              summary.readyToRun
                ? 'bg-success/15 text-success'
                : 'bg-warning/15 text-warning',
            )}
          >
            {summary.filledRequiredCount}/{summary.requiredCount} {isZh ? '必填就绪' : 'required'}
          </span>
        </div>
        {#if subtitle}
          <p class="m-0 text-xs text-muted-foreground">{subtitle}</p>
        {/if}
      </div>
    </div>

    {#if collapsible}
      <button
        type="button"
        aria-expanded={expanded}
        aria-label={expanded
          ? (isZh ? '收起提示词变量卡' : 'Collapse prompt variables')
          : (isZh ? '展开提示词变量卡' : 'Expand prompt variables')}
        data-testid="ai-prompt-var-toggle"
        class="inline-flex size-6 cursor-pointer items-center justify-center rounded-[2px] border-0 bg-transparent text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground"
        onclick={() => {
          expanded = !expanded;
        }}
      >
        <ChevronDown
          class={cn(
            'size-3.5 transition-transform duration-150 motion-reduce:transition-none',
            !expanded && '-rotate-90',
          )}
          aria-hidden="true"
        />
      </button>
    {/if}
  </header>

  {#if expanded}
    {#if presets.length > 0}
      <div
        class={cn('flex flex-wrap items-center gap-1.5', semantic.classes['presets'])}
        style={semantic.styles['presets']}
        data-slot="prompt-variable-presets"
      >
        <span class="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
          <Sparkles class="size-3 text-primary" aria-hidden="true" />
          {isZh ? '预设场景' : 'Presets'}:
        </span>
        {#each presets as preset (preset.id)}
          <button
            type="button"
            data-testid="ai-prompt-preset-{preset.id}"
            class={cn(
              'cursor-pointer rounded-[2px] border-0 px-2 py-0.5 text-[11px] font-medium transition-colors',
              activePresetId === preset.id
                ? 'bg-primary text-primary-foreground'
                : 'bg-[var(--svadmin-fill-2,var(--muted))] text-muted-foreground hover:text-foreground',
            )}
            onclick={() => applyPreset(preset)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}

    <div
      class={cn('grid grid-cols-1 gap-2.5 sm:grid-cols-2', semantic.classes['variables'])}
      style={semantic.styles['variables']}
      data-slot="prompt-variable-fields"
    >
      {#each resolvedSchemas as field (field.name)}
        {@const kind = field.kind ?? 'text'}
        {@const isRequired = field.required !== false}
        {@const currentVal = formValues[field.name]}
        <label
          class={cn(
            'flex flex-col gap-1 text-xs',
            kind === 'textarea' && 'sm:col-span-2',
          )}
        >
          <span class="flex items-center gap-1 font-medium text-foreground">
            <span>{field.label ?? field.name}</span>
            <code class="font-mono text-[10px] text-muted-foreground">{`{{${field.name}}}`}</code>
            {#if isRequired}
              <span class="text-destructive" aria-hidden="true">*</span>
            {/if}
          </span>

          {#if kind === 'select' && field.options && field.options.length > 0}
            <select
              data-testid="ai-prompt-input-{field.name}"
              value={String(currentVal ?? '')}
              class="h-8 rounded-[2px] border border-border bg-[var(--svadmin-fill-2,var(--muted))] px-2 text-xs text-foreground outline-none focus:border-primary focus:bg-card"
              onchange={(e) => updateField(field.name, (e.currentTarget as HTMLSelectElement).value)}
            >
              <option value="">{field.placeholder ?? (isZh ? '请选择…' : 'Select…')}</option>
              {#each field.options as opt (opt)}
                <option value={opt}>{opt}</option>
              {/each}
            </select>
          {:else if kind === 'textarea'}
            <textarea
              rows={2}
              data-testid="ai-prompt-input-{field.name}"
              placeholder={field.placeholder ?? ''}
              value={String(currentVal ?? '')}
              class="rounded-[2px] border border-border bg-[var(--svadmin-fill-2,var(--muted))] px-2.5 py-1.5 text-xs text-foreground outline-none focus:border-primary focus:bg-card"
              oninput={(e) => updateField(field.name, (e.currentTarget as HTMLTextAreaElement).value)}
            ></textarea>
          {:else if kind === 'boolean'}
            <span class="inline-flex h-8 items-center gap-2">
              <input
                type="checkbox"
                data-testid="ai-prompt-input-{field.name}"
                checked={currentVal === true}
                class="size-4 accent-primary"
                onchange={(e) => updateField(field.name, (e.currentTarget as HTMLInputElement).checked)}
              />
              <span class="text-muted-foreground">{field.description ?? field.placeholder ?? ''}</span>
            </span>
          {:else if kind === 'number'}
            <input
              type="number"
              data-testid="ai-prompt-input-{field.name}"
              placeholder={field.placeholder ?? ''}
              value={typeof currentVal === 'number' ? String(currentVal) : String(currentVal ?? '')}
              class="h-8 rounded-[2px] border border-border bg-[var(--svadmin-fill-2,var(--muted))] px-2.5 text-xs text-foreground outline-none focus:border-primary focus:bg-card"
              oninput={(e) => {
                const raw = (e.currentTarget as HTMLInputElement).value.trim();
                updateField(field.name, raw === '' ? '' : Number(raw));
              }}
            />
          {:else}
            <input
              type="text"
              data-testid="ai-prompt-input-{field.name}"
              placeholder={field.placeholder ?? ''}
              value={String(currentVal ?? '')}
              class="h-8 rounded-[2px] border border-border bg-[var(--svadmin-fill-2,var(--muted))] px-2.5 text-xs text-foreground outline-none focus:border-primary focus:bg-card"
              oninput={(e) => updateField(field.name, (e.currentTarget as HTMLInputElement).value)}
            />
          {/if}

          {#if field.description && kind !== 'boolean'}
            <span class="text-[11px] text-muted-foreground">{field.description}</span>
          {/if}
        </label>
      {/each}
    </div>

    {#if showPreview}
      <div
        class={cn(
          'flex flex-col gap-1 rounded-[4px] border border-border/80 bg-[var(--svadmin-fill-1,var(--muted))]/40 p-2.5',
          semantic.classes['preview'],
        )}
        style={semantic.styles['preview']}
        data-slot="prompt-variable-preview"
      >
        <span class="text-[10px] font-semibold tracking-wide uppercase text-muted-foreground">
          {isZh ? '实时渲染预览' : 'Interpolated Prompt Preview'}
        </span>
        <pre
          data-testid="ai-prompt-preview"
          class="m-0 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words text-foreground"
        >{previewText}</pre>
      </div>
    {/if}

    <footer
      class={cn('flex flex-wrap items-center justify-between gap-2 pt-0.5', semantic.classes['actions'])}
      style={semantic.styles['actions']}
      data-slot="prompt-variable-actions"
    >
      <div class="text-[11px] text-muted-foreground" data-testid="ai-prompt-missing-hint">
        {#if !summary.readyToRun}
          {isZh
            ? `待填写必填项: ${summary.missingRequiredNames.join(', ')}`
            : `Missing required: ${summary.missingRequiredNames.join(', ')}`}
        {:else}
          {isZh ? '所有变量已就绪' : 'All required variables resolved'}
        {/if}
      </div>

      <div class="flex items-center gap-1.5">
        <button
          type="button"
          data-testid="ai-prompt-reset"
          class="inline-flex h-7 cursor-pointer items-center gap-1 rounded-[2px] border border-border bg-card px-2.5 text-xs text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground"
          onclick={resetFields}
        >
          <RotateCcw class="size-3" aria-hidden="true" />
          <span>{isZh ? '重置' : 'Reset'}</span>
        </button>
        <button
          type="button"
          disabled={!summary.readyToRun}
          data-testid="ai-prompt-submit"
          class="inline-flex h-7 cursor-pointer items-center gap-1 rounded-[2px] border-0 bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity enabled:hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          onclick={submitPrompt}
        >
          <Play class="size-3" aria-hidden="true" />
          <span>{submitLabel ?? (isZh ? '注入并发送' : 'Run Prompt')}</span>
        </button>
      </div>
    </footer>
  {/if}
</section>
