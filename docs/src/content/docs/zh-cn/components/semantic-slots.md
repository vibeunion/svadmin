---
title: 组件语义槽位定制 (classNames & styles)
description: 基于静态对象或动态 ({ props }) 函数，跨多层嵌套 ConfigProvider 与组件实例精细定制 28 类组件内部 DOM 槽位样式
---

过去定制复杂组件内部子结构（如选择器多选标签、表格表头单元格、受限按钮原因提示或表单项错误行）往往需要编写脆弱的 `:global(...)` 深层选择器覆盖。`@svadmin/ui` 现提供全组件统一的**语义化 DOM 槽位契约（`classNames` 与 `styles`）**，底层由零 Svelte 依赖的 `@svadmin/ui/semantic-anatomy` 子路径驱动。

选型分工建议：
- 调整圆角、高度、字号、主色等标量视觉变量时，优先使用[组件级设计令牌](/zh-cn/components/component-tokens/)（`themeConfig.components` / `design/tokens.dtcg.json`）；
- 需要向组件内部特定 DOM 节点注入原子类、内联样式或**根据组件实时 `props` 状态动态切换样式**时，使用本文的**语义槽位（`classNames` / `styles`）**。

## 三级确定性合并优先级

语义槽位按“外层基线 -> 局部子树 -> 组件实例”顺序确定性叠加，彻底避免 CSS 选择器权重冲突：

1. **祖先级 `<ConfigProvider semanticClassNames semanticStyles>`**：全局工作区或租户级基线槽位；
2. **嵌套级 `<ConfigProvider semanticClassNames semanticStyles>`**：局部面板覆盖（例如将运维监控区的表格与选择器统一切换为紧凑等宽终端风格，或将顶部筛选区切换为圆角胶囊态）；
3. **组件实例 `classNames` 与 `styles` 属性**：单个 `<Button>`、`<RichSelect>`、`<VirtualTable>` 或 `<Form>` 上的显式局部覆盖。

每一层均可传入**静态槽位对象**（如 `{ root: 'my-btn', icon: 'my-icon' }`）或**基于实时 `props` 的动态解析函数**（如 `({ props }) => (props.variant === 'destructive' ? { root: '...' } : {})`）。类名通过 `cn(...)` 智能合并，内联样式通过 `joinInlineStyles(...)` 自动规范化分号拼接。

## 嵌套 `<ConfigProvider>` 与动态函数示例

