<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { resolveSemanticAnatomy } from '../../copilot-panel-helpers.js';
  import { cn } from '../../utils.js';
  import { providePromptInputHoverCard } from './context.svelte.js';

  type HoverCardSlot = 'trigger' | 'content' | 'arrow';
  type HoverCardSemanticResolver =
    | Partial<Readonly<Record<HoverCardSlot, string | undefined>>>
    | ((ctx: { readonly props: Readonly<Record<string, unknown>> }) => Partial<Readonly<Record<HoverCardSlot, string | undefined>>> | undefined);

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class' | 'style'> {
    open?: boolean;
    defaultOpen?: boolean;
    class?: string;
    style?: string;
    classNames?: HoverCardSemanticResolver;
    styles?: HoverCardSemanticResolver;
    children?: Snippet;
  }

  const HOVER_CARD_SLOTS = ['trigger', 'content', 'arrow'] as const;

  let {
    open = $bindable(false),
    defaultOpen = false,
    class: className = '',
    style: rootStyle,
    classNames,
    styles,
    children,
    ...rest
  }: Props = $props();

  const slotMap = $derived(
    resolveSemanticAnatomy({
      component: 'HoverCard',
      slots: HOVER_CARD_SLOTS,
      props: { open },
      baseStyle: rootStyle,
      classNames,
      styles,
    }),
  );

  let initialized = false;
  $effect.pre(() => {
    if (!initialized) {
      initialized = true;
      if (defaultOpen) open = true;
    }
  });
  function setOpen(next: boolean): void {
    open = next;
  }
  providePromptInputHoverCard({ get open() { return open; }, setOpen });
</script>

<div
  {...rest}
  style={slotMap.styles.trigger}
  class={cn('relative inline-flex', slotMap.classes.trigger, className)}
  data-slot="prompt-input-hover-card"
  onfocusin={() => setOpen(true)}
  onfocusout={(event) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
  }}
  onmouseenter={() => setOpen(true)}
  onmouseleave={() => setOpen(false)}
>
  {@render children?.()}
</div>
