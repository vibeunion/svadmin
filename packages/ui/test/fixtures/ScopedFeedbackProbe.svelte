<script lang="ts">
  import { useAppFeedback, type AdminFeedbackScopeSnapshot } from '../../src/admin-feedback.svelte.js';

  interface Props {
    onScopeCaptured?: ((scope: AdminFeedbackScopeSnapshot) => void) | undefined;
    onConfirmResult?: ((confirmed: boolean) => void) | undefined;
  }

  let { onScopeCaptured, onConfirmResult }: Props = $props();

  const feedback = useAppFeedback();
  $effect(() => {
    onScopeCaptured?.({
      hasProvider: feedback.scope.hasProvider,
      theme: feedback.scope.theme,
      resolvedScheme: feedback.scope.resolvedScheme,
      colorPreset: feedback.scope.colorPreset,
      density: feedback.scope.density,
      direction: feedback.scope.direction,
      locale: feedback.scope.locale,
      zIndex: feedback.scope.zIndex,
      scopedContainer: feedback.scope.scopedContainer,
      effectGlobalNotice: feedback.scope.effectGlobalNotice,
    });
  });

  async function triggerScopedConfirm(): Promise<void> {
    const ok = await feedback.confirm({
      title: 'Scoped Subtree Action',
      message: 'Inherits nested dark + RTL + zh-CN scope',
    });
    onConfirmResult?.(ok);
  }
</script>

<button type="button" data-testid="v5-scoped-confirm-btn" onclick={() => void triggerScopedConfirm()}>
  Open Scoped Confirm
</button>