```svelte
<script lang="ts">
  import {
    Button,
    ConfigProvider,
    RichSelect,
    VirtualTable,
    type VirtualTableColumn,
  } from '@svadmin/ui';
  import type {
    SemanticClassNamesConfig,
    SemanticStylesConfig,
  } from '@svadmin/ui/semantic-anatomy';

  // 1. 外层工作区静态语义槽位
  const workspaceClassNames: SemanticClassNamesConfig = {
    Button: { root: 'slot-outline-btn' },
    Select: { trigger: 'slot-outline-trigger', tag: 'slot-outline-tag' },
    Table: { root: 'slot-outline-table', headerCell: 'slot-uppercase-header' },
  };

  const workspaceStyles: SemanticStylesConfig = {
    Select: {
      trigger: 'border-width: 1.5px; border-color: color-mix(in oklch, var(--primary) 40%, var(--border))',
      tag: 'border-radius: 999px; padding-inline: 0.625rem',
    },
    Table: {
      headerCell: 'font-family: var(--font-mono, monospace); letter-spacing: 0.04em',
      cell: 'font-family: var(--font-mono, monospace); font-variant-numeric: tabular-nums',
    },
  };

  // 2. 内层子树根据组件实时 props 动态派生槽位样式
  const panelStyles: SemanticStylesConfig = {
    Button: ({ props }) => {
      if (props['variant'] === 'destructive') {
        return { root: 'outline: 1px dashed var(--destructive); outline-offset: 2px' };
      }
      if (props['disabled']) {
        return { restriction: 'border-inline-start: 2px solid var(--warning); padding-inline-start: 0.5rem' };
      }
      return {};
    },
  };

  const columns: VirtualTableColumn[] = [
    { key: 'id', label: '节点', width: '120px' },
    { key: 'latency', label: 'P95 延迟', width: '140px', align: 'right' },
  ];
  const items = [
    { id: 'NODE-01', latency: '14 ms' },
    { id: 'NODE-02', latency: '29 ms' },
  ];
</script>

<ConfigProvider
  semanticClassNames={workspaceClassNames}
  semanticStyles={workspaceStyles}
>
  <ConfigProvider semanticStyles={panelStyles}>
    <div style="display: flex; gap: 0.5rem; flex-wrap: wrap; margin-bottom: 0.75rem;">
      <!-- 3. 组件实例级函数式槽位叠加 -->
      <Button
        classNames={({ props }) => (props['disabled'] ? {} : { root: 'slot-local-highlight' })}
      >
        同步库存快照
      </Button>

      <Button status="danger">
        清理过期缓存
      </Button>

      <Button
        status="warning"
        disabledReason="需双人复核授权后解锁生产发布"
        disabledReasonDisplay="inline"
      >
        受限发布动作
      </Button>
    </div>

    <RichSelect
      multiple
      options={[
        { value: 'ap-northeast-1', label: '东京 (ap-northeast-1)' },
        { value: 'us-east-1', label: '弗吉尼亚 (us-east-1)' },
      ]}
      value={['ap-northeast-1']}
      ariaLabel="目标可用区"
    />

    <VirtualTable {items} {columns} height={160} ariaLabel="节点延迟预览表" />
  </ConfigProvider>
</ConfigProvider>
```

## 28 类组件语义槽位全量速查表

`SemanticSlotMapRegistry`（导出自 `@svadmin/ui/semantic-anatomy`）为每类组件的内部结构提供完整的 TypeScript 字面量类型提示：

| 组件分组 | 可定制的语义槽位名（Slots） |
| --- | --- |
| `Button` | `root`、`icon`、`restriction` |
| `Badge` | `root`、`dot` |
| `Input` | `wrapper`、`input`、`prefix`、`suffix`、`addonBefore`、`addonAfter`、`count` |
| `Textarea` | `root`、`textarea`、`count` |
| `Select`（`Select`、`RichSelect`） | `root`、`trigger`、`dropdown`、`listbox`、`option`、`tag`、`header`、`footer` |
| `Table`（`VirtualTable`、`AutoTable`） | `root`、`header`、`headerCell`、`viewport`、`body`、`row`、`cell`、`footer` |
| `Form` | `root`、`body`、`footer` |
| `FormItem` | `root`、`label`、`control`、`help`、`error` |
| `Card` | `root`、`cover`、`header`、`title`、`action`、`body`、`loading` |
| `Tabs` | `root`、`bar`、`list`、`trigger`、`content` |
| `Menu` | `root`、`list`、`item`、`icon`、`label`、`submenu` |
| `Modal` | `overlay`、`content`、`header`、`body`、`footer`、`loading`、`fullscreen`、`close` |
| `Drawer` | `overlay`、`panel`、`header`、`content`、`footer`、`resizeHandle`、`loading`、`close` |
| `Alert` | `root`、`icon`、`title`、`description`、`action` |
| `Tag` | `root`、`icon`、`close` |
| `Pagination` | `root`、`item`、`prev`、`next`、`jumper`、`summary` |
| `DatePicker` | `root`、`trigger`、`panel`、`cell`、`footer` |
| `Cascader` | `root`、`trigger`、`display`、`tag`、`panel`、`option` |
| `Tree` | `root`、`row`、`indent`、`switcher`、`item`、`label`、`empty` |
| `Transfer` | `root`、`panel`、`header`、`search`、`list`、`item`、`operations` |
| `Steps` | `root`、`item`、`action`、`indicator`、`title`、`description`、`connector` |
| `Collapse` | `root`、`item`、`header`、`trigger`、`icon`、`content`、`body` |
| `Timeline` | `root`、`item`、`dot`、`content`、`time`、`title`、`description` |
| `Tooltip` | `trigger`、`content`、`arrow` |
| `Popover` | `trigger`、`content`、`header`、`body`、`arrow` |
| `Dropdown` | `trigger`、`content`、`item`、`separator` |
| `Upload` | `root`、`dropzone`、`list`、`item`、`preview` |
| `Descriptions` | `root`、`header`、`title`、`extra`、`table`、`row`、`label`、`content` |

