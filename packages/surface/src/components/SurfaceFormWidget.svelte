<script lang="ts">
  import { untrack } from 'svelte';
  import type { SurfaceWidgetRendererProps } from '../catalog.js';
  import type { SurfaceFormWidgetProps } from '../rich-definitions.js';
  import type { JsonObject, JsonPrimitive } from '../types.js';

  let { widgetId, props, onSubmitValues }: SurfaceWidgetRendererProps = $props();
  const typed = $derived(props as unknown as SurfaceFormWidgetProps);

  function buildDefaults(fields: SurfaceFormWidgetProps['fields']): Record<string, JsonPrimitive> {
    const out: Record<string, JsonPrimitive> = {};
    for (const field of fields ?? []) {
      if (field.defaultValue !== undefined) {
        out[field.name] = field.defaultValue;
      } else if (field.kind === 'boolean') {
        out[field.name] = false;
      } else if (field.kind === 'number') {
        out[field.name] = 0;
      } else {
        out[field.name] = '';
      }
    }
    return out;
  }

  let draft = $state<Record<string, JsonPrimitive>>(untrack(() => buildDefaults(typed.fields)));
  let fieldErrors = $state<Record<string, string>>({});

  function validateForm(): boolean {
    const nextErrors: Record<string, string> = {};
    for (const field of typed.fields ?? []) {
      const val = draft[field.name];
      if (field.required && (val === null || val === undefined || val === '')) {
        nextErrors[field.name] = 'Required';
        continue;
      }
      if (field.kind === 'number' && typeof val === 'number') {
        if (field.min !== undefined && val < field.min) nextErrors[field.name] = `Min ${field.min}`;
        else if (field.max !== undefined && val > field.max) nextErrors[field.name] = `Max ${field.max}`;
      }
    }
    fieldErrors = nextErrors;
    return Object.keys(nextErrors).length === 0;
  }

  function handleSubmit(event: SubmitEvent): void {
    event.preventDefault();
    if (!validateForm()) return;
    const payload: Record<string, JsonPrimitive> = {};
    for (const field of typed.fields ?? []) {
      payload[field.name] = draft[field.name] ?? null;
    }
    onSubmitValues?.(payload as JsonObject);
  }

  function handleReset(): void {
    const next = buildDefaults(typed.fields);
    draft = next;
    fieldErrors = {};
    onSubmitValues?.(next as JsonObject);
  }
</script>

<form
  class="svadmin-surface-form"
  data-surface-widget="surface-form"
  data-widget-id={widgetId}
  onsubmit={handleSubmit}
  novalidate
