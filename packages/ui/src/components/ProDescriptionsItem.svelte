<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { ValueEnumMap } from '@svadmin/core';
  import type { FormRule } from './form-context.svelte.js';
  import type { ProDescriptionFieldType, ProDescriptionItem } from './pro-descriptions-helpers.js';

  export const PRO_DESCRIPTIONS_CTX = Symbol('svadmin-pro-descriptions-ctx');

  export interface ProDescriptionItemWithRules extends ProDescriptionItem {
    rules?: FormRule[] | undefined;
  }

  export interface ProDescriptionsContextValue {
    registerItem(token: symbol, order: number, item: ProDescriptionItemWithRules): void;
    unregisterItem(token: symbol): void;
  }
</script>

<script lang="ts">
  import { getContext, hasContext, onDestroy } from 'svelte';

  interface Props {
    itemKey?: string | undefined;
    label: string;
    dataIndex?: string | string[] | undefined;
    value?: unknown;
    span?: number | 'filled' | undefined;
    editable?: boolean | undefined;
    copyable?: boolean | undefined;
    ellipsis?: boolean | undefined;
    tooltip?: string | undefined;
    currency?: string | undefined;
    scale?: '100' | '1' | 'points' | 'ratio' | undefined;
    dict?: string | undefined;
    valueEnum?: ValueEnumMap | undefined;
    options?: Array<{ label: string; value: string | number; disabled?: boolean }> | undefined;
    type?: ProDescriptionFieldType | undefined;
    valueType?: ProDescriptionFieldType | undefined;
    tone?: 'primary' | 'success' | 'warning' | 'danger' | 'neutral' | undefined;
    rules?: FormRule[] | undefined;
    render?: Snippet<[{ value: unknown; item: ProDescriptionItem; record: Record<string, unknown> }]> | undefined;
    renderText?: ((value: unknown, item: ProDescriptionItem, record: Record<string, unknown>) => string) | undefined;
    children?: Snippet | undefined;
  }

  let {
    itemKey,
    label,
    dataIndex,
    value,
    span,
    editable,
    copyable,
    ellipsis,
    tooltip,
    currency,
    scale,
    dict,
    valueEnum,
    options,
    type,
    valueType,
    tone,
    rules,
    render,
    renderText,
    children,
  }: Props = $props();

  const uid = $props.id();
  const token = Symbol('pro-descriptions-item');
  const order = Number(uid.replace(/\D/g, '')) || Math.floor(Math.random() * 1e6);
  const ctx = hasContext(PRO_DESCRIPTIONS_CTX)
    ? getContext<ProDescriptionsContextValue>(PRO_DESCRIPTIONS_CTX)
    : undefined;

  const resolvedKey = $derived(
    itemKey
      ?? (Array.isArray(dataIndex) ? dataIndex.join('.') : dataIndex)
      ?? (label || `desc-item-${uid}`),
  );

  const childRenderSnippet = $derived<ProDescriptionItem['render']>(
    render ?? (children ? (defaultChildRender as unknown as ProDescriptionItem['render']) : undefined),
  );

  $effect(() => {
    if (!ctx) return;
    const item: ProDescriptionItemWithRules = {
      key: resolvedKey,
      label,
      ...(dataIndex !== undefined ? { dataIndex } : {}),
      ...(value !== undefined ? { value } : {}),
      ...(span !== undefined ? { span } : {}),
      ...(editable !== undefined ? { editable } : {}),
      ...(copyable !== undefined ? { copyable } : {}),
      ...(ellipsis !== undefined ? { ellipsis } : {}),
      ...(tooltip !== undefined ? { tooltip } : {}),
      ...(currency !== undefined ? { currency } : {}),
      ...(scale !== undefined ? { scale } : {}),
      ...(dict !== undefined ? { dict } : {}),
      ...(valueEnum !== undefined ? { valueEnum } : {}),
      ...(options !== undefined ? { options } : {}),
      ...(type !== undefined ? { type } : {}),
      ...(valueType !== undefined ? { valueType } : {}),
      ...(tone !== undefined ? { tone } : {}),
      ...(rules !== undefined ? { rules } : {}),
      ...(childRenderSnippet !== undefined ? { render: childRenderSnippet } : {}),
      ...(renderText !== undefined ? { renderText } : {}),
    };
    ctx.registerItem(token, order, item);
  });

  onDestroy(() => {
    ctx?.unregisterItem(token);
  });
</script>

{#snippet defaultChildRender()}
  {@render children?.()}
{/snippet}
