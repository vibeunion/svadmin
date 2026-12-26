<script lang="ts">
  import type { Snippet } from "svelte";
  import { untrack } from "svelte";
  import { CircleAlert } from "@lucide/svelte";
  import { useTranslation } from "@svadmin/core/i18n";
  import { resolveSemanticAnatomy, type SemanticSlotResolver, type SemanticSlotsFor } from "../semantic-anatomy.js";
  import { hasComponentConfig, useComponentConfig } from "./component-config.js";
  import { cn } from "../utils.js";
  import { componentText, resolveComponentLocale } from "./component-messages.js";
  import Button from "./ui/button/button.svelte";
  import * as Popover from "./ui/popover/index.js";
  import PopoverContent from "./ui/popover/popover-content.svelte";
  import * as Dialog from "./ui/dialog/index.js";

  type PopconfirmPlacement =
    | "top" | "top-start" | "top-end"
    | "bottom" | "bottom-start" | "bottom-end"
    | "left" | "left-start" | "left-end"
    | "right" | "right-start" | "right-end"
    | "tl" | "tr" | "bl" | "br" | "lt" | "lb" | "rt" | "rb";

  function resolvePlacement(placement?: PopconfirmPlacement): {
    side: "top" | "bottom" | "left" | "right";
    align: "start" | "center" | "end";
  } {
    switch (placement) {
      case "tl": case "top-start": return { side: "top", align: "start" };
      case "tr": case "top-end": return { side: "top", align: "end" };
      case "bottom": return { side: "bottom", align: "center" };
      case "bl": case "bottom-start": return { side: "bottom", align: "start" };
      case "br": case "bottom-end": return { side: "bottom", align: "end" };
      case "left": return { side: "left", align: "center" };
      case "lt": case "left-start": return { side: "left", align: "start" };
      case "lb": case "left-end": return { side: "left", align: "end" };
      case "right": return { side: "right", align: "center" };
      case "rt": case "right-start": return { side: "right", align: "start" };
      case "rb": case "right-end": return { side: "right", align: "end" };
      case "top":
      default:
        return { side: "top", align: "center" };
    }
  }

  let {
    title,
    content,
    description,
    okText: okTextProp,
    cancelText: cancelTextProp,
    okType = "primary",
    risk = "light",
    placement = "top",
    icon,
    okLoading = false,
    showCancel = true,
    disabled: disabledProp,
    locale: localeProp,
    popupVisible,
    visible,
    defaultPopupVisible = false,
    defaultVisible,
    okButtonProps,
    cancelButtonProps,
    classNames,
    styles,
    style,
    onVisibleChange,
    onConfirm,
    onOk,
    onCancel,
    children,
  }: {
    title: string | Snippet;
    content?: string | Snippet;
    okText?: string;
    cancelText?: string;
    okType?: "primary" | "danger";
    /**
     * light：频繁的轻确认，仍用气泡，宽度不超过 320px。
     * irreversible：有风险或不可逆，改成对话框，不再弹出气泡。
     */
    risk?: "light" | "irreversible";
    placement?: PopconfirmPlacement;
    icon?: Snippet;
    okLoading?: boolean;
    showCancel?: boolean;
    description?: string | Snippet;
    disabled?: boolean;
    locale?: string;
    popupVisible?: boolean;
    visible?: boolean;
    defaultPopupVisible?: boolean;
    defaultVisible?: boolean;
    okButtonProps?: Record<string, unknown>;
    cancelButtonProps?: Record<string, unknown>;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<"Popconfirm">> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<"Popconfirm">> | undefined;
    style?: string;
    onVisibleChange?: (visible: boolean) => void;
    onConfirm?: ((() => Promise<unknown>) | (() => void)) | undefined;
    onOk?: (() => Promise<unknown>) | (() => void);
    onCancel?: () => void;
    children: Snippet;
  } = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const provided = hasComponentConfig();
  const effectiveDisabled = $derived(disabledProp ?? config.componentDisabled);
  const slotMap = $derived(resolveSemanticAnatomy({ component: "Popconfirm", props: { risk, placement, okType, disabled: effectiveDisabled }, baseStyles: { content: style }, configClassNames: config.semanticClassNames, configStyles: config.semanticStyles, classNames, styles }));
  const activeLocale = $derived(
    resolveComponentLocale({
      explicit: localeProp,
      configLocale: provided ? config.locale : undefined,
      i18nLocale: i18n.locale,
    })
  );
  const okText = $derived(okTextProp ?? componentText(i18n, activeLocale, "common.confirm", config.localeMessages));
  const cancelText = $derived(cancelTextProp ?? componentText(i18n, activeLocale, "common.cancel", config.localeMessages));

  const resolvedDefaultVisible = untrack(() => defaultVisible ?? defaultPopupVisible);
  let internalOpen = $state(resolvedDefaultVisible);
  let pendingConfirm = $state(false);
  let confirmError = $state("");

  function syncPopconfirmTrigger(node: HTMLElement): void {
    const interactive = node.querySelector('button, a[href], input, select, textarea, [role="button"], [tabindex]') !== null;
    if (interactive) {
      node.removeAttribute("role");
      node.removeAttribute("tabindex");
    } else {
      node.setAttribute("role", "button");
      node.tabIndex = effectiveDisabled ? -1 : 0;
    }
  }

  function popconfirmTriggerAction(node: HTMLElement, _isDisabled: boolean) {
    syncPopconfirmTrigger(node);
    const observer = new MutationObserver(() => syncPopconfirmTrigger(node));
    observer.observe(node, { childList: true, subtree: true });
    return {
      update(_isDisabled: boolean) {
        syncPopconfirmTrigger(node);
      },
      destroy() {
        observer.disconnect();
      },
    };
  }

  function handleTriggerKeydown(event: KeyboardEvent): void {
    if (effectiveDisabled) return;
    const node = event.currentTarget as HTMLElement;
    if (node.getAttribute("role") !== "button") return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      node.click();
    }
  }
  const isControlled = $derived(popupVisible !== undefined || visible !== undefined);
  const open = $derived(visible ?? popupVisible ?? internalOpen);
  const isConfirmBusy = $derived(okLoading || pendingConfirm);
  const resolvedPlacement = $derived(resolvePlacement(placement));

  function handleOpenChange(next: boolean) {
    if (pendingConfirm && !next) return;
    if (!next) confirmError = "";
    if (!isControlled) internalOpen = next;
    onVisibleChange?.(next);
  }

  async function confirm() {
    if (effectiveDisabled || isConfirmBusy) return;
    const handler = onOk ?? onConfirm;
    confirmError = "";
    if (!handler) {
      handleOpenChange(false);
      return;
    }
    try {
      const result: unknown = handler();
      if (result !== null && typeof result === "object" && "then" in result && typeof (result as PromiseLike<unknown>).then === "function") {
        pendingConfirm = true;
        await (result as PromiseLike<unknown>);
      }
      pendingConfirm = false;
      handleOpenChange(false);
    } catch (error) {
      pendingConfirm = false;
      confirmError = error instanceof Error && error.message ? error.message : componentText(i18n, activeLocale, "common.error", config.localeMessages);
    }
  }

  function cancel() {
    if (pendingConfirm) return;
    confirmError = "";
    onCancel?.();
    handleOpenChange(false);
  }
