---
title: Enterprise Component Migration
description: Upgrade guidance for enterprise component contracts, async relation pickers, and SSR parity.
---

This guide summarizes the breaking contract upgrades across `@svadmin/core`, `@svadmin/ui`, `@svadmin/lite`, `@svadmin/ai-elements`, and `@svadmin/devtools-contract`. Complete data contract migrations before upgrading UI packages.

## Recommended Upgrade Sequence

1. **Upgrade `@svadmin/core` first**: adopt resource contract schemas, task providers, import/export utilities, and strict temporal types. Install optional `exceljs` if using `@svadmin/core/spreadsheet-xlsx`.
2. **Upgrade `@svadmin/ui`**: replace updated components from the public package entrypoints (`@svadmin/ui` or `@svadmin/ui/pro`) rather than importing example paths.
3. **Upgrade `@svadmin/lite` (if using SSR / no-JS routes)**: inspect `PARITY.md` to verify exact vs fallback server-rendered boundaries.
4. **Upgrade companion packages**: move AI session surfaces to `@svadmin/ai-elements` and diagnostic trace contracts to `@svadmin/devtools-contract`.
5. **Validate backend & provider boundaries**: run contract, permission, tenant, and file-handling acceptance checks against your host backend before release.

## Dependency & Runtime Checklist

- Keep `@svadmin/core` and `@svadmin/lite` on compatible semver ranges.
- Keep `exceljs` as an optional peer dependency only needed for `@svadmin/core/spreadsheet-xlsx`.
- Storybook only discovers stories inside `packages/ui/stories`; internal test fixtures stay excluded from published story bundles.
- Design tokens, component contracts, and parity tests remain source-of-truth inside the repository.

## Pre-Release Verification

```sh
bun run check:parity
bun run pack:check
bun run check:type-boundaries
```
