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
    ? 'svadmin-auth-shell--split grid min-h-screen bg-muted/20 [overflow-wrap:anywhere] lg:grid-cols-[minmax(18rem,0.72fr)_minmax(0,1.28fr)] [.layout-clean-flat[data-theme=default]&]:bg-background [.layout-clean-flat[data-theme=default]&]:text-foreground'
    : 'flex min-h-screen flex-col justify-center bg-muted/20 [overflow-wrap:anywhere] [.layout-clean-flat[data-theme=default]&]:bg-background [.layout-clean-flat[data-theme=default]&]:text-foreground'}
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
    <div class="w-full max-w-md space-y-5 [.layout-clean-flat_&]:flex [.layout-clean-flat_&]:max-w-[28.75rem] [.layout-clean-flat_&]:flex-col [.layout-clean-flat_&]:gap-8 [.layout-clean-flat_&]:space-y-0">
      <div class={showAside ? 'flex items-center gap-3 lg:hidden' : 'flex items-center justify-center gap-3'} data-svadmin-auth-brand>
        {#if brandMark}{@render brandMark()}{:else}<span data-svadmin-auth-default-mark><SvadminLogo size={36} /></span>{/if}
        <span class="text-base font-semibold text-foreground">{brand}</span>
      </div>
      <section
        class="min-w-0 rounded-lg border border-border bg-card p-5 shadow-sm sm:p-7 [.layout-clean-flat_&]:rounded-[var(--radius-md)] [.layout-clean-flat_&]:p-6 [.layout-clean-flat_&]:shadow-[var(--svadmin-surface-shadow)] [.layout-clean-flat[data-theme=default]_&]:rounded-[var(--radius)] [.layout-clean-flat[data-theme=default]_&]:shadow-[var(--svadmin-surface-shadow)] max-sm:[.layout-clean-flat_&]:p-5 [&_form]:min-w-0 [.layout-clean-flat_&_form]:grid [.layout-clean-flat_&_form]:gap-6 [.layout-clean-flat_&_form>div]:grid [.layout-clean-flat_&_form>div]:gap-2 [.layout-clean-flat_&_form>div>div:first-child:not(.svadmin-password-input):not([data-svadmin-password-input])]:flex [.layout-clean-flat_&_form>div>div:first-child:not(.svadmin-password-input):not([data-svadmin-password-input])]:items-center [.layout-clean-flat_&_form>div>div:first-child:not(.svadmin-password-input):not([data-svadmin-password-input])]:justify-between [.layout-clean-flat_&_form>div>div:first-child:not(.svadmin-password-input):not([data-svadmin-password-input])]:gap-3 [.layout-clean-flat_&_form_label]:text-sm [.layout-clean-flat_&_form_label]:font-semibold [.layout-clean-flat_&_form_label]:text-foreground [.layout-clean-flat_&_form_input]:min-h-11 [.layout-clean-flat_&_form_input]:w-full [.layout-clean-flat_&_form_input]:rounded-lg [.layout-clean-flat_&_form_input]:border [.layout-clean-flat_&_form_input]:border-border [.layout-clean-flat_&_form_input]:bg-card [.layout-clean-flat_&_form_input]:px-3 [.layout-clean-flat_&_form_input]:py-2 [.layout-clean-flat_&_form_input]:text-sm [.layout-clean-flat_&_form_input:focus-visible]:border-ring [.layout-clean-flat_&_form_input:focus-visible]:outline-[length:var(--svadmin-focus-width)] [.layout-clean-flat_&_form_input:focus-visible]:outline-offset-[var(--svadmin-focus-offset)] [.layout-clean-flat_&_form_input:focus-visible]:outline-ring [.layout-clean-flat_&_form>button[type=submit]]:min-h-11 [.layout-clean-flat_&_form>button[type=submit]]:w-full [.layout-clean-flat_&_form>button[type=submit]]:rounded-lg [.layout-clean-flat_&_form>button[type=submit]]:text-sm [.layout-clean-flat_&_form>button[type=submit]]:font-semibold"
        data-svadmin-auth-card
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
      >
        <header class="mb-6 space-y-2 [.layout-clean-flat_&]:mb-8 [.layout-clean-flat_&]:grid [.layout-clean-flat_&]:gap-2 [.layout-clean-flat_&]:space-y-0">
          <h1 id={titleId} class="text-xl font-semibold leading-tight text-foreground">{title}</h1>
          {#if description}<p id={descriptionId} class="text-sm leading-6 text-muted-foreground">{description}</p>{/if}
        </header>
        {@render children()}
      </section>
      {#if footer}<div class="text-center [.layout-clean-flat_&]:border-t [.layout-clean-flat_&]:border-border [.layout-clean-flat_&]:pt-6" data-svadmin-auth-footer>{@render footer()}</div>{/if}
    </div>
  </main>
</div>
