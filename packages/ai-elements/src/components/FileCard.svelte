<script module lang="ts">
  import type { AIProviderDirection } from '../ai-provider-context.js';

  export type { FileCardCategory } from '../file-card-helpers.js';

  export interface FileCardProps {
    readonly name: string;
    readonly bytes?: number | undefined;
    readonly mimeType?: string | undefined;
    readonly url?: string | undefined;
    /** Optional inline text/code snippet or archive entry list for expandable preview. */
    readonly previewContent?: string | undefined;
    /** Optional archive entry names (`['src/index.ts', 'package.json']`) for archive summary preview. */
    readonly archiveEntries?: readonly string[] | undefined;
    readonly status?: 'ready' | 'uploading' | 'error' | undefined;
    readonly progressPercent?: number | undefined;
    readonly defaultExpanded?: boolean | undefined;
    readonly onDownload?: (() => void) | undefined;
    readonly onRemove?: (() => void) | undefined;
    /** 覆盖 `AIProvider` 注入的 locale / 方向。 */
    readonly locale?: string | undefined;
    readonly direction?: AIProviderDirection | undefined;
    readonly class?: string | undefined;
  }
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import { useAIProviderContext } from '../ai-provider-context.js';
  import { classifyFileCardExtension, formatFileCardBytes } from '../file-card-helpers.js';
  import { cn, safeResourceUrl } from '../utils.js';
  import {
    applyAIProviderClassPrefix,
    pickAIProviderCopy,
    resolveAIProviderDefaults,
  } from './copilot-provider-defaults.js';

  let {
    name,
    bytes,
    mimeType,
    url,
    previewContent,
    archiveEntries,
    status = 'ready',
    progressPercent,
    defaultExpanded = false,
    onDownload,
    onRemove,
    locale,
    direction,
    class: className = '',
  }: FileCardProps = $props();

  const aiContext = useAIProviderContext();
  const defaults = $derived(
    resolveAIProviderDefaults(aiContext, {
      ...(locale === undefined ? {} : { locale }),
      ...(direction === undefined ? {} : { direction }),
    }),
  );
  const statusLabels = $derived({
    uploading: pickAIProviderCopy(defaults.localeTag, { zh: '上传中', en: 'Uploading' }),
    failed: pickAIProviderCopy(defaults.localeTag, { zh: '上传失败', en: 'Upload failed' }),
    preview: pickAIProviderCopy(defaults.localeTag, { zh: '预览', en: 'Preview' }),
    hide: pickAIProviderCopy(defaults.localeTag, { zh: '收起', en: 'Hide' }),
    download: pickAIProviderCopy(defaults.localeTag, { zh: '下载', en: 'Download' }),
    category: pickAIProviderCopy(defaults.localeTag, { zh: '类型', en: 'Type' }),
  });

  let expanded = $state(untrack(() => defaultExpanded));

  const meta = $derived(classifyFileCardExtension(name, mimeType));
  const formattedSize = $derived(bytes !== undefined ? formatFileCardBytes(bytes) : null);
  const safeHref = $derived(url ? safeResourceUrl(url) : undefined);
  const hasPreview = $derived(
    Boolean(
      (previewContent && previewContent.trim().length > 0) ||
        (archiveEntries && archiveEntries.length > 0) ||
        (meta.category === 'audio' && safeHref) ||
        (meta.category === 'image' && safeHref),
    ),
  );
</script>

<article
  class={cn(applyAIProviderClassPrefix(defaults.classPrefix, 'svadmin-ai'), applyAIProviderClassPrefix(defaults.classPrefix, 'svadmin-ai-filecard'), className)}
  dir={defaults.direction}
  data-testid="svadmin-file-card"
  data-locale={defaults.localeTag}
  data-file-category={meta.category}
  data-file-status={status}
