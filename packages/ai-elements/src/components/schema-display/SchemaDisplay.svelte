<script module lang="ts">
  export interface SchemaDefinition {
    title?: string;
    description?: string;
    type?: string | string[];
    format?: string;
    properties?: Record<string, SchemaDefinition>;
    items?: SchemaDefinition | SchemaDefinition[];
    required?: string[];
    enum?: unknown[];
    default?: unknown;
    examples?: unknown[];
    $ref?: string;
    allOf?: SchemaDefinition[];
    anyOf?: SchemaDefinition[];
    oneOf?: SchemaDefinition[];
    additionalProperties?: boolean | SchemaDefinition;
    [key: string]: unknown;
  }

  export interface SchemaRow {
    id: string;
    name: string;
    path: string;
    depth: number;
    schema: SchemaDefinition;
    required: boolean;
  }
</script>

<script lang="ts">
  import { definedReactiveOptions } from '@svadmin/core/options';

  import type { Snippet } from 'svelte';
  import { Braces, ChevronDown } from '@lucide/svelte';
  import { cn } from '../../utils.js';
  import SchemaDisplayContent from './SchemaDisplayContent.svelte';
  import SchemaDisplayDescription from './SchemaDisplayDescription.svelte';
  import SchemaDisplayHeader from './SchemaDisplayHeader.svelte';
  import SchemaDisplayMethod from './SchemaDisplayMethod.svelte';
  import SchemaDisplayParameters from './SchemaDisplayParameters.svelte';
  import SchemaDisplayPath from './SchemaDisplayPath.svelte';
  import SchemaDisplayRequest from './SchemaDisplayRequest.svelte';
  import SchemaDisplayResponse from './SchemaDisplayResponse.svelte';

  interface Props {
    schema?: SchemaDefinition;
    method?: import('./context.svelte.js').HttpMethod;
    path?: string;
    description?: string;
    parameters?: import('./context.svelte.js').SchemaParameter[];
    requestBody?: import('./context.svelte.js').SchemaProperty[];
    responseBody?: import('./context.svelte.js').SchemaProperty[];
    title?: string;
    rootName?: string;
    filter?: string;
    open?: boolean;
    class?: string;
    row?: Snippet<[SchemaRow]>;
    children?: Snippet;
    onpathclick?: (row: SchemaRow) => void;
  }

  let {
    schema = {},
    method = 'GET',
    path = '',
    description,
    parameters,
    requestBody,
    responseBody,
    title,
    rootName = 'root',
    filter = $bindable(''),
    open = $bindable(true),
    class: className = '',
    row: rowSnippet,
    children,
    onpathclick,
  }: Props = $props();

  import { provideSchemaDisplayContext } from './context.svelte.js';

  let showDescriptions = $state(true);
  const resolvedTitle = $derived(title ?? schema.title ?? 'Schema');
  const rows = $derived(flattenSchema(schema, rootName));
  const visibleRows = $derived(filter.trim()
    ? rows.filter((row) => `${row.path} ${row.schema.description ?? ''} ${schemaType(row.schema)}`.toLowerCase().includes(filter.trim().toLowerCase()))
    : rows);
  const endpointMode = $derived(Boolean(path || description || parameters?.length || requestBody?.length || responseBody?.length));
  provideSchemaDisplayContext(definedReactiveOptions({
    get method() { return method; },
    get path() { return path; },
    get description() { return description; },
    get parameters() { return parameters; },
    get requestBody() { return requestBody; },
    get responseBody() { return responseBody; },
  }));

  function flattenSchema(root: SchemaDefinition, name: string): SchemaRow[] {
    const result: SchemaRow[] = [];
    const seen = new WeakSet<object>();

    function visit(current: SchemaDefinition, currentName: string, path: string, depth: number, required: boolean): void {
      result.push({ id: path, name: currentName, path, depth, schema: current, required });
      if (seen.has(current)) return;
      seen.add(current);

      const requiredNames = new Set(current.required ?? []);
      for (const [propertyName, propertySchema] of Object.entries(current.properties ?? {})) {
        visit(propertySchema, propertyName, `${path}.${propertyName}`, depth + 1, requiredNames.has(propertyName));
      }
      const items = Array.isArray(current.items) ? current.items : current.items ? [current.items] : [];
      items.forEach((item, index) => visit(item, `item${items.length > 1 ? ` ${index + 1}` : ''}`, `${path}[${index}]`, depth + 1, true));
      (['allOf', 'anyOf', 'oneOf'] as const).forEach((keyword) => {
        current[keyword]?.forEach((entry, index) => visit(entry, `${keyword} ${index + 1}`, `${path}.${keyword}[${index}]`, depth + 1, false));
      });
    }

    visit(root, name, name, 1, true);
    return result;
  }

  function schemaType(value: SchemaDefinition): string {
    if (value.$ref) return value.$ref.split('/').at(-1) ?? '$ref';
    const type = Array.isArray(value.type) ? value.type.join(' | ') : value.type;
    return [type ?? (value.properties ? 'object' : 'unknown'), value.format].filter(Boolean).join(' · ');
  }

  function compactValue(value: unknown): string {
    try {
      const serialized = JSON.stringify(value);
      return serialized === undefined ? String(value) : serialized;
    } catch {
      return String(value);
    }
  }
