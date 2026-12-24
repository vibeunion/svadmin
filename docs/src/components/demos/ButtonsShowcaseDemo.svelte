<script lang="ts">
  import { Button, ConfigProvider, SpaceCompact, Tag } from '@svadmin/ui/primitives';

  interface Props {
    locale?: 'en' | 'zh-CN';
  }

  let { locale = 'en' }: Props = $props();
  const isZh = $derived(locale === 'zh-CN');

  let approvalComment = $state('');
  let componentSize = $state<'sm' | 'md' | 'lg'>('md');
</script>

<div
  class="not-content my-4 grid gap-3.5 rounded-xl border border-[var(--sl-color-hairline)] bg-[var(--sl-color-bg-nav,var(--sl-color-bg))] p-4"
  data-sv-demo="buttons-showcase"
>
  <div class="flex flex-wrap items-center justify-between gap-2">
    <h4 class="m-0 text-[0.95rem] font-semibold">
      {isZh ? '按钮变体与禁用原因真实预览（@svadmin/ui Button）' : 'Interactive Button & Disabled Reason Showcase (@svadmin/ui)'}
    </h4>
    <div class="flex flex-wrap items-center gap-1.5">
      {#each (['sm', 'md', 'lg'] as const) as sz (sz)}
        <Button type="button" size="sm" variant={componentSize === sz ? 'default' : 'outline'} onclick={() => { componentSize = sz; }}>
          {sz}
        </Button>
      {/each}
    </div>
  </div>

  <ConfigProvider {componentSize}>
    <div class="grid gap-3">
      <div class="flex flex-wrap items-center gap-1.5">
        <Button type="button">{isZh ? '主按钮' : 'Primary'}</Button>
        <Button type="button" variant="secondary">{isZh ? '次按钮' : 'Secondary'}</Button>
        <Button type="button" variant="outline">{isZh ? '描边' : 'Outline'}</Button>
        <Button type="button" variant="ghost">{isZh ? '幽灵' : 'Ghost'}</Button>
        <Button type="button" variant="destructive">{isZh ? '危险操作' : 'Destructive'}</Button>
      </div>

      <SpaceCompact>
        <Button type="button" variant="outline">{isZh ? '刷新' : 'Refresh'}</Button>
        <Button type="button" variant="outline">{isZh ? '导出' : 'Export'}</Button>
        <Button type="button">{isZh ? '新建' : 'Create'}</Button>
      </SpaceCompact>

      <div class="flex flex-wrap items-start gap-2.5">
        <label class="inline-flex items-center gap-1.5 text-[0.8rem]">
          <span>{isZh ? '审批备注：' : 'Approval note:'}</span>
          <input
            type="text"
            class="h-8 rounded-md border border-[var(--sl-color-hairline)] bg-[var(--sl-color-bg)] px-2 text-[var(--sl-color-text)]"
            bind:value={approvalComment}
            placeholder={isZh ? '输入备注即可解锁提交…' : 'Enter a note to enable…'}
          />
        </label>
        <Button
          type="button"
          disabledReason={!approvalComment.trim() ? (isZh ? '请先填写审批备注。' : 'Enter an approval note first.') : ''}
          disabledReasonDisplay="inline"
        >
          {isZh ? '提交审批' : 'Submit Review'}
        </Button>
        <Tag color={approvalComment.trim() ? 'green' : 'orange'}>
          {approvalComment.trim() ? (isZh ? '已就绪' : 'Ready') : (isZh ? '阻塞中' : 'Blocked')}
        </Tag>
      </div>
    </div>
  </ConfigProvider>
</div>
