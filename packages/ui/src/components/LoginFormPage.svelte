<script lang="ts">
  import type { Snippet } from 'svelte';
  import LoginForm, { type LoginFormProps } from './LoginForm.svelte';
  import { Button } from './ui/button/index.js';
  import { cn } from '../utils.js';

  export interface LoginFormActivityConfig {
    title?: string | undefined;
    subTitle?: string | undefined;
    style?: string | undefined;
    action?: Snippet | undefined;
    actionText?: string | undefined;
    onAction?: (() => void) | undefined;
  }

  interface Props extends LoginFormProps {
    backgroundImageUrl?: string | undefined;
    backgroundVideoUrl?: string | undefined;
    mainStyle?: string | undefined;
    activityConfig?: LoginFormActivityConfig | undefined;
    children?: Snippet | undefined;
  }

  let {
    backgroundImageUrl,
    backgroundVideoUrl,
    containerStyle,
    mainStyle,
    activityConfig,
    activeTab = $bindable(),
    class: className = '',
    children,
    ...loginFormProps
  }: Props = $props();

  const backgroundStyle = $derived(
    [
      backgroundImageUrl ? `background-image: url("${backgroundImageUrl}"); background-size: cover; background-position: center;` : '',
      containerStyle ?? '',
    ].filter(Boolean).join(' ') || undefined,
  );
</script>

<div
  data-svadmin-component="LoginFormPage"
  style={backgroundStyle}
  class={cn('relative flex min-h-screen w-full items-center justify-center bg-muted/30 p-4 sm:p-8', className)}
>
  {#if backgroundVideoUrl}
    <video
      autoplay
      loop
      muted
      playsinline
      class="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25"
      src={backgroundVideoUrl}
    ></video>
  {/if}

  <div
    class={cn(
      'relative z-10 flex w-full items-stretch justify-center gap-6',
      activityConfig ? 'max-w-4xl flex-col lg:flex-row' : 'max-w-md',
    )}
    style={mainStyle}
  >
    <div class="flex-1 flex items-center justify-center">
      <LoginForm {...loginFormProps} bind:activeTab {children} />
    </div>

    {#if activityConfig}
      <aside
        data-login-page-activity
        style={activityConfig.style}
        class="flex flex-1 flex-col justify-between rounded-lg border border-border bg-card/90 p-6 text-card-foreground shadow-sm backdrop-blur-xs"
      >
        <div class="space-y-2">
          {#if activityConfig.title}
            <h2 class="text-lg font-semibold text-foreground">{activityConfig.title}</h2>
          {/if}
          {#if activityConfig.subTitle}
            <p class="text-sm text-muted-foreground">{activityConfig.subTitle}</p>
          {/if}
        </div>
        {#if activityConfig.action}
          <div class="mt-6">{@render activityConfig.action()}</div>
        {:else if activityConfig.actionText}
          <div class="mt-6">
            <Button type="button" variant="outline" size="sm" onclick={activityConfig.onAction}>
              {activityConfig.actionText}
            </Button>
          </div>
        {/if}
      </aside>
    {/if}
  </div>
</div>
