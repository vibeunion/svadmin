/**
 * Component-level design token registry consumed by `@svadmin/ui` stylesheets
 * and `ConfigProvider.themeConfig.components`.
 *
 * Each entry maps a camelCase component token key (for example `headerBg` on
 * `Table`) to the real CSS custom property (`--svadmin-table-header-bg`) read
 * by `component-token-classes.ts`, `recipes.ts`, and `styles/base.css`.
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
  | 'Tooltip'
  | 'Alert'
  | 'Badge'
  | 'Switch'
  | 'Slider'
  | 'Progress'
  | 'Popover'
  | 'Dropdown'
  | 'Upload'
  | 'Notification'
  | 'Descriptions'
  | 'Avatar'
  | 'Breadcrumb'
  | 'Rate'
  | 'Statistic'
  | 'Skeleton'
  | 'ProTable'
  | 'ProForm'
  | 'ProCard'
  | 'PageContainer'
  | 'ApprovalCenter'
  | 'KanbanBoard'
  | 'GanttChart'
  | 'PivotTable'
  | 'Surface'
  | 'Splitter'
  | 'Tour'
  | 'Watermark';

export const COMPONENT_TOKEN_REGISTRY: readonly ComponentTokenSpec[] = /* @__PURE__ */ Object.freeze([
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

  // Alert
  { component: 'Alert', token: 'radius', cssVar: '--svadmin-alert-radius', fallback: 'var(--border-radius-small, 2px)', description: 'Alert banner border radius', descriptionZh: '警告提示圆角' },
  { component: 'Alert', token: 'paddingBlock', cssVar: '--svadmin-alert-padding-block', fallback: '8px', description: 'Alert vertical padding', descriptionZh: '警告提示上下内边距' },
  { component: 'Alert', token: 'paddingInline', cssVar: '--svadmin-alert-padding-inline', fallback: '15px', description: 'Alert horizontal padding', descriptionZh: '警告提示左右内边距' },
  { component: 'Alert', token: 'infoBg', cssVar: '--svadmin-alert-info-bg', fallback: 'var(--primary-light-1, var(--accent))', description: 'Default info alert background', descriptionZh: '信息提示默认背景色' },

  // Badge
  { component: 'Badge', token: 'radius', cssVar: '--svadmin-badge-radius', fallback: 'var(--radius-sm)', description: 'Badge pill border radius', descriptionZh: '徽标圆角' },
  { component: 'Badge', token: 'height', cssVar: '--svadmin-badge-height', fallback: '1.25rem', description: 'Default badge min-height', descriptionZh: '徽标默认最小高度' },
  { component: 'Badge', token: 'paddingInline', cssVar: '--svadmin-badge-padding-inline', fallback: '0.625rem', description: 'Default badge horizontal padding', descriptionZh: '徽标左右内边距' },
  { component: 'Badge', token: 'fontSize', cssVar: '--svadmin-badge-font-size', fallback: '0.75rem', description: 'Default badge font size', descriptionZh: '徽标字号' },

  // Switch
  { component: 'Switch', token: 'uncheckedBg', cssVar: '--svadmin-switch-unchecked-bg', fallback: 'var(--svadmin-fill-4, var(--input))', description: 'Unchecked switch track background', descriptionZh: '开关未选中轨道背景色' },
  { component: 'Switch', token: 'checkedBg', cssVar: '--svadmin-switch-checked-bg', fallback: 'var(--primary)', description: 'Checked switch track background', descriptionZh: '开关选中轨道背景色' },
  { component: 'Switch', token: 'thumbBg', cssVar: '--svadmin-switch-thumb-bg', fallback: 'var(--color-bg-white, var(--svadmin-color-white, var(--card)))', description: 'Switch thumb knob background', descriptionZh: '开关圆点背景色' },

  // Slider
  { component: 'Slider', token: 'railBg', cssVar: '--svadmin-slider-rail-bg', fallback: 'var(--svadmin-fill-3, var(--muted))', description: 'Slider resting rail background', descriptionZh: '滑动输入条底轨背景色' },
  { component: 'Slider', token: 'trackBg', cssVar: '--svadmin-slider-track-bg', fallback: 'var(--primary)', description: 'Slider active range background', descriptionZh: '滑动输入条已选区间色' },
  { component: 'Slider', token: 'thumbSize', cssVar: '--svadmin-slider-thumb-size', fallback: '14px', description: 'Slider thumb diameter', descriptionZh: '滑动输入条滑块尺寸' },
  { component: 'Slider', token: 'thumbBorderColor', cssVar: '--svadmin-slider-thumb-border-color', fallback: 'var(--primary)', description: 'Slider thumb border color', descriptionZh: '滑动输入条滑块边框色' },

  // Progress
  { component: 'Progress', token: 'height', cssVar: '--svadmin-progress-height', fallback: '4px', description: 'Linear progress track height', descriptionZh: '线形进度条高度' },
  { component: 'Progress', token: 'trackBg', cssVar: '--svadmin-progress-track-bg', fallback: 'var(--svadmin-fill-3, var(--border))', description: 'Progress background track color', descriptionZh: '进度条轨道底色' },
  { component: 'Progress', token: 'fillBg', cssVar: '--svadmin-progress-fill-bg', fallback: 'var(--primary)', description: 'Default progress indicator fill color', descriptionZh: '进度条默认填充色' },
  { component: 'Progress', token: 'infoColor', cssVar: '--svadmin-progress-info-color', fallback: 'var(--muted-foreground)', description: 'Progress percentage label text color', descriptionZh: '进度条数值文字颜色' },

  // Popover
  { component: 'Popover', token: 'bg', cssVar: '--svadmin-popover-bg', fallback: 'var(--popover)', description: 'Popover panel surface background', descriptionZh: '气泡卡片背景色' },
  { component: 'Popover', token: 'borderColor', cssVar: '--svadmin-popover-border-color', fallback: 'var(--border)', description: 'Popover panel border color', descriptionZh: '气泡卡片边框色' },
  { component: 'Popover', token: 'radius', cssVar: '--svadmin-popover-radius', fallback: 'var(--radius)', description: 'Popover panel border radius', descriptionZh: '气泡卡片圆角' },
  { component: 'Popover', token: 'shadow', cssVar: '--svadmin-popover-shadow', fallback: 'var(--svadmin-shadow-popup, var(--svadmin-shadow-overlay))', description: 'Popover panel elevation shadow', descriptionZh: '气泡卡片阴影' },

  // Dropdown
  { component: 'Dropdown', token: 'bg', cssVar: '--svadmin-dropdown-bg', fallback: 'var(--popover)', description: 'Dropdown menu surface background', descriptionZh: '下拉菜单背景色' },
  { component: 'Dropdown', token: 'borderColor', cssVar: '--svadmin-dropdown-border-color', fallback: 'var(--svadmin-fill-3, var(--border))', description: 'Dropdown menu border color', descriptionZh: '下拉菜单边框色' },
  { component: 'Dropdown', token: 'radius', cssVar: '--svadmin-dropdown-radius', fallback: 'var(--radius)', description: 'Dropdown menu border radius', descriptionZh: '下拉菜单圆角' },
  { component: 'Dropdown', token: 'itemHoverBg', cssVar: '--svadmin-dropdown-item-hover-bg', fallback: 'var(--svadmin-select-option-hover-bg, var(--muted))', description: 'Dropdown item hover background', descriptionZh: '下拉菜单项悬停底色' },
  { component: 'Dropdown', token: 'shadow', cssVar: '--svadmin-dropdown-shadow', fallback: 'var(--svadmin-shadow-popup, var(--svadmin-shadow-overlay))', description: 'Dropdown menu elevation shadow', descriptionZh: '下拉菜单阴影' },

  // Upload
  { component: 'Upload', token: 'dropzoneBg', cssVar: '--svadmin-upload-dropzone-bg', fallback: 'var(--svadmin-fill-1, var(--muted))', description: 'Upload drag dropzone resting background', descriptionZh: '上传拖拽区默认背景色' },
  { component: 'Upload', token: 'dropzoneHoverBg', cssVar: '--svadmin-upload-dropzone-hover-bg', fallback: 'var(--svadmin-fill-3, var(--muted))', description: 'Upload drag dropzone hover background', descriptionZh: '上传拖拽区悬停背景色' },
  { component: 'Upload', token: 'dropzoneBorderColor', cssVar: '--svadmin-upload-dropzone-border-color', fallback: 'var(--border)', description: 'Upload drag dropzone dashed border color', descriptionZh: '上传拖拽区边框色' },
  { component: 'Upload', token: 'radius', cssVar: '--svadmin-upload-radius', fallback: 'var(--border-radius-small, 2px)', description: 'Upload dropzone & file row border radius', descriptionZh: '上传区域与文件项圆角' },
  { component: 'Upload', token: 'itemBg', cssVar: '--svadmin-upload-item-bg', fallback: 'var(--svadmin-fill-1, var(--muted))', description: 'Uploaded file list row background', descriptionZh: '上传文件列表项背景色' },

  // Notification
  { component: 'Notification', token: 'bg', cssVar: '--svadmin-notification-bg', fallback: 'var(--card)', description: 'Notification card surface background', descriptionZh: '通知提醒卡片背景色' },
  { component: 'Notification', token: 'borderColor', cssVar: '--svadmin-notification-border-color', fallback: 'var(--border)', description: 'Notification card border color', descriptionZh: '通知提醒卡片边框色' },
  { component: 'Notification', token: 'radius', cssVar: '--svadmin-notification-radius', fallback: 'var(--radius)', description: 'Notification card border radius', descriptionZh: '通知提醒卡片圆角' },
  { component: 'Notification', token: 'width', cssVar: '--svadmin-notification-width', fallback: '340px', description: 'Notification card width', descriptionZh: '通知提醒卡片宽度' },
  { component: 'Notification', token: 'padding', cssVar: '--svadmin-notification-padding', fallback: '20px', description: 'Notification card padding', descriptionZh: '通知提醒卡片内边距' },

  // Descriptions
  { component: 'Descriptions', token: 'labelColor', cssVar: '--svadmin-descriptions-label-color', fallback: 'var(--muted-foreground)', description: 'Descriptions field label text color', descriptionZh: '描述列表标签文字颜色' },
  { component: 'Descriptions', token: 'contentColor', cssVar: '--svadmin-descriptions-content-color', fallback: 'var(--foreground)', description: 'Descriptions field value text color', descriptionZh: '描述列表内容文字颜色' },
  { component: 'Descriptions', token: 'borderColor', cssVar: '--svadmin-descriptions-border-color', fallback: 'var(--border)', description: 'Bordered descriptions cell divider color', descriptionZh: '带边框描述列表分割线颜色' },
  { component: 'Descriptions', token: 'headerBg', cssVar: '--svadmin-descriptions-header-bg', fallback: 'color-mix(in oklch, var(--muted) 40%, transparent)', description: 'Bordered descriptions label cell background', descriptionZh: '带边框描述列表标签单元格背景色' },

  // Avatar
  { component: 'Avatar', token: 'bg', cssVar: '--svadmin-avatar-bg', fallback: 'var(--svadmin-fill-4, var(--muted))', description: 'Avatar fallback surface background', descriptionZh: '头像占位默认背景色' },
  { component: 'Avatar', token: 'color', cssVar: '--svadmin-avatar-color', fallback: 'var(--foreground)', description: 'Avatar fallback text color', descriptionZh: '头像占位默认文字颜色' },
  { component: 'Avatar', token: 'size', cssVar: '--svadmin-avatar-size', fallback: '2.5rem', description: 'Default avatar dimension', descriptionZh: '默认尺寸头像宽高' },
  { component: 'Avatar', token: 'squareRadius', cssVar: '--svadmin-avatar-square-radius', fallback: 'var(--radius-md)', description: 'Square avatar border radius', descriptionZh: '方形头像圆角' },

  // Breadcrumb
  { component: 'Breadcrumb', token: 'itemColor', cssVar: '--svadmin-breadcrumb-item-color', fallback: 'var(--muted-foreground)', description: 'Breadcrumb ancestor item text color', descriptionZh: '面包屑常规项文字颜色' },
  { component: 'Breadcrumb', token: 'lastItemColor', cssVar: '--svadmin-breadcrumb-last-item-color', fallback: 'var(--foreground)', description: 'Breadcrumb active current-page text color', descriptionZh: '面包屑当前页文字颜色' },
  { component: 'Breadcrumb', token: 'linkHoverBg', cssVar: '--svadmin-breadcrumb-link-hover-bg', fallback: 'var(--svadmin-fill-2, var(--muted))', description: 'Breadcrumb link hover background', descriptionZh: '面包屑链接悬停背景色' },
  { component: 'Breadcrumb', token: 'linkHoverColor', cssVar: '--svadmin-breadcrumb-link-hover-color', fallback: 'var(--link-6, var(--primary))', description: 'Breadcrumb link hover text color', descriptionZh: '面包屑链接悬停文字颜色' },
  { component: 'Breadcrumb', token: 'fontSize', cssVar: '--svadmin-breadcrumb-font-size', fallback: 'var(--svadmin-text-body)', description: 'Breadcrumb font size', descriptionZh: '面包屑字号' },

  // Rate
  { component: 'Rate', token: 'starColor', cssVar: '--svadmin-rate-star-color', fallback: 'var(--color-gold-6, var(--warning))', description: 'Filled rating star color', descriptionZh: '评分高亮星标颜色' },
  { component: 'Rate', token: 'starBg', cssVar: '--svadmin-rate-star-bg', fallback: 'var(--muted-foreground)', description: 'Unfilled rating star color', descriptionZh: '评分未选中星标颜色' },
  { component: 'Rate', token: 'starSize', cssVar: '--svadmin-rate-star-size', fallback: '32px', description: 'Default rating star button dimension', descriptionZh: '评分默认星标按钮尺寸' },
  { component: 'Rate', token: 'starGap', cssVar: '--svadmin-rate-star-gap', fallback: '2px', description: 'Spacing between rating stars', descriptionZh: '评分星标间距' },

  // Statistic
  { component: 'Statistic', token: 'titleColor', cssVar: '--svadmin-statistic-title-color', fallback: 'var(--muted-foreground)', description: 'Statistic label text color', descriptionZh: '统计数值标题文字颜色' },
  { component: 'Statistic', token: 'titleFontSize', cssVar: '--svadmin-statistic-title-font-size', fallback: 'var(--svadmin-text-body)', description: 'Statistic label font size', descriptionZh: '统计数值标题字号' },
  { component: 'Statistic', token: 'valueColor', cssVar: '--svadmin-statistic-value-color', fallback: 'var(--foreground)', description: 'Statistic value text color', descriptionZh: '统计数值正文颜色' },
  { component: 'Statistic', token: 'valueFontSize', cssVar: '--svadmin-statistic-value-font-size', fallback: '1.625rem', description: 'Statistic value font size', descriptionZh: '统计数值正文字号' },

  // Skeleton
  { component: 'Skeleton', token: 'bg', cssVar: '--svadmin-skeleton-bg', fallback: 'var(--svadmin-fill-2, var(--muted))', description: 'Skeleton placeholder base background', descriptionZh: '骨架屏基础占位背景色' },
  { component: 'Skeleton', token: 'shimmerColor', cssVar: '--svadmin-skeleton-shimmer-color', fallback: 'var(--svadmin-fill-3, var(--border))', description: 'Skeleton animated shimmer highlight color', descriptionZh: '骨架屏流光高亮颜色' },
  { component: 'Skeleton', token: 'radius', cssVar: '--svadmin-skeleton-radius', fallback: 'var(--border-radius-small, 2px)', description: 'Skeleton block border radius', descriptionZh: '骨架屏圆角' },

  // ProTable
  { component: 'ProTable', token: 'toolbarBg', cssVar: '--svadmin-pro-table-toolbar-bg', fallback: 'var(--card)', description: 'ProTable toolbar surface background', descriptionZh: '高级表格工具栏背景色' },
  { component: 'ProTable', token: 'toolbarPadding', cssVar: '--svadmin-pro-table-toolbar-padding', fallback: '0.75rem 1rem', description: 'ProTable toolbar padding', descriptionZh: '高级表格工具栏内边距' },
  { component: 'ProTable', token: 'filterBarBg', cssVar: '--svadmin-pro-table-filter-bar-bg', fallback: 'var(--svadmin-fill-1, var(--muted))', description: 'ProTable query filter bar background', descriptionZh: '高级表格筛选栏背景色' },
  { component: 'ProTable', token: 'batchBarBg', cssVar: '--svadmin-pro-table-batch-bar-bg', fallback: 'var(--accent)', description: 'ProTable batch selection bar background', descriptionZh: '高级表格批量操作栏背景色' },

  // ProForm
  { component: 'ProForm', token: 'groupBg', cssVar: '--svadmin-pro-form-group-bg', fallback: 'var(--card)', description: 'ProForm section group background', descriptionZh: '高级表单分组背景色' },
  { component: 'ProForm', token: 'groupGap', cssVar: '--svadmin-pro-form-group-gap', fallback: '1rem', description: 'ProForm field group spacing', descriptionZh: '高级表单分组间距' },
  { component: 'ProForm', token: 'footerBarBg', cssVar: '--svadmin-pro-form-footer-bar-bg', fallback: 'var(--card)', description: 'ProForm sticky footer toolbar background', descriptionZh: '高级表单底部操作栏背景色' },

  // ProCard
  { component: 'ProCard', token: 'headerBg', cssVar: '--svadmin-pro-card-header-bg', fallback: 'transparent', description: 'ProCard header background', descriptionZh: '高级卡片头部背景色' },
  { component: 'ProCard', token: 'splitColor', cssVar: '--svadmin-pro-card-split-color', fallback: 'var(--border)', description: 'ProCard split divider color', descriptionZh: '高级卡片分栏分割线颜色' },
  { component: 'ProCard', token: 'checkedBorderColor', cssVar: '--svadmin-pro-card-checked-border-color', fallback: 'var(--primary)', description: 'CheckCard selected border color', descriptionZh: '可选卡片选中边框色' },

  // PageContainer
  { component: 'PageContainer', token: 'headerBg', cssVar: '--svadmin-page-container-header-bg', fallback: 'var(--card)', description: 'PageContainer header background', descriptionZh: '页面容器页头背景色' },
  { component: 'PageContainer', token: 'contentPadding', cssVar: '--svadmin-page-container-content-padding', fallback: '1.25rem', description: 'PageContainer body content padding', descriptionZh: '页面容器内容区内边距' },
  { component: 'PageContainer', token: 'footerToolbarShadow', cssVar: '--svadmin-page-container-footer-toolbar-shadow', fallback: 'var(--shadow-overlay)', description: 'PageContainer fixed footer toolbar elevation shadow', descriptionZh: '页面容器底部固定栏阴影' },

  // ApprovalCenter
  { component: 'ApprovalCenter', token: 'nodeBg', cssVar: '--svadmin-approval-center-node-bg', fallback: 'var(--card)', description: 'Approval workflow node background', descriptionZh: '审批流节点背景色' },
  { component: 'ApprovalCenter', token: 'nodePendingColor', cssVar: '--svadmin-approval-center-node-pending-color', fallback: 'var(--warning)', description: 'Pending approval status accent color', descriptionZh: '待审批节点状态主色' },
  { component: 'ApprovalCenter', token: 'nodeApprovedColor', cssVar: '--svadmin-approval-center-node-approved-color', fallback: 'var(--success)', description: 'Approved node status accent color', descriptionZh: '已通过节点状态主色' },

  // KanbanBoard
  { component: 'KanbanBoard', token: 'laneBg', cssVar: '--svadmin-kanban-board-lane-bg', fallback: 'var(--svadmin-fill-1, var(--muted))', description: 'Kanban swimlane column background', descriptionZh: '看板泳道背景色' },
  { component: 'KanbanBoard', token: 'cardBg', cssVar: '--svadmin-kanban-board-card-bg', fallback: 'var(--card)', description: 'Kanban task card surface background', descriptionZh: '看板任务卡片背景色' },
  { component: 'KanbanBoard', token: 'laneWidth', cssVar: '--svadmin-kanban-board-lane-width', fallback: '18rem', description: 'Default Kanban lane width', descriptionZh: '看板泳道默认宽度' },

  // GanttChart
  { component: 'GanttChart', token: 'barBg', cssVar: '--svadmin-gantt-chart-bar-bg', fallback: 'var(--primary)', description: 'Gantt task bar primary fill color', descriptionZh: '甘特图任务条主填充色' },
  { component: 'GanttChart', token: 'milestoneColor', cssVar: '--svadmin-gantt-chart-milestone-color', fallback: 'var(--warning)', description: 'Gantt milestone diamond color', descriptionZh: '甘特图里程碑颜色' },
  { component: 'GanttChart', token: 'gridLineColor', cssVar: '--svadmin-gantt-chart-grid-line-color', fallback: 'var(--border)', description: 'Gantt timeline grid divider color', descriptionZh: '甘特图时间网格线颜色' },

  // PivotTable
  { component: 'PivotTable', token: 'cornerBg', cssVar: '--svadmin-pivot-table-corner-bg', fallback: 'var(--muted)', description: 'PivotTable dimension corner cell background', descriptionZh: '透视表角标区背景色' },
  { component: 'PivotTable', token: 'subtotalBg', cssVar: '--svadmin-pivot-table-subtotal-bg', fallback: 'var(--svadmin-fill-1, var(--muted))', description: 'PivotTable subtotal & grand total cell background', descriptionZh: '透视表小计与总计背景色' },

  // Surface
  { component: 'Surface', token: 'canvasBg', cssVar: '--svadmin-surface-canvas-bg', fallback: 'var(--background)', description: 'Generative Surface root canvas background', descriptionZh: '生成式画布容器背景色' },
  { component: 'Surface', token: 'widgetBg', cssVar: '--svadmin-surface-widget-bg', fallback: 'var(--card)', description: 'Generative Surface widget card background', descriptionZh: '生成式画布组件卡片背景色' },
  { component: 'Surface', token: 'widgetRadius', cssVar: '--svadmin-surface-widget-radius', fallback: 'var(--radius)', description: 'Generative Surface widget card border radius', descriptionZh: '生成式画布组件圆角' },

  // Splitter
  { component: 'Splitter', token: 'barBg', cssVar: '--svadmin-splitter-bar-bg', fallback: 'var(--border)', description: 'Splitter resize gutter bar color', descriptionZh: '分隔面板拖拽条默认颜色' },
  { component: 'Splitter', token: 'barHoverBg', cssVar: '--svadmin-splitter-bar-hover-bg', fallback: 'var(--primary)', description: 'Splitter resize gutter hover/active color', descriptionZh: '分隔面板拖拽条悬停高亮色' },
  { component: 'Splitter', token: 'barSize', cssVar: '--svadmin-splitter-bar-size', fallback: '4px', description: 'Splitter resize gutter thickness', descriptionZh: '分隔面板拖拽条厚度' },

  // Tour
  { component: 'Tour', token: 'bg', cssVar: '--svadmin-tour-bg', fallback: 'var(--popover)', description: 'Tour guide step card background', descriptionZh: '漫游式引导卡片背景色' },
  { component: 'Tour', token: 'maskColor', cssVar: '--svadmin-tour-mask-color', fallback: 'var(--svadmin-mask, color-mix(in oklab, CanvasText 45%, transparent))', description: 'Tour spotlight overlay mask color', descriptionZh: '漫游式引导遮罩颜色' },
  { component: 'Tour', token: 'radius', cssVar: '--svadmin-tour-radius', fallback: 'var(--radius-md)', description: 'Tour guide card border radius', descriptionZh: '漫游式引导卡片圆角' },

  // Watermark
  { component: 'Watermark', token: 'fontColor', cssVar: '--svadmin-watermark-font-color', fallback: 'color-mix(in oklab, var(--foreground, CanvasText) 16%, transparent)', description: 'Watermark text stamp color', descriptionZh: '水印文字颜色' },
  { component: 'Watermark', token: 'fontSize', cssVar: '--svadmin-watermark-font-size', fallback: '14px', description: 'Watermark text font size', descriptionZh: '水印文字字号' },
]);

export { normalizeComponentTokenVar } from './theme-token-constants.js';