>
  <div class="svadmin-ai-filecard__main">
    <span class="svadmin-ai-filecard__badge" data-testid="file-card-badge">{meta.badgeLabel}</span>

    <div class="svadmin-ai-filecard__info">
      <div class="svadmin-ai-filecard__name" title={name} data-testid="file-card-name">{name}</div>
      <div class="svadmin-ai-filecard__meta">
        <span>{meta.category}</span>
        {#if formattedSize}
          <span aria-hidden="true">·</span>
          <span data-testid="file-card-size">{formattedSize}</span>
        {/if}
        {#if status === 'uploading'}
          <span aria-hidden="true">·</span>
          <span>{statusLabels.uploading}{progressPercent !== undefined ? ` ${progressPercent}%` : '…'}</span>
        {:else if status === 'error'}
          <span aria-hidden="true">·</span>
          <span class="svadmin-ai-filecard__err">{statusLabels.failed}</span>
        {/if}
      </div>
    </div>

    <div class="svadmin-ai-filecard__actions">
      {#if hasPreview}
        <button
          type="button"
          class="svadmin-ai-filecard__btn"
          aria-expanded={expanded}
          data-testid="file-card-preview-toggle"
          onclick={() => { expanded = !expanded; }}
        >
          {expanded ? statusLabels.hide : statusLabels.preview}
        </button>
      {/if}
      {#if onDownload}
        <button type="button" class="svadmin-ai-filecard__btn" data-testid="file-card-download" onclick={onDownload}>
          {statusLabels.download}
        </button>
      {:else if safeHref}
        <a class="svadmin-ai-filecard__btn" href={safeHref} download={name} target="_blank" rel="external noreferrer" data-testid="file-card-download-link">
          {statusLabels.download}
        </a>
      {/if}
      {#if onRemove}
        <button type="button" class="svadmin-ai-filecard__btn" aria-label="Remove {name}" data-testid="file-card-remove" onclick={onRemove}>
          ×
        </button>
      {/if}
    </div>
  </div>

  {#if expanded && hasPreview}
    <div class="svadmin-ai-filecard__preview" data-testid="file-card-preview-body">
      {#if meta.category === 'image' && safeHref}
        <img src={safeHref} alt={name} class="svadmin-ai-filecard__img" />
      {:else if meta.category === 'audio' && safeHref}
        <audio controls src={safeHref} class="svadmin-ai-filecard__audio"></audio>
      {:else if archiveEntries && archiveEntries.length > 0}
        <ul class="svadmin-ai-filecard__archive">
          {#each archiveEntries as entry (entry)}
            <li><code>{entry}</code></li>
          {/each}
        </ul>
      {:else if previewContent}
        <pre class="svadmin-ai-filecard__code"><code>{previewContent}</code></pre>
      {/if}
    </div>
  {/if}
</article>

<style>
  .svadmin-ai-filecard { border: 1px solid var(--border); border-radius: 0.5rem; background: var(--card); color: var(--foreground); overflow: hidden; }
  .svadmin-ai-filecard__main { display: flex; align-items: center; gap: 0.625rem; padding: 0.5rem 0.75rem; }
  .svadmin-ai-filecard__badge { display: inline-grid; place-items: center; min-width: 2.5rem; height: 2rem; padding: 0 0.375rem; border-radius: 0.375rem; background: color-mix(in oklch, var(--primary, #2563eb) 14%, transparent); color: var(--primary, #2563eb); font-family: ui-monospace, monospace; font-size: 0.6875rem; font-weight: 700; flex-shrink: 0; }
  .svadmin-ai-filecard__info { flex: 1; min-width: 0; }
  .svadmin-ai-filecard__name { font-size: 0.8125rem; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .svadmin-ai-filecard__meta { display: flex; align-items: center; gap: 0.3rem; font-size: 0.6875rem; color: var(--muted-foreground); }
  .svadmin-ai-filecard__err { color: var(--destructive, #dc2626); }
  .svadmin-ai-filecard__actions { display: inline-flex; align-items: center; gap: 0.25rem; flex-shrink: 0; }
  .svadmin-ai-filecard__btn { padding: 0.1875rem 0.5rem; border: 1px solid var(--border); border-radius: 0.25rem; background: var(--background, transparent); color: var(--foreground); font-size: 0.6875rem; text-decoration: none; cursor: pointer; }
  .svadmin-ai-filecard__preview { border-top: 1px solid var(--border); background: var(--muted, rgba(127, 127, 127, 0.06)); padding: 0.5rem 0.75rem; }
  .svadmin-ai-filecard__code { margin: 0; max-height: 12rem; overflow: auto; font-family: ui-monospace, monospace; font-size: 0.75rem; }
  .svadmin-ai-filecard__archive { margin: 0; padding-left: 1rem; font-size: 0.75rem; max-height: 10rem; overflow: auto; }
  .svadmin-ai-filecard__img { max-height: 12rem; width: auto; border-radius: 0.25rem; }
  .svadmin-ai-filecard__audio { width: 100%; height: 2rem; }
</style>
