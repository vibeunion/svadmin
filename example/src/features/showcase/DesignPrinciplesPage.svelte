<script lang="ts">
import { definedOptions } from '@svadmin/core/options';
  import { createEnterpriseRequestContext, type ApprovalProvider, type DashboardProvider } from '@svadmin/core';

  import { useTranslation } from '@svadmin/core/i18n';
  import {
    Accessibility,
    ArrowRight,
    Check,
    Command,
    Eye,
    Gauge,
    Layers3,
    LockKeyhole,
    RefreshCw,
    ShieldCheck,
    Sparkles,
  } from '@lucide/svelte';
  import { ApprovalCenter } from '@svadmin/ui-enterprise';
  import {
    Button,
    ContentPageHeader,
    ContentPageShell,
    DataState,
    FeedbackNotice,
    FilterToolbar,
    Input,
    Label,
    Textarea,
    MediaThumbnail,
    MetricStrip,
    PageToolbar,
    SectionHeader,
    SegmentedControl,
    Select,
    StatusBadge,
    DashboardView,
    ErrorSummary,
    ColorPicker,
    Calendar,
    DatePicker,
    DateRangePicker,
    Image,
    QRCode,
    DateTimePicker,
    RadioGroup,
    RangeSlider,
    Rate,
    Slider,
    TagsInput,
    TimePicker,
  } from '@svadmin/ui';
  import { Badge } from '@svadmin/ui/components/ui/badge/index.js';
  import * as Table from '@svadmin/ui/components/ui/table/index.js';

  interface Props {
    resourceName?: string;
  }

  let { resourceName = 'design_principles' }: Props = $props();
  const i18n = useTranslation();
  const isZh = $derived(i18n.locale === 'zh-CN');
  let query = $state('');
  let principleFilter = $state('');
  type ViewState = 'loading' | 'empty' | 'error' | 'forbidden';
  let viewState = $state<ViewState>('empty');
  let showWarning = $state(true);
  let demoVisibility = $state<'personal' | 'team'>('team');
  let demoLabels = $state<string[]>(['review']);
  let demoAccount = $state('workspace');
  let demoNote = $state('Shared note');
  let demoCompletion = $state(0.72);
  let demoRange = $state({ min: 20, max: 80 });
  const completionMarks = { 0: '0%', 0.5: '50%', 1: '100%' };
  const rangeMarks = { 0: '0', 50: '50', 100: '100' };
  let demoColor = $state('');
  let demoDate = $state<string | null>('2026-09-20');
  let demoCalendar = $state('2026-11-16');
  let demoDateRange = $state<{ start: string | null; end: string | null }>({ start: '2026-09-01', end: '2026-09-20' });
  let demoTime = $state<string | null>('09:30');
  let demoDateTime = $state<string | null>('2026-09-20T09:30');
  let demoRate = $state(4);
  let focusedDemoField = $state('');
  const demoFormErrors = $derived([
    {
      fieldKey: 'demo-name',
      label: isZh ? '名称' : 'Name',
      message: isZh ? '请输入名称' : 'Name is required',
    },
    {
      fieldKey: 'demo-owner',
      label: isZh ? '负责人' : 'Owner',
      message: isZh ? '请选择负责人' : 'Owner is required',
    },
  ]);

  function focusDemoField(fieldKey: string): void {
    focusedDemoField = fieldKey;
    document.getElementById(fieldKey)?.focus();
  }
  const successImage = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="160" height="96" viewBox="0 0 160 96"%3E%3Crect width="160" height="96" fill="%23E8F3FF"/%3E%3Ccircle cx="42" cy="36" r="16" fill="%23165DFF"/%3E%3Cpath d="M12 82 58 50l24 18 20-14 46 28H12Z" fill="%230E42D2"/%3E%3C/svg%3E';
  const enterpriseRequestContext = createEnterpriseRequestContext({
    tenantId: 'example-tenant',
    requestId: 'example-design-principles',
    traceId: 'example-design-principles',
  });
  const dashboardProvider: DashboardProvider = {
    get: async () => ({
      version: 1,
      widgets: [{
        id: 'operations',
        title: isZh ? '运营指标' : 'Operations metrics',
        kind: 'metric',
        metrics: [
          { id: 'open', label: isZh ? '待处理' : 'Open', value: 12, tone: 'warning' },
          { id: 'completed', label: isZh ? '已完成' : 'Completed', value: 48, tone: 'success', href: '#/todos?view=completed' },
        ],
      }],
    }),
  };
  const approvalProvider: ApprovalProvider = {
    list: async () => ({
      data: [{
        id: 'example-approval',
        version: 1,
        title: isZh ? '示例采购申请' : 'Example purchase request',
        status: 'pending',
        applicant: 'Demo User',
        allowedActions: [{ id: 'approve', label: isZh ? '批准' : 'Approve', commentRequired: false, targetRequired: false }],
        attachments: [],
        history: [],
      }],
      total: 1,
    }),
    get: async () => ({}),
  };

  const principles = $derived([
    {
      id: 'clear',
      icon: Eye,
      title: isZh ? '默认清晰' : 'Clear by default',
      summary: isZh ? '一页一个主任务，一个主操作，一个事实归属。' : 'One page, one job, one dominant next action, one owner per fact.',
      rule: isZh ? '说明只补充约束、后果、范围或恢复路径。' : 'Supporting copy adds constraints, consequences, scope, or recovery.',
    },
    {
      id: 'efficient',
      icon: Gauge,
      title: isZh ? '缩短操作回路' : 'Efficient in the loop',
      summary: isZh ? '保留筛选、上下文和键盘路径，让重复工作更快。' : 'Preserve filters, context, and keyboard paths for repeated work.',
      rule: isZh ? '加载和反馈不能挤走主操作或制造无意义跳转。' : 'Loading and feedback never displace the primary action.',
    },
    {
      id: 'consistent',
      icon: Layers3,
      title: isZh ? '契约一致' : 'Consistent by contract',
      summary: isZh ? '组件、状态、页面骨架和反馈生命周期保持稳定。' : 'Components, states, page shells, and feedback lifecycles stay stable.',
      rule: isZh ? '布局 preset 只能改变构图，不能改变语义。' : 'Layout presets change composition, never interaction meaning.',
    },
    {
      id: 'trust',
      icon: ShieldCheck,
      title: isZh ? '状态可信' : 'Trustworthy in every state',
      summary: isZh ? '加载、空、部分、错误、权限和完成态都给出下一步。' : 'Loading, empty, partial, error, permission, and done states show the next step.',
      rule: isZh ? '数据新鲜度、权限边界和操作后果在需要时可见。' : 'Freshness, permissions, and consequences are visible when decisions need them.',
    },
    {
      id: 'restraint',
      icon: Command,
      title: isZh ? '克制而清晰' : 'Restrained and clear',
      summary: isZh ? '中性表面、细边框和精确层级承载工作，而不是装饰。' : 'Neutral surfaces, hairlines, and precise hierarchy carry the work.',
      rule: isZh ? '单一强调色；不使用渐变、glow、玻璃感或卡片套卡片。' : 'One accent; no gradients, glow, glass, or card-in-card decoration.',
    },
    {
      id: 'accessible',
      icon: Accessibility,
      title: isZh ? '默认可访问' : 'Accessible by construction',
      summary: isZh ? '键盘、焦点、语义、对比度和响应式是组件默认能力。' : 'Keyboard, focus, semantics, contrast, and responsive behavior are defaults.',
      rule: isZh ? '状态不能只靠颜色表达，粗指针目标保持稳定。' : 'Status never relies on color alone and coarse-pointer targets stay stable.',
    },
    {
      id: 'ai',
      icon: Sparkles,
      title: isZh ? 'AI 可生成且可审计' : 'AI-ready and auditable',
      summary: isZh ? '生成页面先声明工作流、信息归属、状态归属和消失条件。' : 'Generated pages declare workflow, information owners, state owners, and removal conditions.',
      rule: isZh ? '只使用受信组件目录，并通过确定性和视觉门禁。' : 'Use the trusted catalog and pass deterministic and visual gates.',
    },
  ]);

  const referenceLayers = $derived([
    {
      title: isZh ? '视觉权威' : 'Visual authority',
      label: 'svadmin',
      detail: isZh ? '默认主色、中性画布、14px 正文和 2px/4px 圆角，以及列表、表单、详情和结果页分区。' : 'The default accent, neutral canvas, 14px type, and 2px/4px radius, plus list, form, detail, and result page anatomy.',
    },
    {
      title: isZh ? '组件实现' : 'Component implementation',
      label: 'shadcn-svelte',
      detail: isZh ? '组件源码、语义变体和无障碍行为留在 shadcn-svelte。不另做一套色板。' : 'Component source, semantic variants, and accessibility stay in shadcn-svelte. Do not add a second palette.',
    },
    {
      title: isZh ? '产品契约' : 'Product contract',
      label: 'svadmin tokens + states',
      detail: isZh ? '语义 Token、组件 API、状态归属、响应式和可访问性在所有页面与生成模板中保持一致。' : 'Semantic tokens, component APIs, state ownership, responsive behavior, and accessibility stay consistent across pages and generated apps.',
    },
  ]);

  const visualTokens = [
    { label: 'Primary', value: 'var(--primary)' },
    { label: 'Ink', value: 'var(--foreground)' },
    { label: 'Canvas', value: 'var(--background)' },
    { label: 'Border', value: 'var(--border)' },
  ];

  const stateLabels = $derived({
    loading: isZh ? '加载' : 'Loading',
    empty: isZh ? '空状态' : 'Empty',
    error: isZh ? '错误' : 'Error',
    forbidden: isZh ? '无权限' : 'Forbidden',
  });

  const stateCopy = $derived({
    loading: isZh ? ['正在同步工作区', '保持页面骨架稳定，数据回来后原位填充。'] : ['Syncing workspace', 'Keep the page skeleton stable and fill it in place when data returns.'],
    empty: isZh ? ['没有待处理项目', '筛选结果为空时保留上下文，并提供一个明确的恢复动作。'] : ['Nothing needs attention', 'When filters return no rows, preserve context and offer one recovery action.'],
    error: isZh ? ['工作区暂时不可用', '错误必须说明影响范围，并提供可恢复的下一步。'] : ['Workspace unavailable', 'Errors explain scope and expose a recoverable next step.'],
    forbidden: isZh ? ['需要更高权限', '权限边界要清楚，不要让用户猜测数据是否被隐藏。'] : ['Higher permission required', 'Permission boundaries are explicit so hidden data is not ambiguous.'],
  });

  const visiblePrinciples = $derived(
    principles.filter((principle) => (!principleFilter || principle.id === principleFilter) && `${principle.title} ${principle.summary} ${principle.rule}`.toLowerCase().includes(query.toLowerCase().trim())),
  );

  const operationalMetrics = $derived([
    { label: isZh ? '待审核提案' : 'Proposals pending', value: 12, tone: 'primary' as const, badge: { text: isZh ? '需关注' : 'Review', tone: 'warning' as const } },
    { label: isZh ? '今日完成' : 'Completed today', value: 38, tone: 'success' as const, trend: { value: 8.4, label: isZh ? '较昨日' : 'vs yesterday' } },
    { label: isZh ? '超时任务' : 'Overdue tasks', value: 3, tone: 'danger' as const, badge: { text: isZh ? '超时' : 'Overdue', tone: 'danger' as const } },
    { label: isZh ? '自动化成功率' : 'Automation success', value: '99.2%', tone: 'default' as const, trend: { value: 0.6, label: isZh ? '近 7 日' : '7 days' } },
  ]);

  function resetState() {
    viewState = 'empty';
    showWarning = false;
    query = '';
    principleFilter = '';
  }
