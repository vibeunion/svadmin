<script lang="ts">
  import { untrack } from 'svelte';
  import AIProvider from './components/AIProvider.svelte';
  import Sender from './components/Sender.svelte';
  import SenderSwitch from './components/SenderSwitch.svelte';
  import type {
    AIProviderLocale,
    AISemanticSlotMap,
    AIShortcutSubmitMode,
  } from './ai-provider-context.js';

  interface Props {
    readonly locale?: AIProviderLocale;
    readonly classNames?: AISemanticSlotMap;
    readonly submitMode?: AIShortcutSubmitMode;
    readonly headerOpen?: boolean;
    readonly onSubmit?: (value: string) => void;
    readonly onSwitch?: (checked: boolean) => void;
  }

  let {
    locale = 'zh-CN',
    classNames,
    submitMode = 'enter',
    headerOpen = true,
    onSubmit,
    onSwitch,
  }: Props = $props();

  let value = $state('');
  let checked = $state(false);
  let headerVisible = $state(untrack(() => headerOpen));
</script>

<AIProvider {locale} {...(classNames !== undefined ? { classNames } : {})} shortcuts={{ submit: submitMode }}>
  <Sender bind:value bind:headerOpen={headerVisible} onSubmit={(next) => onSubmit?.(next)}>
    {#snippet header()}
      <div data-testid="sender-header-slot">Context drawer</div>
    {/snippet}
    {#snippet prefix()}
      <span data-testid="sender-prefix-slot">P</span>
    {/snippet}
    {#snippet suffix()}
      <span data-testid="sender-suffix-slot">S</span>
    {/snippet}
    {#snippet footer()}
      <SenderSwitch
        bind:checked
        checkedChildren="Deep Think"
        unCheckedChildren="Off"
        onChange={(next) => onSwitch?.(next)}
      />
    {/snippet}
  </Sender>
</AIProvider>
