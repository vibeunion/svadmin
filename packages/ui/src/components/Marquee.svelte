<script lang="ts">
  import type { Snippet } from 'svelte';
  import { cn } from '../utils.js';

  interface Props {
    /** Plain text shortcut; ignored when `children` is provided. */
    text?: string;
    children?: Snippet;
    /** Seconds for one full loop. */
    duration?: number;
    direction?: 'left' | 'right';
    vertical?: boolean;
    /** Copies of the content used to build a seamless loop. */
    repeat?: number;
    pauseOnHover?: boolean;
    /** Fades the leading and trailing edges. */
    fade?: boolean;
    ariaLabel?: string;
    class?: string;
  }

  let {
    text,
    children,
    duration = 14,
    direction = 'left',
    vertical = false,
    repeat = 2,
    pauseOnHover = true,
    fade = true,
    ariaLabel,
    class: className = '',
  }: Props = $props();

  const copies = $derived(Math.max(2, Math.round(repeat)));
  const safeDuration = $derived(duration > 0 ? duration : 14);
</script>

<div
  class={cn(
    'svadmin-marquee group/marquee relative overflow-hidden text-inherit data-[fade=true]:[mask-image:linear-gradient(to_right,transparent,currentColor_8%,currentColor_92%,transparent)]',
    className,
  )}
  data-slot="marquee"
  data-direction={direction}
  data-vertical={vertical ? 'true' : 'false'}
  data-pause={pauseOnHover ? 'true' : 'false'}
  data-fade={fade ? 'true' : 'false'}
  role="marquee"
  aria-label={ariaLabel}
>
  <div
    class={cn(
      'svadmin-marquee__track flex w-max animate-sv-marquee will-change-transform motion-reduce:animate-none',
      direction === 'right' && '[animation-direction:reverse]',
      vertical && 'flex-col',
      pauseOnHover &&
        'group-hover/marquee:[animation-play-state:paused] group-focus-within/marquee:[animation-play-state:paused]',
    )}
    style={`--svadmin-marquee-duration: ${safeDuration}s; --svadmin-marquee-repeat: ${copies};`}
  >
    {#each Array.from({ length: copies }) as _, index (index)}
      <div
        class={cn(
          'svadmin-marquee__item flex flex-none items-center',
          vertical ? 'pe-0 pb-4' : 'pe-8',
        )}
        aria-hidden={index > 0 ? 'true' : undefined}
      >
        {#if children}{@render children()}{:else}{text}{/if}
      </div>
    {/each}
  </div>
</div>
