<script lang="ts">
  import {
    Badge,
    Button,
    Form,
    FormItem,
    FormProvider,
    Input,
    SpaceCompact,
  } from '@svadmin/ui';
  import ComponentPlayground from '@svadmin/ui/playground';
  import BlockGalleryShowcase from '@svadmin/ui/block-gallery';

  interface Props {
    readonly isZh: boolean;
  }

  let { isZh }: Props = $props();

  let quotaModel = $state<Record<string, unknown>>({ seats: 10, unitPrice: 25 });
  let billingModel = $state<Record<string, unknown>>({ estimatedMonthly: 250 });
  let lastSyncedBy = $state('—');
</script>

<!-- 板块五：FormProvider 跨表单命名协同、ComponentPlayground 交互沙箱与 BlockGalleryShowcase 区块画廊 -->
<section class="v4-lab-section" aria-label={isZh ? '多表单协同、交互式沙箱与区块市场' : 'Multi-form coordination, playground, and block gallery'}>
  <div class="v4-lab-head">
    <div>
      <h2 class="v4-lab-title">
        {isZh
          ? '5. 跨表单协同 (FormProvider)、交互式属性沙箱 (ComponentPlayground) 与区块画廊 (BlockGallery)'
          : '5. FormProvider Multi-Form Orchestration, ComponentPlayground & BlockGalleryShowcase'}
      </h2>
      <p class="v4-lab-desc">
        {isZh
          ? '通过 FormProvider 统筹多个命名子表单的联动重算与提交汇总，结合零初始包体积的交互式组件调参沙箱与响应式页面区块预览画廊。'
          : 'Coordinate named child forms via FormProvider, live-tune component dials with Svelte 5 source generation, and preview responsive page blocks with DAG dependency metadata.'}
      </p>
    </div>
    <Badge variant="secondary" data-testid="form-provider-sync-badge">
      {isZh ? `最近联动源: ${lastSyncedBy}` : `Last Synced From: ${lastSyncedBy}`}
    </Badge>
  </div>

  <div class="v4-form-grid">
    <FormProvider
      onFormChange={(name, info) => {
        if (name === 'quotaConfig') {
          const seats = Number(info.values['seats'] ?? 0);
          const unitPrice = Number(info.values['unitPrice'] ?? 0);
          info.forms['billingPreview']?.setFieldValue('estimatedMonthly', seats * unitPrice);
          lastSyncedBy = `${name} (${seats} × $${unitPrice})`;
        }
      }}
    >
      <div class="v4-card">
        <strong class="v4-card-title">
          {isZh ? '子表单 A: 配额参数 (name="quotaConfig")' : 'Form A: Quota Inputs (name="quotaConfig")'}
        </strong>
        <Form name="quotaConfig" bind:model={quotaModel} layout="vertical">
          <FormItem name="seats" label={isZh ? '席位数量' : 'Seats'}>
            {#snippet children(slot)}
              <Input
                type="number"
                value={Number(slot.value ?? 10)}
                oninput={(e) => slot.setValue(Number((e.currentTarget as HTMLInputElement).value))}
              />
            {/snippet}
          </FormItem>
          <FormItem name="unitPrice" label={isZh ? '单席位月费 ($)' : 'Unit Monthly Price ($)'}>
            {#snippet children(slot)}
              <SpaceCompact block>
                <Input
                  type="number"
                  value={Number(slot.value ?? 25)}
                  oninput={(e) => slot.setValue(Number((e.currentTarget as HTMLInputElement).value))}
                />
                <Button type="button" variant="outline" onclick={() => slot.setValue(49)}>
                  Pro $49
                </Button>
              </SpaceCompact>
            {/snippet}
          </FormItem>
        </Form>
      </div>

      <div class="v4-card">
        <strong class="v4-card-title">
          {isZh ? '子表单 B: 账单预估汇总 (name="billingPreview")' : 'Form B: Billing Summary (name="billingPreview")'}
        </strong>
        <Form name="billingPreview" bind:model={billingModel} layout="vertical">
          <FormItem name="estimatedMonthly" label={isZh ? '月度总计 ($)' : 'Estimated Monthly Total ($)'}>
            {#snippet children(slot)}
              <Input value={`$${String(slot.value ?? 0)} / mo`} readonly />
            {/snippet}
          </FormItem>
        </Form>
      </div>
    </FormProvider>
  </div>

  <div class="v4-stack">
    <ComponentPlayground
      title={isZh ? 'Button 实时属性调参沙箱' : 'Button Interactive Prop Playground'}
      componentName="Button"
      locale={isZh ? 'zh' : 'en'}
      dials={[
        {
          name: 'variant',
          label: isZh ? '视觉变体' : 'Variant',
          kind: 'select',
          defaultValue: 'default',
          options: [
            { label: 'Default', value: 'default' },
            { label: 'Outline', value: 'outline' },
            { label: 'Secondary', value: 'secondary' },
            { label: 'Destructive', value: 'destructive' },
          ],
        },
        {
          name: 'size',
          label: isZh ? '尺寸规格' : 'Size',
          kind: 'select',
          defaultValue: 'default',
          options: [
            { label: 'Small (sm)', value: 'sm' },
            { label: 'Default', value: 'default' },
            { label: 'Large (lg)', value: 'lg' },
          ],
        },
        {
          name: 'disabled',
          label: isZh ? '禁用态' : 'Disabled',
          kind: 'boolean',
          defaultValue: false,
        },
      ]}
    >
      {#snippet preview(vals)}
        <Button
          variant={vals['variant'] as 'default' | 'outline' | 'secondary' | 'destructive'}
          size={vals['size'] as 'sm' | 'default' | 'lg'}
          disabled={Boolean(vals['disabled'])}
        >
          {isZh ? '实时预览操作按钮' : 'Live Preview Action'}
        </Button>
      {/snippet}
    </ComponentPlayground>

    <BlockGalleryShowcase
      registryUrl="/registry/blocks.v1.json"
      locale={isZh ? 'zh' : 'en'}
    />
  </div>
</section>

<style>
  .v4-lab-section {
    margin-bottom: 1.25rem;
    padding: 1.125rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 6px);
    background: var(--card);
  }
  .v4-lab-head {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    justify-content: space-between;
    gap: 0.75rem;
    margin-bottom: 0.875rem;
  }
  .v4-lab-title { margin: 0 0 0.25rem; color: var(--foreground); font-size: 1rem; font-weight: 600; }
  .v4-lab-desc { margin: 0; max-width: 62rem; color: var(--muted-foreground); font-size: 0.8125rem; line-height: 1.5; }
  .v4-form-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(18rem, 1fr));
    gap: 0.875rem;
    margin-bottom: 1rem;
  }
  .v4-card {
    padding: 0.875rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 6px);
    background: var(--background);
    display: flex;
    flex-direction: column;
    gap: 0.625rem;
  }
  .v4-card-title { font-size: 0.8125rem; color: var(--foreground); }
  .v4-stack { display: flex; flex-direction: column; gap: 1rem; }
</style>
