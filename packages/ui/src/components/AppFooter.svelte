<script lang="ts">
  import type { Snippet } from 'svelte';
  import { cn } from '../utils.js';

  export interface FooterLink {
    label: string;
    href?: string;
    external?: boolean;
    onclick?: () => void;
  }

  export interface FooterColumn {
    title: string;
    links: FooterLink[];
  }

  interface Props {
    /** Bottom-line copyright text. */
    copyright?: string;
    /** Flat links rendered in the bottom bar. */
    links?: FooterLink[];
    /** Link columns rendered above the bottom bar. */
    columns?: FooterColumn[];
    ariaLabel?: string;
    class?: string;
    children?: Snippet;
  }

  let {
    copyright,
    links = [],
    columns = [],
    ariaLabel = 'Footer',
    class: className = '',
    children,
  }: Props = $props();
</script>

<footer class={cn('svadmin-app-footer grid gap-6 border-t border-border bg-card p-6 text-[13px] text-muted-foreground', className)} data-slot="app-footer" aria-label={ariaLabel}>
  {#if columns.length}
    <div class="svadmin-app-footer__columns grid grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] gap-6">
      {#each columns as column (column.title)}
        <nav class="svadmin-app-footer__column grid gap-2.5" aria-label={column.title}>
          <h2 class="svadmin-app-footer__heading m-0 text-[13px] font-semibold text-foreground">{column.title}</h2>
          <ul class="svadmin-app-footer__list m-0 grid list-none gap-1.5 p-0">
            {#each column.links as link (link.label)}
              <li>
                {#if link.href}
                  <a
                    class="svadmin-app-footer__link cursor-pointer border-0 bg-transparent p-0 text-inherit no-underline transition-colors hover:text-foreground hover:underline hover:underline-offset-[0.2em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    href={link.href}
                    rel={link.external ? 'noreferrer noopener' : undefined}
                    target={link.external ? '_blank' : undefined}
                  >{link.label}</a>
                {:else}
                  <button class="svadmin-app-footer__link cursor-pointer border-0 bg-transparent p-0 text-inherit no-underline transition-colors hover:text-foreground hover:underline hover:underline-offset-[0.2em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" type="button" onclick={() => link.onclick?.()}>{link.label}</button>
                {/if}
              </li>
            {/each}
          </ul>
        </nav>
      {/each}
    </div>
  {/if}

  {#if children}<div class="svadmin-app-footer__content">{@render children()}</div>{/if}

  {#if copyright || links.length}
    <div class="svadmin-app-footer__bar flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-muted-foreground">
      {#if copyright}<span class="svadmin-app-footer__copyright">{copyright}</span>{/if}
      {#if links.length}
        <ul class="svadmin-app-footer__list svadmin-app-footer__list--inline m-0 flex list-none flex-wrap gap-4 p-0">
          {#each links as link (link.label)}
            <li>
              {#if link.href}
                <a
                  class="svadmin-app-footer__link cursor-pointer border-0 bg-transparent p-0 text-inherit no-underline transition-colors hover:text-foreground hover:underline hover:underline-offset-[0.2em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  href={link.href}
                  rel={link.external ? 'noreferrer noopener' : undefined}
                  target={link.external ? '_blank' : undefined}
                >{link.label}</a>
              {:else}
                <button class="svadmin-app-footer__link cursor-pointer border-0 bg-transparent p-0 text-inherit no-underline transition-colors hover:text-foreground hover:underline hover:underline-offset-[0.2em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" type="button" onclick={() => link.onclick?.()}>{link.label}</button>
              {/if}
            </li>
          {/each}
        </ul>
      {/if}
    </div>
  {/if}
</footer>
