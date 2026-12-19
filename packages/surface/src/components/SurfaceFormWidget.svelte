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

  function handleSubmit(event: SubmitEvent): void {
    event.preventDefault();
    const payload: Record<string, JsonPrimitive> = {};
    for (const field of typed.fields ?? []) {
      payload[field.name] = draft[field.name] ?? null;
    }
    onSubmitValues?.(payload as JsonObject);
  }

  function handleReset(): void {
    const next = buildDefaults(typed.fields);
    draft = next;
    onSubmitValues?.(next as JsonObject);
  }
</script>

<form
  class="svadmin-surface-form"
  data-surface-widget="surface-form"
  data-widget-id={widgetId}
  onsubmit={handleSubmit}
>
  <div class="svadmin-surface-form__head">
    <h3 class="svadmin-surface-form__title">{typed.title}</h3>
    {#if typed.description}
      <p class="svadmin-surface-form__desc">{typed.description}</p>
    {/if}
  </div>

  <div class="svadmin-surface-form__grid">
    {#each typed.fields ?? [] as field (field.name)}
      <label class="svadmin-surface-form__field">
        <span class="svadmin-surface-form__label">{field.label}</span>
        {#if field.kind === 'select' && field.options}
          <select
            class="svadmin-surface-form__control"
            data-surface-form-field={field.name}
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
        {:else if field.kind === 'number'}
          <input
            type="number"
            class="svadmin-surface-form__control"
            data-surface-form-field={field.name}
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
            placeholder={field.placeholder}
            value={typeof draft[field.name] === 'string' ? (draft[field.name] as string) : ''}
            oninput={(e) => {
              draft = { ...draft, [field.name]: (e.currentTarget as HTMLInputElement).value };
            }}
          />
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
  .svadmin-surface-form__label { font-weight: 500; color: var(--foreground); }
  .svadmin-surface-form__control {
    height: 2rem;
    padding: 0 0.5rem;
    border: 1px solid var(--border);
    border-radius: 0.375rem;
    background: var(--background);
    color: var(--foreground);
    font-size: 0.8125rem;
  }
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
