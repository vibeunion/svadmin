import type { ControlVariant, DataTableColumn } from '@svadmin/ui/primitives';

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
  | 'config';

export interface WorkbenchItemMeta {
  readonly id: WorkbenchComponentId;
  readonly label: string;
  readonly zhLabel: string;
  readonly pkg: string;
}

export const WORKBENCH_COMPONENTS: readonly WorkbenchItemMeta[] = [
  { id: 'button', label: 'Button', zhLabel: 'Button 按钮', pkg: '@svadmin/ui/primitives' },
  { id: 'tag', label: 'Tag', zhLabel: 'Tag 标签', pkg: '@svadmin/ui/primitives' },
  { id: 'alert', label: 'Alert', zhLabel: 'Alert 提示', pkg: '@svadmin/ui/primitives' },
  { id: 'switch', label: 'Switch', zhLabel: 'Switch 开关', pkg: '@svadmin/ui/primitives' },
  { id: 'input', label: 'Input', zhLabel: 'Input 输入框', pkg: '@svadmin/ui/primitives' },
  { id: 'badge', label: 'Badge', zhLabel: 'Badge 徽标', pkg: '@svadmin/ui/primitives' },
  { id: 'table', label: 'DataTable', zhLabel: 'DataTable 表格', pkg: '@svadmin/ui/primitives' },
  { id: 'form', label: 'Form', zhLabel: 'Form 表单', pkg: '@svadmin/ui/primitives' },
  { id: 'card', label: 'Card', zhLabel: 'Card 卡片', pkg: '@svadmin/ui/primitives' },
  { id: 'result', label: 'Result', zhLabel: 'Result 结果页', pkg: '@svadmin/ui/primitives' },
  { id: 'config', label: 'ConfigProvider', zhLabel: 'ConfigProvider 组合', pkg: '@svadmin/ui/pro' },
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

export function buildWorkbenchSnippet(s: WorkbenchSnippetState): string {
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
  import { Result, Button } from '@svadmin/ui/primitives';
</script>

<Result
  status="${s.resultStatus}"
  title="Operation Summary"
  subTitle="Deployment pipeline completed verification checks."
>
  {#snippet extra()}
    <Button variant="outline" size="sm">Back to Dashboard</Button>
  {/snippet}
</Result>`;

    case 'config':
      return `<ConfigProvider componentSize="${s.componentSize}" density="${s.density}" variant="${s.variant}" direction="${s.direction}">
  <SpaceCompact>
    <Input bind:value={endpointHost} disabled={${s.disabled}} />
    <Button type="button" disabled={${s.disabled}}>Ping</Button>
  </SpaceCompact>
  <NumberInput
    bind:value={amount}
    controls
    controlsMode="${s.controlsMode}"
    disabled={${s.disabled}}
    prefix="$"
    suffix="USD"
  />
  <ColorPicker bind:value={accentColor} mode="${s.colorMode}" allowModeSwitch />
</ConfigProvider>`;
  }
}
