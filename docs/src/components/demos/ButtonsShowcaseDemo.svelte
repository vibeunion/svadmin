<script lang="ts">
  import '@svadmin/ui/app.theme.css';
  import { Button, ConfigProvider, SpaceCompact, Tag } from '@svadmin/ui/primitives';

  interface Props {
    locale?: 'en' | 'zh-CN';
  }

  let { locale = 'en' }: Props = $props();
  const isZh = $derived(locale === 'zh-CN');

  let approvalComment = $state('');
  let componentSize = $state<'sm' | 'md' | 'lg'>('md');
</script>

<div class="sv-btn-demo not-content" data-sv-demo="buttons-showcase">
  <div class="sv-btn-head">
    <h4>{isZh ? '按钮变体与禁用原因真实预览（@svadmin/ui Button）' : 'Interactive Button & Disabled Reason Showcase (@svadmin/ui)'}</h4>
    <div class="sv-btn-row">
      {#each (['sm', 'md', 'lg'] as const) as sz (sz)}
        <Button type="button" size="sm" variant={componentSize === sz ? 'default' : 'outline'} onclick={() => { componentSize = sz; }}>
          {sz}
        </Button>
      {/each}
    </div>
  </div>

  <ConfigProvider {componentSize}>
    <div class="sv-btn-grid">
      <div class="sv-btn-row">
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

      <div class="sv-btn-inline">
        <label class="sv-btn-input">
          <span>{isZh ? '审批备注：' : 'Approval note:'}</span>
          <input
            type="text"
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

<style>
  .sv-btn-demo {
    margin: 1rem 0;
    padding: 1rem;
    border: 1px solid var(--sl-color-hairline);
    border-radius: 0.75rem;
    background: var(--sl-color-bg-nav, var(--sl-color-bg));
    display: grid;
    gap: 0.85rem;
  }
  .sv-btn-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.5rem; }
  .sv-btn-head h4 { margin: 0; font-size: 0.95rem; font-weight: 600; }
  .sv-btn-grid { display: grid; gap: 0.75rem; }
  .sv-btn-row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.4rem; }
  .sv-btn-inline { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 0.65rem; }
  .sv-btn-input { display: inline-flex; align-items: center; gap: 0.4rem; font-size: 0.8rem; }
  .sv-btn-input input {
    height: 2rem;
    padding: 0 0.5rem;
    border: 1px solid var(--sl-color-hairline);
    border-radius: 0.375rem;
    background: var(--sl-color-bg);
    color: var(--sl-color-text);
  }
</style>
