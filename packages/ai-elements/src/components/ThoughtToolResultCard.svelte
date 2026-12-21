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
  <div class="svadmin-tool-card" data-testid="thought-custom-tool-card-{node.key}" data-tool-name={toolName}>
    <CustomRenderer {toolName} {node} input={node.input} output={node.output} {locale} />
  </div>
{:else if structuredShape.kind === 'table'}
  <div class="svadmin-tool-card svadmin-tool-card--table" data-testid="thought-structured-table-{node.key}">
    <div class="svadmin-tool-card__head">
      <span>{locale === 'zh' ? '结构化结果表' : 'Result Records'}</span>
      <span class="svadmin-tool-card__count">{structuredShape.totalCount} rows</span>
    </div>
    <div class="svadmin-tool-card__scroll">
      <table>
        <thead>
          <tr>
            {#each structuredShape.columns as col (col)}
              <th>{col}</th>
            {/each}
          </tr>
        </thead>
        <tbody>
          {#each structuredShape.rows as row, rIdx (`r:${rIdx}`)}
            <tr>
              {#each structuredShape.columns as col (col)}
                <td>{row[col] === null || row[col] === undefined ? '—' : String(row[col])}</td>
              {/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </div>
{:else if structuredShape.kind === 'file'}
  <div class="svadmin-tool-card svadmin-tool-card--file" data-testid="thought-structured-file-{node.key}">
    <strong class="svadmin-tool-card__filename">{structuredShape.fileName}</strong>
    <span class="svadmin-tool-card__meta">
      {structuredShape.mimeType ?? 'application/octet-stream'}
      {#if structuredShape.sizeBytes !== undefined}
        · {Math.max(1, Math.round(structuredShape.sizeBytes / 1024))} KB
      {/if}
    </span>
    {#if structuredShape.summary}
      <p class="svadmin-tool-card__summary">{structuredShape.summary}</p>
    {/if}
  </div>
{:else if structuredShape.kind === 'metrics'}
  <dl class="svadmin-tool-card svadmin-tool-card--metrics" data-testid="thought-structured-metrics-{node.key}">
    {#each structuredShape.entries as entry (entry.key)}
      <div class="svadmin-tool-card__kv">
        <dt>{entry.key}</dt>
        <dd>{entry.value}</dd>
      </div>
    {/each}
  </dl>
{:else}
  <pre>{formatRaw(node.output)}</pre>
{/if}

<style>
  .svadmin-tool-card {
    border: 1px solid var(--border);
    border-radius: 0.375rem;
    background: var(--card);
    padding: 0.375rem 0.5rem;
    font-size: 0.6875rem;
  }
  .svadmin-tool-card__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 0.25rem;
    font-weight: 600;
  }
  .svadmin-tool-card__count,
  .svadmin-tool-card__meta {
    color: var(--muted-foreground);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.625rem;
  }
  .svadmin-tool-card__scroll { overflow-x: auto; }
  .svadmin-tool-card table {
    width: 100%;
    border-collapse: collapse;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.625rem;
  }
  .svadmin-tool-card th,
  .svadmin-tool-card td {
    padding: 0.1875rem 0.375rem;
    border-bottom: 1px solid var(--border);
    text-align: start;
    white-space: nowrap;
  }
  .svadmin-tool-card th { color: var(--muted-foreground); font-weight: 600; }
  .svadmin-tool-card--file { display: flex; flex-direction: column; gap: 0.15rem; }
  .svadmin-tool-card__filename { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  .svadmin-tool-card__summary { margin: 0.15rem 0 0; color: var(--muted-foreground); }
  .svadmin-tool-card--metrics {
    margin: 0;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(6.5rem, 1fr));
    gap: 0.25rem 0.5rem;
  }
  .svadmin-tool-card__kv { display: flex; flex-direction: column; }
  .svadmin-tool-card__kv dt { color: var(--muted-foreground); font-size: 0.625rem; }
  .svadmin-tool-card__kv dd {
    margin: 0;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-weight: 600;
    color: var(--foreground);
    overflow: hidden;
    text-overflow: ellipsis;
  }
  pre {
    margin: 0;
    max-height: 8rem;
    overflow: auto;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.6875rem;
    white-space: pre-wrap;
    word-break: break-word;
  }
</style>
