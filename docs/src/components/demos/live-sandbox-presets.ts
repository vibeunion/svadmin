import type { ControlVariant, DataTableColumn } from '@svadmin/ui/primitives';

export type WorkbenchCategoryId =
  | 'all'
  | 'data-entry'
  | 'data-display'
  | 'navigation'
  | 'feedback'
  | 'layout'
  | 'pro';

export type WorkbenchComponentId =
  | 'button'
  | 'tag'
  | 'alert'
  | 'switch'
  | 'input'
  | 'badge'
  | 'table'
  | 'form'
  | 'card'
  | 'result'
  | 'config'
  | 'numberInput'
  | 'richSelect'
  | 'slider'
  | 'rate'
  | 'datePicker'
  | 'tagsInput'
  | 'radioGroup'
  | 'checkboxGroup'
  | 'timeline'
  | 'statistic'
  | 'emptyState'
  | 'breadcrumbs'
  | 'steps'
  | 'menu'
  | 'editableTabs'
  | 'progress'
  | 'spin'
  | 'skeleton'
  | 'popconfirm'
  | 'flex'
  | 'collapse'
  | 'proCard'
  | 'kpiCard'
  | 'checkCardGroup';

export interface WorkbenchCategoryMeta {
  readonly id: WorkbenchCategoryId;
  readonly label: string;
  readonly zhLabel: string;
}

export interface WorkbenchItemMeta {
  readonly id: WorkbenchComponentId;
  readonly category: Exclude<WorkbenchCategoryId, 'all'>;
  readonly label: string;
  readonly zhLabel: string;
  readonly pkg: string;
}

export const WORKBENCH_CATEGORIES: readonly WorkbenchCategoryMeta[] = [
  { id: 'all', label: 'All (35)', zhLabel: '全部 (35)' },
  { id: 'data-entry', label: 'Data Entry', zhLabel: '数据录入' },
  { id: 'data-display', label: 'Data Display', zhLabel: '数据展示' },
  { id: 'navigation', label: 'Navigation', zhLabel: '导航' },
  { id: 'feedback', label: 'Feedback', zhLabel: '反馈' },
  { id: 'layout', label: 'Layout', zhLabel: '布局' },
  { id: 'pro', label: 'ProComponents', zhLabel: 'Pro 组件' },
];

