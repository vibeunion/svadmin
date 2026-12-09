<script lang="ts">
  import {
    Breadcrumbs,
    Button,
    CheckboxGroup,
    Collapse,
    DatePicker,
    Divider,
    EditableTabs,
    EmptyState,
    Flex,
    Menu,
    NumberInput,
    Popconfirm,
    Progress,
    RadioGroup,
    Rate,
    RichSelect,
    Skeleton,
    Slider,
    Space,
    Spin,
    Statistic,
    Steps,
    TagsInput,
    Timeline,
  } from '@svadmin/ui/primitives';
  import { CheckCardGroup, KpiCard, ProCard } from '@svadmin/ui/pro';
  import type { WorkbenchComponentId } from './live-sandbox-presets';

  interface Props {
    activeComponent: WorkbenchComponentId;
    isZh: boolean;
    disabled: boolean;
    loading: boolean;
    bordered: boolean;
    controlsMode: 'embed' | 'button';
  }

  let { activeComponent, isZh, disabled, loading, bordered, controlsMode }: Props = $props();

  let amount = $state<number | null>(1280);
  let selectVal = $state<string>('us-west-2');
  let sliderVal = $state<number>(64);
  let rateVal = $state<number>(4);
  let dateVal = $state<string | null>('2026-09-20');
  let tagsVal = $state<string[]>(['svelte-5', 'tokens']);
  let radioVal = $state<string>('prod');
  let checkboxVal = $state<string[]>(['audit', 'sso']);
  let activeStep = $state<number>(1);
  let activeMenu = $state<string>('overview');
  let tabs = $state([
    { value: 'overview', label: 'Overview', closable: false },
    { value: 'audit', label: 'Audit Trail', closable: true },
  ]);
  let activeTab = $state('overview');
  let progressPct = $state(72);
  let checkCardVal = $state<string>('enterprise');
  let popconfirmStatus = $state('');
</script>

