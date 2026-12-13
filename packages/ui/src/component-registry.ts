import { allRecipes, describeRecipe, type RecipeDescription } from "./recipes.js";
import { surfaceDesignContract } from "./design-contract.js";

export type ComponentPropKind = "string" | "string[]" | "boolean" | "enum" | "number" | "string | number" | "callback";

export interface ComponentPropMetadata {
  kind: ComponentPropKind;
  required?: boolean;
  values?: readonly string[];
  default?: string | boolean | number;
  description?: string;
}

export interface ComponentSlotMetadata {
  kind: "snippet";
  required?: boolean;
  description?: string;
}

export interface ComponentRegistryEntry {
  id: string;
  component: string;
  recipe: keyof typeof import("./recipes.js").allRecipes;
  props: Record<string, ComponentPropMetadata>;
  slots: Record<string, ComponentSlotMetadata>;
  tokens: readonly string[];
  states: readonly string[];
  nativeProps?: string;
}

// 组件主题入口；不是允许模型写入 CSS 的白名单。
const semanticTokens = ["foreground", "muted-foreground", "border"] as const;

function variant(recipe: keyof typeof allRecipes, name: string): ComponentPropMetadata {
  const metadata = describeRecipe(recipe);
  const value = metadata.defaults as Record<string, string | boolean>;
  return {
    kind: "enum",
    values: metadata.variants[name] ?? [],
    ...(value[name] !== undefined ? { default: value[name] } : {}),
  };
}

