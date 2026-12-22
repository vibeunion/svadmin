// @svadmin/ui/primitives — 基础 UI 原语、布局原语与交互反馈服务

export { surfaceDesignContract } from '../design-contract.js';
export type { AdminPageFamily, AdminPageState, SurfaceDensity, SurfaceTone } from '../design-contract.js';
export {
  designSystemComponents,
  type DesignComponentContract,
  type DesignComponentId,
  type DesignComponentState,
} from '../design-system-components.js';
export { metricSurfaceClasses, tableSurfaceClasses } from '../design-system.js';
export { cn } from '../utils.js';

// Core base primitives (shadcn-svelte + svadmin)
export { Button, buttonVariants } from '../components/ui/button/index.js';
export { default as TooltipButton } from '../components/TooltipButton.svelte';
export { Input } from '../components/ui/input/index.js';
export { default as InputGroup } from '../components/InputGroup.svelte';
export type { InputGroupProps } from '../components/InputGroup.svelte';
export { Textarea } from '../components/ui/textarea/index.js';
export { Select } from '../components/ui/select/index.js';
export { Switch } from '../components/ui/switch/index.js';
export { Checkbox } from '../components/ui/checkbox/index.js';
export { default as CheckboxGroup, type CheckboxGroupOption } from '../components/CheckboxGroup.svelte';
export { Badge } from '../components/ui/badge/index.js';
export { default as Tag } from '../components/Tag.svelte';
export { Separator } from '../components/ui/separator/index.js';
export { default as Divider, type DividerProps } from '../components/Divider.svelte';
export { default as Link } from '../components/Link.svelte';
export { default as Title, type TitleLevel } from '../components/Typography.svelte';
export { Typography } from '../components/typography-compound.js';
export { default as Text } from '../components/Text.svelte';
export { default as TypographyEllipsis } from '../components/TypographyEllipsis.svelte';
export { default as TypographyText, default as Paragraph, type TypographyType, type TypographyCopyableConfig, type TypographyEditableConfig } from '../components/TypographyText.svelte';
export { default as EllipsisText, type EllipsisTextProps } from '../components/EllipsisText.svelte';
export { default as CopyableText, type CopyableTextProps } from '../components/CopyableText.svelte';
export { default as CopyButton } from '../components/CopyButton.svelte';
export { default as Icon } from '../components/Icon.svelte';
export { default as Spin } from '../components/Spin.svelte';
export { default as EmptyState, default as Empty } from '../components/EmptyState.svelte';
export { default as Result } from '../components/Result.svelte';
export { Avatar, type AvatarShape } from '../components/ui/avatar/index.js';
export { Skeleton } from '../components/skeleton-compound.js';
export {
  Avatar as SkeletonAvatarPart,
  Button as SkeletonButtonPart,
  Input as SkeletonInputPart,
  Table as SkeletonTablePart,
  Form as SkeletonFormPart,
  SkeletonAvatar,
  SkeletonButton,
  SkeletonInput,
  SkeletonTable,
  SkeletonForm,
  type SkeletonProps,
  type SkeletonTextProps,
  type SkeletonImageProps,
  type SkeletonAvatarProps,
  type SkeletonButtonProps,
  type SkeletonInputProps,
  type SkeletonTableProps,
  type SkeletonFormProps,
} from '../components/ui/skeleton/index.js';
export { Progress } from '../components/ui/progress/index.js';
export { Label } from '../components/ui/label/index.js';
export { Command } from '../components/ui/command/index.js';

