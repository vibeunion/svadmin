import type { ComponentProps, Snippet } from 'svelte';
import type DateTimeInput from './DateTimeInput.svelte';
import type { ControlVariant } from './component-config.js';
import type { SemanticSlotResolver, SemanticSlotsFor } from '../semantic-anatomy.js';
import type {
  DatePickerDisabledTimeResult,
  DatePickerShowTimeConfig,
  DatePreset,
  DisabledDateContext,
} from './date-picker-utils.js';

export type DatePickerMode = 'date' | 'week' | 'month' | 'year' | 'quarter';

type NativeProps = Omit<ComponentProps<typeof DateTimeInput>, 'mode' | 'value' | 'onchange' | 'disabledDate'>;

export interface DatePickerProps extends NativeProps {
  value?: string | null | undefined;
  values?: string[] | undefined;
  multiple?: boolean | undefined;
  /** IANA 时区别名（与 `timeZone` 等效），用于解析面板今日高亮与“此刻”时间。 */
  timezone?: string | undefined;
  disabledDate?: ((date: string, info?: DisabledDateContext) => boolean) | undefined;
  /** `panel` renders the calendar panel (defaults to `true`); pass `panel={false}` for native date input. */
  panel?: boolean | undefined;
  picker?: DatePickerMode | undefined;
  presets?: DatePreset[] | undefined;
  shortcuts?: DatePreset[] | undefined;
  shortcutsPosition?: 'left' | 'right' | 'bottom' | undefined;
  format?: string | undefined;
  inputReadOnly?: boolean | undefined;
  showNowBtn?: boolean | undefined;
  dayStartOfWeek?: 0 | 1 | 6 | undefined;
  extra?: Snippet | undefined;
  /** 未传入时跟随已解析 locale，英文为 Select date，中文为选择日期。 */
  placeholder?: string | undefined;
  /** 覆盖 ConfigProvider 与 i18n 的面板语言。不传则保持原有默认路径。 */
  locale?: string | undefined;
  /** Whether clear button is enabled (defaults to true) */
  allowClear?: boolean | undefined;
  /** Size tier */
  size?: 'mini' | 'small' | 'default' | 'large' | undefined;
  /** Control style variant */
  variant?: ControlVariant | undefined;
  /** Status validation styling */
  status?: 'error' | 'warning' | 'normal' | undefined;
  defaultValue?: string | null | undefined;
  showTime?: boolean | DatePickerShowTimeConfig | undefined;
  disabledTime?: ((date: Date) => DatePickerDisabledTimeResult) | undefined;
  needConfirm?: boolean | undefined;
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  maxTagCount?: number | 'responsive' | undefined;
  maxTagPlaceholder?: ((omittedValues: string[]) => string) | undefined;
  tagRender?: Snippet<[{ label: string; value: string; closable: boolean; onClose: () => void }]> | undefined;
  classNames?: SemanticSlotResolver<SemanticSlotsFor<'DatePicker'>> | undefined;
  styles?: SemanticSlotResolver<SemanticSlotsFor<'DatePicker'>> | undefined;
  cellRender?: Snippet<[{ date: string; day: number; outside?: boolean }]> | undefined;
  onChange?: ((value: string | null) => void) | undefined;
  onchange?: ((value: string | null) => void) | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  onopenchange?: ((open: boolean) => void) | undefined;
  onclear?: (() => void) | undefined;
  onChangeMultiple?: ((dates: string[]) => void) | undefined;
}
