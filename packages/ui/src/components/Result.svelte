<script lang="ts">
  import type { Snippet } from "svelte";
  import { resolveSizeToken, useComponentConfig } from "./component-config.js";
  import { cn } from "../utils.js";
  import {
    CheckCircle2,
    XCircle,
    AlertTriangle,
    Info,
    ShieldAlert,
    FileQuestion,
    ServerCrash,
  } from "@lucide/svelte";

  export type ResultStatus = "success" | "error" | "info" | "warning" | "403" | "404" | "500";

  let {
    status = "info",
    title,
    subtitle = "",
    subTitle,
    icon,
    extra,
    class: className = "",
    children,
  }: {
    status?: ResultStatus;
    title?: string | Snippet;
    subtitle?: string | Snippet;
    subTitle?: string | Snippet;
    icon?: Snippet;
    extra?: Snippet;
    class?: string;
    children?: Snippet;
  } = $props();

  const statusIcons = {
    success: CheckCircle2,
    error: XCircle,
    info: Info,
    warning: AlertTriangle,
    "403": ShieldAlert,
    "404": FileQuestion,
    "500": ServerCrash,
  } as const;

  const statusToneClasses: Record<ResultStatus, string> = {
    success: "text-success",
    error: "text-destructive",
    info: "text-primary",
    warning: "text-warning",
    "403": "text-warning",
    "404": "text-muted-foreground",
    "500": "text-destructive",
  };

  const config = useComponentConfig();
  const resolvedSize = $derived(resolveSizeToken(undefined, config));
  const IconComp = $derived(statusIcons[status] ?? Info);
  const iconToneClass = $derived(statusToneClasses[status] ?? "text-primary");
  const resolvedSubtitle = $derived(subTitle ?? subtitle);
</script>

<section class={cn("svadmin-result", className)} data-status={status} data-size={resolvedSize}>
  <div class={`svadmin-result__icon ${iconToneClass}`} aria-hidden="true">
    {#if icon}
      {@render icon()}
    {:else}
      <IconComp class="size-12" />
    {/if}
  </div>
  {#if title}
    <h2 class="svadmin-result__title">
      {#if typeof title === "string"}
        {title}
      {:else}
        {@render (title as Snippet)()}
      {/if}
    </h2>
  {/if}
  {#if resolvedSubtitle}
    <p class="svadmin-result__subtitle">
      {#if typeof resolvedSubtitle === "string"}
        {resolvedSubtitle}
      {:else}
        {@render (resolvedSubtitle as Snippet)()}
      {/if}
    </p>
  {/if}
  {#if extra || children}
    <div class="svadmin-result__extra" data-slot="result-extra">
      {#if extra}
        {@render extra()}
      {:else if children}
        {@render children()}
      {/if}
    </div>
  {/if}
</section>