export const WORKBENCH_COMPONENTS: readonly WorkbenchItemMeta[] = [
  { id: 'button', category: 'data-entry', label: 'Button', zhLabel: 'Button 按钮', pkg: '@svadmin/ui/primitives' },
  { id: 'input', category: 'data-entry', label: 'Input', zhLabel: 'Input 输入框', pkg: '@svadmin/ui/primitives' },
  { id: 'numberInput', category: 'data-entry', label: 'NumberInput', zhLabel: 'NumberInput 数字输入', pkg: '@svadmin/ui/primitives' },
  { id: 'switch', category: 'data-entry', label: 'Switch', zhLabel: 'Switch 开关', pkg: '@svadmin/ui/primitives' },
  { id: 'richSelect', category: 'data-entry', label: 'RichSelect', zhLabel: 'RichSelect 选择器', pkg: '@svadmin/ui/primitives' },
  { id: 'slider', category: 'data-entry', label: 'Slider', zhLabel: 'Slider 滑动输入条', pkg: '@svadmin/ui/primitives' },
  { id: 'rate', category: 'data-entry', label: 'Rate', zhLabel: 'Rate 评分', pkg: '@svadmin/ui/primitives' },
  { id: 'datePicker', category: 'data-entry', label: 'DatePicker', zhLabel: 'DatePicker 日期选择', pkg: '@svadmin/ui/primitives' },
  { id: 'tagsInput', category: 'data-entry', label: 'TagsInput', zhLabel: 'TagsInput 标签输入', pkg: '@svadmin/ui/primitives' },
  { id: 'radioGroup', category: 'data-entry', label: 'RadioGroup', zhLabel: 'RadioGroup 单选组', pkg: '@svadmin/ui/primitives' },
  { id: 'checkboxGroup', category: 'data-entry', label: 'CheckboxGroup', zhLabel: 'CheckboxGroup 多选组', pkg: '@svadmin/ui/primitives' },
  { id: 'tag', category: 'data-display', label: 'Tag', zhLabel: 'Tag 标签', pkg: '@svadmin/ui/primitives' },
  { id: 'badge', category: 'data-display', label: 'Badge', zhLabel: 'Badge 徽标', pkg: '@svadmin/ui/primitives' },
  { id: 'table', category: 'data-display', label: 'DataTable', zhLabel: 'DataTable 表格', pkg: '@svadmin/ui/primitives' },
  { id: 'card', category: 'data-display', label: 'Card', zhLabel: 'Card 卡片', pkg: '@svadmin/ui/primitives' },
  { id: 'timeline', category: 'data-display', label: 'Timeline', zhLabel: 'Timeline 时间轴', pkg: '@svadmin/ui/primitives' },
  { id: 'statistic', category: 'data-display', label: 'Statistic', zhLabel: 'Statistic 统计数值', pkg: '@svadmin/ui/primitives' },
  { id: 'emptyState', category: 'data-display', label: 'EmptyState', zhLabel: 'EmptyState 空状态', pkg: '@svadmin/ui/primitives' },
  { id: 'breadcrumbs', category: 'navigation', label: 'Breadcrumbs', zhLabel: 'Breadcrumbs 面包屑', pkg: '@svadmin/ui/primitives' },
  { id: 'steps', category: 'navigation', label: 'Steps', zhLabel: 'Steps 步骤条', pkg: '@svadmin/ui/primitives' },
  { id: 'menu', category: 'navigation', label: 'Menu', zhLabel: 'Menu 导航菜单', pkg: '@svadmin/ui/primitives' },
  { id: 'editableTabs', category: 'navigation', label: 'EditableTabs', zhLabel: 'EditableTabs 标签页', pkg: '@svadmin/ui/primitives' },
  { id: 'alert', category: 'feedback', label: 'Alert', zhLabel: 'Alert 提示', pkg: '@svadmin/ui/primitives' },
  { id: 'result', category: 'feedback', label: 'Result', zhLabel: 'Result 结果页', pkg: '@svadmin/ui/primitives' },
  { id: 'progress', category: 'feedback', label: 'Progress', zhLabel: 'Progress 进度条', pkg: '@svadmin/ui/primitives' },
  { id: 'spin', category: 'feedback', label: 'Spin', zhLabel: 'Spin 加载中', pkg: '@svadmin/ui/primitives' },
  { id: 'skeleton', category: 'feedback', label: 'Skeleton', zhLabel: 'Skeleton 骨架屏', pkg: '@svadmin/ui/primitives' },
  { id: 'popconfirm', category: 'feedback', label: 'Popconfirm', zhLabel: 'Popconfirm 气泡确认', pkg: '@svadmin/ui/primitives' },
  { id: 'config', category: 'layout', label: 'ConfigProvider', zhLabel: 'ConfigProvider 组合', pkg: '@svadmin/ui/pro' },
  { id: 'flex', category: 'layout', label: 'Flex & Space', zhLabel: 'Flex / Space 布局', pkg: '@svadmin/ui/primitives' },
  { id: 'collapse', category: 'layout', label: 'Collapse', zhLabel: 'Collapse 折叠面板', pkg: '@svadmin/ui/primitives' },
  { id: 'form', category: 'pro', label: 'Form', zhLabel: 'Form 表单', pkg: '@svadmin/ui/primitives' },
  { id: 'proCard', category: 'pro', label: 'ProCard', zhLabel: 'ProCard 高级卡片', pkg: '@svadmin/ui/pro' },
  { id: 'kpiCard', category: 'pro', label: 'KpiCard', zhLabel: 'KpiCard 指标卡', pkg: '@svadmin/ui/pro' },
  { id: 'checkCardGroup', category: 'pro', label: 'CheckCardGroup', zhLabel: 'CheckCardGroup 选择卡', pkg: '@svadmin/ui/pro' },
];

export interface SampleOrderRow extends Record<string, unknown> {
  id: string;
  customer: string;
  region: string;
  amount: string;
  status: string;
}

export const SAMPLE_TABLE_COLUMNS: DataTableColumn<SampleOrderRow>[] = [
  { title: 'Order ID', dataIndex: 'id', key: 'id', width: 120 },
  { title: 'Customer', dataIndex: 'customer', key: 'customer', sorter: (a, b) => a.customer.localeCompare(b.customer) },
  { title: 'Region', dataIndex: 'region', key: 'region' },
  { title: 'Amount', dataIndex: 'amount', key: 'amount', align: 'right' },
  { title: 'Status', dataIndex: 'status', key: 'status', align: 'center' },
];

