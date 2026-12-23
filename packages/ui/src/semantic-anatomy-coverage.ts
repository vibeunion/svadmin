import {
  resolveSemanticAnatomy,
  type SemanticComponentName,
  type SemanticSlotsFor,
} from './semantic-anatomy.js';

export type SemanticAnatomySlotSchema = {
  readonly [K in SemanticComponentName]: readonly SemanticSlotsFor<K>[];
};

export const SEMANTIC_ANATOMY_SLOT_SCHEMA: SemanticAnatomySlotSchema = {
  Button: ['root', 'icon', 'restriction'], Badge: ['root', 'dot'],
  Input: ['wrapper', 'input', 'prefix', 'suffix', 'addonBefore', 'addonAfter', 'count'], Textarea: ['root', 'textarea', 'count'],
  Select: ['root', 'trigger', 'dropdown', 'listbox', 'option', 'tag', 'header', 'footer'], Table: ['root', 'header', 'headerCell', 'viewport', 'body', 'row', 'cell', 'footer'],
  Form: ['root', 'body', 'footer'], FormItem: ['root', 'label', 'control', 'help', 'error'],
  Card: ['root', 'cover', 'header', 'title', 'action', 'body', 'loading'], Tabs: ['root', 'bar', 'list', 'trigger', 'content'],
  Menu: ['root', 'list', 'item', 'icon', 'label', 'submenu'], Modal: ['overlay', 'content', 'header', 'body', 'footer', 'loading', 'fullscreen', 'close'],
  Drawer: ['overlay', 'panel', 'header', 'content', 'footer', 'resizeHandle', 'loading', 'close'], Alert: ['root', 'icon', 'title', 'description', 'action'],
  Tag: ['root', 'icon', 'close'], Pagination: ['root', 'item', 'prev', 'next', 'jumper', 'summary'],
  DatePicker: ['root', 'trigger', 'panel', 'cell', 'footer'], Cascader: ['root', 'trigger', 'display', 'tag', 'panel', 'option'],
  Tree: ['root', 'row', 'indent', 'switcher', 'item', 'label', 'empty'], Transfer: ['root', 'panel', 'header', 'search', 'list', 'item', 'operations'],
  Steps: ['root', 'item', 'action', 'indicator', 'title', 'description', 'connector'], Collapse: ['root', 'item', 'header', 'trigger', 'icon', 'content', 'body'],
  Timeline: ['root', 'item', 'dot', 'content', 'time', 'title', 'description'], Trigger: ['root', 'trigger', 'popup', 'arrow'],
  Tooltip: ['trigger', 'content', 'arrow'], Popover: ['trigger', 'content', 'header', 'body', 'arrow'],
  Dropdown: ['trigger', 'content', 'item', 'separator'], Upload: ['root', 'dropzone', 'list', 'item', 'preview'],
  Descriptions: ['root', 'header', 'title', 'extra', 'table', 'row', 'label', 'content'], Watermark: ['root', 'content', 'overlay'],
  Tour: ['mask', 'spotlight', 'popover', 'header', 'body', 'footer', 'indicators'], Splitter: ['root', 'panel', 'bar', 'collapseTrigger'],
  QRCode: ['root', 'canvas', 'overlay', 'status'], Checkbox: ['root', 'indicator', 'label'],
  Radio: ['root', 'item', 'indicator', 'label'], Switch: ['root', 'thumb', 'text'],
  Slider: ['root', 'track', 'range', 'thumb', 'mark'],
  Rate: ['root', 'item', 'icon'],
  ColorPicker: ['root', 'trigger', 'swatch', 'panel', 'gradientBar', 'presets'],
  AutoComplete: ['root', 'input', 'dropdown', 'option', 'empty'],
  TreeSelect: ['root', 'trigger', 'tag', 'dropdown', 'tree', 'node'],
  Mentions: ['root', 'textarea', 'dropdown', 'option'],
  OtpInput: ['root', 'cell', 'separator'],
  TagsInput: ['root', 'tag', 'tagRemove', 'overflow', 'input'],
  NumberInput: ['root', 'input', 'stepper', 'increment', 'decrement'],
  TimePicker: ['root', 'trigger', 'panel', 'column', 'cell', 'footer'],
  SegmentedControl: ['root', 'thumb', 'item', 'icon', 'label'],
  SpaceCompact: ['root', 'item'],
  Avatar: ['root', 'image', 'fallback', 'group'],
  Empty: ['root', 'image', 'title', 'description', 'footer'],
  Result: ['root', 'icon', 'title', 'subtitle', 'extra', 'content'],
  Skeleton: ['root', 'image', 'text', 'line'],
  Progress: ['root', 'track', 'indicator', 'label'],
  Spin: ['root', 'indicator', 'tip', 'content'],
  Statistic: ['root', 'title', 'value', 'prefix', 'suffix'],
  Image: ['root', 'img', 'placeholder', 'overlay'],
  ImagePreview: ['trigger', 'stage', 'img', 'toolbar', 'thumbs', 'close'],
  Masonry: ['root', 'column', 'item'],
  FloatButton: ['anchor', 'root', 'icon', 'text', 'badge'],
  ResizeBox: ['root', 'content', 'edge', 'handle'],
  Breadcrumb: ['root', 'list', 'item', 'link', 'separator'],
  Anchor: ['root', 'ink', 'link', 'title'],
  Affix: ['root', 'placeholder', 'fixed'],
  BackTop: ['root', 'icon'],
  PageHeader: ['root', 'heading', 'title', 'subtitle', 'extra', 'content', 'footer'],
  AppShell: ['root', 'header', 'sidebar', 'main', 'footer'],
  Sidebar: ['root', 'header', 'nav', 'item', 'footer', 'rail'],
  MultiTab: ['root', 'list', 'tab', 'close', 'extra'],
  Command: ['root', 'input', 'list', 'group', 'item', 'empty', 'shortcut'],
  ContextMenu: ['trigger', 'content', 'item', 'separator', 'subTrigger'],
  AlertDialog: ['overlay', 'content', 'header', 'title', 'description', 'footer'],
  HoverCard: ['trigger', 'content', 'arrow'],
  ScrollArea: ['root', 'viewport', 'scrollbar', 'thumb'],
  Separator: ['root', 'label'],
  Calendar: ['root', 'header', 'grid', 'row', 'cell', 'day'],
  Carousel: ['root', 'viewport', 'container', 'slide', 'prev', 'next', 'dots'],
  Typography: ['root', 'content', 'expand', 'copy', 'edit'],
  Notification: ['root', 'icon', 'title', 'description', 'actions', 'progress', 'close'],
  Toast: ['root', 'icon', 'title', 'description', 'action', 'close'],
  Popconfirm: ['trigger', 'content', 'icon', 'title', 'description', 'actions'],
  EditableTable: ['root', 'header', 'row', 'cell', 'editor', 'creator'],
  ProList: ['root', 'toolbar', 'search', 'alert', 'list', 'item', 'avatar', 'header', 'title', 'description', 'content', 'actions', 'footer'],
  QueryFilter: ['root', 'fields', 'item', 'actions', 'collapseTrigger'],
  StepsForm: ['root', 'steps', 'step', 'body', 'submitter'],
  CopilotPanel: ['root', 'header', 'contextBar', 'thread', 'composer'],
  ThoughtChain: ['root', 'item', 'icon', 'header', 'content', 'footer'],
  PromptInput: ['root', 'header', 'textarea', 'toolbar', 'submit'],
  Bubble: ['root', 'avatar', 'header', 'content', 'footer', 'extra'],
  SplitGroup: ['root', 'pane', 'resizer', 'handle'],
  TreeTable: ['root', 'toolbar', 'header', 'row', 'cell', 'indent', 'switcher', 'empty'],
  CheckCard: ['root', 'header', 'avatar', 'title', 'description', 'extra', 'indicator'],
  LightFilter: ['root', 'item', 'trigger', 'clear', 'dropdown', 'footer'],
  KpiCard: ['root', 'header', 'title', 'value', 'trend', 'sparkline', 'footer'],
  Divider: ['root', 'line', 'text'],
  Countdown: ['root', 'label', 'value', 'separator', 'suffix'],
  TooltipSingleton: ['root', 'floater', 'content', 'arrow'],
};

