---
name: poteto-workflow
description: "基于 Lauren Tan (@poteto) pstack 适配的严谨 AI 研发技能：目标复述对齐、专业术语重塑（reframe）、任务深挖（sharpen）、倒金字塔纠偏（correct）、规则消融去废话（no-prose）及指针级实证留痕。适用于需求澄清、复杂重构、治理门禁演进与多任务并行验收。"
---

# Poteto 严谨工程工作流（SVAdmin 适配版）

上游来源：`cursor/plugins/tree/main/pstack`（Lauren Tan / `@poteto`）。本技能按 `svadmin` 工程体系精简适配，不堆砌冗余自然语言提示词。

## 1. 动手前目标对齐与问题深挖

- **先复述再改代码（In Your Own Words）**：面对口语化、碎片化或高风险需求，先用直白语言复述“用户目标是什么、正在解决什么核心问题”，确认无误后再触碰代码；若前置决策分支未清，引导逐轮单问题追问（或建议 `/grill-me`）。
- **借领域术语重塑（Reframe）**：当描述模糊时，从真实源码出发列出 5–10 个最能改变实现方案的精确工程术语（如乐观更新、状态矩阵、ReBAC、行级逃生舱、幂等变更）及相邻领域成熟解法，用精确术语重写需求。
- **往深处挖而非摊大（Sharpen）**：不扩大功能范围，先明确：① 顶尖工程师在此会多做哪一步；② 应从哪份一手源码/原始数据切入；③ 用什么确定性工具验证；④ 除主观判断外什么客观信号能证明结果正确。能靠实验定夺的先跑最小原型，纯产品偏好留给人类拍板。

## 2. 倒金字塔纠偏（Correct & No-Comments）

当 Agent 在仓库中重复犯同类错误（≥2 次）或修复缺陷时，按优先级从高到低根治：

1. **改架构消除错误状态**：单一状态归属、收敛唯一推荐入口、隐藏内部模块使错误导入直接编译失败、迁移调用方后立即删除遗留 API。
2. **强类型与自带修复方案的门禁**：在 TypeScript 类型或 `scripts/check-*.ts` / `@svadmin/mcp` 中拦截，报错信息（`remediation`）必须直接指明替代的文件、Hook 或组件。
3. **行为测试而非实现耦合测试**：验证真实用户行为与边界状态，修掉业务坏了仍绿的假测试。
4. **清理坏榜样与借口注释**：假定下一个 Agent 只看当前打开的文件并照抄最近写法——禁止保留临时补丁、宽泛豁免和解释妥协原因的 workaround 注释。
5. **最后才写文字规则**：仅对无法机械校验的判断类原则保留极简说明，并登记到 `.agents/AGENTS.local.md` 的门禁映射表。

## 3. 规则消融与去套话（No-Prose & Unslop）

- **门禁替代小作文**：盘点 `AGENTS.md`、Skills 与规范文档，凡已被类型、Lint 或测试强制执行的条款立即删除重复文字；未证明有实质增益的长篇规范不常驻上下文。
- **直白表达（Bro / Unslop）**：汇报进展或切窗口同步时去掉术语黑话、客套开场和空洞修饰词，直接给出核心进展、阻塞点及足够人类拍板的精简背景（Executive Summary）。

## 4. 实证验收与指针留痕（Show Me Your Work）

- **无实证不交付**：必须运行对应测试、治理脚本（如 `bun run check:vibe-governance`）或 UI 状态截图契约（`bun scripts/ui-state-evidence-check.ts`）并给出真实结果。
- **单行 TSV 决策表**：长耗时或多 Agent 协作任务在 `.agents/state/decisions.tsv` 维护单行记录（列：`ts	phase	decision	why	evidence	result`），`evidence` 仅填 commit SHA、`file:line` 或产物路径指针。
