/**
 * `svadmin` 顶层开发者人机工学子命令扩展：
 * - `svadmin block <add|diff|list|pack>` — 一键拉取页面区块源码与三方变更冲突比对
 * - `svadmin theme build` — 从品牌种子色 / W3C DTCG / Figma 双模变量一键构建双模 CSS 与独立主题包
 * - `svadmin setup-agent` — 从单源组件目录自动生成分层编码智能体技能包（`SKILL.md` + `overview/` + `patterns/` + 跨代际迁移对照）
 */
import fs from 'node:fs';
import path from 'node:path';
import pc from 'picocolors';
import { DESIGN_COMPONENT_CATALOG, type DesignComponentSpec } from '@svadmin/mcp/design-system-tools';
import { addCommand } from './add-command';
import {
  exportBlockRegistryManifest,
  inspectInstalledBlocksStatus,
  loadBlockRegistryFromFile,
} from './block-registry';
import type { ScaffoldManifest } from './project-manifest';
import {
  normalizeThemeSource,
  renderThemeStylesheet,
  scaffoldPublishableThemePackage,
} from './tokens-command';

import {
  buildAgentMcpConfigFiles,
  buildExtraIdeSkillFiles,
  checkAgentInstallationFiles,
  type AgentClientName,
  type SetupAgentCheckReport,
  type SetupAgentMode,
} from './agent-mcp-installer';

export type SetupAgentTarget = AgentClientName;
export type { AgentClientName, SetupAgentCheckReport, SetupAgentMode };

export interface SetupAgentOptions {
  projectDirectory: string;
  outDir?: string | undefined;
  target: SetupAgentTarget;
  mode?: SetupAgentMode | undefined;
  check?: boolean | undefined;
  write: boolean;
  catalog?: readonly DesignComponentSpec[] | undefined;
}

export interface GeneratedAgentSkillBundle {
  readonly files: ReadonlyArray<{ readonly relativePath: string; readonly content: string }>;
  readonly componentCount: number;
  readonly checkReport?: SetupAgentCheckReport | undefined;
}

function readCliFlag(args: readonly string[], flag: string): string | undefined {
  for (let i = 0; i < args.length; i += 1) {
    const cur = args[i];
    if (cur === flag && i + 1 < args.length) {
      return args[i + 1];
    }
    if (cur?.startsWith(`${flag}=`)) {
      return cur.slice(flag.length + 1);
    }
  }
  return undefined;
}

function buildOverviewArchitectureMarkdown(catalog: readonly DesignComponentSpec[]): string {
  const categories = [...new Set(catalog.map((c) => c.category))].sort();
  return [
    '# SVAdmin Tier-1 Overview: Package Boundaries & Token Architecture',
    '',
    'Load this Tier-1 overview first whenever planning a new Svelte 5 admin page, theme customization, or generative UI flow.',
    '',
    '## 1. Four-Layer Package Architecture',
    '- `@svadmin/core`: Pure TypeScript contracts (`DataProvider`, `AuthProvider`, `AccessControlProvider`, `ResourceDefinition`, IANA civil/instant date helpers, and `svadmin-block-registry/v1`).',
    '- `@svadmin/ui` & `@svadmin/ui/pro`: Enterprise Svelte 5 component system (`' + String(catalog.length) + '` indexed components across `' + categories.join(', ') + '`), context-stacked `PopupPortal` (`ZIndexContext`), geometric hover `safeTriangle`, and 10-step perceptual OKLCH token engine.',
    '- `@svadmin/surface` & `@svadmin/surface/svelte`: Policy-governed OpenUI Lang v1 runtime (`$var` cross-widget linkage, `OnSelect`, `@Each`, `@First`, `@Last`, `defineOpenUIFunction`, restricted Action slot allowlist, Markdown image URL beacon sanitizer, `@container svadmin-surface` responsive layout, and Artifact revision rollback).',
    '- `@svadmin/ai-elements`: Multi-session persistent `<CopilotPanel>`, IME-safe `<CopilotInlineSlotComposer>`, custom STT `speechConfig`, structured tool cards, and atomic RFC 6902 AG-UI `STATE_DELTA` patching.',
    '',
    '## 2. Perceptual Token & Density System',
    '- Light & dark palettes derive from a single seed color via OKLCH perceptual scales with optional WCAG 2.1 AA (`4.5:1`) / APCA (`Lc >= 60`) `autoClampContrast` protection.',
    '- 5-tier surface elevation variables (`--svadmin-bg-1` .. `--svadmin-bg-5`), 4-tier neutral fills (`--svadmin-fill-1` .. `--svadmin-fill-4`), 4-tier text hierarchy (`--svadmin-text-1` .. `--svadmin-text-4`), and `--svadmin-*-rgb` channel triplets support local subtree overrides (`data-theme`, `data-color-scheme`, `data-svadmin-density`) mirrored automatically into portaled overlays.',
    '- Compact B2B density uses formulaic spatial derivation (`sizeUnit = 4px`, `sizeStep = 2px` in `compact` vs `4px` in `default`), compressing control heights (`32px -> 28px -> 24px`) and table cell padding systematically.',
    '',
  ].join('\n');
}