>
  <div class="svadmin-surface-form__head">
    <h3 class="svadmin-surface-form__title">{typed.title}</h3>
    {#if typed.description}
      <p class="svadmin-surface-form__desc">{typed.description}</p>
    {/if}
  </div>

  <div class="svadmin-surface-form__grid">
    {#each typed.fields ?? [] as field (field.name)}
      {@const err = fieldErrors[field.name]}
      <label class="svadmin-surface-form__field" class:svadmin-surface-form__field--wide={field.kind === 'textarea'}>
        <span class="svadmin-surface-form__label">
          {field.label}{#if field.required}<span class="svadmin-surface-form__req" aria-hidden="true"> *</span>{/if}
        </span>
        {#if field.kind === 'select' && field.options}
          <select
            class="svadmin-surface-form__control"
            data-surface-form-field={field.name}
            aria-invalid={err ? 'true' : undefined}
            value={String(draft[field.name] ?? '')}
            onchange={(e) => {
              const raw = (e.currentTarget as HTMLSelectElement).value;
              const opt = field.options?.find((item) => String(item.value) === raw);
              draft = { ...draft, [field.name]: opt ? opt.value : raw };
            }}
          >
            {#each field.options as opt (`${field.name}:${opt.value}`)}
              <option value={String(opt.value)}>{opt.label}</option>
            {/each}
          </select>
        {:else if field.kind === 'boolean'}
          <input
            type="checkbox"
            data-surface-form-field={field.name}
            checked={draft[field.name] === true}
            onchange={(e) => {
              draft = { ...draft, [field.name]: (e.currentTarget as HTMLInputElement).checked };
            }}
          />
        {:else if field.kind === 'textarea'}
          <textarea
            class="svadmin-surface-form__textarea"
            data-surface-form-field={field.name}
            aria-invalid={err ? 'true' : undefined}
            placeholder={field.placeholder}
            rows={2}
            value={typeof draft[field.name] === 'string' ? (draft[field.name] as string) : ''}
            oninput={(e) => {
              draft = { ...draft, [field.name]: (e.currentTarget as HTMLTextAreaElement).value };
            }}
          ></textarea>
        {:else if field.kind === 'date'}
          <input
            type="date"
            class="svadmin-surface-form__control"
            data-surface-form-field={field.name}
            aria-invalid={err ? 'true' : undefined}
            value={typeof draft[field.name] === 'string' ? (draft[field.name] as string) : ''}
            oninput={(e) => {
              draft = { ...draft, [field.name]: (e.currentTarget as HTMLInputElement).value };
            }}
          />
        {:else if field.kind === 'number'}
          <input
            type="number"
            class="svadmin-surface-form__control"
            data-surface-form-field={field.name}
            aria-invalid={err ? 'true' : undefined}
            min={field.min}
            max={field.max}
            placeholder={field.placeholder}
            value={typeof draft[field.name] === 'number' ? String(draft[field.name]) : ''}
            oninput={(e) => {
              const raw = (e.currentTarget as HTMLInputElement).value.trim();
              draft = { ...draft, [field.name]: raw === '' ? null : Number(raw) };
            }}
          />
        {:else}
          <input
            type="text"
            class="svadmin-surface-form__control"
            data-surface-form-field={field.name}
            aria-invalid={err ? 'true' : undefined}
            placeholder={field.placeholder}
            value={typeof draft[field.name] === 'string' ? (draft[field.name] as string) : ''}
            oninput={(e) => {
              draft = { ...draft, [field.name]: (e.currentTarget as HTMLInputElement).value };
            }}
          />
        {/if}
        {#if err}
          <span class="svadmin-surface-form__err" role="alert" data-surface-form-error={field.name}>{err}</span>
        {/if}
      </label>
    {/each}
  </div>

  {#if onSubmitValues}
    <div class="svadmin-surface-form__actions">
      <button type="submit" class="svadmin-surface-form__submit" data-surface-form-submit>
        {typed.submitLabel ?? 'Apply'}
      </button>
      {#if typed.resetLabel}
        <button type="button" class="svadmin-surface-form__reset" onclick={handleReset}>
          {typed.resetLabel}
        </button>
      {/if}
    </div>
  {/if}
</form>

<style>
  .svadmin-surface-form {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    padding: 1rem;
    border: 1px solid var(--border);
    border-radius: 0.75rem;
    background: var(--card);
  }
  .svadmin-surface-form__title { margin: 0; color: var(--foreground); font-size: 0.9375rem; font-weight: 600; }
  .svadmin-surface-form__desc { margin: 0.25rem 0 0; color: var(--muted-foreground); font-size: 0.75rem; }
  .svadmin-surface-form__grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
    gap: 0.625rem;
  }
  .svadmin-surface-form__field {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-size: 0.75rem;
    color: var(--muted-foreground);
  }
  .svadmin-surface-form__field--wide { grid-column: 1 / -1; }
  .svadmin-surface-form__label { font-weight: 500; color: var(--foreground); }
  .svadmin-surface-form__req { color: var(--destructive); }
  .svadmin-surface-form__control,
  .svadmin-surface-form__textarea {
    padding: 0 0.5rem;
    border: 1px solid var(--border);
    border-radius: 0.375rem;
    background: var(--background);
    color: var(--foreground);
    font-size: 0.8125rem;
  }
  .svadmin-surface-form__control { height: 2rem; }
  .svadmin-surface-form__textarea { padding: 0.375rem 0.5rem; resize: vertical; }
  .svadmin-surface-form__control[aria-invalid='true'],
  .svadmin-surface-form__textarea[aria-invalid='true'] { border-color: var(--destructive); }
  .svadmin-surface-form__err { color: var(--destructive); font-size: 0.6875rem; }
  .svadmin-surface-form__actions { display: flex; align-items: center; gap: 0.5rem; }
  .svadmin-surface-form__submit {
    height: 2rem;
    padding: 0 0.875rem;
    border: 0;
    border-radius: 0.375rem;
    background: var(--primary);
    color: var(--primary-foreground, #fff);
    font-size: 0.8125rem;
    font-weight: 500;
    cursor: pointer;
  }
  .svadmin-surface-form__reset {
    height: 2rem;
    padding: 0 0.75rem;
    border: 1px solid var(--border);
    border-radius: 0.375rem;
    background: transparent;
    color: var(--foreground);
    font-size: 0.8125rem;
    cursor: pointer;
  }
</style>
