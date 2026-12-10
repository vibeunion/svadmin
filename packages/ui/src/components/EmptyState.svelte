<script lang="ts">
  import type { Snippet } from "svelte";
  import { PackageOpen } from "@lucide/svelte";
  import { useTranslation } from "@svadmin/core";
  import { useComponentConfig, useRenderEmpty } from "./component-config.js";
  import StatusIllustration from "./illustrations/StatusIllustration.svelte";
  import { cn } from "../utils.js";

  const i18n = useTranslation();
  const config = useComponentConfig();
  const renderEmpty = useRenderEmpty();

  let {
    title,
    description,
    image,
    imgSrc,
    imageAlt,
    imgStyle,
    icon,
    extra,
    layout = "vertical",
    illustration = "default",
    live = false,
    class: className = "",
    children,
  }: {
    title?: string;
    description?: string | boolean | Snippet;
    /** Optional illustration URL. Mirrors the reference `image` prop. */
    image?: string;
    /** Alias for `image` matching the `imgSrc` convention. */
    imgSrc?: string;
    imageAlt?: string;
    imgStyle?: string;
    /** Optional custom icon slot; ignored when `image` is set. */
    icon?: Snippet;
    /** Extra actions slot. */
    extra?: Snippet;
    layout?: "vertical" | "horizontal";
    /** Visual illustration style for vertical empty states: default vector card, search empty, or simple icon. */
    illustration?: "default" | "search" | "simple";
    /** Enable aria-live status announcements when empty state represents an active search/filter result. */
    live?: boolean;
    class?: string;
    children?: Snippet;
  } = $props();

  function textDefault(value: unknown): string | undefined {
    return typeof value === "string" ? value : undefined;
  }

  const emptyDefaults = $derived(config.empty);
  const componentEmpty = $derived(config.componentDefaults["Empty"] ?? {});
  const resolvedTitle = $derived(title ?? emptyDefaults.title ?? textDefault(componentEmpty["title"]) ?? i18n.t("empty.title"));
  const resolvedDescription = $derived(
    description === false
      ? ""
      : (description === true ? undefined : description) ?? emptyDefaults.description ?? textDefault(componentEmpty["description"]) ?? i18n.t("empty.description"),
  );
  const resolvedImage = $derived(imgSrc ?? image ?? emptyDefaults.image ?? textDefault(componentEmpty["image"]));
  const resolvedImageAlt = $derived(imageAlt ?? emptyDefaults.imageAlt ?? textDefault(componentEmpty["imageAlt"]) ?? "");
  const shouldUseRenderEmpty = $derived(
    Boolean(renderEmpty) &&
    title === undefined &&
    description === undefined &&
    image === undefined &&
    imgSrc === undefined &&
    icon === undefined &&
    extra === undefined &&
    children === undefined &&
    !emptyDefaults.title &&
    !emptyDefaults.description &&
    !textDefault(componentEmpty["title"]) &&
    !textDefault(componentEmpty["description"]),
  );
</script>

<div
  class={cn("empty-state", layout === "vertical" ? "empty-state--vertical" : "empty-state--horizontal", className)}
  data-layout={layout}
  role={live ? "status" : undefined}
  aria-live={live ? "polite" : undefined}
>
  {#if shouldUseRenderEmpty && renderEmpty}
    {@render renderEmpty()}
  {:else}
    <span class="empty-state__icon" aria-hidden="true">
      {#if resolvedImage}
        <img class="empty-state__image" src={resolvedImage} alt={resolvedImageAlt} style={imgStyle} loading="lazy" decoding="async" />
      {:else if icon}
        {@render icon()}
      {:else if layout === "vertical" && illustration !== "simple"}
        <StatusIllustration kind={illustration === "search" ? "search" : "empty"} size={88} />
      {:else}
        <PackageOpen size={layout === "vertical" ? 32 : 16} />
      {/if}
    </span>
    <div class="empty-state__body">
      <h3>{resolvedTitle}</h3>
      {#if resolvedDescription}
        {#if typeof resolvedDescription === "string"}
          <p>{resolvedDescription}</p>
        {:else}
          <div class="empty-state__description">{@render resolvedDescription()}</div>
        {/if}
      {/if}
      {#if extra}
        <div class="empty-state__action">
          {@render extra()}
        </div>
      {:else if children}
        <div class="empty-state__action">
          {@render children()}
        </div>
      {/if}
    </div>
  {/if}
</div>

<style>
  .empty-state { color: var(--foreground); }
  .empty-state--horizontal { display: flex; align-items: flex-start; gap: 12px; padding: 16px; text-align: start; }
  .empty-state--horizontal .empty-state__icon { display: flex; align-items: center; justify-content: center; flex: 0 0 32px; height: 32px; border-radius: var(--radius); background: var(--muted); color: var(--muted-foreground); overflow: hidden; }
  .empty-state--horizontal .empty-state__body { min-width: 0; flex: 1; overflow-wrap: anywhere; }
  .empty-state--horizontal h3 { margin: 0; font-size: var(--svadmin-text-body); line-height: 1.5715; font-weight: 500; letter-spacing: 0; }
  .empty-state--horizontal p { margin: 4px 0 0; font-size: var(--svadmin-text-body); line-height: 1.5715; color: var(--svadmin-text-5, var(--muted-foreground)); }
  .empty-state--horizontal .empty-state__description { margin-top: 4px; font-size: var(--svadmin-text-body); line-height: 1.5715; color: var(--svadmin-text-5, var(--muted-foreground)); }
  .empty-state--horizontal .empty-state__action { margin-top: 12px; }

  .empty-state--vertical { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 32px 16px; text-align: center; }
  .empty-state--vertical .empty-state__icon { display: flex; align-items: center; justify-content: center; width: 64px; height: 64px; border-radius: 50%; background: var(--muted); color: var(--muted-foreground); overflow: hidden; margin-bottom: 12px; }
  .empty-state--vertical .empty-state__body { display: flex; flex-direction: column; align-items: center; max-width: 24rem; }
  .empty-state--vertical h3 { margin: 0; font-size: var(--svadmin-text-section); font-weight: 600; color: var(--foreground); }
  .empty-state--vertical p { margin: 4px 0 0; font-size: var(--svadmin-text-body); color: var(--svadmin-text-5, var(--muted-foreground)); line-height: 1.5715; }
  .empty-state--vertical .empty-state__description { margin-top: 4px; font-size: var(--svadmin-text-body); color: var(--svadmin-text-5, var(--muted-foreground)); line-height: 1.5715; }
  .empty-state--vertical .empty-state__action { margin-top: 16px; }

  .empty-state__image { width: 100%; height: 100%; object-fit: contain; }
</style>
