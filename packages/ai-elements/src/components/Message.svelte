<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import type { ChatMessage } from '../contracts.js';

  export type BubbleSlot = 'root' | 'avatar' | 'header' | 'content' | 'footer' | 'extra';
  export type BubbleSemanticResolver =
    | Partial<Readonly<Record<BubbleSlot, string | undefined>>>
    | ((ctx: { readonly props: Readonly<Record<string, unknown>> }) => Partial<Readonly<Record<BubbleSlot, string | undefined>>> | undefined);

  export type MessageProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class' | 'style'> & {
    from: ChatMessage['role'];
    class?: string;
    style?: string;
    classNames?: BubbleSemanticResolver;
    styles?: BubbleSemanticResolver;
    children?: Snippet;
  };
</script>

<script lang="ts">
  import { resolveSemanticAnatomy } from '../copilot-panel-helpers.js';
  import { cn } from '../utils.js';

  const BUBBLE_SLOTS = ['root', 'avatar', 'header', 'content', 'footer', 'extra'] as const;

  let {
    from,
    id,
    class: className = '',
    style: rootStyle,
    classNames,
    styles,
    children,
    ...rest
  }: MessageProps = $props();

  const slotMap = $derived(
    resolveSemanticAnatomy({
      component: 'Bubble',
      slots: BUBBLE_SLOTS,
      props: { from, id },
      baseStyle: rootStyle,
      classNames,
      styles,
    }),
  );
</script>

<div
  {...rest}
  {id}
  style={slotMap.styles.root}
  class={cn(
    'group flex w-full max-w-[95%] flex-col gap-2',
    from === 'user' ? 'is-user ml-auto justify-end' : 'is-assistant',
    slotMap.classes.root,
    className,
  )}
  data-slot="bubble-root"
  data-message-id={id}
  data-role={from}
>
  {@render children?.()}
</div>
