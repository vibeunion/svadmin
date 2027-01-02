<script lang="ts">
  import type { FieldDefinition } from '@svadmin/core/kernel';
  import type { Snippet } from 'svelte';
  import { readGpuiInputValue } from '../bridge.js';
  import { isMultilineGpuiField, resolveFieldOptions } from '../field-utils.js';
  import type { DesktopWorkbench } from '../workbench.svelte.js';

  interface FieldSlotContext {
    field: FieldDefinition;
    value: string | boolean;
    error: string | undefined;
    onChange: (value: string | boolean) => void;
  }

  interface Props {
    workbench: DesktopWorkbench;
    field?: Snippet<[FieldSlotContext]> | undefined;
  }

  let { workbench, field: fieldSlot }: Props = $props();

  const heading = $derived(
    workbench.viewMode === 'edit'
      ? `Edit ${workbench.activeResource?.label ?? 'Record'} #${String(workbench.activeRecordId ?? '')}`
      : `Create ${workbench.activeResource?.label ?? 'Record'}`,
  );

  function inputTypeFor(definition: FieldDefinition): string {
    switch (definition.type) {
      case 'password':
        return 'password';
      case 'email':
        return 'email';
      case 'url':
        return 'url';
      default:
        return 'text';
    }
  }

  function draftString(key: string): string {
    const val = workbench.formDraft[key];
    return typeof val === 'string' ? val : val === true ? 'true' : '';
  }

  function draftBool(key: string): boolean {
    return workbench.formDraft[key] === true;
  }
</script>

<div
  class="form-shell"
  data-svadmin-component="GpuiAutoForm"
  data-svadmin-resource={workbench.activeResourceName ?? ''}
  data-testid="gpui-auto-form"
