---
title: Enterprise Migration Guide
description: Incrementally adopt SVAdmin Pro components, schema inference, and automated codemods
---

This guide outlines the recommended path for migrating an existing admin frontend to SVAdmin v0.142+ cleanly and incrementally.

## 1. Automated Codemods (`svadmin migrate`)

Run the non-destructive codemod scanner first to review deprecated imports and props before writing any files:

```bash
bunx @svadmin/create migrate
bunx @svadmin/create migrate --write
```

## 2. Schema-First Resource Migration

Replace hand-written CRUD fetch logic with inferred `ResourceDefinition` schemas:

```bash
bunx @svadmin/create infer --file ./openapi.yaml --type openapi --out-dir src/resources --write
```

Generated modules provide typed TypeScript DTOs, `@svadmin/core` CRUD query/mutation hooks, and validated schemas consumed directly by `AutoTable`, `AutoForm`, and `StepsForm`.

## 3. Incremental Shell & Escape Hatches

1. Start by wrapping routes inside `<AdminApp>` with `navigation="mix"` and `showTabs` enabled.
2. Adopt `QueryFilter`, `AutoTable`, `ModalForm`, and `ProCard` for standard CRUD screens.
3. For bespoke workflows, use snippet slots first or eject individual components with `bunx @svadmin/create swizzle <Component> --eject --write`.
