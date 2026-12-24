<script lang="ts">
  import {
    AutoComplete,
    Button,
    CheckboxGroup,
    DatePicker,
    DigitRangeInput,
    Input,
    SpaceCompact,
    Tag,
    TagsInput,
    TimePicker,
    type AutoCompleteOption,
    type CheckboxGroupOption,
  } from '@svadmin/ui/primitives';

  interface Props {
    locale?: 'en' | 'zh-CN';
  }

  let { locale = 'en' }: Props = $props();
  const isZh = $derived(locale === 'zh-CN');

  let host = $state('api.svadmin.dev');
  let pickedTime = $state('09:30:00');
  let pickedDates = $state<string[]>(['2026-12-06', '2026-12-12']);
  let digitRange = $state<[number | null, number | null]>([120, 860]);
  let tags = $state<string[]>(['Svelte 5', 'Runes', 'Headless']);
  let channels = $state<string[]>(['email', 'webhook']);
  let selectedService = $state<string | number | null>('gateway');

  const channelOptions = $derived<CheckboxGroupOption<string>[]>([
    { value: 'email', label: isZh ? '邮件通知' : 'Email' },
    { value: 'webhook', label: 'Webhook' },
    { value: 'sms', label: isZh ? '短信告警' : 'SMS Alert' },
  ]);

  const serviceOptions = $derived<AutoCompleteOption[]>([
    { value: 'gateway', label: 'Identity Gateway', group: isZh ? '核心网关' : 'Core', description: 'Auth' },
    { value: 'billing', label: 'Billing Worker', group: isZh ? '计费模块' : 'Billing', description: 'Jobs' },
    { value: 'audit', label: 'Audit Stream', group: isZh ? '核心网关' : 'Core', description: 'Logs' },
  ]);
</script>

<div class="not-content my-5 rounded-[10px] border border-[var(--sl-color-hairline)] bg-[var(--sl-color-bg-nav,var(--sl-color-bg))] p-4 text-[var(--sl-color-text)]" data-sv-demo="controls">
  <div class="mb-3.5 flex items-center justify-between gap-3">
    <h4 class="m-0 text-[0.95rem] font-semibold">{isZh ? '控件交互演练（@svadmin/ui 真实运行时）' : 'Controls Playground (Live @svadmin/ui Runtime)'}</h4>
    <Tag color="blue">{pickedTime || '00:00:00'}</Tag>
  </div>

  <div class="grid grid-cols-[repeat(auto-fit,minmax(230px,1fr))] gap-3.5">
    <div class="grid content-start gap-2 rounded-lg border border-[var(--sl-color-hairline)] bg-[var(--sl-color-bg)] p-3">
      <div class="text-xs font-semibold text-[var(--sl-color-gray-2,var(--sl-color-text))]">{isZh ? 'SpaceCompact 紧凑拼接' : 'SpaceCompact Toolbar'}</div>
      <SpaceCompact>
        <Input bind:value={host} aria-label={isZh ? '服务域名' : 'Service host'} />
        <Button type="button">{isZh ? '检查' : 'Ping'}</Button>
      </SpaceCompact>
      <div class="text-xs font-semibold text-[var(--sl-color-gray-2,var(--sl-color-text))]">{isZh ? 'AutoComplete 本地分组选项' : 'AutoComplete Local Options'}</div>
      <AutoComplete
        options={serviceOptions}
        bind:value={selectedService}
        aria-label={isZh ? '目标服务' : 'Target service'}
        placeholder={isZh ? '搜索或输入服务名…' : 'Search or type service…'}
      />
      <code class="sv-demo-readout">https://{host}/{selectedService ?? 'default'}</code>
    </div>

    <div class="grid content-start gap-2 rounded-lg border border-[var(--sl-color-hairline)] bg-[var(--sl-color-bg)] p-3">
      <div class="text-xs font-semibold text-[var(--sl-color-gray-2,var(--sl-color-text))]">{isZh ? 'DigitRangeInput 与 TimePicker' : 'DigitRangeInput & TimePicker'}</div>
      <DigitRangeInput bind:value={digitRange} min={0} max={10000} />
      <TimePicker bind:value={pickedTime} use12Hours={false} />
      <div class="text-xs text-[var(--sl-color-gray-3,var(--sl-color-text))]">{isZh ? `区间：${digitRange[0] ?? '—'} ~ ${digitRange[1] ?? '—'}` : `Range: ${digitRange[0] ?? '—'} ~ ${digitRange[1] ?? '—'}`}</div>
    </div>

    <div class="grid content-start gap-2 rounded-lg border border-[var(--sl-color-hairline)] bg-[var(--sl-color-bg)] p-3">
      <div class="text-xs font-semibold text-[var(--sl-color-gray-2,var(--sl-color-text))]">{isZh ? '多选日期、TagsInput 与 CheckboxGroup' : 'Multi DatePicker, TagsInput & CheckboxGroup'}</div>
      <DatePicker multiple maxTagCount={2} bind:values={pickedDates} ariaLabel={isZh ? '排班日期' : 'Schedule dates'} />
      <TagsInput bind:value={tags} maxTagCount={2} allowClear placeholder={isZh ? '输入标签回车…' : 'Add tag…'} />
      <CheckboxGroup options={channelOptions} bind:value={channels} showSelectAll selectAllLabel={isZh ? '全选' : 'All'} />
    </div>
  </div>
</div>