export interface SemanticAnatomyAuditViolation {
  readonly component: SemanticComponentName;
  readonly slot: string;
  readonly mode: 'object' | 'function';
  readonly kind: 'classNames' | 'styles';
  readonly message: string;
}

export interface SemanticAnatomyComponentAudit {
  readonly component: SemanticComponentName;
  readonly slotCount: number;
  readonly objectClassNames: boolean;
  readonly functionClassNames: boolean;
  readonly objectStyles: boolean;
  readonly functionStyles: boolean;
}

export interface SemanticAnatomyAuditReport {
  readonly passed: boolean;
  readonly componentCount: number;
  readonly slotCount: number;
  readonly components: readonly SemanticAnatomyComponentAudit[];
  readonly violations: readonly SemanticAnatomyAuditViolation[];
}

export function auditSemanticAnatomySlotResolution(): SemanticAnatomyAuditReport {
  const violations: SemanticAnatomyAuditViolation[] = [];
  const components: SemanticAnatomyComponentAudit[] = [];
  const schemaEntries = Object.entries(SEMANTIC_ANATOMY_SLOT_SCHEMA) as Array<
    [SemanticComponentName, readonly string[]]
  >;
  let totalSlots = 0;

  for (const [component, slots] of schemaEntries) {
    totalSlots += slots.length;
    const classObj: Record<string, string> = {};
    const classFn: Record<string, string> = {};
    const styleObj: Record<string, string> = {};
    const styleFn: Record<string, string> = {};
    for (const slot of slots) {
      classObj[slot] = `obj-class-${slot}`;
      classFn[slot] = `fn-class-${slot}`;
      styleObj[slot] = `--obj-${slot}: 1`;
      styleFn[slot] = `--fn-${slot}: 1`;
    }
    const resolvedObject = resolveSemanticAnatomy({
      component,
      props: { auditMarker: component },
      classNames: classObj,
      styles: styleObj,
    });
    const objectClasses = resolvedObject.classes as Readonly<Record<string, string>>;
    const objectStylesMap = resolvedObject.styles as Readonly<Record<string, string | undefined>>;
    const resolvedFunction = resolveSemanticAnatomy({
      component,
      props: { auditMarker: component },
      classNames: ({ props }) => (
        (props as { auditMarker?: string }).auditMarker === component ? classFn : undefined
      ),
      styles: ({ props }) => (
        (props as { auditMarker?: string }).auditMarker === component ? styleFn : undefined
      ),
    });
    const functionClasses = resolvedFunction.classes as Readonly<Record<string, string>>;
    const functionStylesMap = resolvedFunction.styles as Readonly<Record<string, string | undefined>>;

    let objectClassNames = true;
    let functionClassNames = true;
    let objectStyles = true;
    let functionStyles = true;
    for (const slot of slots) {
      if (!objectClasses[slot]?.includes(classObj[slot] ?? '')) {
        objectClassNames = false;
        violations.push({
          component,
          slot,
          mode: 'object',
          kind: 'classNames',
          message: `object classNames did not resolve slot ${slot}`,
        });
      }
      if (!functionClasses[slot]?.includes(classFn[slot] ?? '')) {
        functionClassNames = false;
        violations.push({
          component,
          slot,
          mode: 'function',
          kind: 'classNames',
          message: `function classNames did not resolve slot ${slot}`,
        });
      }
      if (!(objectStylesMap[slot] ?? '').includes(styleObj[slot] ?? '')) {
        objectStyles = false;
        violations.push({
          component,
          slot,
          mode: 'object',
          kind: 'styles',
          message: `object styles did not resolve slot ${slot}`,
        });
      }
      if (!(functionStylesMap[slot] ?? '').includes(styleFn[slot] ?? '')) {
        functionStyles = false;
        violations.push({
          component,
          slot,
          mode: 'function',
          kind: 'styles',
          message: `function styles did not resolve slot ${slot}`,
        });
      }
    }
    components.push({
      component,
      slotCount: slots.length,
      objectClassNames,
      functionClassNames,
      objectStyles,
      functionStyles,
    });
  }

  return {
    passed: violations.length === 0,
    componentCount: schemaEntries.length,
    slotCount: totalSlots,
    components,
    violations,
  };
}
