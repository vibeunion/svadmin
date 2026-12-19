<script lang="ts">
  import ConfigProvider from '../../src/components/ConfigProvider.svelte';
  import ConfirmDialogHost from '../../src/components/ConfirmDialogHost.svelte';
  import { provideConfirmDialogController } from '../../src/confirm-dialog.svelte.js';
  import type { AdminFeedbackScopeSnapshot } from '../../src/admin-feedback.svelte.js';
  import Trigger from '../../src/components/Trigger.svelte';

  interface Props {
    onScopeCaptured?: (scope: AdminFeedbackScopeSnapshot) => void;
    onConfirmResult?: (confirmed: boolean) => void;
  }

  let { onScopeCaptured, onConfirmResult }: Props = $props();

  provideConfirmDialogController();
</script>

<div data-testid="v5-harness-root">
  <ConfirmDialogHost />

  <ConfigProvider
    theme="dark"
    colorPreset="emerald"
    density="compact"
    direction="rtl"
    locale="zh-CN"
    scopedContainer
  >
    {@render scopedChild()}
  </ConfigProvider>

  <Trigger
    popoverMode="hint"
    interestInvoker
    interestDelay={30}
    loseInterestDelay={30}
  >
    <button type="button" data-testid="v5-interest-trigger">Hover or Alt+Up Preview</button>
    {#snippet popup()}
      <div data-testid="v5-interest-popup">Non-focus-stealing preview card</div>
    {/snippet}
  </Trigger>
</div>

{#snippet scopedChild()}
  <ScopedFeedbackProbe {onScopeCaptured} {onConfirmResult} />
{/snippet}

<script lang="ts" module>
  // 内联探针子组件在 ConfigProvider 内部同步调用 useAppFeedback()
  import ScopedFeedbackProbe from './ScopedFeedbackProbe.svelte';
</script>