</script>

{#if risk === "irreversible"}
  <Dialog.Root open={open} onOpenChange={handleOpenChange}>
    <Dialog.Trigger disabled={effectiveDisabled}>
      {#snippet child({ props })}
        <span
          use:popconfirmTriggerAction={effectiveDisabled}
          class="svadmin-popconfirm__trigger inline-flex"
          {...props}
          aria-disabled={effectiveDisabled || undefined}
          onkeydown={handleTriggerKeydown}
        >{@render children()}</span>
      {/snippet}
    </Dialog.Trigger>
    <Dialog.Content size="sm" closeOnOverlayClick={true} data-confirm-weight="irreversible">
      <Dialog.Header>
        <Dialog.Title>
          {#if typeof title === "string"}
            {title}
          {:else if title}
            {@render title()}
          {/if}
        </Dialog.Title>
      </Dialog.Header>
      <div class="svadmin-dialog-body">
        <div class="flex items-start gap-2">
          {#if icon}
            {@render icon()}
          {:else}
            <CircleAlert class="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
          {/if}
          <div class="flex-1">
            {#if content ?? description}
              {@const bodyContent = content ?? description}
              <div class="text-xs text-muted-foreground">
                {#if typeof bodyContent === "string"}
                  {bodyContent}
                {:else if bodyContent}
                  {@render bodyContent()}
                {/if}
              </div>
            {/if}
            {#if confirmError}
              <p role="alert" class="mt-1 text-xs text-destructive">{confirmError}</p>
            {/if}
          </div>
        </div>
      </div>
      <Dialog.Footer>
        {#if showCancel}
          <Button type="button" variant="outline" size="sm" disabled={isConfirmBusy} onclick={cancel} {...cancelButtonProps}>{cancelText}</Button>
        {/if}
        <Button type="button" variant={okType === "danger" ? "destructive" : "default"} size="sm" loading={isConfirmBusy} disabled={isConfirmBusy} onclick={confirm} {...okButtonProps}>{okText}</Button>
      </Dialog.Footer>
    </Dialog.Content>
  </Dialog.Root>
{:else}
  <Popover.Root open={open} onOpenChange={handleOpenChange}>
    <Popover.Trigger disabled={effectiveDisabled}>
      {#snippet child({ props })}
        <span
          use:popconfirmTriggerAction={effectiveDisabled}
          class="svadmin-popconfirm__trigger inline-flex"
          {...props}
          aria-disabled={effectiveDisabled || undefined}
          onkeydown={handleTriggerKeydown}
        >{@render children()}</span>
      {/snippet}
    </Popover.Trigger>
    <PopoverContent
      class={cn("svadmin-popconfirm grid w-max max-w-80 gap-[var(--svadmin-space-4)] p-[var(--svadmin-space-4)]", slotMap.classes.content)}
      style={slotMap.styles.content}
      data-confirm-weight="light"
      data-placement={placement}
      side={resolvedPlacement.side}
      align={resolvedPlacement.align}
      sideOffset={8}
      showArrow={true}
    >
      <div class="flex items-start gap-2">
        {#if icon}
          {@render icon()}
        {:else}
          <CircleAlert class="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
        {/if}
        <div class="flex-1">
          <div class={cn("svadmin-popconfirm__title m-0 text-sm leading-[1.5715] text-foreground", slotMap.classes.title)} style={slotMap.styles.title}>
            {#if typeof title === "string"}
              {title}
            {:else if title}
              {@render title()}
            {/if}
          </div>
          {#if content ?? description}
            {@const bodyContent = content ?? description}
            <div class={cn("svadmin-popconfirm__content mt-1 text-xs text-muted-foreground", slotMap.classes.description)} style={slotMap.styles.description}>
              {#if typeof bodyContent === "string"}
                {bodyContent}
              {:else if bodyContent}
                {@render bodyContent()}
              {/if}
            </div>
          {/if}
          {#if confirmError}
            <p role="alert" class="mt-1 text-xs text-destructive">{confirmError}</p>
          {/if}
        </div>
      </div>
      <div class={cn("svadmin-popconfirm__actions flex justify-end gap-sv-2", slotMap.classes.actions)} style={slotMap.styles.actions}>
        {#if showCancel}
          <Button type="button" variant="outline" size="xs" disabled={isConfirmBusy} onclick={cancel} {...cancelButtonProps}>{cancelText}</Button>
        {/if}
        <Button type="button" variant={okType === "danger" ? "destructive" : "default"} size="xs" loading={isConfirmBusy} disabled={isConfirmBusy} onclick={confirm} {...okButtonProps}>{okText}</Button>
      </div>
    </PopoverContent>
  </Popover.Root>
{/if}