</script>

{#if children}
<section class={cn('svadmin-ai-schema-display svadmin-ai-schema-display--compound overflow-hidden rounded-lg border border-border bg-card text-card-foreground', className)} data-slot="schema-display">{@render children()}</section>
{:else if endpointMode}
<section class={cn('svadmin-ai-schema-display svadmin-ai-schema-display--compound overflow-hidden rounded-lg border border-border bg-card text-card-foreground', className)} data-slot="schema-display">
  <SchemaDisplayHeader><SchemaDisplayMethod /><SchemaDisplayPath /></SchemaDisplayHeader>
  {#if description}<SchemaDisplayDescription />{/if}
  <SchemaDisplayContent>
    {#if parameters?.length}<SchemaDisplayParameters />{/if}
    {#if requestBody?.length}<SchemaDisplayRequest />{/if}
    {#if responseBody?.length}<SchemaDisplayResponse />{/if}
  </SchemaDisplayContent>
</section>
{:else}
<details class={cn('svadmin-ai-schema-display group/schema rounded-lg border border-border bg-card text-card-foreground', className)} {open} ontoggle={(event) => { open = (event.currentTarget as HTMLDetailsElement).open; }}>
  <summary class="svadmin-ai-schema-display__summary flex cursor-pointer list-none items-center justify-between gap-3 px-3 py-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
    <span class="inline-flex items-center gap-2 text-[0.82rem]"><ChevronDown class="transition-transform duration-150 group-open/schema:rotate-180" size={15} aria-hidden="true" /><Braces size={15} aria-hidden="true" /><strong>{resolvedTitle}</strong></span>
    <small class="text-[0.7rem] text-muted-foreground">{rows.length} fields</small>
  </summary>
  <div class="svadmin-ai-schema-display__content border-t border-border p-2.5">
    <div class="svadmin-ai-schema-display__toolbar mb-2.5 flex items-center gap-3">
      <label class="min-w-0 flex-1"><span class="svadmin-ai__sr-only sr-only">Filter schema fields</span><input class="svadmin-ai__input min-h-8 w-full rounded-md border border-input bg-background px-2 py-1 text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" type="search" bind:value={filter} placeholder="Filter fields" /></label>
      <label class="svadmin-ai-schema-display__toggle inline-flex flex-none items-center gap-1.5 text-[0.72rem] text-muted-foreground"><input type="checkbox" bind:checked={showDescriptions} /> Descriptions</label>
    </div>
    {#if schema.description && showDescriptions}<p class="svadmin-ai-schema-display__description mt-1 mb-2.5 text-xs leading-relaxed text-muted-foreground">{schema.description}</p>{/if}
    <div class="svadmin-ai-schema-display__rows grid gap-1" aria-label={`${resolvedTitle} fields`}>
      {#each visibleRows as schemaRow (schemaRow.id)}
        <button type="button" class="svadmin-ai-schema-display__row grid w-full cursor-pointer grid-cols-[minmax(8rem,1fr)_auto] items-baseline gap-x-3 gap-y-1 rounded-md border-0 bg-transparent py-2 pr-2 pl-[calc(0.55rem+var(--schema-depth)*0.9rem)] text-left text-inherit [font:inherit] hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" style={`--schema-depth: ${schemaRow.depth - 1}`} onclick={() => onpathclick?.(schemaRow)}>
          {#if rowSnippet}
            {@render rowSnippet(schemaRow)}
          {:else}
            <span class="svadmin-ai-schema-display__field flex min-w-0 items-center gap-1.5">
              <strong class="truncate text-xs">{schemaRow.name}</strong>
              {#if schemaRow.required}<span class="svadmin-ai-schema-display__required text-[0.64rem] font-semibold text-destructive">required</span>{/if}
            </span>
            <code class="text-[0.7rem] text-primary">{schemaType(schemaRow.schema)}</code>
            {#if schemaRow.schema.enum?.length}<small class="text-[0.68rem] text-muted-foreground">enum {schemaRow.schema.enum.map(compactValue).join(', ')}</small>{/if}
            {#if schemaRow.schema.default !== undefined}<small class="text-[0.68rem] text-muted-foreground">default {compactValue(schemaRow.schema.default)}</small>{/if}
            {#if showDescriptions && schemaRow.schema.description}<p class="col-span-full mt-0.5 mb-0 text-[0.7rem] leading-[1.45] text-muted-foreground">{schemaRow.schema.description}</p>{/if}
          {/if}
        </button>
      {:else}
        <p class="svadmin-ai-schema-display__empty m-0 p-3 text-center text-[0.78rem] text-muted-foreground">No fields match this filter.</p>
      {/each}
    </div>
  </div>
</details>
{/if}