// Overlays & feedback
export * as Sheet from '../components/ui/sheet/index.js';
export { Drawer } from '../components/drawer-compound.js';
export * as Alert from '../components/ui/alert/index.js';
export * as Card from '../components/ui/card/index.js';
export * as Dialog from '../components/ui/dialog/index.js';
export * as AlertDialog from '../components/ui/alert-dialog/index.js';
export * as Table from '../components/ui/table/index.js';
export * as Tabs from '../components/ui/tabs/index.js';
export * as Tooltip from '../components/ui/tooltip/index.js';
export * as DropdownMenu from '../components/ui/dropdown-menu/index.js';
export * as Dropdown from '../components/ui/dropdown-menu/index.js';
export * as Breadcrumb from '../components/ui/breadcrumb/index.js';
export * as Pagination from '../components/ui/pagination/index.js';
export * as ContextMenuPrimitive from '../components/ui/context-menu/index.js';
export * as NavigationMenu from '../components/ui/navigation-menu/index.js';
export * as Collapsible from '../components/ui/collapsible/index.js';
export * as Popover from '../components/ui/popover/index.js';
export { default as Popconfirm } from '../components/Popconfirm.svelte';
export { default as ConfirmDialog } from '../components/ConfirmDialog.svelte';
export { default as ConfirmDialogHost } from '../components/ConfirmDialogHost.svelte';
export {
  confirmDialog,
  createConfirmDialogController,
  provideConfirmDialogController,
  useConfirmDialogController,
  bindConfirmDialogRoot,
  type ConfirmDialogOptions,
  type ConfirmDialogRequest,
  type ConfirmDialogController,
  type ConfirmDialogFacade,
  type ConfirmDialogVariant,
} from '../confirm-dialog.svelte.js';
export { default as Toast } from '../components/Toast.svelte';
export { default as NotificationHost } from '../components/NotificationHost.svelte';
export {
  notification,
  notification as Notification,
  getNotifications,
  closeNotification,
  closeNotificationByKey,
  clearNotifications,
  createNotificationController,
  provideNotificationController,
  useNotificationController,
  type NotificationOptions,
  type NotificationRecord,
  type NotificationTone,
  type NotificationController,
} from '../notifications.svelte.js';
export { toast, toast as message, toast as Message } from '@svadmin/core';
import { toast as _svadminToast } from '@svadmin/core';
export function useMessage() {
  return _svadminToast;
}

// Layout & navigation primitives
export { default as Space } from '../components/Space.svelte';
export { default as SpaceCompact, type SpaceCompactProps } from '../components/SpaceCompact.svelte';
export { default as Flex, type FlexProps, type FlexGap } from '../components/Flex.svelte';
export { default as Grid } from '../components/Grid.svelte';
export { default as GridCell, default as GridItem } from '../components/GridCell.svelte';
export { default as Row } from '../components/Row.svelte';
export { default as Col } from '../components/Col.svelte';
export { default as Affix } from '../components/Affix.svelte';
export { default as Anchor, type AnchorItem } from '../components/Anchor.svelte';
export { default as BackTop } from '../components/BackTop.svelte';
export { FloatButton } from '../components/float-button-compound.js';
export { default as FloatButtonGroup, type FloatButtonGroupProps, type FloatButtonPosition, type FloatButtonShape } from '../components/FloatButtonGroup.svelte';
export { default as Breadcrumbs, type BreadcrumbItem } from '../components/Breadcrumbs.svelte';
export { default as Menu, type MenuEntry } from '../components/Menu.svelte';
export { default as Collapse, type CollapseItem } from '../components/Collapse.svelte';
export { default as Carousel } from '../components/Carousel.svelte';
export { default as Timeline, type TimelineEntry } from '../components/Timeline.svelte';
export { Steps } from '../components/steps-compound.js';
export type { StepItem } from '../components/Steps.svelte';
export { default as Statistic } from '../components/Statistic.svelte';
export { default as Countdown } from '../components/Countdown.svelte';
export { default as ResizeBox } from '../components/ResizeBox.svelte';
export { default as Overflow } from '../components/Overflow.svelte';
export { default as EditableTabs, type EditableTabItem } from '../components/EditableTabs.svelte';
export { default as SplitPaneLayout, default as Split } from '../components/SplitPaneLayout.svelte';
export { default as ItemList, default as List } from '../components/ItemList.svelte';
export { ListItem, type ListItem as ListItemType, type ListItemData } from '../components/list-item-exports.js';
export { default as ListItemMeta } from '../components/ListItemMeta.svelte';
export { default as Image } from '../components/Image.svelte';
export { default as ImagePreview, type PreviewImage } from '../components/ImagePreview.svelte';
export { default as ImagePreviewGroup } from '../components/ImagePreviewGroup.svelte';
export { default as ImageCropper } from '../components/ImageCropper.svelte';
export { default as Watermark, default as WaterMark } from '../components/Watermark.svelte';
export { default as WatermarkContainer, default as AntiTamperWatermark, type WatermarkContainerProps } from '../components/WatermarkContainer.svelte';
export { default as ContextMenu, type ContextMenuProps, type ContextMenuItem } from '../components/ContextMenu.svelte';
export { default as Tour, default as TourGuide, type TourStep, type TourStep as TourGuideStep } from '../components/Tour.svelte';

