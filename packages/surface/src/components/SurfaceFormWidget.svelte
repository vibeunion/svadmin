<script lang="ts">
  import { untrack } from 'svelte';
  import type { SurfaceWidgetRendererProps } from '../catalog.js';
  import {
    createFormSubmitReplayGuard,
    createSafeSurfaceFileHandle,
    evaluateSurfaceFormFieldCondition,
    isSurfaceFileHandle,
    isSurfaceFormFieldVisible,
    validateAndShapeScopedSurfaceForm,
    validateOpenUIFieldRules,
    validateOpenUIFormValues,
    type RuntimeSurfaceFormFieldSpec,
  } from '../openui-form-runtime.js';
  import type { SurfaceFormWidgetProps } from '../rich-definitions.js';
  import type { JsonObject, JsonValue } from '../types.js';

  let { widgetId, props, onSubmitValues, initialFormValues, onFormValuesChange }: SurfaceWidgetRendererProps = $props();
  const typed = $derived(props as unknown as SurfaceFormWidgetProps);
  const replayGuard = createFormSubmitReplayGuard();

  function buildDefaults(fields: SurfaceFormWidgetProps['fields']): Record<string, JsonValue> {
    const out: Record<string, JsonValue> = {};
    for (const field of fields ?? []) {
      if (field.defaultValue !== undefined) {
        out[field.name] = field.defaultValue as JsonValue;
      } else if (field.kind === 'date-range') {
        out[field.name] = ['', ''];
      } else if (field.kind === 'file') {
        out[field.name] = null;
      } else if (field.kind === 'boolean') {
        out[field.name] = false;
      } else if (field.kind === 'number' || field.kind === 'slider') {
        out[field.name] = field.min ?? 0;
      } else if ((field.kind === 'select' || field.kind === 'segmented') && field.options?.[0]) {
        out[field.name] = field.options[0].value;
      } else {
        out[field.name] = '';
      }
    }
    return out;
  }

  let draft = $state<Record<string, JsonValue>>(untrack(() => buildDefaults(typed.fields)));
  let fieldErrors = $state<Record<string, string>>({});
  let dirtyFields = $state<readonly string[]>([]);
  let currentStep = $state(0);

  const wizardSteps = $derived(typed.wizardSteps ?? []);
  const isWizard = $derived(wizardSteps.length >= 2);
  const runtimeFields = $derived((typed.fields ?? []) as unknown as readonly RuntimeSurfaceFormFieldSpec[]);
  const visibleFields = $derived(
    runtimeFields.filter((f) =>
      isSurfaceFormFieldVisible(f, draft, undefined, isWizard ? currentStep : undefined),
    ),
  );

  $effect(() => {
    const incoming = initialFormValues;
    if (!incoming) return;
    let next = draft;
    let changed = false;
    for (const field of runtimeFields) {
      if (dirtyFields.includes(field.name)) continue;
      if (!Object.hasOwn(incoming, field.name)) continue;
      const value = incoming[field.name];
      if (value === undefined) continue;
      if (JSON.stringify(next[field.name]) !== JSON.stringify(value)) {
        if (!changed) {
          next = { ...draft };
          changed = true;
        }
        next[field.name] = value;
      }
    }
    if (changed) draft = next;
  });

  function findRawFieldConfig(name: string) {
    return (typed.fields ?? []).find((f) => f.name === name);
  }

  function validateSingleField(field: RuntimeSurfaceFormFieldSpec, value: JsonValue): void {
    if (field.kind === 'boolean' || field.kind === 'file' || field.kind === 'date-range') return;
    const raw = findRawFieldConfig(field.name);
    if (!raw) return;
    const rules = {
      ...raw,
      ...(field.kind === 'number' || field.kind === 'slider' ? { numeric: true } : {}),
    };
    const result = validateOpenUIFieldRules(value, rules, field.label);
    if (!result.ok) {
      const message = result.error ?? result.errors[0] ?? 'Invalid value';
      fieldErrors = { ...fieldErrors, [field.name]: message };
    } else if (fieldErrors[field.name]) {
      const { [field.name]: _cleared, ...next } = fieldErrors;
      fieldErrors = next;
    }
  }

  function runValidation(candidate: Record<string, JsonValue>, stepFilter?: number) {
    const verdict = validateAndShapeScopedSurfaceForm({
      widgetId,
      fields: runtimeFields,
      candidateState: candidate,
      ...(stepFilter !== undefined ? { activeWizardStep: stepFilter } : {}),
    });
    const visibleForRules = runtimeFields.filter((f) =>
      evaluateSurfaceFormFieldCondition(f.visibleWhen, candidate) &&
      (stepFilter === undefined || f.stepIndex === undefined || f.stepIndex === stepFilter),
    );
    const ruleVerdict = validateOpenUIFormValues(candidate, visibleForRules);
    const mergedErrors: Record<string, string> = { ...verdict.fieldErrors };
    for (const [key, message] of Object.entries(ruleVerdict.fieldErrors)) {
      if (!mergedErrors[key]) mergedErrors[key] = message;
    }
    fieldErrors = mergedErrors;
    return {
      ...verdict,
      ok: verdict.ok && ruleVerdict.ok,
      fieldErrors: mergedErrors,
    };
  }

  function updateField(name: string, nextValue: JsonValue): void {
    const nextDraft: Record<string, JsonValue> = { ...draft, [name]: nextValue };
    draft = nextDraft;
    const nextDirty = dirtyFields.includes(name) ? dirtyFields : [...dirtyFields, name];
    dirtyFields = nextDirty;
    onFormValuesChange?.({ ...nextDraft }, nextDirty);
    if (typed.liveSubmit && onSubmitValues) {
      const verdict = runValidation(nextDraft);
      if (verdict.ok) {
        onSubmitValues(verdict.scopedPayload);
      }
    }
  }

  function stepNext(): void {
    if (!isWizard) return;
    const verdict = runValidation(draft, currentStep);
    if (!verdict.ok) return;
    // Step transitions bypass the 350ms/1000ms submit replay throttle
    replayGuard.tryAcquire(verdict.scopedPayload, 'step');
    currentStep = Math.min(wizardSteps.length - 1, currentStep + 1);
  }

  function stepPrev(): void {
    if (!isWizard) return;
    fieldErrors = {};
    currentStep = Math.max(0, currentStep - 1);
  }

  function handleSubmit(event: SubmitEvent): void {
    event.preventDefault();
    if (isWizard && currentStep < wizardSteps.length - 1) {
      stepNext();
      return;
    }
    const verdict = runValidation(draft);
    if (!verdict.ok || !onSubmitValues) return;
    const gate = replayGuard.tryAcquire(verdict.scopedPayload, 'submit');
    if (!gate.allowed) return;
    onSubmitValues(verdict.scopedPayload);
  }

  function handleReset(): void {
    const next = buildDefaults(typed.fields);
    draft = next;
    fieldErrors = {};
    dirtyFields = [];
    currentStep = 0;
    replayGuard.reset();
    onFormValuesChange?.({ ...next }, []);
    const verdict = validateAndShapeScopedSurfaceForm({
      widgetId,
      fields: runtimeFields,
      candidateState: next,
    });
    onSubmitValues?.(verdict.scopedPayload as JsonObject);
  }
