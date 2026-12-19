<script lang="ts">
  import FormProvider from '../../src/components/FormProvider.svelte';
  import Form, { type FormFieldData } from '../../src/components/Form.svelte';
  import FormItem from '../../src/components/FormItem.svelte';
  import Trigger from '../../src/components/Trigger.svelte';
  import SpaceCompact from '../../src/components/SpaceCompact.svelte';
  import { Input } from '../../src/components/ui/input/index.js';
  import { Button } from '../../src/components/ui/button/index.js';
  import type { FormChangeInfo, FormFinishInfo } from '../../src/components/form-provider-context.js';

  interface Props {
    onProviderChange?: ((name: string, info: FormChangeInfo) => void) | undefined;
    onProviderFinish?: ((name: string, info: FormFinishInfo) => void) | undefined;
    onParallelFieldsChange?: ((changed: FormFieldData[]) => void) | undefined;
  }

  let {
    onProviderChange,
    onProviderFinish,
    onParallelFieldsChange,
  }: Props = $props();

  let orderModel = $state<Record<string, unknown>>({ qty: 1 });
  let summaryModel = $state<Record<string, unknown>>({ total: 100 });
  let parallelModel = $state<Record<string, unknown>>({ code: '' });
</script>

<div data-testid="v4-harness">
  <FormProvider
    onFormChange={(name, info) => {
      if (name === 'orderForm' && 'qty' in info.changedValues) {
        const qty = Number(info.values['qty'] ?? 0);
        info.forms['summaryForm']?.setFieldValue('total', qty * 100);
      }
      onProviderChange?.(name, info);
    }}
    onFormFinish={(name, info) => {
      onProviderFinish?.(name, info);
    }}
  >
    <Form name="orderForm" bind:model={orderModel}>
      <FormItem name="qty" label="Quantity">
        {#snippet children(slot)}
          <input
            data-testid="order-qty-input"
            type="number"
            value={Number(slot.value ?? 0)}
            oninput={(e) => slot.setValue(Number((e.currentTarget as HTMLInputElement).value))}
          />
        {/snippet}
      </FormItem>
      <button type="submit" data-testid="order-submit-btn">Submit Order</button>
    </Form>

    <Form name="summaryForm" bind:model={summaryModel}>
      <FormItem name="total" label="Total">
        {#snippet children(slot)}
          <output data-testid="summary-total-output">{String(slot.value ?? 0)}</output>
        {/snippet}
      </FormItem>
    </Form>
  </FormProvider>

  <Form
    name="parallelForm"
    bind:model={parallelModel}
    validateTrigger="change"
    validateDebounce={40}
    validateFirst="parallel"
    onFieldsChange={(changed) => onParallelFieldsChange?.(changed)}
  >
    <FormItem
      name="code"
      label="Code"
      rules={[
        {
          validator: async (val) => {
            if (String(val ?? '').length < 5) throw new Error('Too short');
          },
        },
        {
          validator: async (val) => {
            if (!/^[A-Z]+$/u.test(String(val ?? ''))) throw new Error('Uppercase only');
          },
        },
      ]}
    >
      {#snippet children(slot)}
        <input
          data-testid="parallel-code-input"
          type="text"
          value={String(slot.value ?? '')}
          oninput={(e) => slot.setValue((e.currentTarget as HTMLInputElement).value)}
        />
      {/snippet}
    </FormItem>
  </Form>

  <SpaceCompact data-testid="v4-space-compact">
    <Input value="https://" aria-label="Protocol" />
    <Input value="svadmin.dev" aria-label="Domain" />
    <Button type="button">Go</Button>
  </SpaceCompact>

  <Trigger trigger="click" topLayer cssAnchor position="bottom">
    <button type="button" data-testid="v4-trigger-btn">Open TopLayer</button>
    {#snippet popup()}
      <div data-testid="v4-trigger-popup-body">TopLayer Anchor Content</div>
    {/snippet}
  </Trigger>
</div>
