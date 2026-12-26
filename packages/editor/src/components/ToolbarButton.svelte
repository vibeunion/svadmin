<script module lang="ts">
  export const EDITOR_TOOLBAR_BTN_CLASS =
    'svadmin-toolbar-btn relative inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-[var(--editor-fg,var(--foreground))] transition-colors duration-150 ease-out hover:bg-muted/70 active:enabled:scale-95 disabled:cursor-not-allowed disabled:opacity-40 data-[active=true]:bg-primary/10 data-[active=true]:text-[var(--editor-primary,var(--primary))] data-[active=true]:after:absolute data-[active=true]:after:bottom-0.5 data-[active=true]:after:left-1/2 data-[active=true]:after:h-0.5 data-[active=true]:after:w-3 data-[active=true]:after:-translate-x-1/2 data-[active=true]:after:rounded-[1px] data-[active=true]:after:bg-[var(--editor-primary,var(--primary))] [&_svg]:h-4 [&_svg]:w-4 motion-reduce:transition-none motion-reduce:active:scale-100';

  export const EDITOR_POPOVER_SURFACE_CLASS =
    'svadmin-color-picker z-50 animate-svadmin-menu-in motion-reduce:animate-none rounded-lg border border-[var(--editor-border,var(--border))] bg-popover p-2 shadow-popup motion-reduce:animate-none';

  export const EDITOR_LINK_INPUT_CLASS =
    'svadmin-link-input h-[30px] min-w-60 rounded-md border border-[var(--editor-border,var(--border))] bg-[var(--editor-bg,var(--background))] px-2 text-[13px] text-[var(--editor-fg,var(--foreground))] outline-none transition-colors duration-150 ease-out focus:border-[var(--editor-ring,var(--ring))]';
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';

  let { active = false, disabled = false, title = '', class: className = '', onclick, children }: {
    active?: boolean;
    disabled?: boolean;
    title?: string;
    class?: string;
    onclick?: () => void;
    children: Snippet;
  } = $props();
</script>

<button
  type="button"
  class="{EDITOR_TOOLBAR_BTN_CLASS}{className ? ` ${className}` : ''}"
  data-active={active}
  {disabled}
  {title}
  aria-pressed={active}
  aria-label={title}
  onclick={(e) => {
    e.preventDefault();
    onclick?.();
  }}
>
  {@render children()}
</button>
