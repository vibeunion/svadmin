# PR 1003 生成式工作台浏览器证据

渲染提交：`1ce90ab9`（`bun run build:example` 产物，`bun run --cwd example preview` 本地预览）。真实 Chromium 渲染 `/workspace/generative` 路由，使用 example 内存 DataProvider，不包含真实后端验收。

`generative-1440x900.png` 与 `generative-1920x1080.png` 是同一次「Stream Live」执行后的真实视口截图（`ops_manager` 角色、渐进 DSL 流式渲染完成态）。

| 状态矩阵 | 已验证行为 |
| --- | --- |
| 授权策略 / `ops_manager` | 仅 `products`、`sales_orders`、`users` 进入 SurfacePolicy，其余资源（含 `billing_invoices`、`security_sessions`）出现在「Pruned by RBAC」清单中 |
| 角色切换 / `warehouse_auditor` | 授权与剪枝清单随 `AccessControlProvider` 重新派生，策略不会上抛未授权资源 |
| surface-dsl/v1 流式生成 | `Stream Live` 结束后 `data-testid="surface-widget-*"` 8 个、表面区域 10 个，未遗留 `surface-pending-*` 占位 |
| 渐进占位骨架 | 流式过程中的前向引用插槽渲染为 `surface-pending-*` 栅格骨架，无副作用、无数据请求 |
| 确定性修复 | 带瑕疵 JSON 提案经 `repairSurfaceProposal` 本地修复后通过 `validateSurfaceSpec`，且不绕过资源/字段授权 |
| DevTools 自愈 | `captureGenerativeUIIssues` / `captureGenerativeUIRepairs` 输出可序列化诊断，接入 self-healing 报告 |
| 1440x900 | 无横向溢出（`scrollWidth - clientWidth = 0`） |
| 1920x1080 | 无横向溢出（`scrollWidth - clientWidth = 0`） |

采集脚本为一次性 Playwright 脚本（登录 `admin@example.com` / `demo` 后进入 `/workspace/generative`），未提交为仓库测试。