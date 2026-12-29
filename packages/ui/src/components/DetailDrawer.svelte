<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';
  import { useTranslation } from '@svadmin/core/i18n';
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cn, type WithElementRef } from "../utils.js";
  import * as Sheet from "./ui/sheet/index.js";
  import StatusBadge from "./content/StatusBadge.svelte";

  type Props = WithElementRef<HTMLAttributes<HTMLDivElement>, HTMLDivElement> & {
    open?: boolean;
    title?: string;
    titleId?: string;
    description?: string;
    descriptionId?: string;
    closeLabel?: string;
    statusLabel?: string;
    statusTone?: 'neutral' | 'success' | 'warning' | 'danger' | 'info';
    side?: "left" | "right";
    width?: number | string;
    resizable?: boolean;
    minSize?: number;
    maxSize?: number;
    storageKey?: string;
    onClose?: () => void;
    onCloseRequest?: (close: () => void) => void;
    children?: Snippet;
    footer?: Snippet;
    extra?: Snippet;
  };

  let {
    open = $bindable(false),
    title = "",
    description = "",
    side = "right",
    width = "max-w-md w-full sm:max-w-lg",
    resizable,
    minSize,
    maxSize,
    storageKey,
    ref = $bindable(null),
    class: className,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledby,
    "aria-describedby": ariaDescribedby,
    titleId,
    descriptionId,
    closeLabel,
    statusLabel = "",
    statusTone = 'neutral',
    onClose,
    onCloseRequest,
    children,
    footer,
    extra,
    ...restProps
  }: Props = $props();

  const i18n = useTranslation();
  const resolvedCloseLabel = $derived(closeLabel ?? i18n.t('common.close'));
  const isUtilityWidth = $derived(typeof width === "string" && !/^\d+(?:\.\d+)?(?:px|rem|em|vw|vh|%)?$/.test(width.trim()));
  const explicitSheetWidth = $derived(isUtilityWidth ? undefined : width);

  function handleClose() {
    open = false;
    onClose?.();
  }
</script>

<Sheet.Root
  bind:ref
  bind:open
  {side}
  onClose={handleClose}
  {...definedOptions({
    onCloseRequest,
    resizable,
    minSize,
    maxSize,
    storageKey,
    width: explicitSheetWidth,
  })}
  closeLabel={resolvedCloseLabel}
  class={cn("gap-0 p-0 overflow-hidden max-[26.25rem]:w-full max-[26.25rem]:max-w-none max-[26.25rem]:gap-3 max-[26.25rem]:p-4 max-[26.25rem]:data-[side=right]:inset-x-0 max-[26.25rem]:data-[side=right]:border-x-0 max-[26.25rem]:data-[side=left]:inset-x-0 max-[26.25rem]:data-[side=left]:border-x-0", isUtilityWidth ? width : undefined, className)}
  data-svadmin-component="DetailDrawer"
  role="dialog"
  aria-modal="true"
  aria-label={(ariaLabelledby || titleId) ? ariaLabel : (ariaLabel || title || i18n.t('common.detail'))}
  aria-labelledby={ariaLabelledby || (titleId ? titleId : undefined)}
  aria-describedby={ariaDescribedby || (descriptionId ? descriptionId : undefined)}
  {...restProps}
>
  <Sheet.Content class="flex h-full flex-col gap-0 p-0">
    {#if title || description || statusLabel || extra}
      <Sheet.Header class="svadmin-detail-drawer__header shrink-0 border-b border-border py-[var(--svadmin-space-4,1rem)] ps-[var(--svadmin-space-5,1.5rem)] pe-12 max-[26.25rem]:py-3 max-[26.25rem]:ps-3 max-[26.25rem]:pe-12">
        <div class="flex items-start justify-between gap-4">
          <div class="flex min-w-0 flex-1 flex-col gap-1.5">
            {#if title}
              <Sheet.Title id={titleId}>{title}</Sheet.Title>
            {/if}
            {#if description}
              <Sheet.Description id={descriptionId}>{description}</Sheet.Description>
            {/if}
          </div>
          {#if statusLabel || extra}
            <div class="flex shrink-0 items-center gap-2">
              {#if statusLabel}<StatusBadge status={statusTone} label={statusLabel} />{/if}
              {#if extra}{@render extra()}{/if}
            </div>
          {/if}
        </div>
      </Sheet.Header>
    {/if}

    <div class="svadmin-detail-drawer__content flex-1 overflow-y-auto overscroll-contain p-6 max-[26.25rem]:px-3">
      {#if children}
        {@render children()}
      {/if}
    </div>

    {#if footer}
      <Sheet.Footer class="svadmin-detail-drawer__footer mt-auto shrink-0 border-t border-border px-6 py-4 max-[26.25rem]:px-3">
        {@render footer()}
      </Sheet.Footer>
    {/if}
  </Sheet.Content>
</Sheet.Root>
