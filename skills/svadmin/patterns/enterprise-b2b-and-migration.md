# SVAdmin Tier-2 Patterns: Enterprise B2B Recipes & Legacy Migration Diffs

## 1. High-Frequency Enterprise B2B Patterns
- **Wide Data Table Ergonomics**: Enable `<AutoTable stickyHeader autoRowSpan={["region", "dept"]} exportFormat="xlsx" preserveSelectedRowKeys />`; overflowing wide tables automatically attach a viewport-bottom synchronized sticky horizontal scrollbar.
- **Non-Blocking & Preflight Form Validation**: Use `{ warningOnly: true }` on field rules for non-blocking warnings, call `form.validateFields(undefined, { validateOnly: true })` to enable/disable submit buttons silently without red field borders, and configure `scrollToFirstError={{ focus: true, offsetTop: 64 }}` for fixed topbars.
- **High-Volume Pickers**: Pass `virtualListProps={{ height: 240, itemHeight: 32 }}` on `<Cascader>`, `dragToSort` + `saveOnBlur` + `splitOnPaste` on `<RichSelect mode="multiple">`, and `fixedTime` + `clearRangeOnReselect` on `<DateRangeInput showTime />`.
- **Cross-Widget OpenUI Linkage**: Declare `$selectedRegion = ""` in OpenUI Lang, bind chart/table selection via `OnSelect("salesChart", "region", "$selectedRegion")`, and filter sibling tables via `@Filter(rows, "region", "==", $selectedRegion)` without extra model round-trips.
- **Structured Copilot Capsule Prompts**: Use `<CopilotInlineSlotComposer template="Audit [resource=orders] over [window:select=7d|24h|30d]" />` for IME-safe, undoable fill-in-the-blank operator workflows.

## 2. Cross-Framework & Legacy Svelte 4 -> Svelte 5 Migration Diffs

| Legacy Imperative / Hook Pattern | SVAdmin Svelte 5 Idiomatic Pattern |
| --- | --- |
| `export let value; $: doubled = value * 2;` | `let { value = $bindable(0) }: Props = $props(); const doubled = $derived(value * 2);` |
| `<slot name="extra" {row} />` | `extra?: Snippet<[Row]>;` + `{@render extra?.(row)}` |
| Global CSS `.custom-select .inner-dropdown { ... }` | Semantic slot resolver `classNames={{ dropdown: "..." }}` / `styles={{ dropdown: "..." }}` |
| Hardcoded `z-index: 9999` on nested drawers/modals | Automatic `ZIndexContext` stacking inside `PopupPortal` & `Trigger` |
| Manual `useForm()` hook + imperative `setFieldsValue` | Declarative `bind:values` or `formRef.validateFields(names, { validateOnly: true })` |
| Raw HTML/Markdown table dump from LLM chat | Policy-governed `openui` fence + `auditOpenUIDataIntegrity` + `runBoundedOpenUIAutofix` |