## 在业务自定义组件中接入语义槽位协议

若团队内部封装的复合组件也希望自动继承 `<ConfigProvider>` 的语义配置，只需组合 `@svadmin/ui` 的 `useComponentConfig()` 与 `@svadmin/ui/semantic-anatomy` 的 `resolveSemanticAnatomy`：

```svelte
<script lang="ts">
  import { useComponentConfig } from '@svadmin/ui';
  import {
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '@svadmin/ui/semantic-anatomy';

  interface Props {
    title: string;
    loading?: boolean;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Card'>>;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Card'>>;
  }

  let { title, loading = false, classNames, styles }: Props = $props();
  const config = useComponentConfig();

  const anatomy = $derived(
    resolveSemanticAnatomy({
      component: 'Card',
      props: { title, loading },
      baseClasses: {
        root: 'rounded-md border border-border bg-card',
        header: 'px-4 py-3 border-b border-border',
        body: 'p-4',
      },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles,
    }),
  );
</script>

<section class={anatomy.classes.root} style={anatomy.styles.root}>
  <header class={anatomy.classes.header} style={anatomy.styles.header}>{title}</header>
  <div class={anatomy.classes.body} style={anatomy.styles.body}>
    <slot />
  </div>
</section>
```

## 局部暗色/亮色容器隔离与可视化 TokenAnatomyInspector

`SemanticSlotMapRegistry` 中的全部 28 个核心组件族（涵盖 `Button`、`Badge`、`Input`、`Textarea`、`Select`、`Table`、`Form`、`FormItem`、`Card`、`Tabs`、`Menu`、`Modal`、`Drawer`、`Alert`、`Tag`、`Pagination`、`DatePicker`、`Cascader`、`Tree`、`Transfer`、`Steps`、`Collapse`、`Timeline`、`Tooltip`、`Popover`、`Dropdown`、`Upload` 与 `Descriptions`）均已在 DOM 模板层接入静态与动态函数式 `classNames` / `styles`。

如需在亮色页面内嵌套局部暗色面板且不污染全局 `<html>`，可在 `<ConfigProvider>` 上开启 `scopedContainer`，并通过独立按需加载入口 `@svadmin/ui/token-inspector` 挂载 `<TokenAnatomyInspector>` 实时调色、悬停检查 DOM 槽位与 WCAG 2.1 对比度：

```svelte
<script lang="ts">
  import { ConfigProvider } from '@svadmin/ui';
  import TokenAnatomyInspector from '@svadmin/ui/token-inspector';
</script>

<ConfigProvider theme="dark" scopedContainer>
  <TokenAnatomyInspector locale="zh" />
</ConfigProvider>
```

## 双态亮暗对比度审计、W3C Top-Layer 原语与设计工程沙箱