const registryEntries: readonly ComponentRegistryEntry[] = [
  {
    id: "page-pattern",
    component: "@svadmin/ui/components/PagePattern.svelte",
    recipe: "contentPageRecipe",
    props: {
      kind: { kind: "enum", values: ["list", "form", "detail", "workspace", "dashboard"], required: true },
      title: { kind: "string", required: true },
      description: { kind: "string" },
      eyebrow: { kind: "string" },
      pageId: { kind: "string" },
      width: variant("contentPageRecipe", "width"),
      density: { kind: "enum", values: ["comfortable", "compact"], default: "comfortable", description: "Deprecated compatibility prop; use the shared baseline." },
      state: { kind: "enum", values: ["ready", "loading", "empty", "filtered-empty", "error", "forbidden"], default: "ready" },
      stateTitle: { kind: "string" },
      stateDescription: { kind: "string" },
      retry: { kind: "callback", description: "Use an error-state retry callback." },
      class: { kind: "string" },
    },
    slots: {
      children: { kind: "snippet", required: true },
      actions: { kind: "snippet" },
      toolbar: { kind: "snippet" },
      metrics: { kind: "snippet" },
      secondary: { kind: "snippet" },
      footer: { kind: "snippet" },
      stateAction: { kind: "snippet" },
    },
    tokens: semanticTokens,
    states: ["ready", "loading", "empty", "filtered-empty", "error", "forbidden"],
  },
  {
    id: "content-page-shell",
    component: "@svadmin/ui/components/content/ContentPageShell.svelte",
    recipe: "contentPageRecipe",
    props: {
      title: { kind: "string" },
      eyebrow: { kind: "string" },
      description: { kind: "string" },
      pageId: { kind: "string" },
      width: variant("contentPageRecipe", "width"),
      density: { kind: "enum", values: ["comfortable", "compact"], default: "comfortable", description: "Deprecated compatibility prop; use the shared baseline." },
      headingLevel: { kind: "enum", values: ["h1", "h2"], default: "h1" },
      class: { kind: "string" },
    },
    slots: { children: { kind: "snippet", required: true }, actions: { kind: "snippet" }, toolbar: { kind: "snippet" } },
    tokens: semanticTokens,
    states: ["default"],
  },
  {
    id: "content-page-header",
    component: "@svadmin/ui/components/content/ContentPageHeader.svelte",
    recipe: "contentHeaderRecipe",
    props: {
      title: { kind: "string", required: true },
      eyebrow: { kind: "string" },
      description: { kind: "string" },
      breadcrumbs: { kind: "string[]" },
      class: { kind: "string" },
    },
    slots: { actions: { kind: "snippet" } },
    tokens: semanticTokens,
    states: ["default"],
  },
  {
    id: "metric-block",
    component: "@svadmin/ui/components/content/MetricBlock.svelte",
    recipe: "metricBlockRecipe",
    props: {
      label: { kind: "string", required: true },
      value: { kind: "string | number", required: true },
      detail: { kind: "string" },
      trend: { kind: "string" },
      trendTone: variant("metricBlockRecipe", "trendTone"),
      loading: { kind: "boolean", default: false },
      href: { kind: "string" },
      onclick: { kind: "callback" },
      valueTitle: { kind: "string" },
      detailTitle: { kind: "string" },
      class: { kind: "string" },
    },
    slots: { icon: { kind: "snippet" } },
    tokens: [...semanticTokens, "card", "success", "destructive", "warning-foreground"],
    states: ["default", "loading"],
  },
  {
    id: "settings-field-row",
    component: "@svadmin/ui/components/content/SettingsFieldRow.svelte",
    recipe: "productSettingsRowRecipe",
    props: {
      label: { kind: "string", required: true },
      description: { kind: "string" },
      separated: { kind: "boolean", default: false },
      class: { kind: "string" },
    },
    slots: { control: { kind: "snippet", required: true } },
    tokens: semanticTokens,
    states: ["default", "separated"],
  },
  {
    id: "settings-group",
    component: "@svadmin/ui/components/content/SettingsGroup.svelte",
    recipe: "productSettingsRecipe",
    props: {
      title: { kind: "string", required: true },
      description: { kind: "string" },
      class: { kind: "string" },
      bodyClass: { kind: "string" },
    },
    slots: {
      children: { kind: "snippet", required: true },
      actions: { kind: "snippet" },
    },
    tokens: semanticTokens,
    states: ["default"],
  },
  {
    id: "workspace-layout",
    component: "@svadmin/ui/components/content/WorkspaceLayout.svelte",
    recipe: "productWorkspaceRecipe",
    props: {
      secondaryWidth: { kind: "string", default: "22rem" },
      secondaryCollapsed: { kind: "boolean", default: false },
      secondaryCollapsedWidth: { kind: "string", default: "3rem" },
      mobileOrder: { kind: "enum", values: ["primary-first", "secondary-first"], default: "primary-first" },
      class: { kind: "string" },
    },
    slots: {
      primary: { kind: "snippet", required: true },
      summary: { kind: "snippet" },
      secondary: { kind: "snippet" },
    },
    tokens: semanticTokens,
    states: ["default", "secondary-collapsed"],
  },
  {
    id: "button",
    component: "@svadmin/ui/components/ui/button/button.svelte",
    recipe: "buttonRecipe",
    props: {
      variant: variant("buttonRecipe", "variant"),
      size: variant("buttonRecipe", "size"),
      disabled: { kind: "boolean", default: false },
      disabledReason: { kind: "string" },
    },
    slots: { children: { kind: "snippet" } },
    tokens: semanticTokens,
    states: ["default", "disabled", "focus-visible"],
    nativeProps: "HTMLButtonAttributes | HTMLAnchorAttributes; WithElementRef",
  },
  {
    id: "badge",
    component: "@svadmin/ui/components/ui/badge/badge.svelte",
    recipe: "badgeRecipe",
    props: {
      variant: variant("badgeRecipe", "variant"),
      size: { kind: "enum", values: ["default", "compact"], default: "default" },
    },
    slots: { children: { kind: "snippet" } },
    tokens: semanticTokens,
    states: ["default"],
    nativeProps: "HTMLAnchorAttributes; WithElementRef",
  },
  {
    id: "textarea",
    component: "@svadmin/ui/components/ui/textarea/textarea.svelte",
    recipe: "textareaRecipe",
    props: {},
    slots: {},
    tokens: semanticTokens,
    states: ["default", "disabled", "focus-visible", "aria-invalid"],
    nativeProps: "HTMLTextareaAttributes; WithElementRef; bind:value",
  },
  {
    id: "section-header",
    component: "@svadmin/ui/components/content/SectionHeader.svelte",
    recipe: "productSectionRecipe",
    props: {
      title: { kind: "string", required: true },
      description: { kind: "string" },
      id: { kind: "string" },
      class: { kind: "string" },
    },
    slots: { actions: { kind: "snippet" } },
    tokens: semanticTokens,
    states: ["default"],
  },
  {
    id: "page-toolbar",
    component: "@svadmin/ui/components/content/PageToolbar.svelte",
    recipe: "productToolbarRecipe",
    props: { class: { kind: "string" } },
    slots: {
      leading: { kind: "snippet" },
      trailing: { kind: "snippet" },
      children: { kind: "snippet" },
    },
    tokens: semanticTokens,
    states: ["default"],
  },
  {
    id: "status-badge",
    component: "@svadmin/ui/components/content/StatusBadge.svelte",
    recipe: "productStatusRecipe",
    props: {
      status: { kind: "enum", values: describeRecipe("productStatusRecipe").variants["status"] ?? [], required: true },
      label: { kind: "string", description: "Defaults to status" },
      class: { kind: "string" },
    },
    slots: {},
    tokens: [...semanticTokens, "success", "warning", "destructive", "info"],
    states: ["default"],
  },
  {
    id: "card",
    component: "@svadmin/ui/components/ui/card/card.svelte",
    recipe: "cardRecipe",
    props: {
      size: variant("cardRecipe", "size"),
      hoverable: { kind: "boolean", default: false },
      bordered: { kind: "boolean", default: true },
      loading: { kind: "boolean", default: false },
      class: { kind: "string" },
    },
    slots: {
      children: { kind: "snippet" },
      extra: { kind: "snippet" },
      cover: { kind: "snippet" },
      actions: { kind: "snippet" },
    },
    tokens: [...semanticTokens, "card"],
    states: ["default", "hoverable", "loading"],
    nativeProps: "HTMLAttributes<HTMLDivElement>; WithElementRef; classNames",
  },
  {
    id: "alert",
    component: "@svadmin/ui/components/ui/alert/alert.svelte",
    recipe: "alertRecipe",
    props: {
      variant: variant("alertRecipe", "variant"),
      banner: { kind: "boolean", default: false },
      closable: { kind: "boolean", default: false },
      showIcon: { kind: "boolean", default: false },
      center: { kind: "boolean", default: false },
      class: { kind: "string" },
    },
    slots: {
      children: { kind: "snippet" },
      icon: { kind: "snippet" },
      action: { kind: "snippet" },
    },
    tokens: [...semanticTokens, "success", "warning", "destructive", "info"],
    states: ["default", "banner", "closable"],
    nativeProps: "HTMLAttributes<HTMLDivElement>; WithElementRef; classNames",
  },
  {
    id: "tabs",
    component: "@svadmin/ui/components/ui/tabs/tabs.svelte",
    recipe: "tabsRecipe",
    props: {
      position: variant("tabsRecipe", "position"),
      orientation: variant("tabsRecipe", "orientation"),
      variant: { kind: "enum", values: ["default", "line", "card", "card-gutter", "rounded", "capsule", "text"], default: "default" },
      size: { kind: "enum", values: ["mini", "small", "default", "large"], default: "default" },
      class: { kind: "string" },
    },
    slots: { children: { kind: "snippet" } },
    tokens: [...semanticTokens, "primary"],
    states: ["default", "active", "disabled"],
    nativeProps: "HTMLAttributes<HTMLDivElement>; WithElementRef; classNames",
  },
  {
    id: "dialog",
    component: "@svadmin/ui/components/ui/dialog/dialog-content.svelte",
    recipe: "dialogRecipe",
    props: {
      size: { kind: "enum", values: ["sm", "md", "lg"] },
      loading: { kind: "boolean", default: false },
      fullscreenable: { kind: "boolean", default: false },
      draggable: { kind: "boolean", default: false },
      class: { kind: "string" },
    },
    slots: { children: { kind: "snippet", required: true } },
    tokens: [...semanticTokens, "card", "popover"],
    states: ["open", "closed", "loading", "fullscreen"],
    nativeProps: "DialogPrimitive.ContentProps; classNames",
  },
  {
    id: "sheet",
    component: "@svadmin/ui/components/ui/sheet/sheet.svelte",
    recipe: "sheetRecipe",
    props: {
      open: { kind: "boolean", default: false },
      side: { kind: "enum", values: ["left", "right", "top", "bottom"], default: "right" },
      resizable: { kind: "boolean", default: false },
      loading: { kind: "boolean", default: false },
      class: { kind: "string" },
    },
    slots: { children: { kind: "snippet" } },
    tokens: [...semanticTokens, "card", "popover"],
    states: ["open", "closed", "loading"],
    nativeProps: "HTMLAttributes<HTMLDivElement>; WithElementRef; classNames",
  },
  {
    id: "input",
    component: "@svadmin/ui/components/ui/input/input.svelte",
    recipe: "inputRecipe",
    props: {
      size: { kind: "enum", values: ["mini", "small", "compact", "sm", "default", "large", "lg"], default: "default" },
      status: { kind: "enum", values: ["normal", "success", "warning", "error", "loading"], default: "normal" },
      allowClear: { kind: "boolean", default: false },
      showCount: { kind: "boolean", default: false },
      class: { kind: "string" },
    },
    slots: {
      prefix: { kind: "snippet" },
      suffix: { kind: "snippet" },
      addonBefore: { kind: "snippet" },
      addonAfter: { kind: "snippet" },
    },
    tokens: [...semanticTokens, "input", "ring"],
    states: ["default", "focus", "disabled", "loading", "error", "warning", "success"],
    nativeProps: "HTMLInputAttributes; WithElementRef; bind:value; classNames",
  },
  {
    id: "select",
    component: "@svadmin/ui/components/ui/select/select.svelte",
    recipe: "selectRecipe",
    props: {
      size: { kind: "enum", values: ["mini", "small", "default", "large", "compact"], default: "default" },
      status: { kind: "enum", values: ["normal", "warning", "error"], default: "normal" },
      borderless: { kind: "boolean", default: false },
      class: { kind: "string" },
    },
    slots: { children: { kind: "snippet" } },
    tokens: [...semanticTokens, "input", "ring"],
    states: ["default", "disabled", "error"],
    nativeProps: "HTMLSelectAttributes; WithElementRef; bind:value; classNames",
  },
  {
    id: "steps",
    component: "@svadmin/ui/components/Steps.svelte",
    recipe: "stepsRecipe",
    props: {
      current: { kind: "number", default: 0 },
      direction: { kind: "enum", values: ["horizontal", "vertical"], default: "horizontal" },
      type: { kind: "enum", values: ["default", "line", "dot", "arrow", "navigation", "inline"], default: "default" },
      size: { kind: "enum", values: ["mini", "small", "default", "large"], default: "default" },
      status: { kind: "enum", values: ["wait", "process", "finish", "error"], default: "process" },
      lineless: { kind: "boolean", default: false },
      class: { kind: "string" },
    },
    slots: {},
    tokens: [...semanticTokens, "primary", "destructive"],
    states: ["wait", "process", "finish", "error", "disabled"],
    nativeProps: "classNames: StepsClassNames",
  },
  {
    id: "collapse",
    component: "@svadmin/ui/components/Collapse.svelte",
    recipe: "collapseRecipe",
    props: {
      multiple: { kind: "boolean", default: true },
      accordion: { kind: "boolean", default: false },
      bordered: { kind: "boolean", default: true },
      ghost: { kind: "boolean", default: false },
      size: { kind: "enum", values: ["mini", "small", "default", "large"], default: "default" },
      class: { kind: "string" },
    },
    slots: { children: { kind: "snippet" }, expandIcon: { kind: "snippet" } },
    tokens: [...semanticTokens, "card"],
    states: ["open", "closed", "disabled"],
    nativeProps: "classNames: CollapseClassNames",
  },
  {
    id: "timeline",
    component: "@svadmin/ui/components/Timeline.svelte",
    recipe: "timelineRecipe",
    props: {
      mode: { kind: "enum", values: ["vertical", "horizontal", "alternate", "right"], default: "vertical" },
      labelPosition: { kind: "enum", values: ["same", "relative"], default: "same" },
      reverse: { kind: "boolean", default: false },
      lineType: { kind: "enum", values: ["solid", "dashed", "dotted"], default: "solid" },
      class: { kind: "string" },
    },
    slots: { children: { kind: "snippet" }, dot: { kind: "snippet" }, pendingDot: { kind: "snippet" } },
    tokens: [...semanticTokens, "primary", "info", "success", "warning", "destructive"],
    states: ["default", "active", "pending"],
    nativeProps: "classNames: TimelineClassNames",
  },
  {
    id: "tree",
    component: "@svadmin/ui/components/Tree.svelte",
    recipe: "treeRecipe",
    props: {
      size: { kind: "enum", values: ["mini", "small", "default", "large"], default: "default" },
      checkable: { kind: "boolean", default: false },
      selectable: { kind: "boolean", default: true },
      multiple: { kind: "boolean", default: false },
      showLine: { kind: "boolean", default: false },
      draggable: { kind: "boolean", default: false },
      class: { kind: "string" },
    },
    slots: { icon: { kind: "snippet" }, titleRender: { kind: "snippet" }, extra: { kind: "snippet" } },
    tokens: [...semanticTokens, "primary"],
    states: ["default", "selected", "checked", "expanded", "disabled"],
    nativeProps: "classNames: TreeClassNames",
  },
  {
    id: "date-picker",
    component: "@svadmin/ui/components/DatePicker.svelte",
    recipe: "datePickerRecipe",
    props: {
      picker: { kind: "enum", values: ["date", "week", "month", "year", "quarter"], default: "date" },
      size: { kind: "enum", values: ["mini", "small", "default", "large"], default: "default" },
      status: { kind: "enum", values: ["normal", "warning", "error"], default: "normal" },
      allowClear: { kind: "boolean", default: true },
      multiple: { kind: "boolean", default: false },
      class: { kind: "string" },
    },
    slots: { extra: { kind: "snippet" }, cellRender: { kind: "snippet" } },
    tokens: [...semanticTokens, "card", "primary", "ring"],
    states: ["default", "open", "disabled", "error", "warning"],
    nativeProps: "bind:value; classNames: DatePickerClassNames",
  },
  {
    id: "cascader",
    component: "@svadmin/ui/components/Cascader.svelte",
    recipe: "cascaderRecipe",
    props: {
      mode: { kind: "enum", values: ["default", "panel"], default: "default" },
      size: { kind: "enum", values: ["mini", "small", "default", "large"], default: "default" },
      status: { kind: "enum", values: ["normal", "warning", "error"], default: "normal" },
      multiple: { kind: "boolean", default: false },
      showSearch: { kind: "boolean", default: false },
      allowClear: { kind: "boolean", default: true },
      class: { kind: "string" },
    },
    slots: { tagRender: { kind: "snippet" } },
    tokens: [...semanticTokens, "card", "popover", "primary", "ring"],
    states: ["default", "open", "disabled", "error", "warning"],
    nativeProps: "bind:value; classNames: CascaderClassNames",
  },
];