function buildPatternsAndMigrationMarkdown(): string {
  return [
    '# SVAdmin Tier-2 Patterns: Enterprise B2B Recipes & Legacy Migration Diffs',
    '',
    '## 1. High-Frequency Enterprise B2B Patterns',
    '- **Wide Data Table Ergonomics**: Enable `<AutoTable stickyHeader autoRowSpan={["region", "dept"]} exportFormat="xlsx" preserveSelectedRowKeys />`; overflowing wide tables automatically attach a viewport-bottom synchronized sticky horizontal scrollbar.',
    '- **Non-Blocking & Preflight Form Validation**: Use `{ warningOnly: true }` on field rules for non-blocking warnings, call `form.validateFields(undefined, { validateOnly: true })` to enable/disable submit buttons silently without red field borders, and configure `scrollToFirstError={{ focus: true, offsetTop: 64 }}` for fixed topbars.',
    '- **High-Volume Pickers**: Pass `virtualListProps={{ height: 240, itemHeight: 32 }}` on `<Cascader>`, `dragToSort` + `saveOnBlur` + `splitOnPaste` on `<RichSelect mode="multiple">`, and `fixedTime` + `clearRangeOnReselect` on `<DateRangeInput showTime />`.',
    '- **Cross-Widget OpenUI Linkage**: Declare `$selectedRegion = ""` in OpenUI Lang, bind chart/table selection via `OnSelect("salesChart", "region", "$selectedRegion")`, and filter sibling tables via `@Filter(rows, "region", "==", $selectedRegion)` without extra model round-trips.',
    '- **Structured Copilot Capsule Prompts**: Use `<CopilotInlineSlotComposer template="Audit [resource=orders] over [window:select=7d|24h|30d]" />` for IME-safe, undoable fill-in-the-blank operator workflows.',
    '',
    '## 2. Cross-Framework & Legacy Svelte 4 -> Svelte 5 Migration Diffs',
    '',
    '| Legacy Imperative / Hook Pattern | SVAdmin Svelte 5 Idiomatic Pattern |',
    '| --- | --- |',
    '| `export let value; $: doubled = value * 2;` | `let { value = $bindable(0) }: Props = $props(); const doubled = $derived(value * 2);` |',
    '| `<slot name="extra" {row} />` | `extra?: Snippet<[Row]>;` + `{@render extra?.(row)}` |',
    '| Global CSS `.custom-select .inner-dropdown { ... }` | Semantic slot resolver `classNames={{ dropdown: "..." }}` / `styles={{ dropdown: "..." }}` |',
    '| Hardcoded `z-index: 9999` on nested drawers/modals | Automatic `ZIndexContext` stacking inside `PopupPortal` & `Trigger` |',
    '| Manual `useForm()` hook + imperative `setFieldsValue` | Declarative `bind:values` or `formRef.validateFields(names, { validateOnly: true })` |',
    '| Raw HTML/Markdown table dump from LLM chat | Policy-governed `openui` fence + `auditOpenUIDataIntegrity` + `runBoundedOpenUIAutofix` |',
    '',
  ].join('\n');
}