- **双态 WCAG 2.1 批量对比度审计（`auditDualModeTokenContrast`）**：`<TokenAnatomyInspector>` 内置基于主色种子的 10 阶明暗色阶推导与亮色/暗色双态前景背景对比度巡检，修改任意组件令牌即可即时拦截低对比度隐患。
- **W3C Open UI 标准渐进增强**：`<Trigger topLayer cssAnchor>` 支持原生 `popover="manual"` 顶层渲染与 CSS Anchor Positioning 锚点绑定；`startThemeViewTransition`（`@svadmin/ui/view-transition`）为主题切换提供遵循 `prefers-reduced-motion` 的丝滑视图过渡。
- **零初始包体积交互沙箱与区块画廊**：通过独立子路径 `@svadmin/ui/playground`（`<ComponentPlayground>`）与 `@svadmin/ui/block-gallery`（`<BlockGalleryShowcase>`）按需挂载实时属性调参台与响应式页面区块画廊。

## 打通 `@svadmin/create` 静态区块清单与实时 `--diff` 预览

`@svadmin/core/block-registry`、`@svadmin/create/block-registry` 与 `@svadmin/ui/block-gallery/registry` 共享同一套零 Node 依赖的 `svadmin-block-registry/v1` TypeBox JSON Schema、纯 TS FIPS 180-4 SHA-256 摘要校验、`requires` 拓扑依赖解析器以及五态（`added` / `unchanged` / `registry-updated` / `locally-modified` / `diverged`）Unified LCS Diff 引擎。

通过 CLI 将区块物料库与 JSON Schema 导出为静态文件后，`<BlockGalleryShowcase>` 即可直接拉取并渲染实时物料目录、源码清单与交互式 `--diff` 补丁沙箱：

```bash
# 导出 Draft 2020-12 JSON Schema 与官方/团队静态区块清单
bunx @svadmin/create add --export-registry-schema public/registry/block-registry.schema.json
bunx @svadmin/create add --export-registry public/registry/blocks.v1.json --schema-url ./block-registry.schema.json
```

```svelte
<script lang="ts">
  import BlockGalleryShowcase from '@svadmin/ui/block-gallery';
  import type { MaterialStateSnapshot } from '@svadmin/ui/block-gallery/registry';

  // 可选：注入宿主工作区当前文件与 svadmin.materials.json 快照以计算真实三路 --diff
  const localFiles: Record<string, string> = {};
  const materialState: MaterialStateSnapshot = { version: 1, blocks: {} };
</script>

<BlockGalleryShowcase
  registryUrl="/registry/blocks.v1.json"
  {localFiles}
  {materialState}
  defaultStageTab="diff"
  locale="zh"
/>
```

## 高精度 `BigDecimal` 数值输入、树形吸底汇总 `VirtualTable`、局部 `useAppFeedback` 与 Open UI 进阶原语

- **超 64 位无损 `BigDecimal` `NumericInput`（`stringMode`）**：底层接入 `@svadmin/core/big-decimal`，支持 64 位以上雪花 ID 与最高 64 位小数金融金额的无损步进（`stepString`）与上下界钳制（`minString` / `maxString`），消除 `Number` 精度截断。
- **`VirtualTable` 树形分层展开与吸底粘性汇总行**：新增 `childrenColumnName`、`expandedRowKeys`、`defaultExpandAllRows`、`indentSize` 与横向虚拟滚动同步对齐的 `summary` 吸底汇总行。
- **嵌套子树 `useAppFeedback` 作用域继承与非模态 `<Tour mask={false}>`**：在嵌套 `<ConfigProvider>` 子树中调用 `useAppFeedback()` 时，`feedback.scope` 暴露实时子树主题/方向/语种快照，且命令式 `feedback.confirm` / `feedback.prompt` 自动携带局部作用域配置；`<Tour mask={false}>` 保持页面滚动解锁与底层输入框可交互（`aria-modal="false"`）。
- **W3C Open UI `popoverMode`、`interestInvoker` 与 `closedBy`**：`<Trigger popoverMode="hint" interestInvoker>` 支持悬停驻留及 `Alt+ArrowUp` / `Escape` 无焦点抢夺预览与 `@starting-style` 顶层过渡；`<Modal>` 与 `<Drawer>` 支持 `closedBy="any" | "closerequest" | "none"` 声明式关闭策略。
