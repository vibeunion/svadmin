<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';
  import { useTranslation } from '@svadmin/core/i18n';

  import { Command as CommandPrimitive, Dialog as DialogPrimitive } from 'bits-ui';
  import Root from './command.svelte';
  import * as Dialog from '../dialog/index.js';
  import { cn } from '../../../utils.js';
  import type { Snippet } from 'svelte';
  import { hasComponentConfig, useComponentConfig } from '../../component-config.js';
  import { componentText, resolveComponentLocale } from '../../component-messages.js';

  type Props = Omit<CommandPrimitive.RootProps, 'children' | 'value'> &
    Omit<DialogPrimitive.RootProps, 'children' | 'open'> & {
      open?: boolean;
      value?: string;
      class?: string;
      children?: Snippet;
    };

  let {
    open = $bindable(false),
    value = $bindable(''),
    onOpenChange,
    onOpenChangeComplete,
    class: className,
    children,
    ...commandProps
  }: Props = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const configActive = hasComponentConfig();
  const effectiveLocale = $derived(
    resolveComponentLocale({
      configLocale: configActive ? config.locale : undefined,
      i18nLocale: i18n.locale,
    }),
  );
  const dialogLabel = $derived(
    commandProps.label || componentText(i18n, effectiveLocale, 'command.menuLabel', config.localeMessages),
  );
  const dialogDescription = $derived(
    componentText(i18n, effectiveLocale, 'command.menuDescription', config.localeMessages),
  );
</script>

<Dialog.Dialog bind:open {...definedOptions({ "onOpenChange": onOpenChange })} {...definedOptions({ "onOpenChangeComplete": onOpenChangeComplete })}>
  <Dialog.DialogContent
    data-cmdk-dialog=""
    class="svadmin-command-dialog-content"
  >
    <Dialog.DialogHeader class="svadmin-sr-only">
      <Dialog.DialogTitle>{dialogLabel}</Dialog.DialogTitle>
      <Dialog.DialogDescription>{dialogDescription}</Dialog.DialogDescription>
    </Dialog.DialogHeader>
    <Root
      bind:value
      {...commandProps}
      class={cn(
        "svadmin-command-dialog-root",
        className
      )}
    >
      {@render children?.()}
    </Root>
  </Dialog.DialogContent>
</Dialog.Dialog>
