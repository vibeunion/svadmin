<script lang="ts">
  import type { Snippet } from "svelte";
  import { useTranslation } from "@svadmin/core/i18n";
  import {
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from "../semantic-anatomy.js";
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
    classNames,
    styles,
    style,
    class: className = "",
    children,
  }: {
    status?: ResultStatus;
    title?: string | Snippet;
    subtitle?: string | Snippet;
    subTitle?: string | Snippet;
    icon?: Snippet;
    extra?: Snippet;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<"Result">> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<"Result">> | undefined;
    style?: string;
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
  const slotMap = $derived(
    resolveSemanticAnatomy({
      component: "Result",
      props: { status, size: resolvedSize },
      baseStyles: { root: style },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles,
    }),
  );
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

<section
  class={cn("svadmin-result grid justify-items-center gap-0 px-8 pt-8 pb-6 text-center", slotMap.classes.root, className)}
  style={slotMap.styles.root}
  data-status={status}
  data-size={resolvedSize}
>
  <div class={cn(`svadmin-result__icon mb-4 flex items-center justify-center ${iconToneClass}`, slotMap.classes.icon)} style={slotMap.styles.icon} aria-hidden="true">
    {#if icon}
      {@render icon()}
    {:else if status === "403" || status === "404" || status === "500"}
      <StatusIllustration kind={status} size={132} />
    {:else}
      <IconComp class="size-12" />
    {/if}
  </div>
  {#if resolvedTitle}
    <h2 class={cn("svadmin-result__title m-0 text-sm font-medium leading-[1.5715] text-foreground", slotMap.classes.title)} style={slotMap.styles.title}>
      {#if typeof resolvedTitle === "string"}
        {resolvedTitle}
      {:else}
        {@render (resolvedTitle as Snippet)()}
      {/if}
    </h2>
  {/if}
  {#if resolvedSubtitle}
    <p class={cn("svadmin-result__subtitle m-0 max-w-xl text-sm leading-[1.5715] text-muted-foreground", slotMap.classes.subtitle)} style={slotMap.styles.subtitle}>
      {#if typeof resolvedSubtitle === "string"}
        {resolvedSubtitle}
      {:else}
        {@render (resolvedSubtitle as Snippet)()}
      {/if}
    </p>
  {/if}
  {#if extra || children}
    <div class={cn("svadmin-result__extra mt-5 flex flex-wrap items-center justify-center gap-3", slotMap.classes.extra)} style={slotMap.styles.extra} data-slot="result-extra">
      {#if extra}
        {@render extra()}
      {:else if children}
        {@render children()}
      {/if}
    </div>
  {/if}
</section>
