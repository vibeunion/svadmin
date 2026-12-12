/**
 * Component-level design token registry consumed by `@svadmin/ui` stylesheets
 * and `ConfigProvider.themeConfig.components`.
 *
 * Each entry maps a camelCase component token key (for example `headerBg` on
 * `Table`) to the real CSS custom property (`--svadmin-table-header-bg`) read
 * by `primitives.css` / `legacy-components.css`.
 */

export interface ComponentTokenSpec {
  readonly component: ComponentTokenGroup;
  readonly token: string;
  readonly cssVar: string;
  readonly fallback: string;
  readonly description: string;
  readonly descriptionZh: string;
}

export type ComponentTokenGroup =
  | 'Button'
  | 'Input'
  | 'Select'
  | 'Table'
  | 'Card'
  | 'Tabs'
  | 'Menu'
  | 'Modal'
  | 'Drawer'
  | 'Tag'
  | 'Pagination'
  | 'Form'
  | 'DatePicker'
  | 'Cascader'
  | 'Tree'
  | 'Transfer'
  | 'Steps'
  | 'Collapse'
  | 'Timeline'
  | 'Tooltip';

export const COMPONENT_TOKEN_REGISTRY: readonly ComponentTokenSpec[] = Object.freeze([
  // Button
  { component: 'Button', token: 'radius', cssVar: '--svadmin-button-radius', fallback: 'var(--border-radius-small, 2px)', description: 'Button border radius', descriptionZh: '按钮圆角' },
  { component: 'Button', token: 'height', cssVar: '--svadmin-button-height', fallback: 'var(--svadmin-control-h)', description: 'Default button height', descriptionZh: '默认按钮高度' },
  { component: 'Button', token: 'paddingInline', cssVar: '--svadmin-button-padding-inline', fallback: '15px', description: 'Horizontal padding of default button', descriptionZh: '默认按钮左右内边距' },
  { component: 'Button', token: 'fontWeight', cssVar: '--svadmin-button-font-weight', fallback: '400', description: 'Button label font weight', descriptionZh: '按钮字重' },
  { component: 'Button', token: 'primaryBg', cssVar: '--svadmin-button-primary-bg', fallback: 'var(--primary)', description: 'Primary button background', descriptionZh: '主按钮背景色' },
  { component: 'Button', token: 'primaryHoverBg', cssVar: '--svadmin-button-primary-hover-bg', fallback: 'var(--primary-5, var(--primary))', description: 'Primary button hover background', descriptionZh: '主按钮悬停背景色' },
  { component: 'Button', token: 'primaryActiveBg', cssVar: '--svadmin-button-primary-active-bg', fallback: 'var(--primary-7, var(--primary))', description: 'Primary button active background', descriptionZh: '主按钮按下背景色' },

  // Input
  { component: 'Input', token: 'bg', cssVar: '--svadmin-input-bg', fallback: 'var(--svadmin-fill-2, var(--muted))', description: 'Default filled input background', descriptionZh: '输入框默认填充底色' },
  { component: 'Input', token: 'hoverBg', cssVar: '--svadmin-input-hover-bg', fallback: 'var(--svadmin-fill-3, var(--border))', description: 'Input hover background', descriptionZh: '输入框悬停底色' },
  { component: 'Input', token: 'activeBg', cssVar: '--svadmin-input-active-bg', fallback: 'var(--card)', description: 'Input focus background', descriptionZh: '输入框聚焦底色' },
  { component: 'Input', token: 'borderColor', cssVar: '--svadmin-input-border-color', fallback: 'transparent', description: 'Input resting border color', descriptionZh: '输入框默认边框色' },
  { component: 'Input', token: 'activeBorderColor', cssVar: '--svadmin-input-active-border-color', fallback: 'var(--ring)', description: 'Input focused border color', descriptionZh: '输入框聚焦边框色' },
  { component: 'Input', token: 'radius', cssVar: '--svadmin-input-radius', fallback: 'var(--border-radius-small, 2px)', description: 'Input border radius', descriptionZh: '输入框圆角' },
  { component: 'Input', token: 'height', cssVar: '--svadmin-input-height', fallback: 'var(--svadmin-control-h)', description: 'Default input height', descriptionZh: '默认输入框高度' },

  // Select
  { component: 'Select', token: 'bg', cssVar: '--svadmin-select-bg', fallback: 'var(--svadmin-fill-2, var(--muted))', description: 'Select trigger background', descriptionZh: '选择器默认底色' },
  { component: 'Select', token: 'hoverBg', cssVar: '--svadmin-select-hover-bg', fallback: 'var(--svadmin-fill-3, var(--border))', description: 'Select trigger hover background', descriptionZh: '选择器悬停底色' },
  { component: 'Select', token: 'radius', cssVar: '--svadmin-select-radius', fallback: 'var(--border-radius-small, 2px)', description: 'Select trigger border radius', descriptionZh: '选择器圆角' },
  { component: 'Select', token: 'optionHeight', cssVar: '--svadmin-select-option-height', fallback: '2.25rem', description: 'Dropdown option row height', descriptionZh: '下拉选项行高' },
  { component: 'Select', token: 'optionHoverBg', cssVar: '--svadmin-select-option-hover-bg', fallback: 'var(--muted)', description: 'Dropdown option hover background', descriptionZh: '下拉选项悬停底色' },
  { component: 'Select', token: 'optionSelectedBg', cssVar: '--svadmin-select-option-selected-bg', fallback: 'var(--accent)', description: 'Dropdown option selected background', descriptionZh: '下拉选项选中底色' },

  // Table
  { component: 'Table', token: 'headerBg', cssVar: '--svadmin-table-header-bg', fallback: 'var(--muted)', description: 'Table header cell background', descriptionZh: '表头背景色' },
  { component: 'Table', token: 'headerColor', cssVar: '--svadmin-table-header-color', fallback: 'var(--foreground)', description: 'Table header text color', descriptionZh: '表头文字色' },
  { component: 'Table', token: 'headerHeight', cssVar: '--svadmin-table-header-height', fallback: 'var(--svadmin-table-head-h)', description: 'Table header row height', descriptionZh: '表头行高' },
  { component: 'Table', token: 'rowHeight', cssVar: '--svadmin-table-row-height', fallback: 'var(--svadmin-row-h)', description: 'Table body row height', descriptionZh: '表格数据行高' },
  { component: 'Table', token: 'rowBg', cssVar: '--svadmin-table-row-bg', fallback: 'var(--card)', description: 'Table body cell background', descriptionZh: '表格数据行背景色' },
  { component: 'Table', token: 'rowHoverBg', cssVar: '--svadmin-table-row-hover-bg', fallback: 'var(--svadmin-fill-1, var(--background))', description: 'Table row hover background', descriptionZh: '表格行悬停背景色' },
  { component: 'Table', token: 'rowSelectedBg', cssVar: '--svadmin-table-row-selected-bg', fallback: 'var(--accent)', description: 'Selected table row background', descriptionZh: '表格选中行背景色' },
  { component: 'Table', token: 'borderColor', cssVar: '--svadmin-table-border-color', fallback: 'var(--border)', description: 'Table cell divider color', descriptionZh: '表格分割线颜色' },
  { component: 'Table', token: 'cellFontSize', cssVar: '--svadmin-table-cell-font-size', fallback: 'var(--svadmin-text-body)', description: 'Table body cell font size', descriptionZh: '表格单元格字号' },

  // Card
  { component: 'Card', token: 'bg', cssVar: '--svadmin-card-bg', fallback: 'var(--card)', description: 'Card surface background', descriptionZh: '卡片背景色' },
  { component: 'Card', token: 'borderColor', cssVar: '--svadmin-card-border-color', fallback: 'var(--border)', description: 'Card border color', descriptionZh: '卡片边框色' },
  { component: 'Card', token: 'radius', cssVar: '--svadmin-card-radius', fallback: 'var(--radius)', description: 'Card border radius', descriptionZh: '卡片圆角' },
  { component: 'Card', token: 'padding', cssVar: '--svadmin-card-padding', fallback: '1rem', description: 'Card body padding', descriptionZh: '卡片内边距' },
  { component: 'Card', token: 'shadow', cssVar: '--svadmin-card-shadow', fallback: 'none', description: 'Card resting box shadow', descriptionZh: '卡片默认阴影' },

  // Tabs
  { component: 'Tabs', token: 'inkBarColor', cssVar: '--svadmin-tabs-ink-bar-color', fallback: 'var(--primary)', description: 'Active line-tab indicator color', descriptionZh: '线性标签激活指示条颜色' },
  { component: 'Tabs', token: 'itemColor', cssVar: '--svadmin-tabs-item-color', fallback: 'var(--muted-foreground)', description: 'Inactive tab text color', descriptionZh: '未激活标签文字色' },
  { component: 'Tabs', token: 'itemActiveColor', cssVar: '--svadmin-tabs-item-active-color', fallback: 'var(--primary)', description: 'Active tab text color', descriptionZh: '激活标签文字色' },
  { component: 'Tabs', token: 'barBorderColor', cssVar: '--svadmin-tabs-bar-border-color', fallback: 'var(--border)', description: 'Bottom track divider color', descriptionZh: '标签栏底部分割线颜色' },
  { component: 'Tabs', token: 'itemHeight', cssVar: '--svadmin-tabs-item-height', fallback: 'var(--svadmin-control-h)', description: 'Tab trigger height', descriptionZh: '标签项高度' },

  // Menu
  { component: 'Menu', token: 'bg', cssVar: '--svadmin-menu-bg', fallback: 'var(--sidebar)', description: 'Sidebar / menu container background', descriptionZh: '菜单背景色' },
  { component: 'Menu', token: 'itemColor', cssVar: '--svadmin-menu-item-color', fallback: 'var(--sidebar-foreground)', description: 'Menu item text color', descriptionZh: '菜单项文字色' },
  { component: 'Menu', token: 'itemHoverBg', cssVar: '--svadmin-menu-item-hover-bg', fallback: 'var(--svadmin-fill-2, var(--muted))', description: 'Menu item hover background', descriptionZh: '菜单项悬停背景色' },
  { component: 'Menu', token: 'itemActiveBg', cssVar: '--svadmin-menu-item-active-bg', fallback: 'var(--svadmin-fill-2, var(--muted))', description: 'Active menu item background', descriptionZh: '激活菜单项背景色' },
  { component: 'Menu', token: 'itemActiveColor', cssVar: '--svadmin-menu-item-active-color', fallback: 'var(--primary)', description: 'Active menu item text & icon color', descriptionZh: '激活菜单项文字与图标色' },
  { component: 'Menu', token: 'itemHeight', cssVar: '--svadmin-menu-item-height', fallback: '2.5rem', description: 'Vertical menu item height', descriptionZh: '纵向菜单项高度' },
  { component: 'Menu', token: 'itemRadius', cssVar: '--svadmin-menu-item-radius', fallback: 'var(--border-radius-small, 2px)', description: 'Menu item border radius', descriptionZh: '菜单项圆角' },

  // Modal
  { component: 'Modal', token: 'bg', cssVar: '--svadmin-modal-bg', fallback: 'var(--color-bg-modal, var(--card))', description: 'Modal dialog surface background', descriptionZh: '弹窗背景色' },
  { component: 'Modal', token: 'radius', cssVar: '--svadmin-modal-radius', fallback: 'var(--radius-md)', description: 'Modal dialog border radius', descriptionZh: '弹窗圆角' },
  { component: 'Modal', token: 'shadow', cssVar: '--svadmin-modal-shadow', fallback: 'var(--shadow-overlay)', description: 'Modal elevation shadow', descriptionZh: '弹窗阴影' },

  // Drawer
  { component: 'Drawer', token: 'bg', cssVar: '--svadmin-drawer-bg', fallback: 'var(--card)', description: 'Drawer panel surface background', descriptionZh: '抽屉面板背景色' },
  { component: 'Drawer', token: 'shadow', cssVar: '--svadmin-drawer-shadow', fallback: 'var(--shadow-overlay)', description: 'Drawer panel elevation shadow', descriptionZh: '抽屉阴影' },

  // Tag
  { component: 'Tag', token: 'radius', cssVar: '--svadmin-tag-radius', fallback: 'var(--border-radius-small, 2px)', description: 'Tag border radius', descriptionZh: '标签圆角' },
  { component: 'Tag', token: 'height', cssVar: '--svadmin-tag-height', fallback: '1.5rem', description: 'Default tag height', descriptionZh: '默认标签高度' },

  // Pagination
  { component: 'Pagination', token: 'itemSize', cssVar: '--svadmin-pagination-item-size', fallback: 'var(--svadmin-control-h)', description: 'Pagination button size', descriptionZh: '分页按钮尺寸' },
  { component: 'Pagination', token: 'itemRadius', cssVar: '--svadmin-pagination-item-radius', fallback: 'var(--border-radius-small, 2px)', description: 'Pagination button border radius', descriptionZh: '分页按钮圆角' },
  { component: 'Pagination', token: 'itemActiveBg', cssVar: '--svadmin-pagination-item-active-bg', fallback: 'var(--primary-light-1, var(--accent))', description: 'Active page item background', descriptionZh: '当前页码背景色' },
  { component: 'Pagination', token: 'itemActiveColor', cssVar: '--svadmin-pagination-item-active-color', fallback: 'var(--primary)', description: 'Active page item text color', descriptionZh: '当前页码文字色' },

  // Form
  { component: 'Form', token: 'labelColor', cssVar: '--svadmin-form-label-color', fallback: 'var(--foreground)', description: 'Form field label text color', descriptionZh: '表单标签文字色' },
  { component: 'Form', token: 'labelFontSize', cssVar: '--svadmin-form-label-font-size', fallback: 'var(--svadmin-text-body)', description: 'Form field label font size', descriptionZh: '表单标签字号' },

  // DatePicker
  { component: 'DatePicker', token: 'triggerBg', cssVar: '--svadmin-date-picker-trigger-bg', fallback: 'var(--svadmin-fill-2, var(--muted))', description: 'DatePicker trigger background', descriptionZh: '日期选择器触发器背景色' },
  { component: 'DatePicker', token: 'triggerHoverBg', cssVar: '--svadmin-date-picker-trigger-hover-bg', fallback: 'var(--svadmin-fill-3, var(--border))', description: 'DatePicker trigger hover background', descriptionZh: '日期选择器触发器悬停背景色' },
  { component: 'DatePicker', token: 'triggerRadius', cssVar: '--svadmin-date-picker-trigger-radius', fallback: 'var(--border-radius-small, 2px)', description: 'DatePicker trigger border radius', descriptionZh: '日期选择器触发器圆角' },
  { component: 'DatePicker', token: 'cellActiveBg', cssVar: '--svadmin-date-picker-cell-active-bg', fallback: 'var(--primary)', description: 'Selected calendar cell background', descriptionZh: '日历选中单元格背景色' },

  // Cascader
  { component: 'Cascader', token: 'triggerBg', cssVar: '--svadmin-cascader-trigger-bg', fallback: 'var(--svadmin-fill-2, var(--muted))', description: 'Cascader trigger background', descriptionZh: '级联选择器触发器背景色' },
  { component: 'Cascader', token: 'triggerRadius', cssVar: '--svadmin-cascader-trigger-radius', fallback: 'var(--border-radius-small, 2px)', description: 'Cascader trigger border radius', descriptionZh: '级联选择器触发器圆角' },
  { component: 'Cascader', token: 'optionHoverBg', cssVar: '--svadmin-cascader-option-hover-bg', fallback: 'var(--muted)', description: 'Cascader option hover background', descriptionZh: '级联选项悬停背景色' },
  { component: 'Cascader', token: 'tagBg', cssVar: '--svadmin-cascader-tag-bg', fallback: 'var(--muted)', description: 'Cascader multi-select tag background', descriptionZh: '级联多选标签背景色' },

  // Tree
  { component: 'Tree', token: 'nodeHeight', cssVar: '--svadmin-tree-node-height', fallback: '2rem', description: 'Default tree node row height', descriptionZh: '树节点默认行高' },
  { component: 'Tree', token: 'nodeHoverBg', cssVar: '--svadmin-tree-node-hover-bg', fallback: 'var(--svadmin-fill-2, var(--muted))', description: 'Tree node hover background', descriptionZh: '树节点悬停背景色' },
  { component: 'Tree', token: 'nodeSelectedBg', cssVar: '--svadmin-tree-node-selected-bg', fallback: 'var(--svadmin-fill-2, var(--muted))', description: 'Selected tree node background', descriptionZh: '树节点选中背景色' },
  { component: 'Tree', token: 'nodeSelectedColor', cssVar: '--svadmin-tree-node-selected-color', fallback: 'var(--primary)', description: 'Selected tree node text color', descriptionZh: '树节点选中文字色' },

  // Transfer
  { component: 'Transfer', token: 'panelBg', cssVar: '--svadmin-transfer-panel-bg', fallback: 'var(--card)', description: 'Transfer list panel background', descriptionZh: '穿梭框面板背景色' },
  { component: 'Transfer', token: 'panelBorderColor', cssVar: '--svadmin-transfer-panel-border-color', fallback: 'var(--border)', description: 'Transfer list panel border color', descriptionZh: '穿梭框面板边框色' },
  { component: 'Transfer', token: 'panelHeight', cssVar: '--svadmin-transfer-panel-height', fallback: '18rem', description: 'Transfer list panel height', descriptionZh: '穿梭框面板高度' },
  { component: 'Transfer', token: 'itemSelectedBg', cssVar: '--svadmin-transfer-item-selected-bg', fallback: 'color-mix(in oklch, var(--primary) 10%, transparent)', description: 'Selected transfer row background', descriptionZh: '穿梭框选中项背景色' },

  // Steps
  { component: 'Steps', token: 'iconSize', cssVar: '--svadmin-steps-icon-size', fallback: '1.75rem', description: 'Step indicator circle size', descriptionZh: '步骤节点图标尺寸' },
  { component: 'Steps', token: 'processBg', cssVar: '--svadmin-steps-process-bg', fallback: 'var(--primary)', description: 'Active process step indicator background', descriptionZh: '进行中步骤节点背景色' },
  { component: 'Steps', token: 'finishBg', cssVar: '--svadmin-steps-finish-bg', fallback: 'var(--primary-light-1, var(--accent))', description: 'Finished step indicator background', descriptionZh: '已完成步骤节点背景色' },
  { component: 'Steps', token: 'connectorColor', cssVar: '--svadmin-steps-connector-color', fallback: 'var(--border)', description: 'Resting step connector line color', descriptionZh: '步骤连线默认颜色' },

  // Collapse
  { component: 'Collapse', token: 'bg', cssVar: '--svadmin-collapse-bg', fallback: 'var(--card)', description: 'Collapse container background', descriptionZh: '折叠面板容器背景色' },
  { component: 'Collapse', token: 'borderColor', cssVar: '--svadmin-collapse-border-color', fallback: 'var(--border)', description: 'Collapse divider & border color', descriptionZh: '折叠面板边框与分割线颜色' },
  { component: 'Collapse', token: 'headerBg', cssVar: '--svadmin-collapse-header-bg', fallback: 'var(--card)', description: 'Collapse item header background', descriptionZh: '折叠项标题栏背景色' },
  { component: 'Collapse', token: 'headerHoverBg', cssVar: '--svadmin-collapse-header-hover-bg', fallback: 'var(--svadmin-fill-2, var(--muted))', description: 'Collapse item header hover background', descriptionZh: '折叠项标题栏悬停背景色' },

  // Timeline
  { component: 'Timeline', token: 'dotColor', cssVar: '--svadmin-timeline-dot-color', fallback: 'var(--primary)', description: 'Default timeline node dot color', descriptionZh: '时间轴节点默认圆点色' },
  { component: 'Timeline', token: 'lineColor', cssVar: '--svadmin-timeline-line-color', fallback: 'var(--border)', description: 'Default timeline axis line color', descriptionZh: '时间轴连线默认颜色' },

  // Tooltip
  { component: 'Tooltip', token: 'bg', cssVar: '--svadmin-tooltip-bg', fallback: 'var(--color-tooltip-bg, var(--svadmin-ink))', description: 'Tooltip surface background', descriptionZh: '文字气泡背景色' },
  { component: 'Tooltip', token: 'radius', cssVar: '--svadmin-tooltip-radius', fallback: 'var(--border-radius-small, 2px)', description: 'Tooltip border radius', descriptionZh: '文字气泡圆角' },
]);

/** Convert a camelCase or mixed component token key to its CSS variable slug. */
export function normalizeComponentTokenVar(component: string, tokenKey: string): string {
  if (tokenKey.startsWith('--')) return tokenKey;
  const compSlug = component.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
  const tokenSlug = tokenKey.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
  return `--svadmin-${compSlug}-${tokenSlug}`;
}
