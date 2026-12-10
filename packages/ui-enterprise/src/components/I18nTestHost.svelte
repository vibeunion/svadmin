<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import { createI18nScope, provideI18nScope } from '@svadmin/core/i18n';

  let { locale = 'en', children }: { locale?: string; children: Snippet } = $props();
  provideI18nScope(createI18nScope({ locale: untrack(() => locale) }));
</script>

{@render children()}