>
  <div class="form-header">
    <div class="form-title">{heading}</div>
    <button
      type="button"
      class="btn"
      data-testid="gpui-form-back-btn"
      onclick={() => workbench.backToList()}
    >
      Back
    </button>
  </div>

  {#if workbench.formSubmitError}
    <div class="error-banner" role="alert" data-testid="gpui-form-submit-error">
      {workbench.formSubmitError}
    </div>
  {/if}

  <div class="form-body">
    {#each workbench.formFields as definition (definition.key)}
      {@const options = resolveFieldOptions(definition)}
      {@const fieldError = workbench.formErrors[definition.key]}
      <div
        class="field-group"
        data-svadmin-field={definition.key}
        data-testid={`gpui-field-${definition.key}`}
      >
        <div class="field-label-row">
          <div class="field-label">
            {definition.label}{definition.required === true ? ' *' : ''}
          </div>
          {#if definition.description}
            <div class="field-desc">{definition.description}</div>
          {/if}
        </div>

        {#if fieldSlot}
          {@render fieldSlot({
            field: definition,
            value: workbench.formDraft[definition.key] ?? (definition.type === 'boolean' ? false : ''),
            error: fieldError,
            onChange: (next) => workbench.setFieldValue(definition.key, next),
          })}
        {:else if definition.type === 'boolean'}
          <button
            type="button"
            role="switch"
            aria-checked={draftBool(definition.key)}
            class={draftBool(definition.key) ? 'toggle-btn toggle-btn-on' : 'toggle-btn'}
            data-testid={`gpui-input-${definition.key}`}
            onclick={() => workbench.setFieldValue(definition.key, !draftBool(definition.key))}
          >
            {draftBool(definition.key) ? 'Enabled' : 'Disabled'}
          </button>
        {:else if options.length > 0 && (definition.type === 'select' || definition.type === 'radio' || definition.type === 'radioButton' || definition.type === 'segmented')}
          <div class="pill-group" data-testid={`gpui-input-${definition.key}`}>
            {#each options as option (option.value)}
              {@const selected = draftString(definition.key) === option.value}
              <button
                type="button"
                disabled={option.disabled}
                class={selected ? 'pill-btn pill-btn-active' : 'pill-btn'}
                data-testid={`gpui-option-${definition.key}-${option.value}`}
                onclick={() => workbench.setFieldValue(definition.key, option.value)}
              >
                {option.label}
              </button>
            {/each}
          </div>
        {:else if isMultilineGpuiField(definition)}
          <textarea
            class={fieldError ? 'textarea textarea-error' : 'textarea'}
            aria-label={definition.label}
            data-testid={`gpui-input-${definition.key}`}
            value={draftString(definition.key)}
            oninput={(event) => workbench.setFieldValue(definition.key, readGpuiInputValue(event))}
          ></textarea>
        {:else}
          <input
            class={fieldError ? 'input input-error' : 'input'}
            type={inputTypeFor(definition)}
            aria-label={definition.label}
            data-testid={`gpui-input-${definition.key}`}
            value={draftString(definition.key)}
            oninput={(event) => workbench.setFieldValue(definition.key, readGpuiInputValue(event))}
          />
        {/if}

        {#if fieldError}
          <div class="field-error" data-testid={`gpui-error-${definition.key}`}>
            {fieldError}
          </div>
        {/if}
      </div>
    {/each}
  </div>

  <div class="form-footer">
    <button
      type="button"
      class="btn"
      data-testid="gpui-form-cancel-btn"
      onclick={() => workbench.backToList()}
    >
      Cancel
    </button>
    <button
      type="button"
      class="btn btn-primary"
      disabled={workbench.isSubmitting}
      data-testid="gpui-form-save-btn"
      onclick={() => void workbench.submitForm()}
    >
      {workbench.isSubmitting ? 'Saving…' : 'Save'}
    </button>
  </div>
</div>

<style>
  .form-shell {
    display: flex;
    flex-direction: column;
    flex: 1;
    width: 100%;
    height: 100%;
    background-color: var(--sv-gpui-panel);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-border);
    border-radius: 4px;
    overflow: hidden;
  }

  .form-header {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    padding: 12px 16px;
    border-bottom-width: 1px;
    border-bottom-style: solid;
    border-bottom-color: var(--sv-gpui-border);
  }

  .form-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--sv-gpui-ink);
  }

  .error-banner {
    margin: 12px 16px 0px 16px;
    padding: 8px 12px;
    font-size: 13px;
    color: var(--sv-gpui-danger);
    background-color: var(--sv-gpui-danger-wash);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-danger);
    border-radius: 4px;
  }

  .form-body {
    display: flex;
    flex-direction: column;
    gap: 14px;
    flex: 1;
    padding: 16px;
    overflow-y: auto;
  }

  .field-group {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .field-label-row {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .field-label {
    font-size: 13px;
    font-weight: 600;
    color: var(--sv-gpui-ink);
  }

  .field-desc {
    font-size: 12px;
    color: var(--sv-gpui-muted);
  }

  .input {
    width: 100%;
    padding: 8px 10px;
    font-size: 13px;
    color: var(--sv-gpui-ink);
    background-color: var(--sv-gpui-bg);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-border);
    border-radius: 4px;
  }

  .input-error {
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-danger);
  }

  .textarea {
    width: 100%;
    min-height: 96px;
    padding: 8px 10px;
    font-size: 13px;
    color: var(--sv-gpui-ink);
    background-color: var(--sv-gpui-bg);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-border);
    border-radius: 4px;
  }

  .textarea-error {
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-danger);
  }

  .toggle-btn {
    align-self: flex-start;
    padding: 6px 12px;
    font-size: 12px;
    color: var(--sv-gpui-muted);
    background-color: var(--sv-gpui-raised);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-border);
    border-radius: 4px;
  }

  .toggle-btn-on {
    color: var(--sv-gpui-success);
    background-color: var(--sv-gpui-success-wash);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-success);
  }

  .pill-group {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    gap: 6px;
  }

  .pill-btn {
    padding: 6px 12px;
    font-size: 12px;
    color: var(--sv-gpui-ink);
    background-color: var(--sv-gpui-raised);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-border);
    border-radius: 4px;
  }

  .pill-btn:hover {
    background-color: var(--sv-gpui-raised-hover);
  }

  .pill-btn-active {
    color: var(--sv-gpui-on-accent);
    background-color: var(--sv-gpui-accent);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-accent);
  }

  .field-error {
    font-size: 12px;
    color: var(--sv-gpui-danger);
  }

  .form-footer {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
    padding: 12px 16px;
    background-color: var(--sv-gpui-bg);
    border-top-width: 1px;
    border-top-style: solid;
    border-top-color: var(--sv-gpui-border);
  }

  .btn {
    padding: 6px 14px;
    font-size: 13px;
    color: var(--sv-gpui-ink);
    background-color: var(--sv-gpui-raised);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-border);
    border-radius: 4px;
  }

  .btn:hover {
    background-color: var(--sv-gpui-raised-hover);
  }

  .btn-primary {
    color: var(--sv-gpui-on-accent);
    background-color: var(--sv-gpui-accent);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-accent);
  }
</style>
