<script module lang="ts">
  import type { ComponentProps } from 'svelte';
  import type LoginPage from './LoginPage.svelte';

  export type LazyLoginPageProps = ComponentProps<typeof LoginPage>;
</script>

<script lang="ts">
  import { useTranslation } from '@svadmin/core/i18n';

  let props: LazyLoginPageProps = $props();
  const i18n = useTranslation();
  let page = $state.raw(import('./LoginPage.svelte'));
</script>

{#await page}
  <div class="flex h-screen items-center justify-center" role="status" aria-live="polite">
    <span class="text-sm text-muted-foreground">{i18n.t('common.loading')}</span>
  </div>
{:then module}
  <module.default {...props} />
{:catch}
  <div class="flex h-screen items-center justify-center" role="alert">
    <div class="space-y-2 text-center">
      <p class="text-sm text-destructive">{i18n.t('common.operationFailed')}</p>
      <button type="button" onclick={() => page = import('./LoginPage.svelte')}>
        {i18n.t('common.retry')}
      </button>
    </div>
  </div>
{/await}
