<script lang="ts">
  import type { Snippet } from 'svelte';
  import SvadminLogo from './SvadminLogo.svelte';

  interface Props {
    brand: string;
    title: string;
    description?: string;
    children: Snippet;
    footer?: Snippet;
    brandMark?: Snippet;
    showAside?: boolean;
  }

  let { brand, title, description, children, footer, brandMark, showAside = true }: Props = $props();
  const generatedId = $props.id();
  const titleId = `svadmin-auth-title-${generatedId}`;
  const descriptionId = `${titleId}-description`;
</script>

<div
  class={showAside
    ? 'svadmin-auth-shell--split grid min-h-screen bg-muted/20 [overflow-wrap:anywhere] lg:grid-cols-[minmax(18rem,0.72fr)_minmax(0,1.28fr)]'
    : 'flex min-h-screen flex-col justify-center bg-muted/20 [overflow-wrap:anywhere]'}
  data-svadmin-auth-page
>
  {#if showAside}
    <aside class="svadmin-auth-aside max-lg:[display:none] min-w-0 flex-col justify-between border-e border-border bg-card p-10 lg:flex xl:p-12" data-svadmin-auth-aside>
      <div class="flex items-center gap-3" data-svadmin-auth-brand>
        {#if brandMark}{@render brandMark()}{:else}<span data-svadmin-auth-default-mark><SvadminLogo size={40} /></span>{/if}
        <span class="text-lg font-semibold text-foreground">{brand}</span>
      </div>
      <div class="max-w-sm space-y-3"><h2 class="text-2xl font-semibold leading-tight text-foreground">{title}</h2>{#if description}<p class="text-sm leading-6 text-muted-foreground">{description}</p>{/if}</div>
      <p class="text-xs text-muted-foreground">{brand}</p>
    </aside>
  {/if}
  <main class="flex min-w-0 items-center justify-center p-5 sm:p-8 lg:p-12 [&>div]:min-w-0" data-svadmin-auth-main>
    <div class="w-full max-w-md space-y-5">
      <div class={showAside ? 'flex items-center gap-3 lg:hidden' : 'flex items-center justify-center gap-3'} data-svadmin-auth-brand>
        {#if brandMark}{@render brandMark()}{:else}<span data-svadmin-auth-default-mark><SvadminLogo size={36} /></span>{/if}
        <span class="text-base font-semibold text-foreground">{brand}</span>
      </div>
      <section
        class="min-w-0 rounded-lg border border-border bg-card p-5 shadow-sm sm:p-7 [&_form]:min-w-0"
        data-svadmin-auth-card
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
      >
        <header class="mb-6 space-y-2">
          <h1 id={titleId} class="text-xl font-semibold leading-tight text-foreground">{title}</h1>
          {#if description}<p id={descriptionId} class="text-sm leading-6 text-muted-foreground">{description}</p>{/if}
        </header>
        {@render children()}
      </section>
      {#if footer}<div class="text-center" data-svadmin-auth-footer>{@render footer()}</div>{/if}
    </div>
  </main>
</div>
