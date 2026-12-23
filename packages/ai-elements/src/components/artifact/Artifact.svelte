<script module lang="ts">
  export type ArtifactKind = 'text' | 'code' | 'json' | 'html' | 'image' | 'file';
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Check, Code2, Copy, Download, ExternalLink, FileText, Maximize2, Minimize2 } from '@lucide/svelte';
  import { cn, safeResourceUrl } from '../../utils.js';

  interface Props {
    title?: string;
    description?: string;
    content?: string;
    kind?: ArtifactKind;
    language?: string;
    url?: string;
    downloadName?: string;
    open?: boolean;
    class?: string;
    children?: Snippet;
    oncopy?: (content: string) => void;
    ondownload?: (content: string) => void;
  }

  let {
    title,
    description,
    content = '',
    kind = 'text',
    language,
    url,
    downloadName = 'artifact.txt',
    open = $bindable(true),
    class: className = '',
    children,
    oncopy,
    ondownload,
  }: Props = $props();

  const artifactId = $props.id();
  let copied = $state(false);
  const isCodeLike = $derived(kind === 'code' || kind === 'json');
  const safeArtifactUrl = $derived(safeResourceUrl(url));
  const safeImageUrl = $derived(kind === 'image' ? safeResourceUrl(url ?? content) : undefined);

  function copyWithTextarea(value: string): boolean {
    if (typeof document === 'undefined') return false;
    const area = document.createElement('textarea');
    area.value = value;
    area.setAttribute('readonly', 'true');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const succeeded = document.execCommand('copy');
    area.remove();
    return succeeded;
  }

  async function copyContent() {
    if (!content) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(content);
      } catch {
        if (!copyWithTextarea(content)) return;
      }
    } else if (!copyWithTextarea(content)) return;
    copied = true;
    oncopy?.(content);
    setTimeout(() => { copied = false; }, 1600);
  }

  function downloadContent() {
    if (typeof document === 'undefined' || typeof URL === 'undefined') return;
    const blob = new Blob([content], { type: kind === 'json' ? 'application/json' : 'text/plain' });
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = downloadName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
    ondownload?.(content);
  }

  const iconBtnClass = 'svadmin-ai-artifact__icon-button inline-flex size-[30px] cursor-pointer items-center justify-center rounded-[2px] border border-border bg-transparent text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
</script>

<article
  class={cn('svadmin-ai-artifact grid gap-3 overflow-hidden rounded-[4px] border border-border bg-card text-card-foreground', className)}
  aria-labelledby={children ? undefined : `${artifactId}-title`}
  data-slot="artifact"
>
  {#if children}
    {@render children()}
  {:else}
  <header class="svadmin-ai-artifact__header flex flex-col items-start justify-between gap-3 px-3.5 py-3 sm:flex-row">
    <div class="svadmin-ai-artifact__heading flex min-w-0 items-start gap-2">
      <span class="svadmin-ai-artifact__icon inline-flex flex-none text-primary" aria-hidden="true">{#if isCodeLike}<Code2 size={16} />{:else if kind === 'image'}<ExternalLink size={16} />{:else}<FileText size={16} />{/if}</span>
      <div class="min-w-0">
        <h3 id={`${artifactId}-title`} class="m-0 truncate text-[13.5px] font-semibold text-foreground" title={title ?? 'Artifact'}>{title ?? 'Artifact'}</h3>
        {#if description}<p class="m-0 mt-0.5 text-xs leading-snug text-muted-foreground">{description}</p>{/if}
      </div>
    </div>
    <div class="svadmin-ai-artifact__actions flex flex-none gap-1 self-end sm:self-auto">
      {#if (content && isCodeLike) || (content && kind === 'text')}<button class={iconBtnClass} type="button" aria-label={copied ? 'Copied' : 'Copy artifact'} title={copied ? 'Copied' : 'Copy artifact'} onclick={copyContent}>{#if copied}<Check size={15} aria-hidden="true" />{:else}<Copy size={15} aria-hidden="true" />{/if}</button>{/if}
      {#if content && kind !== 'image'}<button class={iconBtnClass} type="button" aria-label="Download artifact" title="Download artifact" onclick={downloadContent}><Download size={15} aria-hidden="true" /></button>{/if}
      <button class={iconBtnClass} type="button" aria-expanded={open} aria-controls={`${artifactId}-body`} aria-label={open ? 'Collapse artifact' : 'Expand artifact'} title={open ? 'Collapse artifact' : 'Expand artifact'} onclick={() => { open = !open; }}>{#if open}<Minimize2 size={15} aria-hidden="true" />{:else}<Maximize2 size={15} aria-hidden="true" />{/if}</button>
    </div>
  </header>

  {#if open}
    <div id={`${artifactId}-body`} class="svadmin-ai-artifact__body relative grid gap-2 border-t border-border p-3.5">
      {#if kind === 'image' && safeImageUrl}
        <img class="svadmin-ai-artifact__image m-auto block max-h-[32rem] max-w-full rounded-[4px] object-contain" src={safeImageUrl} alt={title ?? 'Artifact'} />
      {:else if kind === 'html'}
        <iframe class="svadmin-ai-artifact__html min-h-64 w-full rounded-[4px] border border-border bg-background" title={title ?? 'Artifact'} srcdoc={content} sandbox=""></iframe>
      {:else if safeArtifactUrl}
        <a class="svadmin-ai-artifact__link inline-flex items-center gap-1.5 text-[13px] text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" href={safeArtifactUrl} target="_blank" rel="external noreferrer">Open artifact <ExternalLink size={14} aria-hidden="true" /></a>
      {:else if content}
        <pre class={cn('svadmin-ai-artifact__content m-0 max-h-[28rem] overflow-auto rounded-[2px] bg-[var(--svadmin-fill-1,var(--muted))] p-3 text-[13px] leading-relaxed text-foreground [overflow-wrap:anywhere]', isCodeLike ? 'svadmin-ai-artifact__content--code border border-border whitespace-pre' : 'whitespace-pre-wrap')}><code class="font-mono">{content}</code></pre>
      {:else}
        <p class="svadmin-ai-artifact__empty m-0 text-center text-xs text-muted-foreground">No artifact content.</p>
      {/if}
      {#if language && isCodeLike}<span class="svadmin-ai-artifact__language absolute right-4 bottom-4 rounded-[2px] bg-background px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">{language}</span>{/if}
    </div>
  {/if}
  {/if}
</article>
