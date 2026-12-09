<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { FieldDefinition } from '@svadmin/core';
  import TemplatePageShell from './TemplatePageShell.svelte';
  import { Button } from '../ui/button/index.js';
  import { Input } from '../ui/input/index.js';
  import { Label } from '../ui/label/index.js';
  import * as Card from '../ui/card/index.js';

  interface Props {
    title: string;
    description?: string;
    actions?: Snippet;
    form?: Snippet;
    footer?: Snippet;
    fields?: FieldDefinition[];
    values?: Record<string, unknown>;
    onsubmit?: (values: Record<string, unknown>) => void | Promise<void>;
    oncancel?: () => void;
    submitText?: string;
    cancelText?: string;
    pageId?: string;
    width?: 'narrow' | 'default' | 'wide';
  }

  let {
    title,
    description,
    actions,
    form,
    footer,
    fields = [],
    values = $bindable<Record<string, unknown>>({}),
    onsubmit,
    oncancel,
    submitText = 'Submit',
    cancelText = 'Cancel',
    pageId = 'basic-form',
    width = 'narrow',
  }: Props = $props();

  let validationError = $state('');

  async function handleSubmit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    validationError = '';
    for (const field of fields) {
      if (field.required && (values[field.key] === undefined || String(values[field.key]).trim() === '')) {
        validationError = `${field.label} is required`;
        return;
      }
    }
    await onsubmit?.({ ...values });
  }
</script>

{#snippet dataForm()}
  <Card.Card>
    <Card.CardContent class="p-5">
      <form class="space-y-4" onsubmit={handleSubmit}>
        {#if validationError}
          <p class="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive" role="alert">
            {validationError}
          </p>
        {/if}
        {#each fields as field (field.key)}
          {@const fieldId = `basic-form-${field.key}`}
          <div class="space-y-1.5">
            <Label for={fieldId}>
              {field.label}{#if field.required}<span class="ms-1 text-destructive">*</span>{/if}
            </Label>
            {#if field.type === 'textarea'}
              <textarea
                id={fieldId}
                class="flex min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
                value={String(values[field.key] ?? '')}
                oninput={(e) => { values = { ...values, [field.key]: (e.target as HTMLTextAreaElement).value }; }}
              ></textarea>
            {:else if field.type === 'select' && field.options?.length}
              <select
                id={fieldId}
                class="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
                value={String(values[field.key] ?? '')}
                onchange={(e) => { values = { ...values, [field.key]: (e.target as HTMLSelectElement).value }; }}
              >
                <option value="">Select…</option>
                {#each field.options as opt (opt.value)}
                  <option value={String(opt.value)}>{opt.label}</option>
                {/each}
              </select>
            {:else if field.type === 'number'}
              <Input
                id={fieldId}
                type="number"
                value={typeof values[field.key] === 'number' ? (values[field.key] as number) : values[field.key] ? Number(values[field.key]) : undefined}
                oninput={(e) => { values = { ...values, [field.key]: Number((e.target as HTMLInputElement).value) }; }}
              />
            {:else if field.type === 'email'}
              <Input
                id={fieldId}
                type="email"
                value={String(values[field.key] ?? '')}
                oninput={(e) => { values = { ...values, [field.key]: (e.target as HTMLInputElement).value }; }}
              />
            {:else if field.type === 'password'}
              <Input
                id={fieldId}
                type="password"
                value={String(values[field.key] ?? '')}
                oninput={(e) => { values = { ...values, [field.key]: (e.target as HTMLInputElement).value }; }}
              />
            {:else}
              <Input
                id={fieldId}
                type="text"
                value={String(values[field.key] ?? '')}
                oninput={(e) => { values = { ...values, [field.key]: (e.target as HTMLInputElement).value }; }}
              />
            {/if}
            {#if field.description}
              <p class="text-xs text-muted-foreground">{field.description}</p>
            {/if}
          </div>
        {/each}
        <div class="flex items-center justify-end gap-2 pt-2">
          {#if oncancel}
            <Button type="button" variant="outline" onclick={oncancel}>{cancelText}</Button>
          {/if}
          <Button type="submit">{submitText}</Button>
        </div>
      </form>
    </Card.CardContent>
  </Card.Card>
{/snippet}

<TemplatePageShell
  {title}
  {...(description ? { description } : {})}
  {...(actions ? { actions } : {})}
  primary={form ?? dataForm}
  {...(footer ? { footer } : {})}
  {pageId}
  {width}
  primaryLabel="Form"
/>
