---
title: 企业后台迁移指南
description: 从传统管理后台渐进式迁移到 SVAdmin Pro 组件体系、Schema 推断与自动化代码升级
---

本文档提供将存量中后台前端平滑迁移到 SVAdmin 架构的标准工程路径。

## 1. 运行自动化 Codemod（`svadmin migrate`）

建议先执行只读扫描查看可自动升级的过时导入与属性，确认无误后再写入：

```bash
bunx @svadmin/create migrate
bunx @svadmin/create migrate --write
```

## 2. 以 Schema 替代手写请求层

利用 CLI 从 OpenAPI 3.x / JSON Schema / 数据库结构一键推断 `ResourceDefinition` 与强类型 DTO / Hooks：

```bash
bunx @svadmin/create infer --file ./openapi.yaml --type openapi --out-dir src/resources --write
```

生成的模块可直接驱动 `AutoTable`、`AutoForm`、`StepsForm` 与 `ProDescriptions`，无需手写重复的列表分页、表单状态与校验代码。

## 3. 渐进式工作台与 4 层逃生舱

1. 先用 `<AdminApp navigation="mix" showTabs />` 统一主导航、多页签与权限守卫。
2. 对常规 CRUD 页面优先采用 `QueryFilter` + `AutoTable` + `ModalForm` + `ProCard`。
3. 遇到深度定制场景时遵循“Schema -> Snippet 插槽 -> Headless Hooks -> `swizzle --eject`”四层渐进逃生舱，保持业务可长期演进。
