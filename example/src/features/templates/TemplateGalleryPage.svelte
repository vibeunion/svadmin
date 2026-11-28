<!-- // @vibe-escape: Level 3 Headless / showcase template gallery layout composition -->
<script lang="ts">
  import {
    AppearanceSettings,
    Avatar,
    Badge,
    Button,
    Checkbox,
    Grid,
    GroupedTable,
    Input,
    JsonSchemaForm,
    ListPagination,
    Menu,
    NotificationsSettings,
    PageHeader,
    ProfilePage,
    SecuritySettings,
    SegmentedControl,
    Statistic,
    Steps,
    Textarea,
    Timeline,
    TreeTable,
    TwoFactorStepper,
    VirtualTable,
    type TableColumn,
    type TreeTableColumn,
    type VirtualTableColumn,
  } from '@svadmin/ui';
  import {
    AdvancedDetailTemplate,
    AdvancedFormTemplate,
    AnalysisTemplate,
    BasicDetailTemplate,
    CardListTemplate,
    ExceptionTemplate,
    GroupFormTemplate,
    MonitorTemplate,
    MultiDimensionAnalysisTemplate,
    ProfileTemplate,
    ResultTemplate,
    UserInfoTemplate,
    UserSettingsTemplate,
    SearchTableTemplate,
    StepFormTemplate,
    WorkplaceTemplate,
  } from '@svadmin/ui';
  import { untrack } from 'svelte';
  import type { FormStep } from '@svadmin/ui/components/StepForm.svelte';
  import type { JsonSchemaFormSchema } from '@svadmin/ui';
  import { templateRoutes } from './template-routes';

  const navItems = templateRoutes.map(({ id, label }) => ({ id, label }));
  let { route = '/templates', standalone = false }: { route?: string; standalone?: boolean } = $props();
  const routeTemplate = untrack(() => route.split('/').filter(Boolean).pop() ?? (typeof window === 'undefined' ? '' : window.location.hash.split('?')[0]?.split('/').filter(Boolean).pop()) ?? '');
  let active = $state<string>(untrack(() => navItems.some((item) => item.id === routeTemplate) ? routeTemplate : 'workplace'));
  // 派生字段（computed）与组合条件（all/not + equalsField）的演示 schema。
  const orderSchema: JsonSchemaFormSchema = {
    type: 'object',
    required: ['kind', 'tier', 'basePrice', 'serviceFee', 'shippingFee', 'limit'],
    properties: {
      kind: { enum: ['standard', 'priority'], default: 'standard', title: 'Order kind', layout: { type: 'section', title: 'Order' } },
      tier: { enum: ['gold', 'silver'], default: 'gold', title: 'Customer tier', layout: { type: 'section', title: 'Order' } },
      prepaid: { type: 'boolean', default: false, title: 'Prepaid', layout: { type: 'section', title: 'Order' } },
      basePrice: { type: 'number', default: 120, minimum: 0, title: 'Base price', layout: { type: 'section', title: 'Pricing' } },
      serviceFee: { type: 'number', default: 8, minimum: 0, title: 'Service fee', layout: { type: 'section', title: 'Pricing' } },
      shippingFee: { type: 'number', default: 12, minimum: 0, title: 'Shipping fee', layout: { type: 'section', title: 'Pricing' } },
      limit: { type: 'number', default: 140, minimum: 0, title: 'Approval limit', layout: { type: 'section', title: 'Pricing' } },
      amount: { type: 'number', title: 'Order amount', layout: { type: 'section', title: 'Derived' }, computed: { from: ['basePrice', 'serviceFee', 'shippingFee'], op: 'sum' } },
      summary: { type: 'string', title: 'Summary', layout: { type: 'section', title: 'Derived' }, computed: { from: ['kind', 'tier'], op: 'concat', separator: ' / ' } },
      atLimit: { type: 'string', default: 'Matches the approval limit', title: 'Limit check', layout: { type: 'section', title: 'Derived' }, visibleWhen: { path: ['amount'], equalsField: ['limit'] } },
      priorityNote: {
        type: 'string',
        title: 'Priority note',
        layout: { type: 'section', title: 'Derived' },
        visibleWhen: { all: [{ path: ['kind'], equals: 'priority' }, { not: { path: ['prepaid'], equals: true } }] },
      },
    },
  };
  let dimension = $state<'region' | 'product' | 'channel'>('region');
  const dimensionOptions = [
    { value: 'region' as const, label: 'Region' },
    { value: 'product' as const, label: 'Product' },
    { value: 'channel' as const, label: 'Channel' },
  ];
  type TableMode = 'flat' | 'grouped' | 'tree' | 'virtual';
  let tableMode = $state<TableMode>('flat');
  const tableModeOptions = [
    { value: 'flat' as const, label: 'Flat' },
    { value: 'grouped' as const, label: 'Grouped' },
    { value: 'tree' as const, label: 'Tree' },
    { value: 'virtual' as const, label: 'Virtual' },
  ];
  let cardScope = $state<'all' | 'quality' | 'service'>('all');
  const cardScopeOptions = [
    { value: 'all' as const, label: 'All cards' },
    { value: 'quality' as const, label: 'Quality' },
    { value: 'service' as const, label: 'Service' },
  ];
  const approvalSteps = [
    { title: 'Commit', description: 'Submitted by Avery' },
    { title: 'Approval', description: 'Pending operations review' },
    { title: 'Finish', description: 'Publish after approval' },
  ];

  function selectTemplate(id: string): void {
    active = id;
    if (typeof window !== 'undefined') window.location.hash = `#/templates/${id}`;
  }

  const activities = [
    { id: 'a1', title: 'Quarterly plan approved', time: '09:20', tone: 'success' as const },
    { id: 'a2', title: 'Review requested for invoice batch', time: '10:05', tone: 'warning' as const },
    { id: 'a3', title: 'New member joined the workspace', time: '11:30', tone: 'info' as const },
  ];
  interface GalleryRecord {
    id: string;
    name: string;
    owner: string;
    status: string;
    amount: string;
  }
  let records = $state<GalleryRecord[]>([
    { id: 'r1', name: 'Northwind renewal', owner: 'Avery Chen', status: 'In review', amount: '$12,400' },
    { id: 'r2', name: 'Harbor onboarding', owner: 'Mina Park', status: 'Approved', amount: '$8,900' },
    { id: 'r3', name: 'Atlas expansion', owner: 'Noah Silva', status: 'Draft', amount: '$21,300' },
  ]);
  const groupedTableColumns: TableColumn<GalleryRecord>[] = [
    { key: 'name', title: 'Record' },
    { key: 'owner', title: 'Owner' },
    {
      key: 'summary',
      title: 'Summary',
      children: [
        { key: 'amount', title: 'Amount', align: 'right' },
        { key: 'status', title: 'Status' },
      ],
    },
  ];
  const treeTableColumns: TreeTableColumn[] = [
    { key: 'name', label: 'Record', sortable: true },
    { key: 'owner', label: 'Owner', sortable: true },
    { key: 'status', label: 'Status' },
  ];
  const virtualTableColumns: VirtualTableColumn[] = [
    { key: 'name', label: 'Record' },
    { key: 'owner', label: 'Owner' },
    { key: 'status', label: 'Status' },
  ];
  let searchQuery = $state('');
  let ownerQuery = $state('');
  let formName = $state('');
  let formOwner = $state('');
  let formDescription = $state('');
  let simulateFailure = $state(false);
  let stepName = $state('');
  let stepOwner = $state('');
  let stepTeam = $state('');
  let stepVisibility = $state('');
  let stepError = $state('');
  let resultSubtitle = $state('Invitations are on the way.');
  type SubmissionStatus = 'idle' | 'draft-saved' | 'failed' | 'published';
  let submission = $state<{ status: SubmissionStatus; message: string }>({ status: 'idle', message: '' });
  const filteredRecords = $derived.by(() => {
    const query = searchQuery.trim().toLowerCase();
    const owner = ownerQuery.trim().toLowerCase();
    return records.filter((record) => {
      const haystack = `${record.name} ${record.owner} ${record.status} ${record.amount}`.toLowerCase();
      const matchesQuery = query.length === 0 || haystack.includes(query);
      const matchesOwner = owner.length === 0 || record.owner.toLowerCase().includes(owner);
      return matchesQuery && matchesOwner;
    });
  });
  const cardItems = $state([
    { id: 'c1', category: 'quality' as const, title: 'Operations handbook', description: 'Ownership, escalation paths and service levels.', badge: 'Updated' },
    { id: 'c2', category: 'service' as const, title: 'Customer onboarding', description: 'Checklist, owners and first-week milestones.', badge: 'Template' },
    { id: 'c3', category: 'quality' as const, title: 'Incident response', description: 'Detection, triage and post-incident review.', badge: 'Critical' },
  ]);
  const visibleCards = $derived.by(() => {
    const query = searchQuery.trim().toLowerCase();
    return cardItems.filter((card) => {
      if (cardScope !== 'all' && card.category !== cardScope) return false;
      if (!query) return true;
      return `${card.title} ${card.description} ${card.badge}`.toLowerCase().includes(query);
    });
  });
  const steps: FormStep[] = [
    { title: 'Basics', description: 'Name and owner' },
    { title: 'Scope', description: 'Teams and permissions' },
    { title: 'Review', description: 'Confirm and publish' },
  ];
  const timeline = [
    { id: 't1', title: 'Request created', time: 'Mon 09:12', tone: 'success' as const },
    { id: 't2', title: 'Owner assigned', time: 'Mon 09:40', tone: 'info' as const },
    { id: 't3', title: 'Awaiting approval', time: 'Tue 14:02', tone: 'warning' as const, active: true },
  ];
  const details = [
    ['Reference', 'OPS-2026-0184'],
    ['Owner', 'Operations team'],
    ['Priority', 'High'],
    ['Due date', '2026-11-04'],
  ];
  const studioDetails = [
    ['Region', 'us-east-1'],
    ['Channel', 'Web and mobile'],
    ['Owner', 'Platform team'],
    ['On-call', 'Mina Park'],
  ];
  const comparisonRows = [
    ['Priority', 'High', 'Medium'],
    ['Due date', '2026-11-04', '2026-10-28'],
    ['Approvers', 'Two reviewers', 'One reviewer'],
  ];

  function finishStep(): void {
    const name = stepName.trim();
    if (!name) {
      stepError = 'Publish failed: name is required. Enter a workspace name and try again.';
      return;
    }
    const owner = stepOwner.trim() || 'Unassigned';
    const team = stepTeam.trim() || 'No team';
    const visibility = stepVisibility.trim() || 'Unspecified';
    records = [
      { id: `local-${records.length + 1}`, name, owner, status: 'Approved', amount: '$0' },
      ...records,
    ];
    stepError = '';
    resultSubtitle = `Published “${name}” · ${owner} · ${team} · ${visibility}.`;
    submission = { status: 'published', message: resultSubtitle };
    selectTemplate('result');
  }

  function appendCard(): void {
    const next = cardItems.length + 1;
    cardItems.push({
      id: `local-card-${next}`,
      category: 'quality',
      title: `Draft card ${next}`,
      description: 'Added from the card list. This demo keeps the card in local state.',
      badge: 'Draft',
    });
  }

  const recordPageSize = 2;
  let recordPage = $state(1);
  const recordTotalPages = $derived(Math.max(1, Math.ceil(filteredRecords.length / recordPageSize)));
  const currentRecordPage = $derived(Math.min(recordPage, recordTotalPages));
  const pagedRecords = $derived(filteredRecords.slice((currentRecordPage - 1) * recordPageSize, currentRecordPage * recordPageSize));
  const recordRangeStart = $derived(filteredRecords.length === 0 ? 0 : (currentRecordPage - 1) * recordPageSize + 1);
  const recordRangeEnd = $derived(Math.min(currentRecordPage * recordPageSize, filteredRecords.length));
  const treeRecords = $derived<Record<string, unknown>[]>(filteredRecords.length === 0 ? [] : [
    {
      id: 'operations',
      name: 'Operations',
      owner: 'Team',
      status: 'Group',
      children: filteredRecords.slice(0, 2),
    },
    {
      id: 'finance',
      name: 'Finance',
      owner: 'Team',
      status: 'Group',
      children: filteredRecords.slice(2),
    },
  ].filter((group) => Array.isArray(group.children) && group.children.length > 0));
  const virtualRecords = $derived<Record<string, unknown>[]>(
    filteredRecords.flatMap((record) => Array.from({ length: 8 }, (_, index) => ({
      ...record,
      id: `virtual-${record.id}-${index + 1}`,
      name: `${record.name} #${index + 1}`,
    }))),
  );

  let recordFilter = $state('');
  // 筛选词变化时回到第一页。首次运行只记录当前筛选，不打断用户翻页。
  $effect(() => {
    const filter = `${searchQuery}\n${ownerQuery}`;
    if (filter === recordFilter) return;
    recordFilter = filter;
    recordPage = 1;
  });

  // 示例只使用本地状态。业务方仍可替换这些处理函数，这里展示搜索、草稿、失败和重试的完整路径。
  function startCreate(): void {
    formName = searchQuery.trim();
    formOwner = ownerQuery.trim();
    formDescription = '';
    simulateFailure = false;
    submission = { status: 'idle', message: 'Started a new workspace draft. Save it or publish when the name is ready.' };
    selectTemplate('group-form');
  }

  function saveDraft(): void {
    const name = formName.trim();
    submission = {
      status: 'draft-saved',
      message: name
        ? `Draft saved locally for “${name}”. You can keep editing and publish later.`
        : 'Draft saved locally. Add a workspace name before publishing.',
    };
  }

  function publish(): void {
    const name = formName.trim();
    if (!name) {
      submission = { status: 'failed', message: 'Publish failed: name is required. Enter a workspace name and try again.' };
      selectTemplate('group-form');
      return;
    }
    if (simulateFailure) {
      submission = { status: 'failed', message: 'Publish failed: the demo service rejected the request. Turn off “Simulate publish failure” and retry. Your draft is unchanged.' };
      selectTemplate('group-form');
      return;
    }
    records = [
      { id: `local-${records.length + 1}`, name, owner: formOwner.trim() || 'Unassigned', status: 'Approved', amount: '$0' },
      ...records,
    ];
    resultSubtitle = `Published “${name}”.`;
    submission = { status: 'published', message: `Published “${name}”.` };
    selectTemplate('result');
  }
