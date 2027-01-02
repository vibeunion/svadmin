/**
 * Horizon-82..83: Zero-runtime Tailwind CSS v4 arbitrary-variable token bindings
 * replacing legacy global selector overrides in `styles/component-tokens.css`.
 */
export const svadminComponentTokenClasses = {
  sidebar:
    '[.layout-clean-flat_&]:border-e [.layout-clean-flat_&]:border-sidebar-border [.layout-clean-flat_&]:bg-[var(--svadmin-menu-bg,var(--sidebar))]',
  sidebarItem:
    '[.layout-clean-flat_&]:min-h-[var(--svadmin-menu-item-height,2.5rem)] [.layout-clean-flat_&]:rounded-[var(--svadmin-menu-item-radius,var(--border-radius-small,2px))] [.layout-clean-flat_&]:text-[var(--svadmin-menu-item-color,var(--sidebar-foreground))] [.layout-clean-flat_&]:hover:bg-[var(--svadmin-menu-item-hover-bg,var(--svadmin-fill-2,var(--muted)))]',
  sidebarItemActive:
    '[.layout-clean-flat_&]:bg-[var(--svadmin-menu-item-active-bg,var(--svadmin-fill-2,var(--muted)))] [.layout-clean-flat_&]:text-[var(--svadmin-menu-item-active-color,var(--primary))]',
  dropdownContent:
    'bg-[var(--svadmin-dropdown-bg,var(--popover))] border-[var(--svadmin-dropdown-border-color,var(--svadmin-fill-3,var(--border)))] rounded-[var(--svadmin-dropdown-radius,var(--radius))] shadow-[var(--svadmin-dropdown-shadow,var(--svadmin-shadow-popup,var(--svadmin-shadow-overlay)))]',
  dropdownItem:
    '[.layout-clean-flat_&]:min-h-[var(--svadmin-select-option-height,2.25rem)] [.layout-clean-flat_&]:data-[selected=true]:bg-[var(--svadmin-select-option-selected-bg,var(--accent))] [.layout-clean-flat_&]:hover:bg-[var(--svadmin-dropdown-item-hover-bg,var(--svadmin-select-option-hover-bg,var(--muted)))] [.layout-clean-flat_&]:focus:bg-[var(--svadmin-dropdown-item-hover-bg,var(--svadmin-select-option-hover-bg,var(--muted)))] [.layout-clean-flat_&]:hover:text-foreground [.layout-clean-flat_&]:focus:text-foreground',
  richSelectTrigger:
    '[.layout-clean-flat_&]:not-data-[variant=outlined]:not-data-[variant=borderless]:not-data-[variant=underlined]:enabled:not-aria-disabled:hover:bg-[var(--svadmin-select-hover-bg,var(--svadmin-fill-3,var(--border)))]',
  richSelectOption:
    '[.layout-clean-flat_&]:aria-selected:bg-[var(--svadmin-select-option-selected-bg,var(--accent))]',
  tableHead:
    'h-[var(--svadmin-table-header-height,var(--svadmin-table-head-h))] bg-[var(--svadmin-table-header-bg,var(--svadmin-fill-2,var(--muted)))] text-[var(--svadmin-table-header-color,var(--foreground))] border-b-[var(--svadmin-table-border-color,var(--border))]',
  tableCell:
    'h-[var(--svadmin-table-row-height,var(--svadmin-row-h))] bg-[var(--svadmin-table-row-bg,var(--card))] border-b-[var(--svadmin-table-border-color,var(--border))] text-[length:var(--svadmin-table-cell-font-size,var(--svadmin-text-body))] [[data-svadmin-table-row]:hover_&]:bg-[var(--svadmin-table-row-hover-bg,var(--svadmin-fill-1,var(--background)))] [.svadmin-table-row:hover_&]:bg-[var(--svadmin-table-row-hover-bg,var(--svadmin-fill-1,var(--background)))] [[data-svadmin-table-row][data-state=selected]_&]:bg-[var(--svadmin-table-row-selected-bg,var(--accent))] [.svadmin-table-row[data-state=selected]_&]:bg-[var(--svadmin-table-row-selected-bg,var(--accent))]',
  tag: 'rounded-[var(--svadmin-tag-radius,var(--border-radius-small,2px))] min-h-[var(--svadmin-tag-height,1.5rem)]',
  paginationLink:
    'in-[[data-svadmin-pagination]]:min-w-[var(--svadmin-pagination-item-size,var(--svadmin-control-h))] in-[[data-svadmin-pagination]]:h-[var(--svadmin-pagination-item-size,var(--svadmin-control-h))] in-[[data-svadmin-pagination]]:rounded-[var(--svadmin-pagination-item-radius,var(--border-radius-small,2px))] in-[[data-svadmin-pagination]]:aria-[current=page]:bg-[var(--svadmin-pagination-item-active-bg,var(--primary-light-1,var(--accent)))] in-[[data-svadmin-pagination]]:aria-[current=page]:text-[var(--svadmin-pagination-item-active-color,var(--primary))]',
  fieldLabel:
    'text-[var(--svadmin-form-label-color,var(--foreground))] text-[length:var(--svadmin-form-label-font-size,var(--svadmin-text-body))]',
  transferPanel:
    'bg-[var(--svadmin-transfer-panel-bg,var(--card))] border-[var(--svadmin-transfer-panel-border-color,var(--border))] h-[var(--svadmin-transfer-panel-height,18rem)]',
  transferRow:
    'data-[selected=true]:bg-[var(--svadmin-transfer-item-selected-bg,color-mix(in_oklch,var(--primary)_10%,transparent))]',
  tooltipContent:
    'not-data-[color]:bg-[var(--svadmin-tooltip-bg,var(--svadmin-ink))] not-data-[color]:rounded-[var(--svadmin-tooltip-radius,var(--border-radius-small,2px))] not-data-[color]:[&_.svadmin-tooltip-arrow]:bg-[var(--svadmin-tooltip-bg,var(--svadmin-ink))]',
  alertRoot:
    'rounded-[var(--svadmin-alert-radius,var(--border-radius-small,2px))] py-[var(--svadmin-alert-padding-block,8px)] not-data-[closable]:px-[var(--svadmin-alert-padding-inline,15px)] data-[closable]:ps-[var(--svadmin-alert-padding-inline,15px)] not-data-[alert-type=normal]:not-data-[variant=destructive]:not-data-[variant=warning]:not-data-[variant=success]:bg-[var(--svadmin-alert-info-bg,var(--primary-light-1,var(--accent)))]',
  badgeRoot:
    'not-data-[size=compact]:min-h-[var(--svadmin-badge-height,1.25rem)] not-data-[size=compact]:px-[var(--svadmin-badge-padding-inline,0.625rem)] not-data-[size=compact]:text-[length:var(--svadmin-badge-font-size,0.75rem)] rounded-[var(--svadmin-badge-radius,var(--radius-sm))]',
  switchRoot:
    'enabled:not-data-[loading=true]:not-data-[state=checked]:bg-[var(--svadmin-switch-unchecked-bg,var(--svadmin-fill-4,var(--input)))] enabled:not-data-[loading=true]:data-[state=checked]:bg-[var(--svadmin-switch-checked-bg,var(--primary))]',
  switchThumb: 'bg-[var(--svadmin-switch-thumb-bg,var(--card))]',
  sliderRail: 'bg-[var(--svadmin-slider-rail-bg,var(--svadmin-fill-3,var(--muted)))]',
  sliderTrack: 'bg-[var(--svadmin-slider-track-bg,var(--primary))]',
  sliderThumb:
    'size-[var(--svadmin-slider-thumb-size,14px)] border-[var(--svadmin-slider-thumb-border-color,var(--primary))]',
  progressTrack:
    'h-[var(--svadmin-progress-height,4px)] bg-[var(--svadmin-progress-track-bg,var(--svadmin-fill-3,var(--border)))]',
  progressFill: 'bg-[var(--svadmin-progress-fill-bg,var(--primary))]',
  progressInfo: 'text-[var(--svadmin-progress-info-color,var(--muted-foreground))]',
  popoverContent:
    'bg-[var(--svadmin-popover-bg,var(--popover))] border-[var(--svadmin-popover-border-color,var(--border))] rounded-[var(--svadmin-popover-radius,var(--radius))] shadow-[var(--svadmin-popover-shadow,var(--svadmin-shadow-popup,var(--svadmin-shadow-overlay)))]',
  uploadDropzone:
    'not-data-[drag-over=true]:not-aria-disabled:bg-[var(--svadmin-upload-dropzone-bg,var(--svadmin-fill-1,var(--muted)))] not-data-[drag-over=true]:not-aria-disabled:border-[var(--svadmin-upload-dropzone-border-color,var(--border))] not-data-[drag-over=true]:not-aria-disabled:rounded-[var(--svadmin-upload-radius,var(--border-radius-small,2px))] not-data-[drag-over=true]:not-aria-disabled:hover:bg-[var(--svadmin-upload-dropzone-hover-bg,var(--svadmin-fill-3,var(--muted)))]',
  uploadItem:
    'rounded-[var(--svadmin-upload-radius,var(--border-radius-small,2px))] bg-[var(--svadmin-upload-item-bg,var(--svadmin-fill-1,var(--muted)))]',
  notificationHost: 'w-[min(var(--svadmin-notification-width,340px),calc(100vw-40px))]',
  notificationItem:
    'w-[var(--svadmin-notification-width,340px)] p-[var(--svadmin-notification-padding,20px)] border-[var(--svadmin-notification-border-color,var(--border))] rounded-[var(--svadmin-notification-radius,var(--radius))] bg-[var(--svadmin-notification-bg,var(--card))]',
  descriptionsBordered:
    'border-[var(--svadmin-descriptions-border-color,var(--border))] [&_.svadmin-descriptions-item]:border-[var(--svadmin-descriptions-border-color,var(--border))] [&_[data-slot=descriptions-label]]:border-[var(--svadmin-descriptions-border-color,var(--border))] [&_[data-slot=descriptions-label]]:bg-[var(--svadmin-descriptions-header-bg,color-mix(in_oklch,var(--muted)_40%,transparent))] [&_[data-slot=descriptions-label]]:text-[var(--svadmin-descriptions-label-color,var(--muted-foreground))] [&_[data-slot=descriptions-value]]:text-[var(--svadmin-descriptions-content-color,var(--foreground))] [&_dt]:border-[var(--svadmin-descriptions-border-color,var(--border))] [&_dt]:bg-[var(--svadmin-descriptions-header-bg,color-mix(in_oklch,var(--muted)_40%,transparent))] [&_dt]:text-[var(--svadmin-descriptions-label-color,var(--muted-foreground))] [&_dd]:text-[var(--svadmin-descriptions-content-color,var(--foreground))]',
  avatarRoot:
    'data-[size=default]:size-[var(--svadmin-avatar-size,2.5rem)] data-[shape=square]:rounded-[var(--svadmin-avatar-square-radius,var(--radius-md))]',
  avatarFallback:
    'not-data-[color]:bg-[var(--svadmin-avatar-bg,var(--svadmin-fill-4,var(--muted)))] not-data-[color]:text-[var(--svadmin-avatar-color,var(--foreground))]',
  breadcrumbList:
    'text-[var(--svadmin-breadcrumb-item-color,var(--muted-foreground))] text-[length:var(--svadmin-breadcrumb-font-size,var(--svadmin-text-body))]',
  breadcrumbPage: 'text-[var(--svadmin-breadcrumb-last-item-color,var(--foreground))]',
  breadcrumbLink:
    'hover:bg-[var(--svadmin-breadcrumb-link-hover-bg,var(--svadmin-fill-2,var(--muted)))] hover:text-[var(--svadmin-breadcrumb-link-hover-color,var(--link-6,var(--primary)))]',
  rateRoot:
    'gap-[var(--svadmin-rate-star-gap,2px)] not-data-[size=mini]:not-data-[size=small]:not-data-[size=large]:[&_button]:min-w-[var(--svadmin-rate-star-size,32px)] not-data-[size=mini]:not-data-[size=small]:not-data-[size=large]:[&_button]:min-h-[var(--svadmin-rate-star-size,32px)]',
  rateStarActive: 'text-[var(--svadmin-rate-star-color,var(--warning))]',
  rateStarInactive: 'text-[var(--svadmin-rate-star-bg,var(--muted-foreground))]',
  statisticTitle:
    'text-[var(--svadmin-statistic-title-color,var(--muted-foreground))] text-[length:var(--svadmin-statistic-title-font-size,var(--svadmin-text-body))]',
  statisticValue:
    'text-[var(--svadmin-statistic-value-color,var(--foreground))] text-[length:var(--svadmin-statistic-value-font-size,1.625rem)]',
  skeletonItem:
    'rounded-[var(--svadmin-skeleton-radius,var(--border-radius-small,2px))] bg-[var(--svadmin-skeleton-bg,var(--svadmin-fill-2,var(--muted)))] in-[[data-slot=skeleton][data-animation=true]]:bg-[linear-gradient(90deg,var(--svadmin-skeleton-bg,var(--svadmin-fill-2,var(--muted)))_25%,var(--svadmin-skeleton-shimmer-color,var(--svadmin-fill-3,var(--border)))_37%,var(--svadmin-skeleton-bg,var(--svadmin-fill-2,var(--muted)))_63%)] in-[[data-slot=skeleton][data-animation=true]]:bg-[length:400%_100%]',
  proTableToolbar:
    'bg-[var(--svadmin-pro-table-toolbar-bg,var(--card))] p-[var(--svadmin-pro-table-toolbar-padding,0.75rem_1rem)]',
  proTableFilterBar: 'bg-[var(--svadmin-pro-table-filter-bar-bg,var(--svadmin-fill-1,var(--muted)))]',
  proTableBatchBar: 'bg-[var(--svadmin-pro-table-batch-bar-bg,var(--accent))]',
  proFormGroup:
    'bg-[var(--svadmin-pro-form-group-bg,var(--card))] gap-[var(--svadmin-pro-form-group-gap,1rem)]',
  footerToolbar:
    'bg-[var(--svadmin-pro-form-footer-bar-bg,var(--card))] shadow-[var(--svadmin-page-container-footer-toolbar-shadow,var(--shadow-overlay))]',
  proCardHeader: 'bg-[var(--svadmin-pro-card-header-bg,transparent)]',
  proCardDivider: 'border-[var(--svadmin-pro-card-split-color,var(--border))]',
  checkCard:
    'data-[checked=true]:border-[var(--svadmin-pro-card-checked-border-color,var(--primary))]',
  pageContainerHeader: 'bg-[var(--svadmin-page-container-header-bg,var(--card))]',
  pageContainerContent: 'p-[var(--svadmin-page-container-content-padding,1.25rem)]',
  approvalNode:
    'bg-[var(--svadmin-approval-center-node-bg,var(--card))] data-[status=pending]:border-s-[var(--svadmin-approval-center-node-pending-color,var(--warning))] data-[status=approved]:border-s-[var(--svadmin-approval-center-node-approved-color,var(--success))]',
  kanbanLane:
    'bg-[var(--svadmin-kanban-board-lane-bg,var(--svadmin-fill-1,var(--muted)))] min-w-[var(--svadmin-kanban-board-lane-width,18rem)]',
  kanbanCard: 'bg-[var(--svadmin-kanban-board-card-bg,var(--card))]',
  ganttBar: 'bg-[var(--svadmin-gantt-chart-bar-bg,var(--primary))]',
  ganttMilestone: 'text-[var(--svadmin-gantt-chart-milestone-color,var(--warning))]',
  ganttGrid: 'border-[var(--svadmin-gantt-chart-grid-line-color,var(--border))]',
  pivotCorner: 'bg-[var(--svadmin-pivot-table-corner-bg,var(--muted))]',
  pivotSubtotal: 'bg-[var(--svadmin-pivot-table-subtotal-bg,var(--svadmin-fill-1,var(--muted)))]',
  surfaceCanvas: 'bg-[var(--svadmin-surface-canvas-bg,var(--background))]',
  surfaceForm:
    'bg-[var(--svadmin-surface-widget-bg,var(--card))] rounded-[var(--svadmin-surface-widget-radius,var(--radius))]',
  splitterBar:
    'bg-[var(--svadmin-splitter-bar-bg,var(--border))] basis-[var(--svadmin-splitter-bar-size,4px)] hover:bg-[var(--svadmin-splitter-bar-hover-bg,var(--primary))] data-[dragging=true]:bg-[var(--svadmin-splitter-bar-hover-bg,var(--primary))]',
  tourCard:
    'bg-[var(--svadmin-tour-bg,var(--popover))] rounded-[var(--svadmin-tour-radius,var(--radius-md))]',
  tourMask:
    'bg-[var(--svadmin-tour-mask-color,var(--svadmin-mask,color-mix(in_oklab,CanvasText_45%,transparent)))]',
  tabsLineList:
    'data-[variant=line]:relative data-[variant=line]:h-[var(--svadmin-tabs-item-height,var(--svadmin-row-h,2.5rem))] data-[variant=line]:min-h-[var(--svadmin-tabs-item-height,2.5rem)] data-[variant=line]:border-b-[var(--svadmin-tabs-bar-border-color,var(--border))]',
  watermarkOverlay:
    'text-[var(--svadmin-watermark-font-color,color-mix(in_oklab,CanvasText_16%,transparent))] text-[length:var(--svadmin-watermark-font-size,14px)]',
} as const;
