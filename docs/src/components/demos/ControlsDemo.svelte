<script lang="ts">
  import '@svadmin/ui/app.theme.css';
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

<div class="sv-demo-card not-content" data-sv-demo="controls">
  <div class="sv-demo-header">
    <h4>{isZh ? '控件交互演练（@svadmin/ui 真实运行时）' : 'Controls Playground (Live @svadmin/ui Runtime)'}</h4>
    <Tag color="blue">{pickedTime || '00:00:00'}</Tag>
  </div>

  <div class="sv-demo-grid">
    <div class="sv-demo-block">
      <div class="sv-demo-label">{isZh ? 'SpaceCompact 紧凑拼接' : 'SpaceCompact Toolbar'}</div>
      <SpaceCompact>
        <Input bind:value={host} aria-label={isZh ? '服务域名' : 'Service host'} />
        <Button type="button">{isZh ? '检查' : 'Ping'}</Button>
      </SpaceCompact>
      <div class="sv-demo-label">{isZh ? 'AutoComplete 本地分组选项' : 'AutoComplete Local Options'}</div>
      <AutoComplete
        options={serviceOptions}
        bind:value={selectedService}
        aria-label={isZh ? '目标服务' : 'Target service'}
        placeholder={isZh ? '搜索或输入服务名…' : 'Search or type service…'}
      />
      <code class="sv-demo-readout">https://{host}/{selectedService ?? 'default'}</code>
    </div>

    <div class="sv-demo-block">
      <div class="sv-demo-label">{isZh ? 'DigitRangeInput 与 TimePicker' : 'DigitRangeInput & TimePicker'}</div>
      <DigitRangeInput bind:value={digitRange} min={0} max={10000} />
      <TimePicker bind:value={pickedTime} use12Hours={false} />
      <div class="sv-demo-muted">{isZh ? `区间：${digitRange[0] ?? '—'} ~ ${digitRange[1] ?? '—'}` : `Range: ${digitRange[0] ?? '—'} ~ ${digitRange[1] ?? '—'}`}</div>
    </div>

    <div class="sv-demo-block">
      <div class="sv-demo-label">{isZh ? '多选日期、TagsInput 与 CheckboxGroup' : 'Multi DatePicker, TagsInput & CheckboxGroup'}</div>
      <DatePicker multiple maxTagCount={2} bind:values={pickedDates} ariaLabel={isZh ? '排班日期' : 'Schedule dates'} />
      <TagsInput bind:value={tags} maxTagCount={2} allowClear placeholder={isZh ? '输入标签回车…' : 'Add tag…'} />
      <CheckboxGroup options={channelOptions} bind:value={channels} showSelectAll selectAllLabel={isZh ? '全选' : 'All'} />
    </div>
  </div>
</div>

<style>
  .sv-demo-card {
    margin: 1.25rem 0;
    padding: 1rem;
    border: 1px solid var(--sl-color-hairline);
    border-radius: 0.625rem;
    background: var(--sl-color-bg-nav, var(--sl-color-bg));
    color: var(--sl-color-text);
  }
  .sv-demo-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    margin-bottom: 0.875rem;
  }
  .sv-demo-header h4 { margin: 0; font-size: 0.95rem; font-weight: 600; }
  .sv-demo-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
    gap: 0.875rem;
  }
  .sv-demo-block {
    display: grid;
    gap: 0.55rem;
    align-content: start;
    padding: 0.75rem;
    border: 1px solid var(--sl-color-hairline);
    border-radius: 0.5rem;
    background: var(--sl-color-bg);
  }
  .sv-demo-label { font-size: 0.75rem; font-weight: 600; color: var(--sl-color-gray-2, var(--sl-color-text)); }
  .sv-demo-readout, .sv-demo-muted { font-size: 0.75rem; color: var(--sl-color-gray-3, var(--sl-color-text)); }
</style>