export const SAMPLE_TABLE_ROWS: SampleOrderRow[] = [
  { id: 'ORD-101', customer: 'Northstar Systems', region: 'us-west-2', amount: '$18,500', status: 'Active' },
  { id: 'ORD-102', customer: 'Pacific Analytics', region: 'ap-east-1', amount: '$4,200', status: 'Pending' },
  { id: 'ORD-103', customer: 'Nordic Cloud Ops', region: 'eu-north-1', amount: '$9,600', status: 'Active' },
];

export const WORKBENCH_VARIANT_OPTIONS: Array<{ label: string; value: ControlVariant }> = [
  { label: 'outlined', value: 'outlined' },
  { label: 'filled', value: 'filled' },
  { label: 'borderless', value: 'borderless' },
  { label: 'underlined', value: 'underlined' },
];

export const WORKBENCH_DIR_OPTIONS = [
  { label: 'LTR', value: 'ltr' as const },
  { label: 'RTL', value: 'rtl' as const },
];

export const BUTTON_VARIANT_OPTIONS = [
  { label: 'default', value: 'default' as const },
  { label: 'outline', value: 'outline' as const },
  { label: 'secondary', value: 'secondary' as const },
  { label: 'ghost', value: 'ghost' as const },
  { label: 'destructive', value: 'destructive' as const },
  { label: 'dashed', value: 'dashed' as const },
];

export const BUTTON_SHAPE_OPTIONS = [
  { label: 'square', value: 'square' as const },
  { label: 'round', value: 'round' as const },
  { label: 'circle', value: 'circle' as const },
];

export const TAG_COLOR_OPTIONS = [
  { label: 'blue', value: 'blue' },
  { label: 'green', value: 'green' },
  { label: 'orange', value: 'orange' },
  { label: 'red', value: 'red' },
  { label: 'purple', value: 'purple' },
];

export const ALERT_TYPE_OPTIONS = [
  { label: 'info', value: 'info' as const },
  { label: 'success', value: 'success' as const },
  { label: 'warning', value: 'warning' as const },
  { label: 'error', value: 'error' as const },
];

export const SWITCH_TYPE_OPTIONS = [
  { label: 'circle', value: 'circle' as const },
  { label: 'round', value: 'round' as const },
  { label: 'line', value: 'line' as const },
];

export const INPUT_STATUS_OPTIONS = [
  { label: 'normal', value: 'normal' as const },
  { label: 'success', value: 'success' as const },
  { label: 'warning', value: 'warning' as const },
  { label: 'error', value: 'error' as const },
];

export const FORM_LAYOUT_OPTIONS = [
  { label: 'vertical', value: 'vertical' as const },
  { label: 'horizontal', value: 'horizontal' as const },
  { label: 'inline', value: 'inline' as const },
];

export const BADGE_STATUS_OPTIONS = [
  { label: 'processing', value: 'processing' as const },
  { label: 'success', value: 'success' as const },
  { label: 'warning', value: 'warning' as const },
  { label: 'error', value: 'error' as const },
  { label: 'default', value: 'default' as const },
];

export const RESULT_STATUS_OPTIONS = [
  { label: 'success', value: 'success' as const },
  { label: 'info', value: 'info' as const },
  { label: 'warning', value: 'warning' as const },
  { label: 'error', value: 'error' as const },
  { label: '403', value: '403' as const },
  { label: '404', value: '404' as const },
  { label: '500', value: '500' as const },
];

export interface WorkbenchSnippetState {
  activeComponent: WorkbenchComponentId;
  componentSize: 'sm' | 'md' | 'lg';
  density: 'default' | 'compact';
  variant: ControlVariant;
  direction: 'ltr' | 'rtl';
  disabled: boolean;
  loading: boolean;
  bordered: boolean;
  buttonVariant: 'default' | 'outline' | 'secondary' | 'ghost' | 'destructive' | 'dashed';
  buttonShape: 'square' | 'round' | 'circle';
  tagColor: string;
  tagClosable: boolean;
  tagCheckable: boolean;
  alertType: 'info' | 'success' | 'warning' | 'error';
  alertClosable: boolean;
  switchChecked: boolean;
  switchType: 'circle' | 'round' | 'line';
  inputStatus: 'normal' | 'success' | 'warning' | 'error';
  inputAllowClear: boolean;
  badgeStatus: 'processing' | 'success' | 'error' | 'warning' | 'default';
  badgeCount: number;
  badgeDot: boolean;
  formLayout: 'vertical' | 'horizontal' | 'inline';
  cardHoverable: boolean;
  resultStatus: 'success' | 'error' | 'info' | 'warning' | '403' | '404' | '500';
  controlsMode: 'embed' | 'button';
  colorMode: 'single' | 'gradient';
  accentColor: string;
}