export interface ComponentRegistryDescriptor extends ComponentRegistryEntry {
  readonly recipeMetadata: RecipeDescription;
}

export interface ComponentRegistryManifest {
  readonly version: "svadmin/component-registry-v1";
  readonly purpose: "authoring-only";
  readonly coverage: "page-pattern-and-semantic-ui-components";
  readonly runtimeCatalog: "@svadmin/surface: createSurfaceCatalogManifest";
  readonly designContract: typeof surfaceDesignContract;
  readonly recipes: Record<string, RecipeDescription>;
  readonly components: ComponentRegistryDescriptor[];
}

// 显式标注：35 组组件条目会把推断类型推过序列化上限，导致 .d.ts 无法产出。
export const componentRegistry: ComponentRegistryDescriptor[] = registryEntries.map((entry) => ({
  ...entry,
  recipeMetadata: describeRecipe(entry.recipe),
  tokens: [...entry.tokens],
  states: [...entry.states],
}));

export function getComponentRegistry(): ComponentRegistryDescriptor[] {
  return componentRegistry.map((entry) => ({
    ...entry,
    props: { ...entry.props },
    slots: { ...entry.slots },
  }));
}

export function createComponentRegistryManifest(): ComponentRegistryManifest {
  return {
    version: "svadmin/component-registry-v1",
    purpose: "authoring-only",
    coverage: "page-pattern-and-semantic-ui-components",
    runtimeCatalog: "@svadmin/surface: createSurfaceCatalogManifest",
    designContract: surfaceDesignContract,
    recipes: Object.fromEntries((Object.keys(allRecipes) as Array<keyof typeof allRecipes>)
      .map(name => [name, describeRecipe(name)])),
    components: getComponentRegistry(),
  };
}
