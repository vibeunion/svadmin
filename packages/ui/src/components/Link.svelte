<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAnchorAttributes } from "svelte/elements";
  import { ExternalLink, Loader2 } from "@lucide/svelte";
  import { cn } from "../utils.js";

  type LinkStatus = "default" | "success" | "warning" | "danger" | "error";

  let {
    href,
    disabled = false,
    loading = false,
    status = "default",
    hoverable = true,
    icon = false,
    class: className,
    children,
    ...rest
  }: HTMLAnchorAttributes & {
    disabled?: boolean;
    loading?: boolean;
    status?: LinkStatus;
    hoverable?: boolean;
    icon?: boolean | Snippet;
    children?: Snippet;
  } = $props();

  const normalizedStatus = $derived(status === "error" ? "danger" : status);
  const isDisabled = $derived(disabled || loading);
</script>

<a
  {...rest}
  href={isDisabled ? undefined : href}
  aria-disabled={isDisabled ? "true" : undefined}
  aria-busy={loading ? "true" : undefined}
  data-slot="link"
  data-status={normalizedStatus}
  data-hoverable={hoverable ? "true" : undefined}
  class={cn(
    "svadmin-link inline-flex items-center gap-1 rounded-[2px] px-1 py-px text-[length:var(--svadmin-text-body)] leading-[1.5715] text-[var(--link-6,var(--primary))] no-underline transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-[var(--link-6,var(--primary))] hover:no-underline active:bg-[var(--svadmin-fill-3,var(--border))] active:transition-none focus-visible:outline-[length:var(--svadmin-focus-width,2px)] focus-visible:outline-offset-[var(--svadmin-focus-offset,2px)] focus-visible:outline-ring data-[status=danger]:text-destructive data-[status=success]:text-success data-[status=warning]:text-warning aria-disabled:pointer-events-none aria-disabled:bg-transparent aria-disabled:text-[var(--primary-light-3)] data-[status=success]:aria-disabled:text-[var(--success-light-3,var(--success-3))] data-[status=danger]:aria-disabled:text-[var(--danger-light-3,var(--danger-3))] data-[status=warning]:aria-disabled:text-[var(--warning-light-2,var(--warning-2))] aria-disabled:no-underline aria-disabled:opacity-55",
    !hoverable && "hover:bg-transparent",
    loading && "pointer-events-none opacity-60",
    className,
  )}
>
  {#if loading}
    <Loader2 class="size-3.5 shrink-0 animate-spin" aria-hidden="true" />
  {/if}
  {@render children?.()}
  {#if typeof icon === 'function'}
    {@render icon()}
  {:else if icon}
    <ExternalLink class="size-3.5 shrink-0 opacity-70" aria-hidden="true" />
  {/if}
</a>
