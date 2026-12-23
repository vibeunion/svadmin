<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { AIProviderDirection } from '../ai-provider-context.js';

  export type WelcomeVariant = 'filled' | 'borderless';
  export type WelcomeSemanticSlot = 'root' | 'icon' | 'body' | 'title' | 'description' | 'extra';

  export interface WelcomeProps {
    readonly variant?: WelcomeVariant | undefined;
    readonly icon?: string | Snippet | undefined;
    readonly title?: string | Snippet | undefined;
    readonly description?: string | Snippet | undefined;
    readonly extra?: Snippet | undefined;
    readonly locale?: string | undefined;
    readonly direction?: AIProviderDirection | undefined;
    readonly class?: string | undefined;
    readonly style?: string | undefined;
    readonly classNames?: Partial<Readonly<Record<WelcomeSemanticSlot, string>>> | undefined;
    readonly styles?: Partial<Readonly<Record<WelcomeSemanticSlot, string>>> | undefined;
  }
</script>

<script lang="ts">
  import { resolveAISemanticContext, useAIProviderContext } from '../ai-provider-context.js';
  import { cn } from '../utils.js';
  import { applyAIProviderClassPrefix, resolveAIProviderDefaults } from './copilot-provider-defaults.js';

  let {
    variant = 'filled',
    icon,
    title,
    description,
    extra,
    locale,
    direction,
    class: className = '',
    style: rootStyle,
    classNames,
    styles,
  }: WelcomeProps = $props();

  const aiContext = useAIProviderContext();
  const defaults = $derived(
    resolveAIProviderDefaults(aiContext, {
      ...(locale === undefined ? {} : { locale }),
      ...(direction === undefined ? {} : { direction }),
    }),
  );
  const semantic = $derived(
    resolveAISemanticContext<WelcomeSemanticSlot>(aiContext, 'Welcome', classNames, styles),
  );
  const mergedRootStyle = $derived(
    [rootStyle, semantic.styles.root].filter(Boolean).join('; ') || undefined,
  );
  const isImageUrl = $derived(
    typeof icon === 'string' && (/^https?:\/\//iu.test(icon) || icon.startsWith('/') || icon.startsWith('data:')),
  );
</script>

<div
  class={cn(
    applyAIProviderClassPrefix(defaults.classPrefix, 'svadmin-ai-welcome'),
    'flex w-full min-w-0 items-start gap-4 text-foreground',
    variant === 'filled' ? 'rounded-2xl border border-border bg-muted/40 p-5' : 'border-0 bg-transparent p-2',
    semantic.classes.root,
    className,
  )}
  style={mergedRootStyle}
  dir={defaults.direction}
  data-locale={defaults.localeTag}
  data-svadmin-component="Welcome"
  data-variant={variant}
  data-testid="ai-welcome"
>
  {#if icon}
    <div
      class={cn(
        'flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-xl font-semibold text-primary overflow-hidden',
        semantic.classes.icon,
      )}
      style={semantic.styles.icon}
      data-slot="welcome-icon"
    >
      {#if typeof icon === 'string'}
        {#if isImageUrl}
          <img src={icon} alt="" class="size-full object-cover" />
        {:else}
          <span>{icon}</span>
        {/if}
      {:else}
        {@render icon()}
      {/if}
    </div>
  {/if}

  <div
    class={cn('flex min-w-0 flex-1 flex-col gap-1', semantic.classes.body)}
    style={semantic.styles.body}
    data-slot="welcome-body"
  >
    <div class="flex flex-wrap items-start justify-between gap-2">
      {#if title}
        <h3
          class={cn('m-0 text-base font-semibold leading-6 text-foreground', semantic.classes.title)}
          style={semantic.styles.title}
          data-slot="welcome-title"
        >
          {#if typeof title === 'string'}{title}{:else}{@render title()}{/if}
        </h3>
      {/if}

      {#if extra}
        <div
          class={cn('flex shrink-0 items-center gap-1.5 ms-auto', semantic.classes.extra)}
          style={semantic.styles.extra}
          data-slot="welcome-extra"
        >
          {@render extra()}
        </div>
      {/if}
    </div>

    {#if description}
      <p
        class={cn('m-0 text-sm leading-relaxed text-muted-foreground', semantic.classes.description)}
        style={semantic.styles.description}
        data-slot="welcome-description"
      >
        {#if typeof description === 'string'}{description}{:else}{@render description()}{/if}
      </p>
    {/if}
  </div>
</div>