</script>

<form
  class="svadmin-surface-form"
  data-surface-widget="surface-form"
  data-live-submit={typed.liveSubmit ? 'true' : undefined}
  data-widget-id={widgetId}
  onsubmit={handleSubmit}
  novalidate
>
  <div class="svadmin-surface-form__head">
    <h3 class="svadmin-surface-form__title">{typed.title}</h3>
    {#if typed.description}
      <p class="svadmin-surface-form__desc">{typed.description}</p>
    {/if}
    {#if isWizard}
      <ol class="svadmin-surface-form__steps" aria-label="Form steps" data-testid="surface-form-wizard-steps">
        {#each wizardSteps as stepLabel, sIdx (`${widgetId}:step:${sIdx}`)}
          <li class="svadmin-surface-form__step" class:is-active={sIdx === currentStep} class:is-done={sIdx < currentStep}>
            <span>{sIdx + 1}. {stepLabel}</span>
          </li>
        {/each}
      </ol>
    {/if}
  </div>

  <div class="svadmin-surface-form__grid">
    {#each visibleFields as field (`${widgetId}::${field.name}`)}
      {@const rawCfg = (typed.fields ?? []).find((f) => f.name === field.name)}
      {@const err = fieldErrors[field.name]}
      {@const isReq = Boolean(field.required) || (field.requiredWhen !== undefined && evaluateSurfaceFormFieldCondition(field.requiredWhen, draft))}
      <div
        class="svadmin-surface-form__field"
        class:svadmin-surface-form__field--wide={field.kind === 'textarea' || field.kind === 'segmented' || field.kind === 'date-range' || field.kind === 'file'}
        data-scoped-field-id={`${widgetId}::${field.name}`}
      >
        <span class="svadmin-surface-form__label">
          {field.label}{#if isReq}<span class="svadmin-surface-form__req" aria-hidden="true"> *</span>{/if}
        </span>
        {#if field.kind === 'segmented' && rawCfg?.options}
          <div class="svadmin-surface-form__segmented" role="radiogroup" aria-label={field.label} data-surface-form-field={field.name}>
            {#each rawCfg.options as opt (`${field.name}:${opt.value}`)}
              {@const active = String(draft[field.name] ?? '') === String(opt.value)}
              <button
                type="button"
                role="radio"
                aria-checked={active}
                class="svadmin-surface-form__seg-btn"
                class:is-active={active}
                data-surface-segmented-option={String(opt.value)}
                onclick={() => {
                  updateField(field.name, opt.value);
                  validateSingleField(field, opt.value);
                }}
              >
                {opt.label}
              </button>
            {/each}
          </div>
        {:else if field.kind === 'slider'}
          <div class="svadmin-surface-form__slider-row">
            <input
              type="range"
              class="svadmin-surface-form__slider"
              aria-label={field.label}
              data-surface-form-field={field.name}
              min={field.min ?? 0}
              max={field.max ?? 100}
              step={rawCfg?.step ?? 1}
              value={typeof draft[field.name] === 'number' ? String(draft[field.name]) : String(field.min ?? 0)}
              oninput={(e) => {
                const val = Number((e.currentTarget as HTMLInputElement).value);
                updateField(field.name, val);
                validateSingleField(field, val);
              }}
            />
            <output class="svadmin-surface-form__slider-val">{String(draft[field.name] ?? field.min ?? 0)}</output>
          </div>
        {:else if field.kind === 'select' && rawCfg?.options}
          <select
            class="svadmin-surface-form__control"
            aria-label={field.label}
            data-surface-form-field={field.name}
            aria-invalid={err ? 'true' : undefined}
            value={String(draft[field.name] ?? '')}
            onchange={(e) => {
              const raw = (e.currentTarget as HTMLSelectElement).value;
              const opt = rawCfg.options?.find((item) => String(item.value) === raw);
              const nextVal = opt ? opt.value : raw;
              updateField(field.name, nextVal);
              validateSingleField(field, nextVal);
            }}
          >
            {#each rawCfg.options as opt (`${field.name}:${opt.value}`)}
              <option value={String(opt.value)}>{opt.label}</option>
            {/each}
          </select>
        {:else if field.kind === 'boolean'}
          <input
            type="checkbox"
            aria-label={field.label}
            data-surface-form-field={field.name}
            checked={draft[field.name] === true}
            onchange={(e) => {
              const val = (e.currentTarget as HTMLInputElement).checked;
              updateField(field.name, val);
              validateSingleField(field, val);
            }}
          />
        {:else if field.kind === 'textarea'}
          <textarea
            class="svadmin-surface-form__textarea"
            aria-label={field.label}
            data-surface-form-field={field.name}
            aria-invalid={err ? 'true' : undefined}
            placeholder={rawCfg?.placeholder}
            rows={2}
            value={typeof draft[field.name] === 'string' ? (draft[field.name] as string) : ''}
            oninput={(e) => updateField(field.name, (e.currentTarget as HTMLTextAreaElement).value)}
            onblur={() => validateSingleField(field, draft[field.name] ?? null)}
          ></textarea>
        {:else if field.kind === 'date'}
          <input
            type="date"
            class="svadmin-surface-form__control"
            aria-label={field.label}
            data-surface-form-field={field.name}
            aria-invalid={err ? 'true' : undefined}
            value={typeof draft[field.name] === 'string' ? (draft[field.name] as string) : ''}
            oninput={(e) => updateField(field.name, (e.currentTarget as HTMLInputElement).value)}
            onblur={() => validateSingleField(field, draft[field.name] ?? null)}
          />
        {:else if field.kind === 'date-range'}
          {@const pair = Array.isArray(draft[field.name]) ? (draft[field.name] as readonly string[]) : ['', '']}
          <div class="svadmin-surface-form__range-row" data-surface-form-field={field.name}>
            <input
              type="date"
              class="svadmin-surface-form__control"
              aria-label={`${field.label} start`}
              data-surface-date-start={field.name}
              aria-invalid={err ? 'true' : undefined}
              value={pair[0] ?? ''}
              oninput={(e) => updateField(field.name, [(e.currentTarget as HTMLInputElement).value, pair[1] ?? ''])}
            />
            <span aria-hidden="true">–</span>
            <input
              type="date"
              class="svadmin-surface-form__control"
              aria-label={`${field.label} end`}
              data-surface-date-end={field.name}
              aria-invalid={err ? 'true' : undefined}
              value={pair[1] ?? ''}
              oninput={(e) => updateField(field.name, [pair[0] ?? '', (e.currentTarget as HTMLInputElement).value])}
            />
          </div>
        {:else if field.kind === 'file'}
          {@const handle = isSurfaceFileHandle(draft[field.name]) ? draft[field.name] : null}
          <div class="svadmin-surface-form__file-row">
            <input
              type="file"
              aria-label={field.label}
              data-surface-form-field={field.name}
              accept={field.accept}
              onchange={(e) => {
                const chosen = (e.currentTarget as HTMLInputElement).files?.[0];
                updateField(field.name, chosen ? (createSafeSurfaceFileHandle(chosen) as unknown as JsonValue) : null);
              }}
            />
            {#if handle && isSurfaceFileHandle(handle)}
              <span class="svadmin-surface-form__file-chip" data-testid="surface-file-handle-chip">
                {handle.name} ({handle.size} B)
              </span>
            {/if}
          </div>
        {:else if field.kind === 'number'}
          <input
            type="text"
            inputmode="decimal"
            class="svadmin-surface-form__control"
            aria-label={field.label}
            data-surface-form-field={field.name}
            aria-invalid={err ? 'true' : undefined}
            placeholder={rawCfg?.placeholder}
            value={draft[field.name] === null || draft[field.name] === undefined ? '' : String(draft[field.name])}
            oninput={(e) => {
              const raw = (e.currentTarget as HTMLInputElement).value;
              updateField(field.name, raw.trim() === '' ? null : raw);
            }}
            onblur={() => validateSingleField(field, draft[field.name] ?? null)}
          />
        {:else}
          <input
            type="text"
            class="svadmin-surface-form__control"
            aria-label={field.label}
            data-surface-form-field={field.name}
            aria-invalid={err ? 'true' : undefined}
            placeholder={rawCfg?.placeholder}
            value={typeof draft[field.name] === 'string' ? (draft[field.name] as string) : ''}
            oninput={(e) => updateField(field.name, (e.currentTarget as HTMLInputElement).value)}
            onblur={() => validateSingleField(field, draft[field.name] ?? null)}
          />
        {/if}
        {#if err}
          <span class="svadmin-surface-form__err" role="alert" data-surface-form-error={field.name}>{err}</span>
        {/if}
      </div>
    {/each}
  </div>

  {#if onSubmitValues && (!typed.liveSubmit || typed.submitLabel || typed.resetLabel || isWizard)}
    <div class="svadmin-surface-form__actions">
      {#if isWizard && currentStep > 0}
        <button type="button" class="svadmin-surface-form__reset" data-surface-wizard-prev onclick={stepPrev}>
          Back
        </button>
      {/if}
      {#if isWizard && currentStep < wizardSteps.length - 1}
        <button type="button" class="svadmin-surface-form__submit" data-surface-wizard-next onclick={stepNext}>
          Next
        </button>
      {:else if !typed.liveSubmit || typed.submitLabel}
        <button type="submit" class="svadmin-surface-form__submit" data-surface-form-submit>
          {typed.submitLabel ?? 'Apply'}
        </button>
      {/if}
      {#if typed.resetLabel}
        <button type="button" class="svadmin-surface-form__reset" onclick={handleReset}>
          {typed.resetLabel}
        </button>
      {/if}
    </div>
  {/if}
</form>

<style>
  .svadmin-surface-form { display: flex; flex-direction: column; gap: 0.75rem; padding: 1rem; border: 1px solid var(--border); border-radius: 0.75rem; background: var(--card); }
  .svadmin-surface-form__title { margin: 0; color: var(--foreground); font-size: 0.9375rem; font-weight: 600; }
  .svadmin-surface-form__desc { margin: 0.25rem 0 0; color: var(--muted-foreground); font-size: 0.75rem; }
  .svadmin-surface-form__steps { display: flex; flex-wrap: wrap; gap: 0.375rem; margin: 0.5rem 0 0; padding: 0; list-style: none; }
  .svadmin-surface-form__step { padding: 0.1875rem 0.5rem; border: 1px solid var(--border); border-radius: 999px; font-size: 0.6875rem; color: var(--muted-foreground); }
  .svadmin-surface-form__step.is-active { border-color: var(--primary); color: var(--primary); font-weight: 600; }
  .svadmin-surface-form__step.is-done { background: var(--muted); color: var(--foreground); }
  .svadmin-surface-form__grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr)); gap: 0.625rem; }
  .svadmin-surface-form__field { display: flex; flex-direction: column; gap: 0.25rem; font-size: 0.75rem; color: var(--muted-foreground); }
  .svadmin-surface-form__field--wide { grid-column: 1 / -1; }
  .svadmin-surface-form__label { font-weight: 500; color: var(--foreground); }
  .svadmin-surface-form__req { color: var(--destructive); }
  .svadmin-surface-form__control, .svadmin-surface-form__textarea { padding: 0 0.5rem; border: 1px solid var(--border); border-radius: 0.375rem; background: var(--background); color: var(--foreground); font-size: 0.8125rem; }
  .svadmin-surface-form__control { height: 2rem; }
  .svadmin-surface-form__textarea { padding: 0.375rem 0.5rem; resize: vertical; }
  .svadmin-surface-form__control[aria-invalid='true'], .svadmin-surface-form__textarea[aria-invalid='true'] { border-color: var(--destructive); }
  .svadmin-surface-form__range-row, .svadmin-surface-form__file-row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.375rem; }
  .svadmin-surface-form__range-row .svadmin-surface-form__control { flex: 1; min-width: 8rem; }
  .svadmin-surface-form__file-chip { padding: 0.125rem 0.5rem; border-radius: 0.25rem; background: var(--muted); color: var(--foreground); font-family: ui-monospace, monospace; font-size: 0.6875rem; }
  .svadmin-surface-form__segmented { display: inline-flex; flex-wrap: wrap; gap: 0.25rem; padding: 0.1875rem; border: 1px solid var(--border); border-radius: 0.375rem; background: var(--muted); }
  .svadmin-surface-form__seg-btn { padding: 0.25rem 0.625rem; border: 0; border-radius: 0.25rem; background: transparent; color: var(--muted-foreground); font-size: 0.75rem; font-weight: 500; cursor: pointer; }
  .svadmin-surface-form__seg-btn.is-active { background: var(--card); color: var(--foreground); box-shadow: 0 1px 2px rgb(0 0 0 / 0.08); }
  .svadmin-surface-form__slider-row { display: flex; align-items: center; gap: 0.5rem; }
  .svadmin-surface-form__slider { flex: 1; accent-color: var(--primary); }
  .svadmin-surface-form__slider-val { min-width: 2.25rem; text-align: end; font-variant-numeric: tabular-nums; font-weight: 600; color: var(--foreground); }
  .svadmin-surface-form__err { color: var(--destructive); font-size: 0.6875rem; }
  .svadmin-surface-form__actions { display: flex; align-items: center; gap: 0.5rem; }
  .svadmin-surface-form__submit { height: 2rem; padding: 0 0.875rem; border: 0; border-radius: 0.375rem; background: var(--primary); color: var(--primary-foreground, #fff); font-size: 0.8125rem; font-weight: 500; cursor: pointer; }
  .svadmin-surface-form__reset { height: 2rem; padding: 0 0.75rem; border: 1px solid var(--border); border-radius: 0.375rem; background: transparent; color: var(--foreground); font-size: 0.8125rem; cursor: pointer; }
</style>
