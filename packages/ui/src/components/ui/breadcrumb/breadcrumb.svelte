<script lang="ts">
  import { useTranslation } from '@svadmin/core/i18n';
  import { cn } from '../../../utils.js';
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import {
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../../../semantic-anatomy.js';
  import { hasComponentConfig, useComponentConfig } from '../../component-config.js';
  import { componentText, resolveComponentLocale } from '../../component-messages.js';

  let {
    class: className,
    classNames,
    styles,
    style,
    children,
    'aria-label': ariaLabel,
    ...restProps
  }: HTMLAttributes<HTMLElement> & {
    children?: Snippet;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Breadcrumb'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Breadcrumb'>> | undefined;
  } = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const configActive = hasComponentConfig();
  const effectiveLocale = $derived(
    resolveComponentLocale({
      configLocale: configActive ? config.locale : undefined,
      i18nLocale: i18n.locale,
    }),
  );
  const resolvedLabel = $derived(
    ariaLabel ?? componentText(i18n, effectiveLocale, 'breadcrumb.navLabel', config.localeMessages),
  );
  const slotMap = $derived(
    resolveSemanticAnatomy({
      component: 'Breadcrumb',
      props: { locale: effectiveLocale },
      baseStyles: { root: typeof style === 'string' ? style : undefined },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles,
    }),
  );
</script>

<nav
  aria-label={resolvedLabel}
  data-slot="breadcrumb"
  class={cn("", slotMap.classes.root, className)}
  style={slotMap.styles.root}
  {...restProps}
>
  {@render children?.()}
</nav>