</script>

{#snippet headerActions()}
  <Button variant="outline" size="sm" onclick={() => viewState = 'loading'}>
    {isZh ? '预览加载态' : 'Preview loading'}
    <ArrowRight class="size-3.5" />
  </Button>
{/snippet}

{#snippet feedbackAction()}
  <Button variant="outline" size="sm" onclick={resetState}>{isZh ? '恢复演示' : 'Reset demo'}</Button>
{/snippet}

<div data-resource-name={resourceName}>
<ContentPageShell pageId="design-principles" width="wide">
  <ContentPageHeader
    eyebrow={isZh ? 'svadmin 设计系统' : 'svadmin design system'}
    title={isZh ? '核心设计原则' : 'Core design principles'}
    description={isZh ? '把视觉方向转成可复用组件、可审查状态和可验证示例。' : 'Turn a visual direction into reusable components, reviewable states, and verifiable examples.'}
    actions={headerActions}
  />

  <section class="space-y-3" aria-labelledby="style-system-heading" data-style-system-reference>
    <SectionHeader
      id="style-system-heading"
      title={isZh ? '统一视觉参考' : 'Unified visual references'}
      description={isZh ? '所有 example、组件预览和生成模板都从同一份职责矩阵读取风格。' : 'The example, component preview, and generated template all follow the same responsibility matrix.'}
    />
    <div class="grid gap-3 lg:grid-cols-3">
      {#each referenceLayers as layer (layer.title)}
        <article class="min-w-0 rounded-lg border border-border bg-card p-4 shadow-sm">
          <div class="flex items-center justify-between gap-3">
            <h3 class="text-sm font-semibold text-foreground">{layer.title}</h3>
            <Badge variant="outline">{layer.label}</Badge>
          </div>
          <p class="mt-2 text-xs leading-5 text-muted-foreground">{layer.detail}</p>
        </article>
      {/each}
    </div>
    <div class="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-muted/40 p-3" data-style-token-strip>
      <span class="text-xs font-semibold text-foreground">{isZh ? '核心 Token' : 'Core tokens'}</span>
      {#each visualTokens as token (token.label)}
        <span class="inline-flex items-center gap-2 rounded-md border border-border bg-card px-2 py-1 text-xs text-muted-foreground">
          <span class="size-3 rounded-sm border border-border" style:background={token.value} aria-hidden="true"></span>
          <span>{token.label}</span>
          <code class="font-mono text-[0.6875rem] text-foreground">{token.value}</code>
        </span>
      {/each}
      <span class="text-xs text-muted-foreground">{isZh ? '控件上浮 2px · 卡片上浮 4px · 按压 0.98 · 焦点偏移 2px' : 'Controls lift 2px · cards lift 4px · press 0.98 · focus offset 2px'}</span>
    </div>
  </section>

  {#if showWarning}
    <FeedbackNotice
      tone="warning"
      message={isZh ? '演示中的 warning 是唯一持久反馈面：它保留恢复路径，解决后应消失。' : 'This warning is the only persistent feedback surface: it owns the recovery path and disappears when resolved.'}
      action={feedbackAction}
    />
  {/if}

  <div class="flex flex-col gap-6">
    <div class="order-2 space-y-4 sm:order-1">
      <MetricStrip
        items={operationalMetrics}
        columns={4}
        ariaLabel={isZh ? '运营指标概览' : 'Operational metrics overview'}
      />

      <section class="space-y-3" aria-labelledby="dense-table-heading">
        <SectionHeader
          id="dense-table-heading"
          title={isZh ? '高密度表格' : 'Dense operations table'}
          description={isZh ? '滚动时保留操作列，并同步悬停和选中状态。' : 'Keep actions visible while scrolling and synchronize hover and selected states.'}
        />
        <div class="overflow-x-auto rounded-lg border border-border">
          <Table.Root class="min-w-[64rem]">
            <Table.Header>
              <Table.Row>
                <Table.Head>{isZh ? '工作项' : 'Work item'}</Table.Head>
                <Table.Head>{isZh ? '负责人' : 'Owner'}</Table.Head>
                <Table.Head>{isZh ? '优先级' : 'Priority'}</Table.Head>
                <Table.Head>{isZh ? '更新时间' : 'Updated'}</Table.Head>
                <Table.Head sticky="right" class="w-24 text-right">{isZh ? '操作' : 'Actions'}</Table.Head>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              <Table.Row data-state="selected">
                <Table.Cell>{isZh ? '收款风险复核' : 'Payment risk review'}</Table.Cell>
                <Table.Cell>Finance Ops</Table.Cell>
                <Table.Cell><Badge variant="subtle-warning">P1</Badge></Table.Cell>
                <Table.Cell>11:24</Table.Cell>
                <Table.Cell sticky="right" class="text-right"><Button variant="ghost" size="sm">{isZh ? '查看' : 'View'}</Button></Table.Cell>
              </Table.Row>
              <Table.Row>
                <Table.Cell>{isZh ? '客户资料待补齐' : 'Customer profile incomplete'}</Table.Cell>
                <Table.Cell>Trust</Table.Cell>
                <Table.Cell><Badge variant="subtle-pill">P2</Badge></Table.Cell>
                <Table.Cell>10:48</Table.Cell>
                <Table.Cell sticky="right" class="text-right"><Button variant="ghost" size="sm">{isZh ? '查看' : 'View'}</Button></Table.Cell>
              </Table.Row>
              <Table.Row>
                <Table.Cell>{isZh ? '导出任务已完成' : 'Export job completed'}</Table.Cell>
                <Table.Cell>Platform</Table.Cell>
                <Table.Cell><Badge variant="subtle-success">{isZh ? '已完成' : 'Done'}</Badge></Table.Cell>
                <Table.Cell>09:16</Table.Cell>
                <Table.Cell sticky="right" class="text-right"><Button variant="ghost" size="sm">{isZh ? '查看' : 'View'}</Button></Table.Cell>
              </Table.Row>
            </Table.Body>
          </Table.Root>
        </div>
      </section>
    </div>

    <div class="order-1 grid gap-6 sm:order-2 xl:grid-cols-[minmax(0,1.25fr)_minmax(18rem,0.75fr)]">
    <section class="space-y-4" aria-labelledby="principles-heading">
      <span id="principles-heading" class="sr-only">{isZh ? '七条原则' : 'Seven principles'}</span>
      <SectionHeader title={isZh ? '七条原则' : 'Seven principles'} description={isZh ? '每一条都能落到组件 API、页面状态或验收证据。' : 'Each principle maps to a component API, page state, or acceptance evidence.'} />
      <PageToolbar>
        {#snippet leading()}
          <FilterToolbar bind:query placeholder={isZh ? '搜索原则' : 'Search principles'} clearLabel={isZh ? '清除搜索' : 'Clear search'} advancedLabel={isZh ? '高级筛选' : 'Advanced filters'} activeFilterCount={Number(Boolean(principleFilter))}>
            {#snippet filters()}
              <div class="flex items-center gap-2">
                <Select bind:value={principleFilter} size="compact" aria-label={isZh ? '原则' : 'Principle'}>
                  <option value="">{isZh ? '全部原则' : 'All principles'}</option>
                  {#each principles as principle (principle.id)}<option value={principle.id}>{principle.title}</option>{/each}
                </Select>
              </div>
            {/snippet}
            {#snippet advanced()}
              <div class="grid gap-3 sm:grid-cols-2" data-filter-advanced-content>
                <label class="grid gap-1 text-xs font-medium text-muted-foreground">
                  {isZh ? '原则' : 'Principle'}
                  <Select bind:value={principleFilter} size="compact" aria-label={isZh ? '原则' : 'Principle'}>
                    <option value="">{isZh ? '全部原则' : 'All principles'}</option>
                    {#each principles as principle (principle.id)}<option value={principle.id}>{principle.title}</option>{/each}
                  </Select>
                </label>
              </div>
            {/snippet}
          </FilterToolbar>
        {/snippet}
      </PageToolbar>

      <div class="grid gap-3 md:grid-cols-2">
        {#each visiblePrinciples as principle (principle.id)}
          <article class="min-w-0 rounded-lg border border-border bg-card p-4 shadow-sm">
            <div class="flex items-start gap-3">
              <span class="flex size-9 shrink-0 items-center justify-center rounded-md border border-border bg-muted/50 text-primary"><principle.icon class="size-4" /></span>
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2"><h3 class="text-sm font-semibold text-foreground">{principle.title}</h3><Badge variant="outline">{isZh ? '契约' : 'Contract'}</Badge></div>
                <p class="mt-2 text-sm leading-6 text-foreground">{principle.summary}</p>
                <p class="mt-2 text-xs leading-5 text-muted-foreground">{principle.rule}</p>
              </div>
            </div>
          </article>
        {:else}
          <div class="md:col-span-2"><DataState state="filtered-empty" title={isZh ? '没有匹配原则' : 'No matching principles'} description={isZh ? '清除搜索后查看完整原则列表。' : 'Clear the search to see the full principle list.'} /></div>
        {/each}
      </div>
    </section>

    <aside class="space-y-4" aria-labelledby="state-heading">
      <span id="state-heading" class="sr-only">{isZh ? '状态工作台' : 'State workbench'}</span>
      <SectionHeader title={isZh ? '状态工作台' : 'State workbench'} description={isZh ? '用同一组件验证加载、空、错误和权限边界。' : 'Verify loading, empty, error, and permission boundaries with one component.'} />
      <SegmentedControl
        ariaLabel={isZh ? '选择数据状态' : 'Choose data state'}
        options={[
          { value: 'loading', label: stateLabels.loading },
          { value: 'empty', label: stateLabels.empty },
          { value: 'error', label: stateLabels.error },
          { value: 'forbidden', label: stateLabels.forbidden },
        ]}
        bind:value={viewState}
      />
      <DataState
        state={viewState}
        {...definedOptions({ "title": stateCopy[viewState][0] })}
        {...definedOptions({ "description": stateCopy[viewState][1] })}
        {...definedOptions({ "retry": viewState === 'error' ? resetState : undefined })}
        retryLabel={isZh ? '重试' : 'Retry'}
        loadingLabel={isZh ? '加载中' : 'Loading'}
      >
        {#snippet action()}
          {#if viewState === 'empty'}
            <Button size="sm" onclick={resetState}><RefreshCw class="size-3.5" />{isZh ? '清除筛选' : 'Clear filters'}</Button>
          {:else if viewState === 'forbidden'}
            <Button variant="outline" size="sm" href="#/account/members/team-members"><LockKeyhole class="size-3.5" />{isZh ? '查看成员权限' : 'Review permissions'}</Button>
          {/if}
        {/snippet}
      </DataState>
      <section class="space-y-3" aria-labelledby="media-state-heading" data-ui-state-fixture>
        <SectionHeader id="media-state-heading" title={isZh ? '媒体状态矩阵' : 'Media state matrix'} description={isZh ? '成功、失败和空态共用同一缩略预览组件。' : 'Loaded, error, and empty states share one thumbnail component.'} />
        <div class="flex flex-wrap items-start gap-3">
          <div class="grid gap-1 text-xs text-muted-foreground"><div class="h-16 w-24"><MediaThumbnail src={successImage} alt="Loaded evidence" size="full" fit="cover" /></div><span>{isZh ? '成功' : 'Loaded'}</span></div>
          <div class="grid gap-1 text-xs text-muted-foreground"><div class="h-16 w-24"><MediaThumbnail src="/missing-ui-state-image.png" alt="Failed evidence" size="full" fit="cover" errorLabel={isZh ? '图片不可用' : 'Image unavailable'} /></div><span>{isZh ? '失败' : 'Error'}</span></div>
          <div class="grid gap-1 text-xs text-muted-foreground"><div class="h-16 w-24 flex items-center justify-center rounded-lg border border-dashed border-border bg-muted/20"><MediaThumbnail src={null} emptyLabel={isZh ? '暂无媒体' : 'No media'} showOverlay={false} /></div><span>{isZh ? '空态' : 'Empty'}</span></div>
        </div>
      </section>
      <section class="space-y-3" aria-labelledby="command-action-heading" data-command-action-fixture>
        <SectionHeader id="command-action-heading" title={isZh ? '命令按钮' : 'Command buttons'} description={isZh ? '后端会拒绝的命令不能保持可点。' : 'Commands the backend would reject must not stay clickable.'} />
        <div class="flex flex-wrap items-center gap-2 pt-2 pb-6">
          <Button size="sm">{isZh ? '提交订单' : 'Submit order'}</Button>
          <Button size="sm" disabledReason={isZh ? '订单已冻结，解冻后才能提交' : 'Order is frozen; unfreeze it before submitting'} disabledReasonSide="bottom">{isZh ? '提交订单' : 'Submit order'}</Button>
        </div>
      </section>
      <div class="rounded-lg border border-border bg-card p-4 shadow-sm">
        <div class="flex items-center justify-between gap-3"><div><p class="text-sm font-semibold text-foreground">{isZh ? '验收清单示例' : 'Example acceptance checklist'}</p><p class="mt-1 text-xs text-muted-foreground">{isZh ? '以下是验收目标，不代表自动化或浏览器检查已通过。' : 'These are acceptance targets, not automated or browser test results.'}</p></div><StatusBadge status="neutral" label={isZh ? '待核验' : 'To verify'} /></div>
        <ul class="mt-4 space-y-3 text-sm text-muted-foreground">
          <li class="flex gap-2"><Check class="mt-0.5 size-4 shrink-0 text-success" />{isZh ? '一个主任务和一个主反馈面' : 'One primary job and one primary feedback surface'}</li>
          <li class="flex gap-2"><Check class="mt-0.5 size-4 shrink-0 text-success" />{isZh ? '桌面与移动端不重叠、不横向滚动' : 'No overlap or horizontal scroll on desktop and mobile'}</li>
          <li class="flex gap-2"><Check class="mt-0.5 size-4 shrink-0 text-success" />{isZh ? '状态不只依赖颜色，按钮有语义标签' : 'Status is not color-only and buttons have semantic labels'}</li>
        </ul>
      </div>
    </aside>
    </div>

    <section class="space-y-3" aria-labelledby="enterprise-components-heading" data-enterprise-component-fixture>
      <SectionHeader
        id="enterprise-components-heading"
        title={isZh ? '企业组件组合示例' : 'Enterprise component composition'}
        description={isZh ? '这里演示 UI 包的 Provider 接入方式；示例数据不代表真实后端能力。' : 'This demonstrates UI package Provider wiring; example data is not real backend capability.'}
      />
      <div class="grid gap-6 lg:grid-cols-2">
        <div class="rounded-lg border border-border bg-card p-4 shadow-sm">
          <DashboardView
            provider={dashboardProvider}
            dashboardId="design-principles"
            requestContext={enterpriseRequestContext}
            title={isZh ? '运营仪表盘' : 'Operations dashboard'}
          />
        </div>
        <div class="rounded-lg border border-border bg-card p-4 shadow-sm">
          <ApprovalCenter
            provider={approvalProvider}
            requestContext={enterpriseRequestContext}
            title={isZh ? '审批演示' : 'Approval demo'}
          />
        </div>
      </div>
    </section>

    <section class="space-y-3" aria-labelledby="enterprise-inputs-heading" data-enterprise-input-fixture>
      <SectionHeader
        id="enterprise-inputs-heading"
        title={isZh ? '企业输入组件组合' : 'Enterprise input composition'}
        description={isZh ? '这些控件来自 UI 包；状态只存在于示例页面。' : 'These controls come from the UI package; state belongs only to this example page.'}
      />
      <div class="rounded-lg border border-border bg-card p-5 shadow-sm">
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <Input allowClear placeholder={isZh ? '账号' : 'Account'} aria-label={isZh ? '账号' : 'Account'} bind:value={demoAccount}>
            {#snippet prefix()}<span>@</span>{/snippet}
            {#snippet suffix()}<span>.com</span>{/snippet}
          </Input>
          <Textarea showWordLimit maxLength={80} aria-label={isZh ? '备注' : 'Note'} bind:value={demoNote} />
          <RadioGroup
            direction="horizontal"
            legend={isZh ? '可见范围' : 'Visibility'}
            ariaLabel={isZh ? '可见范围' : 'Visibility'}
            options={[
              { value: 'personal', label: isZh ? '仅自己' : 'Personal' },
              { value: 'team', label: isZh ? '团队' : 'Team' },
            ]}
            bind:value={demoVisibility}
          />
          <TagsInput
            ariaLabel={isZh ? '标签' : 'Labels'}
            value={demoLabels}
            onchange={(next) => { demoLabels = next; }}
            placeholder={isZh ? '添加标签' : 'Add a label'}
          />
          <Slider
            ariaLabel={isZh ? '完成率' : 'Completion'}
            min={0}
            max={1}
            step={0.01}
            marks={completionMarks}
            bind:value={demoCompletion}
            showValue
          />
          <RangeSlider
            ariaLabel={isZh ? '价格范围' : 'Price range'}
            min={0}
            max={100}
            marks={rangeMarks}
            bind:value={demoRange}
            showValue
          />
          <ColorPicker
            ariaLabel={isZh ? '强调色' : 'Accent color'}
            bind:value={demoColor}
          />
          <DatePicker
            ariaLabel={isZh ? '开始日期' : 'Start date'}
            value={demoDate}
            onchange={(value) => { demoDate = value; }}
          />
          <DateRangePicker
            startAriaLabel={isZh ? '范围开始日期' : 'Range start date'}
            endAriaLabel={isZh ? '范围结束日期' : 'Range end date'}
            value={demoDateRange}
            onchange={(value) => { demoDateRange = value; }}
          />
          <TimePicker
            ariaLabel={isZh ? '开始时间' : 'Start time'}
            value={demoTime}
            onchange={(value) => { demoTime = value; }}
          />
          <DateTimePicker
            ariaLabel={isZh ? '开始日期时间' : 'Start date and time'}
            value={demoDateTime}
            onchange={(value) => { demoDateTime = value; }}
          />
          <Rate
            ariaLabel={isZh ? '评分' : 'Rating'}
            bind:value={demoRate}
          />
        </div>
      </div>
    </section>

    <section class="space-y-3" aria-labelledby="enterprise-errors-heading" data-enterprise-error-fixture>
      <SectionHeader
        id="enterprise-errors-heading"
        title={isZh ? '表单错误汇总' : 'Form error summary'}
        description={isZh ? 'ErrorSummary 来自 UI 包，输入值和聚焦状态只属于 example。' : 'ErrorSummary comes from the UI package; input values and focus state belong only to this example.'}
      />
      <div class="grid gap-6 lg:grid-cols-2">
        <div class="space-y-3 rounded-lg border border-border bg-card p-5 shadow-sm">
          <div class="grid gap-1">
            <Label for="demo-name">{isZh ? '名称' : 'Name'}</Label>
            <Input id="demo-name" placeholder={isZh ? '示例名称' : 'Example name'} />
          </div>
          <div class="grid gap-1">
            <Label for="demo-owner">{isZh ? '负责人' : 'Owner'}</Label>
            <Input id="demo-owner" placeholder={isZh ? '示例负责人' : 'Example owner'} />
          </div>
          {#if focusedDemoField}
            <p class="text-xs text-muted-foreground" data-focused-demo-field>
              {isZh ? `最近定位：${focusedDemoField}` : `Focused: ${focusedDemoField}`}
            </p>
          {/if}
        </div>
        <div class="rounded-lg border border-border bg-card p-5 shadow-sm">
          <ErrorSummary
            errors={demoFormErrors}
            title={isZh ? '请修正以下错误' : 'Please fix the following errors'}
            id="design-principles-errors"
            onfocusfield={focusDemoField}
          />
        </div>
      </div>
    </section>

    <section class="space-y-3" aria-labelledby="panel-metrics-heading" data-panel-metrics>
      <SectionHeader
        id="panel-metrics-heading"
        title={isZh ? '面板度量' : 'Panel metrics'}
        description={isZh ? '日历卡片、图片说明和二维码状态使用同一套文字与遮罩令牌。' : 'The calendar card, image caption, and QR status use the shared type and mask tokens.'}
      />
      <div class="flex flex-wrap items-start gap-6 rounded-lg border border-border bg-card p-5 shadow-sm">
        <Calendar card value={demoCalendar} onchange={(value) => { demoCalendar = value; }} />
        <Image
          src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='160'%3E%3Crect width='240' height='160' fill='%23E8F3FF'/%3E%3Crect x='24' y='36' width='192' height='88' rx='2' fill='%23165DFF'/%3E%3C/svg%3E"
          alt={isZh ? '示例图片' : 'Sample picture'}
          title={isZh ? '封面' : 'Cover'}
          description={isZh ? '图片说明在画面下方。' : 'The caption sits below the picture.'}
          width={240}
          height={160}
          preview
        />
        <QRCode value="https://example.com/panel" status="expired" />
      </div>
    </section>
  </div>
</ContentPageShell>
</div>
