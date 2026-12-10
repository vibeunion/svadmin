<script lang="ts">
  import type { Snippet } from "svelte";
  import { useTranslation } from "@svadmin/core/i18n";
  import { resolveSizeToken, useComponentConfig } from "./component-config.js";
  import StatusIllustration from "./illustrations/StatusIllustration.svelte";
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
    subtitle,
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

  const i18n = useTranslation();
  const config = useComponentConfig();
  const resolvedSize = $derived(resolveSizeToken(undefined, config));
  const IconComp = $derived(statusIcons[status] ?? Info);
  const iconToneClass = $derived(statusToneClasses[status] ?? "text-primary");
  const defaultTitles = $derived({
    "403": "403",
    "404": "404",
    "500": "500",
  });
  const defaultSubtitles = $derived({
    "403": i18n.t("exception.403"),
    "404": i18n.t("exception.404"),
    "500": i18n.t("exception.500"),
  });
  const resolvedTitle = $derived(
    title ?? (status === "403" || status === "404" || status === "500" ? defaultTitles[status] : undefined),
  );
  const resolvedSubtitle = $derived(
    subTitle ?? subtitle ?? (status === "403" || status === "404" || status === "500" ? defaultSubtitles[status] : ""),
  );
</script>

<section class={cn("svadmin-result", className)} data-status={status} data-size={resolvedSize}>
  <div class={`svadmin-result__icon ${iconToneClass}`} aria-hidden="true">
    {#if icon}
      {@render icon()}
    {:else if status === "403" || status === "404" || status === "500"}
      <StatusIllustration kind={status} size={132} />
    {:else}
      <IconComp class="size-12" />
    {/if}
  </div>
  {#if resolvedTitle}
    <h2 class="svadmin-result__title">
      {#if typeof resolvedTitle === "string"}
        {resolvedTitle}
      {:else}
        {@render (resolvedTitle as Snippet)()}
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