</script>

<div class="svadmin-template-gallery" class:is-standalone={standalone}>
  {#if !standalone}
    <aside class="svadmin-template-gallery__nav" aria-label="Template navigation">
      <p class="svadmin-template-gallery__eyebrow">Page templates</p>
      <Menu items={navItems} bind:selected={active} onselect={(item) => selectTemplate(item.id)} />
    </aside>
  {/if}

  <main class="svadmin-template-gallery__main">
    {#if standalone}
      <div class="svadmin-template-gallery__standalone-nav" role="navigation" aria-label="Template switcher">
        <a class="svadmin-template-gallery__back" href="#/templates">← All page templates</a>
        <div class="svadmin-template-gallery__switcher">
          {#each navItems as item (item.id)}
            <button
              type="button"
              aria-pressed={active === item.id}
              class="svadmin-template-gallery__switch"
              onclick={() => selectTemplate(item.id)}
            >
              {item.label}
            </button>
          {/each}
        </div>
      </div>
    {/if}
    {#snippet actions()}
      <Button size="sm" onclick={startCreate}>Create</Button>
    {/snippet}
    {#snippet metrics()}
      <Grid columns={3} gap="sm">
        <Statistic title="Open work" value={24} trend="up" trendLabel="6 this week" />
        <Statistic title="Approval time" value={3.2} precision={1} suffix="days" trend="down" trendLabel="0.4 days" />
        <Statistic title="Satisfaction" value={96} suffix="%" trend="up" trendLabel="2.1%" />
      </Grid>
    {/snippet}
    {#snippet activity()}
      <Timeline items={activities} />
    {/snippet}
    {#snippet list()}
      <div class="svadmin-template-gallery__stack">
        {#each records as record (record.id)}
          <article class="svadmin-template-gallery__row">
            <div>
              <strong>{record.name}</strong>
              <p>{record.owner} · {record.amount}</p>
            </div>
            <Badge variant={record.status === 'Approved' ? 'default' : 'secondary'}>{record.status}</Badge>
          </article>
        {/each}
      </div>
    {/snippet}
    {#snippet cards()}
      {#if visibleCards.length === 0}
        <p class="svadmin-template-gallery__empty" role="status">No matching cards. Adjust the search or category.</p>
      {:else}
        <Grid columns={3} gap="md">
          {#each visibleCards as card (card.id)}
            <article class="svadmin-template-gallery__card">
              <Badge variant="secondary">{card.badge}</Badge>
              <h3>{card.title}</h3>
              <p>{card.description}</p>
            </article>
          {/each}
        </Grid>
      {/if}
    {/snippet}
    {#snippet filters()}
      <div class="svadmin-template-gallery__filters">
        <Input placeholder="Search records" aria-label="Search records" bind:value={searchQuery} />
        <Input placeholder="Owner" aria-label="Filter owner" bind:value={ownerQuery} />
      </div>
    {/snippet}
    {#snippet table()}
      <p class="svadmin-template-gallery__empty" role="status">{filteredRecords.length === 0 ? 'No matching records. Adjust the search or create one.' : `${filteredRecords.length} matching records`}</p>
      <div class="svadmin-template-gallery__table" role="table" aria-label="Records">
        <div role="row" class="is-head">
          <span role="columnheader">Record</span><span role="columnheader">Owner</span><span role="columnheader">Amount</span><span role="columnheader">Status</span>
        </div>
        {#each pagedRecords as record (record.id)}
          <div role="row">
            <span role="cell">{record.name}</span><span role="cell">{record.owner}</span><span role="cell">{record.amount}</span><span role="cell">{record.status}</span>
          </div>
        {/each}
      </div>
    {/snippet}
    {#snippet searchTable()}
      <div class="svadmin-template-gallery__stack">
        <div class="svadmin-template-gallery__dimensions">
          <span>Table mode</span>
          <SegmentedControl options={tableModeOptions} bind:value={tableMode} ariaLabel="Table mode" />
        </div>
        {#if tableMode === 'flat'}
          {@render table()}
        {:else if tableMode === 'grouped'}
          <p class="svadmin-template-gallery__empty" role="status">{filteredRecords.length === 0 ? 'No matching records. Adjust the search or create one.' : `${filteredRecords.length} matching records`}</p>
          <GroupedTable columns={groupedTableColumns} rows={pagedRecords} rowKey={(row) => row.id} caption="Records" />
        {:else if tableMode === 'tree'}
          <p class="svadmin-template-gallery__empty" role="status">{filteredRecords.length === 0 ? 'No matching records. Adjust the search or create one.' : `${filteredRecords.length} matching records`}</p>
          <TreeTable
            data={treeRecords}
            columns={treeTableColumns}
            primaryKey="id"
            childrenKey="children"
            ariaLabel="Record hierarchy"
          />
        {:else}
          <p class="svadmin-template-gallery__empty" role="status">{filteredRecords.length === 0 ? 'No matching records. Adjust the search or create one.' : `${filteredRecords.length} matching records`}</p>
          <VirtualTable
            items={virtualRecords}
            columns={virtualTableColumns}
            rowKey="id"
            scopeKey={tableMode}
            ariaLabel="Virtual records"
            height={240}
          />
        {/if}
      </div>
    {/snippet}
    {#snippet charts()}
      <div class="svadmin-template-gallery__chart" aria-label="Sample trend chart">
        {#each [42, 68, 54, 82, 63, 91, 74] as height, index (index)}
          <span style:height={`${height}%`}></span>
        {/each}
      </div>
    {/snippet}
    {#snippet form()}
      <div class="svadmin-template-gallery__form">
        <label>Name<Input aria-label="Workspace name" placeholder="Workspace name" bind:value={formName} /></label>
        <label>Owner<Input aria-label="Workspace owner" placeholder="Owner" bind:value={formOwner} /></label>
        <label>Description<Textarea aria-label="Workspace description" rows={4} placeholder="What should this workspace contain?" bind:value={formDescription} /></label>
        <div class="pt-1">
          <Checkbox bind:checked={simulateFailure}>Simulate publish failure</Checkbox>
        </div>
      </div>
    {/snippet}
    {#snippet summary()}
      <div class="svadmin-template-gallery__stack">
        <h3>Summary</h3>
        <p>Review the changes before publishing. Notifications are sent after approval.</p>
        <Timeline items={timeline} />
      </div>
    {/snippet}
    {#snippet detailsBlock()}
      <dl class="svadmin-template-gallery__details">
        {#each details as [label, value] (label)}
          <div><dt>{label}</dt><dd>{value}</dd></div>
        {/each}
      </dl>
    {/snippet}
    {#snippet profile()}
      <div class="svadmin-template-gallery__profile">
        <Avatar fallback="AC" size="large" aria-hidden="true" />
        <div><h3>Avery Chen</h3><p>Operations lead · Northwind</p></div>
      </div>
    {/snippet}
    {#snippet footer()}
      {#if submission.message}
        <p class="svadmin-template-gallery__status" role="status" data-submission={submission.status}>{submission.message}</p>
      {/if}
      <Button variant="outline" size="sm" onclick={saveDraft}>Save draft</Button>
      <Button size="sm" onclick={publish}>Publish</Button>
      {#if submission.status === 'failed'}
        <Button variant="outline" size="sm" onclick={publish}>Retry publish</Button>
      {/if}
    {/snippet}
    {#snippet resultActions()}
      <Button size="sm" onclick={() => (active = 'workplace')}>Back to workspace</Button>
    {/snippet}
    {#snippet stepContent(index: number)}
      <div class="svadmin-template-gallery__form">
        {#if stepError}
          <p class="svadmin-template-gallery__status" role="status" data-submission="failed">{stepError}</p>
        {/if}
        {#if index === 0}
          <label>Name<Input aria-label="Step workspace name" placeholder="Workspace name" bind:value={stepName} /></label>
          <label>Owner<Input aria-label="Step workspace owner" placeholder="Owner" bind:value={stepOwner} /></label>
        {:else if index === 1}
          <label>Team<Input aria-label="Step team" placeholder="Team or group" bind:value={stepTeam} /></label>
          <label>Visibility<Input aria-label="Step visibility" placeholder="Private or company" bind:value={stepVisibility} /></label>
        {:else}
          <p>Review the information and publish the workspace.</p>
          <dl class="svadmin-template-gallery__details">
            <div><dt>Name</dt><dd>{stepName.trim() || 'Missing name'}</dd></div>
            <div><dt>Owner</dt><dd>{stepOwner.trim() || 'Unassigned'}</dd></div>
            <div><dt>Team</dt><dd>{stepTeam.trim() || 'No team'}</dd></div>
            <div><dt>Visibility</dt><dd>{stepVisibility.trim() || 'Unspecified'}</dd></div>
          </dl>
        {/if}
      </div>
    {/snippet}

    {#snippet dimensions()}
      <div class="svadmin-template-gallery__dimensions">
        <span>Dimension</span>
        <SegmentedControl options={dimensionOptions} bind:value={dimension} ariaLabel="Analysis dimension" />
      </div>
    {/snippet}
    {#snippet userBasicSettings()}
      <div class="svadmin-template-gallery__stack">
        <ProfilePage headingLevel="h2" />
        <NotificationsSettings headingLevel="h2" />
        <AppearanceSettings headingLevel="h2" />
      </div>
    {/snippet}
    {#snippet userSecuritySettings()}
      <div class="svadmin-template-gallery__stack">
        <SecuritySettings headingLevel="h2" />
      </div>
    {/snippet}
    {#snippet userVerificationSettings()}
      <div class="svadmin-template-gallery__stack">
        <h3>Identity verification</h3>
        <p>Review the identity checks required before sensitive workspace actions.</p>
        <TwoFactorStepper current={1} steps={['Identity', 'Verify', 'Review']} />
      </div>
    {/snippet}
    {#snippet userNews()}
      <div class="svadmin-template-gallery__stack">
        <h3>Latest news</h3>
        <article class="svadmin-template-gallery__row"><div><strong>New approval policy</strong><p>High-value requests now require two reviewers.</p></div><Badge variant="secondary">Policy</Badge></article>
        <article class="svadmin-template-gallery__row"><div><strong>Quarterly planning</strong><p>Submit team objectives before Friday.</p></div><Badge variant="outline">Planning</Badge></article>
      </div>
    {/snippet}
    {#snippet teamMembers()}
      <div class="svadmin-template-gallery__stack">
        <h3>My team</h3>
        {#each ['Mina Park', 'Noah Silva', 'Avery Chen'] as name (name)}
          <article class="svadmin-template-gallery__row"><div><strong>{name}</strong><p>Operations</p></div><Badge variant="secondary">Member</Badge></article>
        {/each}
      </div>
    {/snippet}
    {#snippet contentPercentage()}
      <div class="svadmin-template-gallery__stack">
        <h3>Content mix</h3>
        {@render charts()}
      </div>
    {/snippet}
    {#snippet monitorChat()}
      <div class="svadmin-template-gallery__stack">
        <h3>Team chat</h3>
        <article class="svadmin-template-gallery__row"><div><strong>Mina Park</strong><p>Transcode queue recovered after the restart.</p></div><span class="svadmin-template-gallery__muted">09:42</span></article>
        <article class="svadmin-template-gallery__row"><div><strong>Noah Silva</strong><p>Latency is back under the alert threshold.</p></div><span class="svadmin-template-gallery__muted">09:47</span></article>
      </div>
    {/snippet}
    {#snippet comparison()}
      <div class="svadmin-template-gallery__stack">
        <h3>Parameter comparison</h3>
        {#each comparisonRows as [label, current, previous] (label)}
          <article class="svadmin-template-gallery__row"><div><strong>{label}</strong><p>Current: {current} · Previous: {previous}</p></div></article>
        {/each}
      </div>
    {/snippet}
    {#snippet retryActions()}
      <Button size="sm" onclick={() => (active = 'advanced-form')}>Back to form</Button>
      <Button variant="outline" size="sm" onclick={() => (active = 'workplace')}>Back to workspace</Button>
    {/snippet}

    {#snippet shortcuts()}
      <div class="svadmin-template-gallery__stack">
        <h3>Shortcuts</h3>
        <div class="svadmin-template-gallery__shortcuts">
          <Button variant="outline" size="sm">New approval</Button>
          <Button variant="outline" size="sm">Open workspace</Button>
          <Button variant="outline" size="sm">Invite member</Button>
          <Button variant="outline" size="sm">Review incidents</Button>
        </div>
      </div>
    {/snippet}
    {#snippet announcements()}
      <div class="svadmin-template-gallery__stack">
        <h3>Announcements</h3>
        <article class="svadmin-template-gallery__row">
          <div><strong>Quarterly planning starts Monday</strong><p>Submit team objectives before Friday.</p></div>
          <Badge variant="secondary">Pinned</Badge>
        </article>
        <article class="svadmin-template-gallery__row">
          <div><strong>New approval policy</strong><p>High-value requests now require two reviewers.</p></div>
          <Badge variant="outline">Policy</Badge>
        </article>
      </div>
    {/snippet}
    {#snippet docs()}
      <div class="svadmin-template-gallery__stack">
        <h3>Docs</h3>
        <a class="svadmin-template-gallery__link" href="#/templates/workplace">Workspace guide</a>
        <a class="svadmin-template-gallery__link" href="#/templates/advanced-detail">Approval handbook</a>
        <a class="svadmin-template-gallery__link" href="#/templates/monitor">Incident response</a>
      </div>
    {/snippet}
    {#snippet monitorQuick()}
      <div class="svadmin-template-gallery__stack">
        <h3>Quick operations</h3>
        <div class="svadmin-template-gallery__shortcuts">
          <Button size="sm">Restart worker</Button>
          <Button variant="outline" size="sm">Rotate token</Button>
          <Button variant="outline" size="sm">Open runbook</Button>
        </div>
      </div>
    {/snippet}
    {#snippet monitorStatus()}
      <div class="svadmin-template-gallery__stack">
        <h3>Studio status</h3>
        <article class="svadmin-template-gallery__row"><div><strong>Ingestion pipeline</strong><p>No backlog detected.</p></div><Badge>Healthy</Badge></article>
        <article class="svadmin-template-gallery__row"><div><strong>Transcode queue</strong><p>2 jobs waiting.</p></div><Badge variant="secondary">Degraded</Badge></article>
      </div>
    {/snippet}
    {#snippet monitorInfo()}
      <div class="svadmin-template-gallery__stack">
        <h3>Studio information</h3>
        <dl class="svadmin-template-gallery__details">
          {#each studioDetails as [label, value] (label)}
            <div><dt>{label}</dt><dd>{value}</dd></div>
          {/each}
        </dl>
      </div>
    {/snippet}
    {#snippet bulkActions()}
      <Button size="sm">Add record</Button>
      <Button variant="outline" size="sm">Upload</Button>
      <Button variant="outline" size="sm">Export</Button>
    {/snippet}
    {#snippet pagination()}
      <ListPagination
        page={currentRecordPage}
        totalPages={recordTotalPages}
        total={filteredRecords.length}
        rangeStart={recordRangeStart}
        rangeEnd={recordRangeEnd}
        label="Records"
        onPageChange={(page) => { recordPage = page; }}
      />
    {/snippet}
    {#snippet cardTabs()}
      <SegmentedControl options={cardScopeOptions} bind:value={cardScope} ariaLabel="Card category" />
    {/snippet}
    {#snippet addCard()}
      <Button variant="outline" size="sm" onclick={appendCard}>+ Add card</Button>
    {/snippet}
    {#snippet detailSteps()}
      <Steps current={1} items={approvalSteps} />
    {/snippet}
    {#snippet history()}
      <div class="svadmin-template-gallery__stack">
        <h3>Adjustment history</h3>
        {#each records as record (record.id)}
          <article class="svadmin-template-gallery__row">
            <div><strong>{record.name}</strong><p>{record.owner} · {record.amount}</p></div>
            <Badge variant={record.status === 'Approved' ? 'default' : 'secondary'}>{record.status}</Badge>
          </article>
        {/each}
      </div>
    {/snippet}

    {#if active === 'workplace'}
      <WorkplaceTemplate title="Workplace" description="Daily priorities, approvals and activity in one place" actions={actions} metrics={metrics} primary={list} secondary={activity} {contentPercentage} {shortcuts} {announcements} {docs} footer={footer} />
    {:else if active === 'monitor'}
      <MonitorTemplate title="Operations monitor" description="Live service health and active incidents" actions={actions} metrics={metrics} alerts={activity} activity={list} chart={charts} chat={monitorChat} quickOperations={monitorQuick} status={monitorStatus} information={monitorInfo} />
    {:else if active === 'analysis'}
      <AnalysisTemplate title="Revenue analysis" description="Filter, compare and export performance" actions={actions} filters={filters} metrics={metrics} charts={charts} records={table} />
    {:else if active === 'analysis-multi'}
      <MultiDimensionAnalysisTemplate title="Multi-dimension analysis" description="Compare regions, products and channels with the same metric definitions" actions={actions} dimensions={dimensions} metrics={metrics} chart={charts} breakdown={list} insights={activity} footer={footer} />
    {:else if active === 'search-table'}
      <SearchTableTemplate title="Search records" description="Composable filters with result summary" actions={actions} filters={filters} bulkActions={bulkActions} metrics={metrics} table={searchTable} pagination={pagination} footer={footer} />
    {:else if active === 'card-list'}
      <CardListTemplate title="Resource library" description="Browse reusable workspace assets" actions={actions} tabs={cardTabs} filters={filters} addCard={addCard} items={cards} footer={footer} />
    {:else if active === 'group-form'}
      <GroupFormTemplate title="Create workspace" description="Group related fields into a clear form" actions={actions} form={form} summary={summary} footer={footer} />
    {:else if active === 'step-form'}
      <StepFormTemplate title="Create workspace" description="Collect information in reviewable steps" {steps} stepContent={stepContent} onfinish={finishStep} oncancel={() => (active = 'workplace')} submitText="Publish" />
    {:else if active === 'advanced-form'}
      <AdvancedFormTemplate title="Advanced request" description="Form, summary and activity side by side" actions={actions} form={form} summary={summary} footer={footer} />
    {:else if active === 'schema-form'}
      <div class="svadmin-template-gallery__panel">
        <PageHeader title="Order request" description="Derived totals and conditional fields come from one schema" />
        <JsonSchemaForm schema={orderSchema} submitText="Review request" onsubmit={() => {}} />
      </div>
    {:else if active === 'basic-detail'}
      <BasicDetailTemplate title="Request detail" description="Read-only record summary" actions={actions} steps={detailSteps} details={detailsBlock} summary={summary} comparison={comparison} history={history} footer={footer} />
    {:else if active === 'advanced-detail'}
      <AdvancedDetailTemplate title="Case detail" description="Details, approvals and related records" actions={actions} details={detailsBlock} activity={activity} related={list} metrics={metrics} footer={footer} />
    {:else if active === 'profile'}
      <ProfileTemplate title="Public profile" description="Identity, activity and shared work" actions={actions} profile={profile} activity={activity} projects={cards} />
    {:else if active === 'user-info'}
      <UserInfoTemplate title="User info" description="Projects, latest news and team context" actions={actions} header={profile} projects={cards} news={userNews} team={teamMembers} footer={footer} />
    {:else if active === 'user-settings'}
      <UserSettingsTemplate title="User settings" description="Manage profile, security and identity verification" basic={userBasicSettings} security={userSecuritySettings} verification={userVerificationSettings} />
    {:else if active === 'result'}
      <ResultTemplate status="success" title="Workspace published" subtitle={resultSubtitle} actions={resultActions} details={detailsBlock} />
    {:else if active === 'result-error'}
      <ResultTemplate status="failure" title="Publish failed" subtitle="Resolve the validation errors and try again." actions={retryActions} details={detailsBlock} />
    {:else if active === 'exception'}
      <ExceptionTemplate status={403} actions={resultActions} />
    {:else if active === 'exception-404'}
      <ExceptionTemplate status={404} actions={resultActions} />
    {:else if active === 'exception-500'}
      <ExceptionTemplate status={500} actions={resultActions} />
    {/if}
  </main>
</div>

<style>
  .svadmin-template-gallery__panel { max-width: 40rem; display: grid; gap: var(--svadmin-space-3); border: 1px solid var(--border); border-radius: var(--radius); background: var(--card); padding: var(--svadmin-space-4); }
  .svadmin-template-gallery { display: grid; grid-template-columns: minmax(12rem, 16rem) minmax(0, 1fr); gap: var(--svadmin-space-5); padding: var(--svadmin-space-4); }
  .svadmin-template-gallery.is-standalone { grid-template-columns: minmax(0, 1fr); }
  .svadmin-template-gallery__standalone-nav { display: grid; gap: var(--svadmin-space-2); margin-block-end: var(--svadmin-space-3); }
  .svadmin-template-gallery__switcher { display: flex; gap: var(--svadmin-space-1); overflow-x: auto; padding-block-end: var(--svadmin-space-1); }
  .svadmin-template-gallery__switch { flex-shrink: 0; border: 1px solid var(--border); border-radius: 999px; padding: 0.25rem 0.625rem; background: var(--card); color: var(--muted-foreground); font: inherit; font-size: var(--svadmin-text-caption); cursor: pointer; }
  .svadmin-template-gallery__switch[aria-pressed='true'] { border-color: var(--primary); background: var(--primary); color: var(--primary-foreground); }
  .svadmin-template-gallery__back { display: inline-flex; color: var(--primary); font-size: var(--svadmin-text-label); text-decoration: none; }
  .svadmin-template-gallery__back:hover { text-decoration: underline; }
  .svadmin-template-gallery__dimensions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--svadmin-space-2); color: var(--muted-foreground); font-size: var(--svadmin-text-label); }
  .svadmin-template-gallery__shortcuts { display: flex; flex-wrap: wrap; gap: var(--svadmin-space-2); }
  .svadmin-template-gallery__link { color: var(--primary); font-size: var(--svadmin-text-label); text-decoration: none; }
  .svadmin-template-gallery__link:hover { text-decoration: underline; }
  .svadmin-template-gallery__muted { color: var(--muted-foreground); font-size: var(--svadmin-text-caption); }
  .svadmin-template-gallery__nav { position: sticky; inset-block-start: var(--svadmin-space-4); align-self: start; padding: var(--svadmin-space-3); border: 1px solid var(--border); border-radius: var(--radius-lg); background: var(--card); }
  .svadmin-template-gallery__eyebrow { margin: 0 0 var(--svadmin-space-3); color: var(--muted-foreground); font-size: var(--svadmin-text-caption); text-transform: uppercase; letter-spacing: 0.06em; }
  .svadmin-template-gallery__main { min-width: 0; }
  .svadmin-template-gallery__stack,
  .svadmin-template-gallery__form { display: grid; gap: var(--svadmin-space-3); }
  .svadmin-template-gallery__row { display: flex; align-items: center; justify-content: space-between; gap: var(--svadmin-space-3); padding: var(--svadmin-space-3); border: 1px solid var(--border); border-radius: var(--radius-md); background: var(--card); }
  .svadmin-template-gallery__row p { margin: var(--svadmin-space-1) 0 0; color: var(--muted-foreground); font-size: var(--svadmin-text-label); }
  .svadmin-template-gallery__card { display: grid; gap: var(--svadmin-space-2); padding: var(--svadmin-space-4); border: 1px solid var(--border); border-radius: var(--radius-md); background: var(--card); }
  .svadmin-template-gallery__card h3 { margin: 0; font-size: var(--svadmin-text-body); }
  .svadmin-template-gallery__card p { margin: 0; color: var(--muted-foreground); font-size: var(--svadmin-text-label); line-height: var(--svadmin-leading-body); }
  .svadmin-template-gallery__filters { display: grid; grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr)); gap: var(--svadmin-space-2); }
  .svadmin-template-gallery__empty { margin: 0; color: var(--muted-foreground); font-size: var(--svadmin-text-label); }
  .svadmin-template-gallery__status { flex: 1 0 100%; margin: 0; color: var(--muted-foreground); font-size: var(--svadmin-text-label); }
  .svadmin-template-gallery__status[data-submission='failed'] { color: var(--destructive); }
  .svadmin-template-gallery__status[data-submission='published'],
  .svadmin-template-gallery__status[data-submission='draft-saved'] { color: var(--foreground); }
  .svadmin-template-gallery__table { overflow: auto; border: 1px solid var(--border); border-radius: var(--radius-md); background: var(--card); }
  .svadmin-template-gallery__table [role='row'] { display: grid; grid-template-columns: minmax(12rem, 2fr) repeat(3, minmax(7rem, 1fr)); gap: var(--svadmin-space-3); padding: var(--svadmin-space-2) var(--svadmin-space-3); border-block-end: 1px solid var(--border); font-size: var(--svadmin-text-label); }
  .svadmin-template-gallery__table [role='row']:last-child { border-block-end: 0; }
  .svadmin-template-gallery__table .is-head { background: var(--muted); color: var(--muted-foreground); font-weight: 600; }
  .svadmin-template-gallery__chart { display: flex; align-items: end; gap: var(--svadmin-space-2); height: 14rem; padding: var(--svadmin-space-4); border: 1px solid var(--border); border-radius: var(--radius-md); background: var(--card); }
  .svadmin-template-gallery__chart span { flex: 1; border-radius: var(--radius-sm) var(--radius-sm) 0 0; background: var(--primary); opacity: 0.8; }
  .svadmin-template-gallery__form label { display: grid; gap: var(--svadmin-space-1); color: var(--muted-foreground); font-size: var(--svadmin-text-label); }
  .svadmin-template-gallery__details { display: grid; gap: var(--svadmin-space-2); margin: 0; }
  .svadmin-template-gallery__details div { display: grid; grid-template-columns: minmax(7rem, 1fr) minmax(0, 2fr); gap: var(--svadmin-space-3); padding-block: var(--svadmin-space-2); border-block-end: 1px solid var(--border); }
  .svadmin-template-gallery__details dt { color: var(--muted-foreground); font-size: var(--svadmin-text-label); }
  .svadmin-template-gallery__details dd { margin: 0; color: var(--foreground); font-size: var(--svadmin-text-body); }
  .svadmin-template-gallery__profile { display: flex; align-items: center; gap: var(--svadmin-space-3); }
  .svadmin-template-gallery__profile h3 { margin: 0; }
  .svadmin-template-gallery__profile p { margin: var(--svadmin-space-1) 0 0; color: var(--muted-foreground); font-size: var(--svadmin-text-label); }
  @media (max-width: 60rem) { .svadmin-template-gallery { grid-template-columns: minmax(0, 1fr); } .svadmin-template-gallery__nav { position: static; } }
</style>