// Input controls
export { default as SegmentedControl, default as Segmented, type SegmentedControlOption, type SegmentedControlOption as SegmentedOption } from '../components/SegmentedControl.svelte';
export { default as RadioGroup, default as Radio, type RadioGroupOption } from '../components/RadioGroup.svelte';
export { default as TagsInput, default as InputTag } from '../components/TagsInput.svelte';
export { default as Slider } from '../components/Slider.svelte';
export { default as RangeSlider, type RangeSliderValue } from '../components/RangeSlider.svelte';
export { default as ColorPicker, type ColorPickerSize, type ColorPickerPresetGroup } from '../components/ColorPicker.svelte';
export type { ColorPickerMode, GradientStop, LinearGradientValue } from '../components/color-picker-utils.js';
export type { ColorFormat } from '../components/color-picker-utils.js';
export { default as Rate } from '../components/Rate.svelte';
export { default as AutoComplete, type AutoCompleteOption } from '../components/AutoComplete.svelte';
export { default as MentionsInput, default as Mentions, default as Mention, type MentionOption } from '../components/MentionsInput.svelte';
export { default as PasswordInput } from '../components/PasswordInput.svelte';
export { default as NumericInput } from '../components/NumericInput.svelte';
export { default as NumberInput } from '../components/NumberInput.svelte';
export { default as InputNumber } from '../components/NumberInput.svelte';
export { default as MoneyInput } from '../components/MoneyInput.svelte';
export { default as PercentInput } from '../components/PercentInput.svelte';
export { default as PhoneInput } from '../components/PhoneInput.svelte';
export { default as OtpInput, default as VerificationCode, type OtpInputProps } from '../components/OtpInput.svelte';
export { default as DateTimeInput, type DateTimeInputMode } from '../components/DateTimeInput.svelte';
export { default as DateRangeInput, type DateRangeInputValue, type DateRangePreset } from '../components/DateRangeInput.svelte';
export { default as DatePicker, type DatePickerProps, type DatePickerMode, type DatePreset } from '../components/DatePicker.svelte';
export { default as DateRangePicker, type DateRangePickerProps } from '../components/DateRangePicker.svelte';
export { default as DateTimeRangePicker, type DateTimeRangePickerProps } from '../components/DateTimeRangePicker.svelte';
export { default as TimePicker, type TimePickerProps } from '../components/TimePicker.svelte';
export { default as TimePickerPanel } from '../components/TimePickerPanel.svelte';
export { default as TimeRangePicker, type TimeRangeValue } from '../components/TimeRangePicker.svelte';
export { default as DateTimePicker, type DateTimePickerProps } from '../components/DateTimePicker.svelte';
export { default as DigitRangeInput, type DigitRangeValue } from '../components/DigitRangeInput.svelte';
export { default as OverflowList } from '../components/OverflowList.svelte';
export { default as Splitter } from '../components/Splitter.svelte';
export { default as SplitterPanel } from '../components/SplitterPanel.svelte';
export { default as Masonry, type MasonryBreakpoints } from '../components/Masonry.svelte';
export { default as Calendar, type CalendarEvent } from '../components/Calendar.svelte';
export { default as Tree, type TreeNode, type TreeCheckInfo, type TreeDragInfo } from '../components/Tree.svelte';
export { default as TreeSelect, type TreeSelectOption } from '../components/TreeSelect.svelte';
export { default as Cascader, type CascaderOption, type CascaderPath } from '../components/Cascader.svelte';
export type { CheckedStrategy } from '../components/tree-utils.js';
export { default as Transfer, type TransferItem, type TransferBodyContext } from '../components/Transfer.svelte';
export { default as TableTransfer } from '../components/TableTransfer.svelte';
export { FileUpload, Upload } from '../components/FileUpload.js';
export type { UploadItem, UploadItemStatus, UploadSession } from '../components/FileUpload.svelte';
export { default as CommentThread, default as Comment, type CommentItem } from '../components/CommentThread.svelte';

