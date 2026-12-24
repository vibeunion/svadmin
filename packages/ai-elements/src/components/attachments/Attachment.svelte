<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import type { AttachmentDataLike } from './types.js';

  export type AttachmentProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> & {
    data: AttachmentDataLike;
    onRemove?: () => void;
    onremove?: () => void;
    class?: string;
    children?: Snippet;
  };
</script>

<script lang="ts">
  import { definedReactiveOptions } from '@svadmin/core/options';

  import { cn } from '../../utils.js';
  import { getMediaCategory } from './attachments.js';
  import { provideAttachmentContext, useAttachmentsContext } from './context.svelte.js';
  import { normalizeAttachmentData } from './types.js';

  let { data, onRemove, onremove, class: className = '', children, ...rest }: AttachmentProps = $props();
  const attachments = useAttachmentsContext();
  const normalizedData = $derived(normalizeAttachmentData(data));
  const mediaCategory = $derived(getMediaCategory(data));

  provideAttachmentContext(definedReactiveOptions({
    get data() { return normalizedData; },
    get mediaCategory() { return mediaCategory; },
    get onRemove() { return onRemove ?? onremove; },
    get variant() { return attachments.variant; },
  }));
</script>

<div
  {...rest}
  class={cn('svadmin-ai-attachment group/ai-att relative text-foreground data-[variant=grid]:w-[6rem] data-[variant=grid]:h-[6rem] data-[variant=grid]:overflow-hidden data-[variant=grid]:rounded-lg data-[variant=inline]:flex data-[variant=inline]:min-h-8 data-[variant=inline]:items-center data-[variant=inline]:gap-1.5 data-[variant=inline]:py-1 data-[variant=inline]:px-1.5 data-[variant=inline]:border data-[variant=inline]:border-border data-[variant=inline]:rounded-md data-[variant=inline]:text-[length:.8125rem] data-[variant=inline]:font-[550] data-[variant=list]:flex data-[variant=list]:w-full data-[variant=list]:items-center data-[variant=list]:gap-3 data-[variant=list]:p-3 data-[variant=list]:border data-[variant=list]:border-border data-[variant=list]:rounded-lg data-[variant=list]:bg-card data-[variant=inline]:hover:bg-muted data-[variant=list]:hover:bg-muted', className)}
  data-category={mediaCategory}
  data-slot="attachment"
  data-variant={attachments.variant}
>
  {@render children?.()}
</div>