const EXTENDED_SNIPPETS: Partial<Record<WorkbenchComponentId, (s: WorkbenchSnippetState) => string>> = {
  numberInput: (s) => `<NumberInput controls controlsMode="${s.controlsMode}" disabled={${s.disabled}} step={50} prefix="$" />`,
  richSelect: (s) => `<RichSelect options={options} placeholder="Select region" disabled={${s.disabled}} />`,
  slider: (s) => `<Slider min={0} max={100} showTicks showInput disabled={${s.disabled}} />`,
  rate: (s) => `<Rate allowHalf count={5} disabled={${s.disabled}} />`,
  datePicker: (s) => `<DatePicker panel picker="date" disabled={${s.disabled}} />`,
  tagsInput: (s) => `<TagsInput placeholder="Add tag..." allowClear disabled={${s.disabled}} />`,
  radioGroup: (s) => `<RadioGroup options={options} disabled={${s.disabled}} />`,
  checkboxGroup: (s) => `<CheckboxGroup options={options} disabled={${s.disabled}} />`,
  timeline: () => `<Timeline items={[{ id: '1', title: 'Deployed', tone: 'success', time: '09:30' }]} />`,
  statistic: (s) => `<Statistic title="Monthly Revenue" value={128450} prefix="$" trend="up" trendLabel="+14.2%" loading={${s.loading}} />`,
  emptyState: () => `<EmptyState title="No matching records" description="Try clearing active search filters." />`,
  breadcrumbs: () => `<Breadcrumbs items={[{ label: 'Console', href: '#/' }, { label: 'Clusters' }, { label: 'us-west-2' }]} />`,
  steps: () => `<Steps current={1} items={[{ title: 'Configure' }, { title: 'Validate' }, { title: 'Deploy' }]} />`,
  menu: () => `<Menu items={[{ id: 'overview', label: 'Overview' }, { id: 'nodes', label: 'Nodes', badge: 4 }]} />`,
  editableTabs: () => `<EditableTabs items={[{ value: 'tab-1', label: 'General' }, { value: 'tab-2', label: 'Audit', closable: true }]} />`,
  progress: () => `<Progress percent={72} status="normal" showInfo />`,
  spin: (s) => `<Spin loading={${s.loading}} tip="Syncing cluster state..."><div>Panel Content</div></Spin>`,
  skeleton: () => `<Skeleton.Root loading avatar paragraph={{ rows: 3 }} />`,
  popconfirm: () => `<Popconfirm title="Confirm release rollout?"><Button variant="outline">Trigger Rollout</Button></Popconfirm>`,
  flex: () => `<Flex gap="middle" align="center" wrap><Button>One</Button><Divider direction="vertical" /><Button variant="outline">Two</Button></Flex>`,
  collapse: () => `<Collapse items={[{ id: '1', title: 'Runtime Diagnostics', content }]} />`,
  proCard: (s) => `<ProCard title="Cluster Mesh" bordered={${s.bordered}} collapsible loading={${s.loading}}>ProCard body</ProCard>`,
  kpiCard: (s) => `<KpiCard title="Availability" value="99.98%" prevValue={99.91} trendPrefix="WoW" loading={${s.loading}} />`,
  checkCardGroup: (s) => `<CheckCardGroup columns={2} options={options} disabled={${s.disabled}} loading={${s.loading}} />`,
};

const EXTENDED_EXTRA_IMPORTS: Partial<Record<WorkbenchComponentId, readonly string[]>> = {
  popconfirm: ['Button', 'Popconfirm'],
  flex: ['Button', 'Divider', 'Flex'],
};