// Global config provider & actions
export { default as ConfigProvider } from '../components/ConfigProvider.svelte';
export {
  useComponentConfig,
  hasComponentConfig,
  resolvePopupContainer,
  useRenderEmpty,
  useEffectGlobalNotice,
  type ComponentConfig,
  type ComponentPropDefaults,
  type ControlVariant,
  type EmptyStateDefaults,
  type PaginationDefaults,
  type GetPopupContainer,
} from '../components/component-config.js';
export { clickOutside, shortcut, intersect, copyOnClick } from '../actions.js';
export { intentPreload, preloadModule, resetIntentPreloads, INTENT_PRELOAD_BUDGET, type IntentPreloadParams } from '../intent-preload.js';
export { useAdminFeedback, useAppFeedback, type AdminFeedback } from '../admin-feedback.svelte.js';
export { default as InputSearch } from '../components/InputSearch.svelte';
export { default as ButtonGroup } from '../components/ButtonGroup.svelte';
export { CardMeta, CardGrid } from '../components/ui/card/index.js';
export { default as DropdownButton, type DropdownButtonItem } from '../components/DropdownButton.svelte';
export { default as CheckableTag } from '../components/CheckableTag.svelte';
export { default as DirectoryTree } from '../components/DirectoryTree.svelte';
export { default as StatisticTimer } from '../components/StatisticTimer.svelte';
export { default as FloatButtonBackTop } from '../components/FloatButtonBackTop.svelte';
export { default as RadioItem } from '../components/RadioItem.svelte';
export { default as TypographyParagraph } from '../components/TypographyParagraph.svelte';
export { default as App } from '../components/App.svelte';
export { useApp, provideAppContext, type AppContextValue } from '../components/app-context.svelte.js';
export { modalConfirm, useModal, createModalController, provideModalController, type ModalConfirmOptions, type ModalConfirmKind } from '../components/modal-confirm.svelte.js';
export { default as Trigger } from '../components/Trigger.svelte';
export { useBreakpoint, type BreakpointKey, type BreakpointMap } from '../breakpoint.svelte.js';
export { LayoutPrimitive, LayoutPrimitive as AppLayout } from '../components/LayoutPrimitive.js';
export { default as LayoutHeader } from '../components/LayoutHeader.svelte';
export { default as LayoutSider } from '../components/LayoutSider.svelte';
export { default as LayoutContent } from '../components/LayoutContent.svelte';
export { default as LayoutFooter } from '../components/LayoutFooter.svelte';
export { default as RichSelect, type SelectLabeledValue, type RichSelectValue } from '../components/RichSelect.svelte';
export { type RichSelectMode, type RichSelectSize, type RichSelectStatus, type SelectFieldNames, type SelectOptionInput, type SelectOptionItem } from '../components/select-utils.js';
export { default as Form } from '../components/Form.svelte';
export { default as FormItem } from '../components/FormItem.svelte';
export { useForm, useWatch, type FormInstance, type FormWatchHandle, type FormColSpec, type FormLayout, type FormRequiredSymbol, type FormRule } from '../components/form-context.svelte.js';
export {
  COMPONENT_TOKEN_REGISTRY,
  normalizeComponentTokenVar,
  type ComponentTokenGroup,
  type ComponentTokenSpec,
} from '../component-tokens.js';
export { default as StatusIllustration, type StatusIllustrationKind } from '../components/illustrations/StatusIllustration.svelte';
export {
  default as InputPair,
  type InputPairValue,
  type InputPairSize,
  type InputPairStatus,
  type InputPairProps,
} from '../components/InputPair.svelte';
export {
  default as DataTable,
  type DataTableAlign,
  type DataTableSortOrder,
  type DataTableSize,
  type DataTableFilterOption,
  type DataTableColumn,
  type DataTableRowSelection,
  type DataTableExpandable,
  type DataTablePaginationConfig,
  type DataTableScrollConfig,
  type DataTableLocale,
  type DataTableSorterState,
  type DataTableBorderedConfig,
} from '../components/DataTable.svelte';
export { default as CascaderPanel } from '../components/CascaderPanel.svelte';
export { default as TreeTransfer, type TreeTransferItem, type TreeTransferProps } from '../components/TreeTransfer.svelte';
export { default as MenuItem } from '../components/MenuItem.svelte';
export { default as SubMenu } from '../components/SubMenu.svelte';
export { default as MenuItemGroup } from '../components/MenuItemGroup.svelte';
export { default as CollapseItemPanel } from '../components/CollapseItem.svelte';
export { default as TimelineItem } from '../components/TimelineItem.svelte';
export { default as AnchorLink } from '../components/AnchorLink.svelte';
export { default as SkeletonImage } from '../components/SkeletonImage.svelte';
export { default as SkeletonNode, type SkeletonNodeProps } from '../components/SkeletonNode.svelte';
export { ScrollArea, ScrollArea as Scrollbar } from '../components/ui/scroll-area/index.js';
export type {
  ScrollAreaType,
  ScrollAreaOrientation,
  ScrollSize,
} from '../components/ui/scroll-area/scroll-area.svelte';
export * from '../r4-exports.js';
export {
  DEFAULT_ISO_DATE_ADAPTER,
  registerDateAdapter,
  getDateAdapter,
  resetDateAdapter,
  type DateAdapter,
} from '../components/date-adapter.js';
export * from '../horizon9-exports.js';
