<script lang="ts">
  import {
    classifyStructuredToolOutput,
    extractToolNameFromThoughtNode,
    type ThoughtToolRendererRegistry,
  } from '../copilot-tool-cards.js';
  import type { ThoughtChainNode } from '../thought-chain.js';

  interface Props {
    readonly node: ThoughtChainNode;
    readonly toolRenderers?: ThoughtToolRendererRegistry;
    readonly locale?: 'en' | 'zh';
    readonly enableStructuredCards?: boolean;
  }

  let {
    node,
    toolRenderers,
    locale = 'zh',
    enableStructuredCards = true,
  }: Props = $props();

  const toolName = $derived(extractToolNameFromThoughtNode(node));
  const CustomRenderer = $derived(
    toolRenderers
      ? (Object.hasOwn(toolRenderers, toolName)
          ? toolRenderers[toolName]
          : Object.hasOwn(toolRenderers, '*')
            ? toolRenderers['*']
            : undefined)
      : undefined,
  );
  const structuredShape = $derived(
    enableStructuredCards ? classifyStructuredToolOutput(node.output) : { kind: 'raw' as const },
  );

  function formatRaw(val: unknown): string {
    if (typeof val === 'string') return val;
    try {
      return JSON.stringify(val, null, 2);
    } catch {
      return String(val);
    }
  }
</script>

{#if CustomRenderer}
  <div
    class="svadmin-tool-card rounded-[4px] border border-border bg-card px-2 py-1.5 text-[11px]"
    data-testid="thought-custom-tool-card-{node.key}"
    data-tool-name={toolName}
  >
    <CustomRenderer {toolName} {node} input={node.input} output={node.output} {locale} />
  </div>
{:else if structuredShape.kind === 'table'}
  <div
    class="svadmin-tool-card svadmin-tool-card--table rounded-[4px] border border-border bg-card px-2 py-1.5 text-[11px]"
    data-testid="thought-structured-table-{node.key}"
  >
    <div class="svadmin-tool-card__head mb-1 flex items-center justify-between font-semibold">
      <span>{locale === 'zh' ? '结构化结果表' : 'Result Records'}</span>
      <span class="svadmin-tool-card__count font-mono text-[10px] tabular-nums text-muted-foreground">
        {structuredShape.totalCount} rows
      </span>
    </div>
    <div class="svadmin-tool-card__scroll overflow-x-auto">
      <table class="w-full border-collapse font-mono text-[10px]">
        <thead>
          <tr>
            {#each structuredShape.columns as col (col)}
              <th class="whitespace-nowrap border-b border-border px-1.5 py-1 text-start font-semibold text-muted-foreground">
                {col}
              </th>
            {/each}
          </tr>
        </thead>
        <tbody>
          {#each structuredShape.rows as row, rIdx (`r:${rIdx}`)}
            <tr>
              {#each structuredShape.columns as col (col)}
                <td class="whitespace-nowrap border-b border-border px-1.5 py-1 text-start text-foreground">
                  {row[col] === null || row[col] === undefined ? '—' : String(row[col])}
                </td>
              {/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </div>
{:else if structuredShape.kind === 'file'}
  <div
    class="svadmin-tool-card svadmin-tool-card--file flex flex-col gap-0.5 rounded-[4px] border border-border bg-card px-2 py-1.5 text-[11px]"
    data-testid="thought-structured-file-{node.key}"
  >
    <strong class="svadmin-tool-card__filename font-mono text-foreground">{structuredShape.fileName}</strong>
    <span class="svadmin-tool-card__meta font-mono text-[10px] tabular-nums text-muted-foreground">
      {structuredShape.mimeType ?? 'application/octet-stream'}
      {#if structuredShape.sizeBytes !== undefined}
        · {Math.max(1, Math.round(structuredShape.sizeBytes / 1024))} KB
      {/if}
    </span>
    {#if structuredShape.summary}
      <p class="svadmin-tool-card__summary mt-0.5 mb-0 text-muted-foreground">{structuredShape.summary}</p>
    {/if}
  </div>
{:else if structuredShape.kind === 'metrics'}
  <dl
    class="svadmin-tool-card svadmin-tool-card--metrics m-0 grid grid-cols-[repeat(auto-fit,minmax(6.5rem,1fr))] gap-x-2 gap-y-1 rounded-[4px] border border-border bg-card px-2 py-1.5 text-[11px]"
    data-testid="thought-structured-metrics-{node.key}"
  >
    {#each structuredShape.entries as entry (entry.key)}
      <div class="svadmin-tool-card__kv flex min-w-0 flex-col">
        <dt class="text-[10px] text-muted-foreground">{entry.key}</dt>
        <dd class="m-0 truncate font-mono font-semibold tabular-nums text-foreground">{entry.value}</dd>
      </div>
    {/each}
  </dl>
{:else}
  <pre class="m-0 max-h-32 overflow-auto font-mono text-[11px] whitespace-pre-wrap break-words text-foreground">{formatRaw(node.output)}</pre>
{/if}
