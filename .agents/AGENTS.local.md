# SVAdmin Project-Local Agent Guardrails

> 项目级补充规范（不被 `agmesh deploy` 覆盖）。遵循倒置信任金字塔：**架构约束 > 类型契约 > 带修复指引的门禁脚本 > 行为测试 > 文字规则**。

## 规则 ↔ 确定性门禁映射表（Rule Table）

已被下列门禁强制拦截的规则，不再在日常提示词或说明文档中重复堆砌：

| 工程约束 | 强制执行载体（单测 / CLI 门禁 / MCP） | 触发与豁免纪律 |
| --- | --- | --- |
| 业务视图禁止裸 `fetch`/`axios` 及非语义 `<div onclick>` | `bun run check:vibe-governance` / `svadmin_verifyGovernance` | `@vibe-escape: <reason>` **仅豁免当前行或紧邻下一条语句**；文件头 Level 3/4 声明不豁免文件内违规 |
| `@svadmin/ui` 仅用语义设计 Token，禁硬编码色板与裸 Hex | `bun run tokens:check` / `bun run check:styles` / `component-color-tokens.test.ts` | 修改主题或样式时按需加载 `.agents/skills/design-tokens/SKILL.md` |
| 包依赖方向、公开导出、核心包导出表面积封顶、手写 CSS 可读性（禁单行压缩及遗留空壳 CSS 回潮）与构建体积预算 | `bun run check:architecture` / `bun run pack:check` / `bun run bundle:entrypoints` | 迁移旧接口后立即删除遗留导出与妥协注释；领域策略表单走 JSON Schema / `AutoForm`，不得突破 `scripts/architecture-boundaries.json` 中的 `surfaceAreaCeilings` |
| 第三方补丁仅限安全漏洞、模板同步补丁与纯 `.d.ts` 声明修复 | `bun run check:patches` | 非安全、非模板补丁严禁修改运行时 JS/TS，须将兼容逻辑迁入 `@svadmin/*` 适配器 |
| 编译期强类型与边界契约（禁无约束 `any`） | `bun run typecheck` / `bun run check:type-boundaries` / `bun run check:types` | 外部响应与工具入参按 `unknown` 经契约校验收敛 |
| 页面状态矩阵（空/错/加载）与双分辨率视觉实证 | `bun scripts/ui-state-evidence-check.ts` / `bun run test:e2e` | UI 变更须覆盖 `1440x900` 与 `1920x1080` 及错误恢复边界 |

## 闭环演进与上下文纪律

1. **重复错误结构化根治**：同一类错误出现两次以上时，优先改架构或加报错自带修复指引（`remediation`）的门禁脚本，证明新检查能拦截真实历史错误后再登记至上表，不靠追加长篇文字叮嘱。
2. **清除误导榜样**：修 Bug 直击根因，不在代码库保留临时补丁或解释妥协原因的“借口注释”（Agent 会把最近打开文件的写法当作仓库标准复制）。
3. **长任务极简实证留痕**：多阶段或并行任务采用单行 TSV（`ts	phase	decision	why	evidence	result`）记录决策，`evidence` 仅填 commit、`file:line`、命令或截图路径指针。
