<script lang="ts">
  import '@svadmin/ui/app.theme.css';
  import { Alert, Badge, Button, Popconfirm, Steps, Tag } from '@svadmin/ui/primitives';

  interface Props {
    locale?: 'en' | 'zh-CN';
  }

  let { locale = 'en' }: Props = $props();
  const isZh = $derived(locale === 'zh-CN');

  let popResult = $state('');
  let popLoading = $state(false);
  let noticeTone = $state<'info' | 'warning' | 'destructive'>('warning');
  let stepPercent = $state(65);
  let inlineSteps = $state(false);

  async function confirmAsync(): Promise<void> {
    popLoading = true;
    await new Promise((resolve) => setTimeout(resolve, 250));
    popLoading = false;
    popResult = isZh ? '已确认异步操作' : 'Async action confirmed';
  }

  const stepItems = $derived([
    { title: isZh ? '提交草稿' : 'Draft', description: isZh ? '校验必填项' : 'Validate fields' },
    { title: isZh ? '审批处理中' : 'Review', description: isZh ? '等待风险复核' : 'Policy check' },
    { title: isZh ? '发布生效' : 'Published', description: isZh ? '完成同步' : 'Deployed' },
  ]);
</script>

<div class="sv-demo-card not-content" data-sv-demo="feedback-overlay">
  <div class="sv-demo-header">
    <h4>{isZh ? '反馈、进度环与浮层确认（@svadmin/ui 真实运行时）' : 'Feedback, Progress Steps & Popconfirm (Live @svadmin/ui)'}</h4>
  </div>

  <div class="sv-demo-grid">
    <section class="sv-demo-section">
      <div class="sv-demo-label">{isZh ? 'Popconfirm 异步确认与状态徽标' : 'Popconfirm Async & Badge'}</div>
      <div class="sv-row">
        <Popconfirm
          title={isZh ? '确认提交并清理缓存？' : 'Confirm action and invalidate cache?'}
          okLoading={popLoading}
          onConfirm={confirmAsync}
        >
          <Button type="button" variant="destructive" size="sm">{isZh ? '触发删除确认' : 'Delete Record'}</Button>
        </Popconfirm>
        {#if popResult}
          <Badge status="success" text={popResult} />
        {/if}
      </div>
    </section>

    <section class="sv-demo-section">
      <div class="sv-demo-label">{isZh ? 'Steps 圆形进度环与 inline 紧凑态' : 'Steps Ring & Inline Mode'}</div>
      <div class="sv-row">
        <Button type="button" size="sm" variant="outline" onclick={() => { stepPercent = stepPercent === 65 ? 90 : 65; }}>
          {stepPercent}%
        </Button>
        <Button type="button" size="sm" variant="outline" onclick={() => { inlineSteps = !inlineSteps; }}>
          {inlineSteps ? 'inline' : 'default'}
        </Button>
      </div>
      <Steps current={1} items={stepItems} percent={stepPercent} type={inlineSteps ? 'inline' : 'default'} />
    </section>

    <section class="sv-demo-section">
      <div class="sv-demo-label">{isZh ? 'Alert 与 Tag 语义语气切换' : 'Semantic Alert & Tag Tones'}</div>
      <div class="sv-row">
        {#each (['info', 'warning', 'destructive'] as const) as tone (tone)}
          <Button
            type="button"
            size="sm"
            variant={noticeTone === tone ? 'default' : 'outline'}
            onclick={() => { noticeTone = tone; }}
          >
            {tone}
          </Button>
        {/each}
        <Tag color={noticeTone === 'destructive' ? 'red' : noticeTone === 'warning' ? 'orange' : 'blue'}>{noticeTone}</Tag>
      </div>
      <Alert.Root variant={noticeTone}>
        <Alert.Title>{noticeTone.toUpperCase()}</Alert.Title>
        <Alert.Description>
          {noticeTone === 'destructive'
            ? (isZh ? 'blocking：缺少审批凭据，保存已阻塞。' : 'blocking: Missing approval credential; save stopped.')
            : noticeTone === 'warning'
              ? (isZh ? 'warning：仍有 2 个必填字段待补充。' : 'warning: 2 required fields still need input.')
              : (isZh ? 'info：可随时切换只读或全屏查看上下文。' : 'info: Switch view modes cleanly without layout shift.')}
        </Alert.Description>
      </Alert.Root>
    </section>
  </div>
</div>

<style>
  .sv-demo-card {
    margin: 1rem 0;
    padding: 1rem;
    border: 1px solid var(--sl-color-hairline);
    border-radius: 0.75rem;
    background: var(--sl-color-bg-nav, var(--sl-color-bg));
  }
  .sv-demo-header h4 { margin: 0 0 0.75rem; font-size: 0.95rem; font-weight: 600; }
  .sv-demo-grid { display: grid; gap: 0.75rem; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); }
  .sv-demo-section {
    display: grid;
    gap: 0.55rem;
    align-content: start;
    padding: 0.75rem;
    border: 1px solid var(--sl-color-hairline);
    border-radius: 0.5rem;
    background: var(--sl-color-bg);
  }
  .sv-demo-label { font-size: 0.75rem; font-weight: 600; color: var(--sl-color-gray-2, var(--sl-color-text)); }
  .sv-row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.4rem; }
</style>
