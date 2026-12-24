<script lang="ts">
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

<div
  class="not-content my-4 rounded-xl border border-[var(--sl-color-hairline)] bg-[var(--sl-color-bg-nav,var(--sl-color-bg))] p-4"
  data-sv-demo="feedback-overlay"
>
  <div>
    <h4 class="m-0 mb-3 text-[0.95rem] font-semibold">
      {isZh ? '反馈、进度环与浮层确认（@svadmin/ui 真实运行时）' : 'Feedback, Progress Steps & Popconfirm (Live @svadmin/ui)'}
    </h4>
  </div>

  <div class="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-3">
    <section class="grid content-start gap-2 rounded-lg border border-[var(--sl-color-hairline)] bg-[var(--sl-color-bg)] p-3">
      <div class="text-xs font-semibold text-[var(--sl-color-gray-2,var(--sl-color-text))]">{isZh ? 'Popconfirm 异步确认与状态徽标' : 'Popconfirm Async & Badge'}</div>
      <div class="flex flex-wrap items-center gap-1.5">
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

    <section class="grid content-start gap-2 rounded-lg border border-[var(--sl-color-hairline)] bg-[var(--sl-color-bg)] p-3">
      <div class="text-xs font-semibold text-[var(--sl-color-gray-2,var(--sl-color-text))]">{isZh ? 'Steps 圆形进度环与 inline 紧凑态' : 'Steps Ring & Inline Mode'}</div>
      <div class="flex flex-wrap items-center gap-1.5">
        <Button type="button" size="sm" variant="outline" onclick={() => { stepPercent = stepPercent === 65 ? 90 : 65; }}>
          {stepPercent}%
        </Button>
        <Button type="button" size="sm" variant="outline" onclick={() => { inlineSteps = !inlineSteps; }}>
          {inlineSteps ? 'inline' : 'default'}
        </Button>
      </div>
      <Steps current={1} items={stepItems} percent={stepPercent} type={inlineSteps ? 'inline' : 'default'} />
    </section>

    <section class="grid content-start gap-2 rounded-lg border border-[var(--sl-color-hairline)] bg-[var(--sl-color-bg)] p-3">
      <div class="text-xs font-semibold text-[var(--sl-color-gray-2,var(--sl-color-text))]">{isZh ? 'Alert 与 Tag 语义语气切换' : 'Semantic Alert & Tag Tones'}</div>
      <div class="flex flex-wrap items-center gap-1.5">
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