{#if activeComponent === 'numberInput'}
  <div class="sv-live-stage">
    <NumberInput bind:value={amount} controls {controlsMode} {disabled} step={50} prefix="$" suffix="USD" />
    <span class="sv-live-hint">value={amount ?? 0}</span>
  </div>
{:else if activeComponent === 'richSelect'}
  <div class="sv-live-stage sv-live-stage-block">
    <RichSelect bind:value={selectVal} {disabled} options={[
      { label: 'us-west-2 (Oregon)', value: 'us-west-2' },
      { label: 'ap-east-1 (Hong Kong)', value: 'ap-east-1' },
      { label: 'eu-central-1 (Frankfurt)', value: 'eu-central-1' },
    ]} />
    <span class="sv-live-hint">selected={selectVal}</span>
  </div>
{:else if activeComponent === 'slider'}
  <div class="sv-live-stage sv-live-stage-block">
    <Slider bind:value={sliderVal} min={0} max={100} showTicks showInput {disabled} />
    <span class="sv-live-hint">value={sliderVal}%</span>
  </div>
{:else if activeComponent === 'rate'}
  <div class="sv-live-stage">
    <Rate bind:value={rateVal} allowHalf count={5} {disabled} />
    <span class="sv-live-hint">score={rateVal} / 5</span>
  </div>
{:else if activeComponent === 'datePicker'}
  <div class="sv-live-stage sv-live-stage-block">
    <DatePicker bind:value={dateVal} panel {disabled} />
    <span class="sv-live-hint">date={dateVal ?? 'null'}</span>
  </div>
{:else if activeComponent === 'tagsInput'}
  <div class="sv-live-stage sv-live-stage-block">
    <TagsInput bind:value={tagsVal} allowClear {disabled} placeholder={isZh ? '输入标签回车' : 'Add tag and press Enter'} />
    <span class="sv-live-hint">tags={JSON.stringify(tagsVal)}</span>
  </div>
{:else if activeComponent === 'radioGroup'}
  <div class="sv-live-stage">
    <RadioGroup bind:value={radioVal} {disabled} options={[
      { label: isZh ? '生产环境' : 'Production', value: 'prod' },
      { label: isZh ? '预发布' : 'Staging', value: 'staging' },
      { label: isZh ? '开发' : 'Development', value: 'dev' },
    ]} />
  </div>
{:else if activeComponent === 'checkboxGroup'}
  <div class="sv-live-stage">
    <CheckboxGroup bind:value={checkboxVal} {disabled} options={[
      { label: 'Audit Logs', value: 'audit' },
      { label: 'SSO Guard', value: 'sso' },
      { label: 'RBAC Matrix', value: 'rbac' },
    ]} />
  </div>
{:else if activeComponent === 'timeline'}
  <div class="sv-live-stage sv-live-stage-block">
    <Timeline items={[
      { id: '1', title: isZh ? '发布流水线校验通过' : 'Release checks passed', time: '09:30', tone: 'success' },
      { id: '2', title: isZh ? '多区域灰度切换 50%' : 'Canary traffic shifted 50%', time: '09:42', tone: 'info' },
      { id: '3', title: isZh ? '等待最终签核' : 'Awaiting final signoff', time: '09:50', tone: 'warning' },
    ]} />
  </div>
{:else if activeComponent === 'statistic'}
  <div class="sv-live-row">
    <Statistic title={isZh ? '月度营收' : 'Monthly Revenue'} value={128450} prefix="$" trend="up" trendLabel="+14.2%" {loading} />
    <Statistic title={isZh ? '平均延迟' : 'P50 Latency'} value={18.4} suffix="ms" trend="down" trendLabel="-2.1ms" {loading} />
  </div>
{:else if activeComponent === 'emptyState'}
  <div class="sv-live-stage sv-live-stage-block">
    <EmptyState title={isZh ? '暂无匹配记录' : 'No matching records'} description={isZh ? '请调整筛选条件或重置搜索关键词。' : 'Try adjusting active filters or clearing your search.'} />
  </div>
{:else if activeComponent === 'breadcrumbs'}
  <div class="sv-live-stage">
    <Breadcrumbs items={[
      { label: isZh ? '控制台' : 'Console', href: '#/' },
      { label: isZh ? '集群管理' : 'Clusters', href: '#/clusters' },
      { label: 'us-west-2' },
    ]} />
  </div>
{:else if activeComponent === 'steps'}
  <div class="sv-live-stage sv-live-stage-block">
    <Steps bind:current={activeStep} items={[
      { title: isZh ? '参数配置' : 'Configure', description: isZh ? '校验环境变量' : 'Check env' },
      { title: isZh ? '安全审查' : 'Verify', description: isZh ? '检查 RBAC 策略' : 'Audit RBAC' },
      { title: isZh ? '正式上线' : 'Deploy', description: isZh ? '全量生效' : 'Rollout' },
    ]} />
    <div class="sv-live-row">
      <Button size="sm" variant="outline" onclick={() => { activeStep = Math.max(0, activeStep - 1); }}>{isZh ? '上一步' : 'Prev'}</Button>
      <Button size="sm" onclick={() => { activeStep = Math.min(2, activeStep + 1); }}>{isZh ? '下一步' : 'Next'}</Button>
    </div>
  </div>
{:else if activeComponent === 'menu'}
  <div class="sv-live-stage sv-live-stage-block">
    <Menu selected={activeMenu} onSelect={(id) => { activeMenu = id; }} items={[
      { id: 'overview', label: isZh ? '工作台概览' : 'Overview' },
      { id: 'nodes', label: isZh ? '节点集群' : 'Node Pools', badge: 4 },
      { id: 'audit', label: isZh ? '审计日志' : 'Audit Trail' },
    ]} />
  </div>
{:else if activeComponent === 'editableTabs'}
  <div class="sv-live-stage sv-live-stage-block">
    <EditableTabs bind:items={tabs} bind:value={activeTab} addable onAdd={() => {
      const id = `tab-${tabs.length + 1}`;
      tabs = [...tabs, { value: id, label: `Tab ${tabs.length + 1}`, closable: true }];
      activeTab = id;
    }} />
  </div>
{:else if activeComponent === 'progress'}
  <div class="sv-live-stage sv-live-stage-block">
    <Progress percent={progressPct} showInfo />
    <div class="sv-live-color-row">
      <Button size="sm" variant="outline" onclick={() => { progressPct = Math.max(0, progressPct - 10); }}>-10%</Button>
      <Button size="sm" onclick={() => { progressPct = Math.min(100, progressPct + 10); }}>+10%</Button>
    </div>
  </div>
{:else if activeComponent === 'spin'}
  <div class="sv-live-stage sv-live-stage-block">
    <Spin loading={true} tip={isZh ? '正在同步运行时状态…' : 'Syncing runtime state...'}>
      <div class="sv-live-preview-box">{isZh ? '受保护内容区' : 'Protected Workspace Surface'}</div>
    </Spin>
  </div>
{:else if activeComponent === 'skeleton'}
  <div class="sv-live-stage sv-live-stage-block">
    <Skeleton.Root loading avatar paragraph={{ rows: 3 }} />
  </div>
{:else if activeComponent === 'popconfirm'}
  <div class="sv-live-stage">
    <Popconfirm title={isZh ? '确认发布当前版本到生产环境？' : 'Confirm production rollout?'} onConfirm={() => { popconfirmStatus = isZh ? '已确认发布' : 'Confirmed rollout'; }}>
      <Button variant="outline">{isZh ? '触发发布确认' : 'Trigger Rollout'}</Button>
    </Popconfirm>
    {#if popconfirmStatus}<span class="sv-live-hint">{popconfirmStatus}</span>{/if}
  </div>
{:else if activeComponent === 'flex'}
  <div class="sv-live-stage sv-live-stage-block">
    <Flex gap="middle" align="center" wrap>
      <Space size="sm">
        <Button size="sm">{isZh ? '主操作' : 'Primary'}</Button>
        <Button size="sm" variant="outline">{isZh ? '次操作' : 'Secondary'}</Button>
      </Space>
      <Divider direction="vertical" />
      <span class="sv-live-hint">Flex + Space + Divider</span>
    </Flex>
  </div>
{:else if activeComponent === 'collapse'}
  <div class="sv-live-stage sv-live-stage-block">
    {#snippet diagBody()}
      <p>{isZh ? '所有核心节点健康，延迟 P99 = 32ms。' : 'All core nodes healthy, P99 latency = 32ms.'}</p>
    {/snippet}
    {#snippet secBody()}
      <p>{isZh ? '已开启 RBAC 与多租户行级数据隔离。' : 'RBAC and multi-tenant row isolation active.'}</p>
    {/snippet}
    <Collapse items={[
      { id: 'diag', title: isZh ? '运行时诊断摘要' : 'Runtime Diagnostics', content: diagBody },
      { id: 'sec', title: isZh ? '安全基线配置' : 'Security Baseline', content: secBody },
    ]} />
  </div>
{:else if activeComponent === 'proCard'}
  <div class="sv-live-stage sv-live-stage-block">
    <ProCard title={isZh ? '集群服务网格' : 'Cluster Service Mesh'} {bordered} collapsible {loading}>
      <p>{isZh ? '支持折叠、分割、加载态与标签页的企业级容器卡片。' : 'Enterprise container card with collapsible sections, split panes, and loading skeletons.'}</p>
    </ProCard>
  </div>
{:else if activeComponent === 'kpiCard'}
  <div class="sv-live-row">
    <KpiCard title={isZh ? '服务可用性 SLA' : 'Service Availability'} value="99.98%" prevValue={99.91} trendPrefix="WoW" {loading} />
    <KpiCard title={isZh ? '日活工作空间' : 'Active Workspaces'} value={4280} prevValue={3920} trendPrefix="MoM" {loading} />
  </div>
{:else if activeComponent === 'checkCardGroup'}
  <div class="sv-live-stage sv-live-stage-block">
    <CheckCardGroup bind:value={checkCardVal} columns={2} {disabled} {loading} options={[
      { value: 'starter', title: 'Starter Cluster', description: '2 vCPU · 4 GB RAM · Single Region' },
      { value: 'enterprise', title: 'Enterprise Mesh', description: '16 vCPU · 64 GB RAM · Multi-AZ HA' },
    ]} />
  </div>
{/if}

<style>
  .sv-live-preview-box { padding: 1rem; border-radius: 6px; border: 1px dashed var(--border); text-align: center; font-size: 0.85rem; }
</style>