export function buildWorkbenchSnippet(s: WorkbenchSnippetState): string {
  const extended = EXTENDED_SNIPPETS[s.activeComponent];
  if (extended) {
    const pkg = WORKBENCH_COMPONENTS.find((c) => c.id === s.activeComponent)?.pkg ?? '@svadmin/ui/primitives';
    const compName = WORKBENCH_COMPONENTS.find((c) => c.id === s.activeComponent)?.label.split(' ')[0] ?? 'Button';
    const importList = EXTENDED_EXTRA_IMPORTS[s.activeComponent]?.join(', ') ?? compName;
    return `<script lang="ts">\n  import { ${importList} } from '${pkg}';\n</script>\n\n${extended(s)}`;
  }
  switch (s.activeComponent) {
    case 'button':
      return `<script lang="ts">
  import { Button } from '@svadmin/ui/primitives';
</script>

<Button
  variant="${s.buttonVariant}"
  size="${s.componentSize}"
  shape="${s.buttonShape}"
  loading={${s.loading}}
  disabled={${s.disabled}}
>
  Execute Action
</Button>`;

    case 'tag':
      return `<script lang="ts">
  import { Tag } from '@svadmin/ui/primitives';
</script>

<Tag
  color="${s.tagColor}"
  size="${s.componentSize === 'sm' ? 'small' : s.componentSize === 'lg' ? 'large' : 'default'}"
  bordered={${s.bordered}}
  closable={${s.tagClosable}}
  checkable={${s.tagCheckable}}
  loading={${s.loading}}
  disabled={${s.disabled}}
>
  Production
</Tag>`;

    case 'alert':
      return `<script lang="ts">
  import { Alert } from '@svadmin/ui/primitives';
</script>

<Alert.Root
  type="${s.alertType}"
  title="System Status Notice"
  content="Runtime configuration synchronized across active nodes."
  closable={${s.alertClosable}}
  showIcon
/>`;

    case 'switch':
      return `<script lang="ts">
  import { Switch } from '@svadmin/ui/primitives';
  let checked = $state(${s.switchChecked});
</script>

<Switch
  bind:checked
  type="${s.switchType}"
  size="${s.componentSize === 'sm' ? 'small' : s.componentSize === 'lg' ? 'large' : 'default'}"
  loading={${s.loading}}
  disabled={${s.disabled}}
  checkedText="ON"
  uncheckedText="OFF"
/>`;

    case 'input':
      return `<script lang="ts">
  import { Input } from '@svadmin/ui/primitives';
  let value = $state('api.svadmin.dev');
</script>

<Input
  bind:value
  variant="${s.variant}"
  size="${s.componentSize}"
  status="${s.inputStatus}"
  allowClear={${s.inputAllowClear}}
  disabled={${s.disabled}}
  placeholder="Enter endpoint host"
/>`;

    case 'badge':
      return `<script lang="ts">
  import { Badge } from '@svadmin/ui/primitives';
</script>

<Badge
  status="${s.badgeStatus}"
  count={${s.badgeCount}}
  dot={${s.badgeDot}}
  text="Queue Healthy"
/>`;

    case 'table':
      return `<script lang="ts">
  import { DataTable } from '@svadmin/ui/primitives';
</script>

<DataTable
  {columns}
  data={rows}
  size="${s.density === 'compact' ? 'compact' : 'default'}"
  bordered={${s.bordered}}
  loading={${s.loading}}
/>`;

    case 'form':
      return `<script lang="ts">
  import { Form, FormItem, Input, Button } from '@svadmin/ui/primitives';
  let model = $state({ serviceName: 'billing-api', region: 'us-west-2' });
</script>

<Form
  bind:model
  layout="${s.formLayout}"
  variant="${s.variant}"
  disabled={${s.disabled}}
>
  <FormItem name="serviceName" label="Service Name" required>
    {#snippet children({ value, setValue })}
      <Input value={String(value ?? '')} oninput={(e) => setValue(e.currentTarget.value)} />
    {/snippet}
  </FormItem>
  <Button type="submit">Submit</Button>
</Form>`;

    case 'card':
      return `<script lang="ts">
  import { Card } from '@svadmin/ui/primitives';
</script>

<Card.Root
  title="Cluster Overview"
  size="${s.componentSize === 'sm' ? 'sm' : 'default'}"
  bordered={${s.bordered}}
  hoverable={${s.cardHoverable}}
  loading={${s.loading}}
>
  <p>Active worker pool running at 99.98% availability.</p>
</Card.Root>`;

    case 'result':
      return `<script lang="ts">
  import { Result } from '@svadmin/ui/primitives';
</script>

<Result
  status="${s.resultStatus}"
  title="Operation Summary"
  subTitle="Deployment pipeline completed verification checks."
/>`;

    default:
      return `<script lang="ts">
  import { ConfigProvider, SpaceCompact, Input, Button, NumberInput, ColorPicker } from '@svadmin/ui/primitives';
  import { ProDescriptions } from '@svadmin/ui/pro';
</script>

<ConfigProvider componentSize="${s.componentSize}" density="${s.density}" variant="${s.variant}" direction="${s.direction}">
  <SpaceCompact>
    <Input value="api.svadmin.dev" />
    <Button>Ping</Button>
  </SpaceCompact>
  <NumberInput value={1280} controls controlsMode="${s.controlsMode}" prefix="$" />
  <ColorPicker mode="${s.colorMode}" value="${s.accentColor}" />
</ConfigProvider>`;
  }
}