function buildComponentsReferenceMarkdown(catalog: readonly DesignComponentSpec[]): string {
  const byCategory = new Map<string, DesignComponentSpec[]>();
  for (const item of catalog) {
    const bucket = byCategory.get(item.category) ?? [];
    bucket.push(item);
    byCategory.set(item.category, bucket);
  }

  const lines: string[] = [
    '# SVAdmin Component Catalog Quick Reference',
    '',
    `Total indexed components: **${catalog.length}**`,
    '',
  ];

  for (const [category, items] of [...byCategory.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    lines.push(`## ${category} (${items.length})`);
    lines.push('');
    lines.push('| Component | Import Path | Key Props | Bindables | Anatomy Slots |');
    lines.push('| --- | --- | --- | --- | --- |');
    for (const comp of items.sort((a, b) => a.name.localeCompare(b.name))) {
      const keyProps = comp.keyProps.slice(0, 6).join(', ') || '—';
      const bindables = comp.bindableProps.join(', ') || '—';
      const slots = comp.anatomySlots.slice(0, 5).join(', ') || 'root';
      lines.push(`| \`${comp.name}\` | \`${comp.importPath}\` | \`${keyProps}\` | \`${bindables}\` | \`${slots}\` |`);
    }
    lines.push('');
  }

  return lines.join('\n');
}

function buildPitfallsAndGatesMarkdown(): string {
  return [
    '# SVAdmin Engineering Invariants, Pitfalls & Verification Gates',
    '',
    '## 1. Styling & OKLCH Semantic Tokens',
    '- Import Tailwind v4 styles once at the application root: `@import "tailwindcss";` followed by `@import "@svadmin/ui/tailwind.css";`.',
    '- Never hardcode hex palette utilities when semantic CSS variables (`var(--background)`, `var(--card)`, `var(--foreground)`, `var(--primary)`, `var(--border)`) exist.',
    '- Customize internal DOM sub-elements via `classNames` and `styles` semantic slot resolvers (`resolveSemanticAnatomy`) rather than brittle `:global()` descendant selectors.',
    '- Inject `buildZeroFoucThemeScript()` in SSR `<head>` to eliminate light/dark hydration flash.',
    '',
    '## 2. Svelte 5 Runes & Pure-Node SSR Rules',
    '- Author components strictly with Svelte 5 Runes (`$props()`, `$state()`, `$derived`, `$derived.by`, `Snippet`) — never legacy `export let` or `<slot>`.',
    '- Guard all browser globals (`typeof window !== "undefined"`, `typeof document !== "undefined"`, `typeof ResizeObserver !== "undefined"`, `typeof ShadowRoot !== "undefined"`) so pure-Node zero-DOM `render()` passes cleanly.',
    '- Keep every non-test `.ts` and `.svelte` module at or under **800 lines**.',
    '',
    '## 3. Enterprise Data Table, Select & ProForm Patterns',
    '- **True `.xlsx` Export & Sticky Scroll**: Use `serializeTableExportXlsx` / `<AutoTable exportFormat="xlsx" />` and viewport-bottom sticky horizontal scrollbars for wide operational tables.',
    '- **Hierarchical Row Merging**: Pass `autoRowSpan={["region", "department"]}` on `<AutoTable>` so consecutive equal values merge vertically without bleeding across parent group boundaries.',
    '- **Batch Paste, Drag-Sort & Blur-Commit**: `<RichSelect mode="multiple" dragToSort saveOnBlur>` splits clipboard text in O(1), reorders selected tags via drag-and-drop, and commits pending search input on blur.',
    '- **Timezone & Fixed-Time Range Determinism**: Pass explicit IANA `timeZone` + `fixedTime` + `clearRangeOnReselect` to `<DateRangeInput showTime />` so inverted date clicks preserve pinned start/end `HH:mm:ss` boundaries.',
    '- **Form Warning-Only & Preflight Checks**: Combine `warningOnly: true` rules, `validateOnly: true` preflight calls, and `scrollToFirstError={{ focus: true, offsetTop: 64 }}`.',
    '',
    '## 4. Streaming OpenUI v1, Security Guardrails & Multi-Session Copilot',
    '- OpenUI Lang v1 supports `$var = literal` state shorthand, `OnSelect` cross-widget filtering, `@Each(rows, "item", expr)`, `@First`/`@Last`, continuation-safe multi-line ternaries, and custom `@Func` formatters (`defineOpenUIFunction`).',
    '- Enforce runtime security and accuracy via `enforceRuntimeActionSlotAllowlist`, `sanitizeOpenUIUrl` / `sanitizeOpenUIMarkdownUrls`, `auditOpenUIDataIntegrity`, and `runBoundedOpenUIAutofix`.',
    '- Sync agent state deltas atomically via `applyAgUiStateDelta` (RFC 6902) or `createBidirectionalA2UIBridge` (A2UI `v0.9`), and split MCP Apps payloads via `splitMcpAppsToolPayload`.',
    '',
  ].join('\n');
}

function buildMainSkillMarkdown(catalog: readonly DesignComponentSpec[]): string {
  const categoryCounts = new Map<string, number>();
  for (const c of catalog) {
    categoryCounts.set(c.category, (categoryCounts.get(c.category) ?? 0) + 1);
  }
  const summaryBullets = [...categoryCounts.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([cat, count]) => `- \`${cat}\`: **${count}** components`)
    .join('\n');

  return [
    '---',
    'name: svadmin',
    'description: Build, customize, and debug enterprise Svelte 5 admin applications, ProTable/ProForm workflows, streaming OpenUI v1 generative surfaces, and multi-session AI Copilots with SVAdmin.',
    '---',
    '',
    '# SVAdmin Coding-Agent Skill (Tiered Reference Pack)',
    '',
    'Use this skill whenever writing or modifying Svelte 5 pages, resources, data tables, forms, themes, or generative OpenUI / Copilot workflows built on `@svadmin/*`.',
    '',
    '## Progressive Context Loading Order',
    '1. **Tier-1 Architecture & Tokens**: Read `overview/architecture-and-tokens.md` first for package boundaries, 5-tier elevation variables, WCAG/APCA contrast guards, and formulaic `compact` density.',
    '2. **Tier-2 Enterprise Recipes & Migration Diffs**: Read `patterns/enterprise-b2b-and-migration.md` for wide-table, non-blocking form, OpenUI `$var` cross-filtering, structured slot capsule, and legacy migration diffs.',
    '3. **Tier-3 Exact Component APIs**: Read `references/components-catalog.md` for exact import paths, key props, `$bindable` properties, and semantic `anatomySlots`.',
    '4. **Tier-4 Guardrails & SSR Gates**: Read `references/pitfalls-and-gates.md` before authoring custom CSS, pure-Node SSR routes, timezone pickers, or OpenUI security policies.',
    '',
    '## Indexed Component Coverage',
    summaryBullets,
    '',
    '## Workspace CLI Quick Commands',
    '- Pull a page block into local source: `svadmin block add <block-name> --write`',
    '- Compare local edits against upstream block registry: `svadmin block diff <block-name>`',
    '- Compile dual-mode OKLCH / DTCG / Figma theme CSS: `svadmin theme build --seed "#2563eb" --out src/theme.css`',
    '- Refresh this tiered AI coding skill pack: `svadmin setup-agent --write`',
    '',
  ].join('\n');
}

/**
 * 构建分层零幻觉编码智能体技能包文件集合（支持 `skills/svadmin`、`.claude/skills/svadmin` 与 `.cursor/rules/svadmin.mdc`）。
 */
export function buildAgentSkillBundle(
  options: Pick<SetupAgentOptions, 'target' | 'outDir' | 'catalog'> & {
    projectDirectory?: string | undefined;
    mode?: SetupAgentMode | undefined;
    check?: boolean | undefined;
  },
): GeneratedAgentSkillBundle {
  const catalog = options.catalog ?? DESIGN_COMPONENT_CATALOG;
  const skillMd = buildMainSkillMarkdown(catalog);
  const overviewMd = buildOverviewArchitectureMarkdown(catalog);
  const patternsMd = buildPatternsAndMigrationMarkdown();
  const catalogRefMd = buildComponentsReferenceMarkdown(catalog);
  const pitfallsRefMd = buildPitfallsAndGatesMarkdown();

  const files: Array<{ relativePath: string; content: string }> = [];
  const baseDir = options.outDir ?? 'skills/svadmin';

  const pushTieredSkillDir = (dirPrefix: string) => {
    files.push(
      { relativePath: path.posix.join(dirPrefix, 'SKILL.md'), content: skillMd },
      { relativePath: path.posix.join(dirPrefix, 'overview/architecture-and-tokens.md'), content: overviewMd },
      { relativePath: path.posix.join(dirPrefix, 'patterns/enterprise-b2b-and-migration.md'), content: patternsMd },
      { relativePath: path.posix.join(dirPrefix, 'references/components-catalog.md'), content: catalogRefMd },
      { relativePath: path.posix.join(dirPrefix, 'references/pitfalls-and-gates.md'), content: pitfallsRefMd },
    );
  };

  if (options.target === 'default' || options.target === 'all') {
    pushTieredSkillDir(baseDir);
  }

  if (options.target === 'claude' || options.target === 'all') {
    pushTieredSkillDir('.claude/skills/svadmin');
  }

  if (options.target === 'cursor' || options.target === 'all') {
    const cursorMdc = [
      '---',
      'description: SVAdmin Svelte 5 enterprise UI, OpenUI Lang v1, and ProTable/ProForm coding conventions',
      'globs: ["**/*.svelte", "**/*.ts"]',
      'alwaysApply: false',
      '---',
      '',
      skillMd.replace(/^---[\s\S]*?---\n+/u, ''),
      overviewMd,
      patternsMd,
      pitfallsRefMd,
    ].join('\n');
    files.push({ relativePath: '.cursor/rules/svadmin.mdc', content: cursorMdc });
  }

  const activeMode: SetupAgentMode = options.mode ?? 'skill';
  const projDir = options.projectDirectory ?? process.cwd();
  if (activeMode === 'skill' || activeMode === 'both') {
    const combinedMd = [skillMd.replace(/^---[\s\S]*?---\n+/u, ''), overviewMd, patternsMd, pitfallsRefMd].join('\n');
    files.push(...buildExtraIdeSkillFiles(options.target, combinedMd));
  }
  const finalFiles = activeMode === 'mcp'
    ? [...buildAgentMcpConfigFiles(projDir, options.target)]
    : activeMode === 'both'
      ? [...files, ...buildAgentMcpConfigFiles(projDir, options.target)]
      : files;
  const checkReport = options.check
    ? checkAgentInstallationFiles(projDir, finalFiles.map((f) => f.relativePath))
    : undefined;
  return {
    files: finalFiles,
    componentCount: catalog.length,
    ...(checkReport ? { checkReport } : {}),
  };
}

export function executeSetupAgent(options: SetupAgentOptions): {
  written: string[];
  bundle: GeneratedAgentSkillBundle;
  files: GeneratedAgentSkillBundle['files'];
  checkReport?: SetupAgentCheckReport | undefined;
} {
  const bundle = buildAgentSkillBundle(options);
  const written: string[] = [];
  if (options.write && !options.check) {
    for (const file of bundle.files) {
      const absPath = path.resolve(options.projectDirectory, file.relativePath);
      fs.mkdirSync(path.dirname(absPath), { recursive: true });
      fs.writeFileSync(absPath, file.content, 'utf8');
      written.push(absPath);
    }
  }
  return {
    written,
    bundle,
    files: bundle.files,
    ...(bundle.checkReport ? { checkReport: bundle.checkReport } : {}),
  };
}

/** `svadmin setup-agent [--client|--target default|claude|cursor|vscode|codex|all] [--mode skill|mcp|both] [--check] [--out-dir <dir>] [--project-dir <dir>] [--write]` */
export function setupAgentCommand(args: readonly string[]): void {
  const projectDirectory = path.resolve(process.cwd(), readCliFlag(args, '--project-dir') ?? '.');
  const rawTarget = (readCliFlag(args, '--client') ?? readCliFlag(args, '--target') ?? 'default') as SetupAgentTarget;
  if (!['default', 'claude', 'cursor', 'vscode', 'codex', 'all'].includes(rawTarget)) {
    throw new Error(`Invalid --client/--target "${rawTarget}". Expected one of: default, claude, cursor, vscode, codex, all`);
  }
  const rawMode = (readCliFlag(args, '--mode') ?? 'skill') as SetupAgentMode;
  if (!['skill', 'mcp', 'both'].includes(rawMode)) {
    throw new Error(`Invalid --mode "${rawMode}". Expected one of: skill, mcp, both`);
  }
  const check = args.includes('--check');
  const outDir = readCliFlag(args, '--out-dir');
  const write = args.includes('--write') && !check;

  const { written, bundle } = executeSetupAgent({
    projectDirectory,
    target: rawTarget,
    mode: rawMode,
    check,
    ...(outDir ? { outDir } : {}),
    write,
  });

  if (check && bundle.checkReport) {
    console.log(pc.bold(`\nsvadmin setup-agent --check (${bundle.checkReport.checkedFiles.length} file(s) audited)`));
    if (!bundle.checkReport.ok) {
      for (const missing of bundle.checkReport.missingFiles) {
        console.error(pc.red(`  ✘ missing ${missing}`));
      }
      throw new Error(`Agent installation check failed: ${bundle.checkReport.missingFiles.length} missing file(s).`);
    }
    console.log(pc.green('  ✔ All expected coding-agent files are installed.\n'));
    return;
  }

  console.log(pc.bold(`\nsvadmin setup-agent (${bundle.componentCount} components indexed, mode=${rawMode})`));
  for (const f of bundle.files) {
    console.log(`  ${write ? pc.green('✔ wrote') : pc.cyan('• plan ')} ${f.relativePath}`);
  }
  if (!write) {
    console.log(pc.yellow('\n  Dry run only; re-run with --write to materialize agent files.\n'));
  } else {
    console.log(pc.green(`\n  ✔ Generated ${written.length} coding-agent file(s).\n`));
  }
}

/**
 * `svadmin block <add|diff|list|pack> ...`
 * 提供比 `add block <name> --diff` 更直观的一级区块生命周期命令，同时 100% 复用底层冲突感知状态机。
 */
export function blockCommand(args: readonly string[], scaffold: ScaffoldManifest): void | Promise<void> {
  const [action, ...rest] = args;
  if (!action || action === 'list' || action === '--list') {
    return addCommand(['block', '--list', ...rest], scaffold);
  }
  if (action === 'status') {
    const projectDir = readCliFlag(rest, '--project-dir') ?? process.cwd();
    const regFile = readCliFlag(rest, '--block-registry');
    const manifest = regFile
      ? loadBlockRegistryFromFile(regFile, projectDir)
      : exportBlockRegistryManifest();
    const reports = inspectInstalledBlocksStatus(path.resolve(projectDir), manifest);
    if (rest.includes('--json')) {
      console.log(JSON.stringify(reports, null, 2));
      return;
    }
    if (reports.length === 0) {
      console.log(pc.dim('  No installed blocks recorded in svadmin.materials.json.'));
      return;
    }
    for (const r of reports) {
      const ver = r.availableVersion ? `${r.installedVersion} -> ${r.availableVersion}` : r.installedVersion;
      console.log(`  [${r.status}] ${r.blockName} (${ver})`);
      if (r.modifiedFiles.length > 0) console.log(pc.yellow(`    modified: ${r.modifiedFiles.join(', ')}`));
      if (r.missingDependencies.length > 0) console.log(pc.yellow(`    missing deps: ${r.missingDependencies.join(', ')}`));
    }
    return;
  }
  if (action === 'add') {
    return addCommand(['block', ...rest], scaffold);
  }
  if (action === 'diff') {
    const forwarded = rest.includes('--diff') ? rest : [...rest, '--diff'];
    return addCommand(['block', ...forwarded], scaffold);
  }
  if (action === 'upgrade') {
    const forwarded = rest.includes('--upgrade') ? rest : [...rest, '--upgrade'];
    return addCommand(['block', ...forwarded], scaffold);
  }
  if (action === 'remove') {
    const forwarded = rest.includes('--remove') ? rest : [...rest, '--remove'];
    return addCommand(['block', ...forwarded], scaffold);
  }
  if (action === 'pack') {
    return addCommand(['--pack-block', ...rest], scaffold);
  }
  throw new Error(
    'Usage: svadmin block <add|diff|status|upgrade|remove|list|pack> [block-name] [--project-dir <dir>] [--block-registry <source>] [--write] [--json]',
  );
}

/**
 * `svadmin theme build [--seed <#hex>] [--from <tokens.json>] [--out <theme.css>] [--package <@org/theme-name>] [--package-dir <dir>]`
 */
export function themeCommand(args: readonly string[]): void {
  const [action, ...rest] = args;
  if (action !== 'build') {
    throw new Error(
      'Usage: svadmin theme build [--seed <#hex>] [--from <tokens.json>] [--out <theme.css>] [--package <package-name>] [--package-dir <dir>]',
    );
  }

  const fromFile = readCliFlag(rest, '--from');
  const seed = readCliFlag(rest, '--seed') ?? readCliFlag(rest, '--brand');
  const outCss = readCliFlag(rest, '--out');
  const pkgName = readCliFlag(rest, '--package');
  const pkgDir = readCliFlag(rest, '--package-dir');

  const rawJson = fromFile
    ? (JSON.parse(fs.readFileSync(path.resolve(process.cwd(), fromFile), 'utf8')) as Record<string, unknown>)
    : undefined;
  const bundle = normalizeThemeSource(rawJson, seed);
  const css = renderThemeStylesheet(bundle);

  if (pkgName) {
    const slug = pkgName.replace(/^@[^/]+\//u, '');
    const targetDir = path.resolve(process.cwd(), pkgDir ?? slug);
    const written = scaffoldPublishableThemePackage({
      packageName: pkgName,
      outDir: targetDir,
      bundle,
    });
    console.log(pc.green(`  ✔ Built publishable theme package ${pkgName} (${written.length} files) → ${targetDir}`));
  }

  if (outCss) {
    const absOut = path.resolve(process.cwd(), outCss);
    fs.mkdirSync(path.dirname(absOut), { recursive: true });
    fs.writeFileSync(absOut, css, 'utf8');
    console.log(pc.green(`  ✔ Built dual-mode theme CSS (${bundle.brandPrimary}) → ${absOut}`));
  } else if (!pkgName) {
    process.stdout.write(css);
  }
}
