<script lang="ts">
  import type { Snippet } from 'svelte';
  import ConfigProvider, {
    type ComponentConfig,
    type ThemeConfigOverride,
  } from './ConfigProvider.svelte';

  interface Props extends ComponentConfig {
    token?: ThemeConfigOverride['token'];
    components?: ThemeConfigOverride['components'];
    algorithm?: ThemeConfigOverride['algorithm'];
    class?: string;
    children?: Snippet;
  }

  let {
    themeConfig = undefined,
    token = undefined,
    components = undefined,
    algorithm = undefined,
    children,
    ...restProps
  }: Props = $props();

  const mergedThemeConfig = $derived.by<ThemeConfigOverride | undefined>(() => {
    if (!themeConfig && !token && !components && algorithm === undefined) {
      return undefined;
    }
    return {
      ...(themeConfig ?? {}),
      ...(algorithm !== undefined ? { algorithm } : {}),
      ...(token || themeConfig?.token
        ? { token: { ...(themeConfig?.token ?? {}), ...(token ?? {}) } }
        : {}),
      ...(components || themeConfig?.components
        ? { components: { ...(themeConfig?.components ?? {}), ...(components ?? {}) } }
        : {}),
    };
  });
</script>

<ConfigProvider
  {...restProps}
  {...(mergedThemeConfig !== undefined ? { themeConfig: mergedThemeConfig } : {})}
>
  {@render children?.()}
</ConfigProvider>
