<script module lang="ts">
  import type { AIProviderDirection } from '../ai-provider-context.js';

  export type { FileCardCategory } from '../file-card-helpers.js';

  export interface FileCardProps {
    readonly name: string;
    readonly bytes?: number | undefined;
    readonly mimeType?: string | undefined;
    readonly url?: string | undefined;
    readonly previewContent?: string | undefined;
    readonly archiveEntries?: readonly string[] | undefined;
    readonly status?: 'ready' | 'uploading' | 'error' | undefined;
    readonly progressPercent?: number | undefined;
    readonly defaultExpanded?: boolean | undefined;
    readonly onDownload?: (() => void) | undefined;
    readonly onRemove?: (() => void) | undefined;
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
  });

  let expanded = $state(untrack(() => defaultExpanded));

  const meta = $derived(classifyFileCardExtension(name, mimeType));
  const formattedSize = $derived(bytes !== undefined ? formatFileCardBytes(bytes) : null);
  const safeHref = $derived(url ? safeResourceUrl(url) : undefined);
  const clampedPct = $derived(
    typeof progressPercent === 'number' && Number.isFinite(progressPercent)
      ? Math.max(0, Math.min(100, Math.round(progressPercent)))
      : null,
  );
  const hasPreview = $derived(
    Boolean(
      (previewContent && previewContent.trim().length > 0) ||
        (archiveEntries && archiveEntries.length > 0) ||
        (meta.category === 'audio' && safeHref) ||
        (meta.category === 'image' && safeHref),
    ),
  );
  const btnCls =
    'svadmin-ai-filecard__btn inline-flex items-center justify-center rounded-[2px] border border-border bg-background px-2 py-0.5 text-[11px] text-foreground no-underline transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] cursor-pointer';
</script>

<article
  class={cn(
    applyAIProviderClassPrefix(defaults.classPrefix, 'svadmin-ai'), 'min-w-0',
    applyAIProviderClassPrefix(defaults.classPrefix, 'svadmin-ai-filecard'),
    'overflow-hidden rounded-lg border border-border bg-card text-foreground',
    className,
  )}
  dir={defaults.direction}
  data-testid="svadmin-file-card"
  data-locale={defaults.localeTag}
  data-file-category={meta.category}
  data-file-status={status}
>
  <div class="svadmin-ai-filecard__main flex items-center gap-2.5 px-3 py-2">
    <span
      class="svadmin-ai-filecard__badge inline-grid h-8 min-w-10 shrink-0 place-items-center rounded-md bg-primary/14 px-1.5 font-mono text-[11px] font-bold text-primary"
      data-testid="file-card-badge"
    >
      {meta.badgeLabel}
    </span>

    <div class="svadmin-ai-filecard__info min-w-0 flex-1">
      <div
        class="svadmin-ai-filecard__name truncate text-[13px] font-semibold text-foreground"
        title={name}
        data-testid="file-card-name"
      >
        {name}
      </div>
      <div class="svadmin-ai-filecard__meta flex items-center gap-1 text-[11px] text-muted-foreground">
        <span>{meta.category}</span>
        {#if formattedSize}
          <span aria-hidden="true">·</span>
          <span class="tabular-nums" data-testid="file-card-size">{formattedSize}</span>
        {/if}
        {#if status === 'uploading'}
          <span aria-hidden="true">·</span>
          <span class="tabular-nums">{statusLabels.uploading}{clampedPct !== null ? ` ${clampedPct}%` : '…'}</span>
        {:else if status === 'error'}
          <span aria-hidden="true">·</span>
          <span class="svadmin-ai-filecard__err text-destructive">{statusLabels.failed}</span>
        {/if}
      </div>
    </div>

    <div class="svadmin-ai-filecard__actions inline-flex shrink-0 items-center gap-1">
      {#if hasPreview}
        <button
          type="button"
          class={btnCls}
          aria-expanded={expanded}
          data-testid="file-card-preview-toggle"
          onclick={() => {
            expanded = !expanded;
          }}
        >
          {expanded ? statusLabels.hide : statusLabels.preview}
        </button>
      {/if}
      {#if onDownload}
        <button type="button" class={btnCls} data-testid="file-card-download" onclick={onDownload}>
          {statusLabels.download}
        </button>
      {:else if safeHref}
        <a
          class={btnCls}
          href={safeHref}
          download={name}
          target="_blank"
          rel="external noreferrer"
          data-testid="file-card-download-link"
        >
          {statusLabels.download}
        </a>
      {/if}
      {#if onRemove}
        <button
          type="button"
          class={btnCls}
          aria-label="Remove {name}"
          data-testid="file-card-remove"
          onclick={onRemove}
        >
          ×
        </button>
      {/if}
    </div>
  </div>

  {#if status === 'uploading' && clampedPct !== null}
    <div
      class="h-1 w-full overflow-hidden bg-muted"
      role="progressbar"
      aria-valuenow={clampedPct}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div class="h-full bg-primary transition-all duration-150" style="width: {clampedPct}%"></div>
    </div>
  {/if}

  {#if expanded && hasPreview}
    <div
      class="svadmin-ai-filecard__preview border-t border-border bg-muted/40 px-3 py-2"
      data-testid="file-card-preview-body"
    >
      {#if meta.category === 'image' && safeHref}
        <img src={safeHref} alt={name} class="svadmin-ai-filecard__img max-h-48 w-auto rounded-[4px]" />
      {:else if meta.category === 'audio' && safeHref}
        <audio controls src={safeHref} class="svadmin-ai-filecard__audio h-8 w-full"></audio>
      {:else if archiveEntries && archiveEntries.length > 0}
        <ul class="svadmin-ai-filecard__archive m-0 max-h-40 overflow-auto ps-4 text-xs">
          {#each archiveEntries as entry (entry)}
            <li><code>{entry}</code></li>
          {/each}
        </ul>
      {:else if previewContent}
        <pre class="svadmin-ai-filecard__code m-0 max-h-48 overflow-auto font-mono text-xs"><code>{previewContent}</code></pre>
      {/if}
    </div>
  {/if}
</article>
