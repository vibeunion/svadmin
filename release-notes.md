:robot: I have created a release *beep* *boop*
---


<details><summary>charts: 0.11.0</summary>

## [0.11.0](https://github.com/vibeunion/svadmin/compare/charts-v0.10.0...charts-v0.11.0) (2026-12-24)


###   BREAKING CHANGES

* **ecosystem:** Removed retired static CSS entries (@svadmin/ui/app.css,   @svadmin/ui/app.theme.css, chrome sub-entries) and svadmin-u-* utility shims   in favor of @svadmin/ui/tailwind.css with @tailwindcss/vite. Run   bunx @svadmin/create migrate --write to upgrade downstream projects.

### =€ Features

* **ecosystem:** close ecosystem gaps with V5 extension wave and Tailwind v4 single-entry migration ([#1016](https://github.com/vibeunion/svadmin/issues/1016)) ([d89dfa2](https://github.com/vibeunion/svadmin/commit/d89dfa2dfe7c481914d294a87deb822f5bec04f9))
* **horizon-32:** pure Tailwind v4 zero-style closure across charts/docs/example (404 components), OpenUI kanban/postmortem/flags/api (91 Rich / 125 stdlib) & ModelRoutingCard ([#1058](https://github.com/vibeunion/svadmin/issues/1058)) ([a2a7d7e](https://github.com/vibeunion/svadmin/commit/a2a7d7ec854aaaed59b6ee508a8b7e40736043aa))
* **horizon-33:** retire unlayered custom CSS & &lt;style&gt; codegen (411 zero-style components), OpenUI webhook/secret/queue/compliance (95 Rich / 133 stdlib) & AgentSandboxExecutionCard ([#1059](https://github.com/vibeunion/svadmin/issues/1059)) ([520b141](https://github.com/vibeunion/svadmin/commit/520b141e903827396481bbf66dcefc63f2b30396))
* **horizon10:** add nested OpenUI layout, unified schema, tz range, treetable & DTCG tokens ([#1041](https://github.com/vibeunion/svadmin/issues/1041)) ([85ff39e](https://github.com/vibeunion/svadmin/commit/85ff39e279bf52cbffd4ea60c336739d005ee0b8))
* **horizon14:** micro-pixel anatomy closure, OpenUI Web Component & multi-vendor AI ([#1048](https://github.com/vibeunion/svadmin/issues/1048)) ([f09b86c](https://github.com/vibeunion/svadmin/commit/f09b86cd26c2f3f386ed345c4ad80a91b9eb7424))
* **horizon9:** OpenUI O(”) žÏÍÕT¨þh§Zß­FvL DAG ôþÔ‹§T SplitGroup ([#1039](https://github.com/vibeunion/svadmin/issues/1039)) ([da82001](https://github.com/vibeunion/svadmin/commit/da8200131b43becd72351c4843de2d2508285b5f))
* **monorepo:** close SSR, charts, CLI, and devtools parity waves ([ce36c38](https://github.com/vibeunion/svadmin/commit/ce36c38cfc44c6a5f01247212b9898046a68622a))
* **monorepo:** complete wave R8 overlay, layout, export and devtools parity ([fe8c7e7](https://github.com/vibeunion/svadmin/commit/fe8c7e78585dd1edda4816f0bc8415e8c65d0b06))
* **styles:** achieve 100% zero-&lt;style&gt; across example/charts/ui-enterprise/ai-elements & zero-hex [@layer](https://github.com/layer) bridge CSS ([#1063](https://github.com/vibeunion/svadmin/issues/1063)) ([82f959d](https://github.com/vibeunion/svadmin/commit/82f959da3964960c22f3235728201e7f9feaa68d))
* **ui:** complete waves 23-31 enterprise components, charts, locales and modular styles ([#976](https://github.com/vibeunion/svadmin/issues/976)) ([21ea059](https://github.com/vibeunion/svadmin/commit/21ea059bed470f41bf086d3097ceb8fdf7f84381))
* **ui:** expand component parity, charts, and template coverage ([bf63d3d](https://github.com/vibeunion/svadmin/commit/bf63d3de0b2eb72f0a306f4e048971cf7e3f5031))


### = Bug Fixes

* **ci:** build charts before surface and pack charts in consumer ([#980](https://github.com/vibeunion/svadmin/issues/980)) ([91fcde4](https://github.com/vibeunion/svadmin/commit/91fcde47fb8debac0ab6fc23e7144000fc934e17))


### =… Elegance & Refactoring

* **monorepo:** complete stage 3 architecture consolidation and cleanup ([#979](https://github.com/vibeunion/svadmin/issues/979)) ([109383c](https://github.com/vibeunion/svadmin/commit/109383ca7d6294935b2c57c6a702b96c0f0c4d05))


### ¡ Performance Improvements

* **monorepo:** eliminate core cycle, slim startup bundle, and parallelize checks ([#983](https://github.com/vibeunion/svadmin/issues/983)) ([21efe8c](https://github.com/vibeunion/svadmin/commit/21efe8ce7afdd0f912029fe011a7bdea846a3636))


### =' Miscellaneous Chores

* **deps:** refresh parity docs and Svelte toolchain ([#948](https://github.com/vibeunion/svadmin/issues/948)) ([262971f](https://github.com/vibeunion/svadmin/commit/262971ff1f48d935885b6539fe9b88558ee20d1b))
* **tooling:** migrate svelte-check to tsgo content mapper ([113043b](https://github.com/vibeunion/svadmin/commit/113043b36f51170e83bef273f990a35755882db4))
</details>

<details><summary>create-svadmin: 0.78.0</summary>

## [0.78.0](https://github.com/vibeunion/svadmin/compare/create-svadmin-v0.77.2...create-svadmin-v0.78.0) (2026-12-24)


###   BREAKING CHANGES

* **ecosystem:** Removed retired static CSS entries (@svadmin/ui/app.css,   @svadmin/ui/app.theme.css, chrome sub-entries) and svadmin-u-* utility shims   in favor of @svadmin/ui/tailwind.css with @tailwindcss/vite. Run   bunx @svadmin/create migrate --write to upgrade downstream projects.

### =€ Features

* **ecosystem:** add design-system MCP, compact reactive OpenUI, OKLCH/DTCG, 16 locales, and npm block publisher ([#1030](https://github.com/vibeunion/svadmin/issues/1030)) ([332e90d](https://github.com/vibeunion/svadmin/commit/332e90d15a17ebbc00f877cd3300a71101b4f65b))
* **ecosystem:** close ecosystem gaps with V5 extension wave and Tailwind v4 single-entry migration ([#1016](https://github.com/vibeunion/svadmin/issues/1016)) ([d89dfa2](https://github.com/vibeunion/svadmin/commit/d89dfa2dfe7c481914d294a87deb822f5bec04f9))
* **horizon11:** slim OpenUI subpaths, v1 envelope, query pushdown & standalone MCP ([#1042](https://github.com/vibeunion/svadmin/issues/1042)) ([810afe2](https://github.com/vibeunion/svadmin/commit/810afe2842bff67bce25ca6ec61b082154b394a8))
* **horizon30:** 6-package zero-style Tailwind v4 closure (365 components), OpenUI rollout/schema/cost & 109-fn stdlib ([#1055](https://github.com/vibeunion/svadmin/issues/1055)) ([990e819](https://github.com/vibeunion/svadmin/commit/990e81946fed6dbff344f51c57e478380969198a))
* **horizon31:** 6-package zero-style Tailwind v4 closure (379 components), OpenUI timeline/audit/rate-limit/env-matrix & 117-fn stdlib ([#1056](https://github.com/vibeunion/svadmin/issues/1056)) ([deae1d3](https://github.com/vibeunion/svadmin/commit/deae1d3725bcc6c108877e145d8afb274c5971cc))
* **horizon6:** OpenUI v1 reactivity/security, dynamic overlays, B2B ergonomics & contrast ([#1036](https://github.com/vibeunion/svadmin/issues/1036)) ([270110c](https://github.com/vibeunion/svadmin/commit/270110c8db33e572c857712c6f2cd728122c5f33))
* **horizon9:** OpenUI O(”) žÏÍÕT¨þh§Zß­FvL DAG ôþÔ‹§T SplitGroup ([#1039](https://github.com/vibeunion/svadmin/issues/1039)) ([da82001](https://github.com/vibeunion/svadmin/commit/da8200131b43becd72351c4843de2d2508285b5f))
* **monorepo:** close SSR, charts, CLI, and devtools parity waves ([ce36c38](https://github.com/vibeunion/svadmin/commit/ce36c38cfc44c6a5f01247212b9898046a68622a))
* **monorepo:** complete wave R8 overlay, layout, export and devtools parity ([fe8c7e7](https://github.com/vibeunion/svadmin/commit/fe8c7e78585dd1edda4816f0bc8415e8c65d0b06))
* **ui:** align calendar, image, and QR panel metrics ([#858](https://github.com/vibeunion/svadmin/issues/858)) ([99468b3](https://github.com/vibeunion/svadmin/commit/99468b38f4299a63d0d59db36163a04f6fc008b7))
* **ui:** complete horizon-5 openui copilot sessions, styled xlsx, devtools, and cli ([#1035](https://github.com/vibeunion/svadmin/issues/1035)) ([5c5f87e](https://github.com/vibeunion/svadmin/commit/5c5f87ee320c32e07b74020b386462b47df83c7f))
* **ui:** complete waves 23-31 enterprise components, charts, locales and modular styles ([#976](https://github.com/vibeunion/svadmin/issues/976)) ([21ea059](https://github.com/vibeunion/svadmin/commit/21ea059bed470f41bf086d3097ceb8fdf7f84381))
* **ui:** expand component parity, charts, and template coverage ([bf63d3d](https://github.com/vibeunion/svadmin/commit/bf63d3de0b2eb72f0a306f4e048971cf7e3f5031))
* **ui:** wire horizon-2 runtime primitives, streaming openui ast, and catalog ([#1032](https://github.com/vibeunion/svadmin/issues/1032)) ([4e3874c](https://github.com/vibeunion/svadmin/commit/4e3874c2846e1b1afa349a39154a050a4c94064f))


### = Bug Fixes

* **ci:** clear horizon14 type, test, whitespace, and summary selector failures ([#1049](https://github.com/vibeunion/svadmin/issues/1049)) ([b4099d9](https://github.com/vibeunion/svadmin/commit/b4099d9fda929b0c4575a0e55ad6251aa9a92ce9))
* **create-svadmin:** enforce 300s npm UI propagation wait floor and update migrate CLI docs ([#1023](https://github.com/vibeunion/svadmin/issues/1023)) ([6898b82](https://github.com/vibeunion/svadmin/commit/6898b82da168ce86b73f507ed483ce568dfa8dfd))
* **tooling:** stabilize svelte-check tsgo CI and reminders ([7c1c285](https://github.com/vibeunion/svadmin/commit/7c1c28563f9347a2e090d91bbdd2b449b722187d))
* **ui:** improve mobile safe-area, PageContainer spacing, and WebView touch ergonomics ([#951](https://github.com/vibeunion/svadmin/issues/951)) ([071ec53](https://github.com/vibeunion/svadmin/commit/071ec53a2b6be91ef68ebb8bc91d8c2d94e495ce))


### =… Elegance & Refactoring

* **monorepo:** complete stage 3 architecture consolidation and cleanup ([#979](https://github.com/vibeunion/svadmin/issues/979)) ([109383c](https://github.com/vibeunion/svadmin/commit/109383ca7d6294935b2c57c6a702b96c0f0c4d05))
* post-release CSS-first convergence and module decoupling ([#1026](https://github.com/vibeunion/svadmin/issues/1026)) ([f3124bd](https://github.com/vibeunion/svadmin/commit/f3124bd68e22d15fa6997f29c5307d30be1a1f0f))


### =Ý Documentation

* **create:** default AI business schemas to TypeBox ([#817](https://github.com/vibeunion/svadmin/issues/817)) ([bcd47c1](https://github.com/vibeunion/svadmin/commit/bcd47c1e0097a61043f39feebd3c23a973e865d4))
* **create:** drop duplicated historical entries from the 0.69.0 changelog ([726f741](https://github.com/vibeunion/svadmin/commit/726f74166bf4cfff3466451f7da5023ca752e367))
* **ui:** neutralize the remaining upstream brand references ([d8ee460](https://github.com/vibeunion/svadmin/commit/d8ee46091e274d598b1f764a93d56da22abab13c))


### =' Miscellaneous Chores

* **ci:** guard the repository vocabulary against upstream brand names ([64d9540](https://github.com/vibeunion/svadmin/commit/64d9540fbc5136cdf6f72dbd1867ae4a02073a1f))
* **deps:** refresh parity docs and Svelte toolchain ([#948](https://github.com/vibeunion/svadmin/issues/948)) ([262971f](https://github.com/vibeunion/svadmin/commit/262971ff1f48d935885b6539fe9b88558ee20d1b))
* **example:** merge origin/main with generative workbench bundle measurements ([02e4a4b](https://github.com/vibeunion/svadmin/commit/02e4a4b835496b277dcbe2b1d2008cb61c8f57de))
* **release:** synchronize workspace metadata ([9a8dafa](https://github.com/vibeunion/svadmin/commit/9a8dafac15cbcb6d9733464950fd6e37f1d9351e))
* **release:** synchronize workspace metadata ([81746ce](https://github.com/vibeunion/svadmin/commit/81746ce7783b6f1b16aa50cd221f025c0454e931))
* **release:** synchronize workspace metadata ([302d069](https://github.com/vibeunion/svadmin/commit/302d069852b9c55c4cb21ee5914b91f2db08c639))
* **release:** synchronize workspace metadata ([325108e](https://github.com/vibeunion/svadmin/commit/325108efcb5e14b45cc77e9f1e0bad7c1dbb8e19))
* **release:** synchronize workspace metadata ([fa93ef3](https://github.com/vibeunion/svadmin/commit/fa93ef3c94c740c6a010d77ce630bfed89daceef))
* **release:** synchronize workspace metadata ([ea5b2e2](https://github.com/vibeunion/svadmin/commit/ea5b2e2e8aed208679fe1042ce04508601fc9cd4))
* **release:** synchronize workspace metadata ([7afe7bd](https://github.com/vibeunion/svadmin/commit/7afe7bdb53bfdc642019cccb8683717ee7f5eabe))
* **tooling:** migrate svelte-check to tsgo content mapper ([113043b](https://github.com/vibeunion/svadmin/commit/113043b36f51170e83bef273f990a35755882db4))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @svadmin/mcp bumped to 0.20.0
    * @svadmin/surface bumped to 0.39.0
</details>

<details><summary>editor: 0.10.0</summary>

## [0.10.0](https://github.com/vibeunion/svadmin/compare/editor-v0.9.0...editor-v0.10.0) (2026-12-24)


### =€ Features

* **styles:** achieve 100% zero-&lt;style&gt; across example/charts/ui-enterprise/ai-elements & zero-hex [@layer](https://github.com/layer) bridge CSS ([#1063](https://github.com/vibeunion/svadmin/issues/1063)) ([82f959d](https://github.com/vibeunion/svadmin/commit/82f959da3964960c22f3235728201e7f9feaa68d))
* **ui:** expand component parity, charts, and template coverage ([bf63d3d](https://github.com/vibeunion/svadmin/commit/bf63d3de0b2eb72f0a306f4e048971cf7e3f5031))


### =' Miscellaneous Chores

* **deps:** refresh parity docs and Svelte toolchain ([#948](https://github.com/vibeunion/svadmin/issues/948)) ([262971f](https://github.com/vibeunion/svadmin/commit/262971ff1f48d935885b6539fe9b88558ee20d1b))
</details>

<details><summary>flow: 0.10.0</summary>

## [0.10.0](https://github.com/vibeunion/svadmin/compare/flow-v0.9.0...flow-v0.10.0) (2026-12-24)


### =€ Features

* **styles:** achieve 100% zero-&lt;style&gt; across example/charts/ui-enterprise/ai-elements & zero-hex [@layer](https://github.com/layer) bridge CSS ([#1063](https://github.com/vibeunion/svadmin/issues/1063)) ([82f959d](https://github.com/vibeunion/svadmin/commit/82f959da3964960c22f3235728201e7f9feaa68d))
* **ui:** expand component parity, charts, and template coverage ([bf63d3d](https://github.com/vibeunion/svadmin/commit/bf63d3de0b2eb72f0a306f4e048971cf7e3f5031))


### ¡ Performance Improvements

* **monorepo:** eliminate core cycle, slim startup bundle, and parallelize checks ([#983](https://github.com/vibeunion/svadmin/issues/983)) ([21efe8c](https://github.com/vibeunion/svadmin/commit/21efe8ce7afdd0f912029fe011a7bdea846a3636))


### =' Miscellaneous Chores

* **deps:** refresh parity docs and Svelte toolchain ([#948](https://github.com/vibeunion/svadmin/issues/948)) ([262971f](https://github.com/vibeunion/svadmin/commit/262971ff1f48d935885b6539fe9b88558ee20d1b))
* **tooling:** harden content mapper coverage and document workarounds ([4a0d2ff](https://github.com/vibeunion/svadmin/commit/4a0d2ff831f801a19fb87dfa577e5cd2ce6b6ef7))
* **tooling:** migrate svelte-check to tsgo content mapper ([113043b](https://github.com/vibeunion/svadmin/commit/113043b36f51170e83bef273f990a35755882db4))
</details>

<details><summary>mcp: 0.20.0</summary>

## [0.20.0](https://github.com/vibeunion/svadmin/compare/mcp-v0.19.0...mcp-v0.20.0) (2026-12-24)


###   BREAKING CHANGES

* **ecosystem:** Removed retired static CSS entries (@svadmin/ui/app.css,   @svadmin/ui/app.theme.css, chrome sub-entries) and svadmin-u-* utility shims   in favor of @svadmin/ui/tailwind.css with @tailwindcss/vite. Run   bunx @svadmin/create migrate --write to upgrade downstream projects.

### =€ Features

* **ecosystem:** add design-system MCP, compact reactive OpenUI, OKLCH/DTCG, 16 locales, and npm block publisher ([#1030](https://github.com/vibeunion/svadmin/issues/1030)) ([332e90d](https://github.com/vibeunion/svadmin/commit/332e90d15a17ebbc00f877cd3300a71101b4f65b))
* **ecosystem:** close ecosystem gaps with V5 extension wave and Tailwind v4 single-entry migration ([#1016](https://github.com/vibeunion/svadmin/issues/1016)) ([d89dfa2](https://github.com/vibeunion/svadmin/commit/d89dfa2dfe7c481914d294a87deb822f5bec04f9))
* **generative-ui:** permission-filtered surface DSL, AG-UI action loop, and MCP-Apps views ([d4d3cc3](https://github.com/vibeunion/svadmin/commit/d4d3cc31936b35c93ec32c55d25d9fa091d5adea))
* **generative-ui:** wire permission-filtered surface DSL and AG-UI action loop ([5d1c53c](https://github.com/vibeunion/svadmin/commit/5d1c53cc6c169e96a79aa0a0a86dae5126630cfc))
* **horizon-32:** pure Tailwind v4 zero-style closure across charts/docs/example (404 components), OpenUI kanban/postmortem/flags/api (91 Rich / 125 stdlib) & ModelRoutingCard ([#1058](https://github.com/vibeunion/svadmin/issues/1058)) ([a2a7d7e](https://github.com/vibeunion/svadmin/commit/a2a7d7ec854aaaed59b6ee508a8b7e40736043aa))
* **horizon-33:** retire unlayered custom CSS & &lt;style&gt; codegen (411 zero-style components), OpenUI webhook/secret/queue/compliance (95 Rich / 133 stdlib) & AgentSandboxExecutionCard ([#1059](https://github.com/vibeunion/svadmin/issues/1059)) ([520b141](https://github.com/vibeunion/svadmin/commit/520b141e903827396481bbf66dcefc63f2b30396))
* **horizon11:** slim OpenUI subpaths, v1 envelope, query pushdown & standalone MCP ([#1042](https://github.com/vibeunion/svadmin/issues/1042)) ([810afe2](https://github.com/vibeunion/svadmin/commit/810afe2842bff67bce25ca6ec61b082154b394a8))
* **horizon14:** micro-pixel anatomy closure, OpenUI Web Component & multi-vendor AI ([#1048](https://github.com/vibeunion/svadmin/issues/1048)) ([f09b86c](https://github.com/vibeunion/svadmin/commit/f09b86cd26c2f3f386ed345c4ad80a91b9eb7424))
* **horizon15-18:** pure-Tailwind flat controls, OpenUI 1.3 MCP/stdlib & AI workbench closure ([96d735b](https://github.com/vibeunion/svadmin/commit/96d735bb0186f6e32ed30306e5a94d67b93828a7))
* **horizon19:** pure-Tailwind flat display/nav controls, OpenUI filter/date stdlib & AI HITL cards ([6fcecee](https://github.com/vibeunion/svadmin/commit/6fceceedf9631858fd31129dbddae69c4ee876a0))
* **horizon20:** pure-Tailwind style elimination, OpenUI feedback/metric stdlib & AI execution plan ([28810be](https://github.com/vibeunion/svadmin/commit/28810be93863c7faa0949fbc8bb1d3e0b1d99a1c))
* **horizon21:** pure-Tailwind style elimination, OpenUI workflow/string stdlib & AI ToolCallCard ([ee4e97d](https://github.com/vibeunion/svadmin/commit/ee4e97d7fbae943f8687b548a61f4a36f296b4db))
* **horizon22:** clean 26 legacy style blocks, add OpenUI control/diff widgets & AI ContextBudgetBar ([c5cbf3b](https://github.com/vibeunion/svadmin/commit/c5cbf3b37c649194605f8933a5da368220ad9d3a))
* **horizon23:** clean 25 legacy style blocks, add OpenUI matrix/stat stdlib & AI SubagentTaskCard ([355ffce](https://github.com/vibeunion/svadmin/commit/355ffcec8d0723eddf58836478ce39ee338c09b8))
* **horizon24-27:** pure-Tailwind CSS v4 closure (293 components), OpenUI ops/timeseries stdlib & AI governance/eval cards ([#1051](https://github.com/vibeunion/svadmin/issues/1051)) ([5614b95](https://github.com/vibeunion/svadmin/commit/5614b95797f91cb833f9e3298183f7cbde047970))
* **horizon28:** pure-Tailwind v4 zero-style closure (344 components), OpenUI pivot/SLA/finance stdlib & MemoryContextCard ([#1052](https://github.com/vibeunion/svadmin/issues/1052)) ([eb975b1](https://github.com/vibeunion/svadmin/commit/eb975b16478df718f96ef182b170346439c25834))
* **horizon29:** 5-package zero-palette Tailwind v4 closure (354 components), OpenUI Gantt/Transfer/RBAC & 101-fn stdlib ([#1054](https://github.com/vibeunion/svadmin/issues/1054)) ([3646ee7](https://github.com/vibeunion/svadmin/commit/3646ee7a2eae57acb6f9cc4f19e624c867196515))
* **horizon30:** 6-package zero-style Tailwind v4 closure (365 components), OpenUI rollout/schema/cost & 109-fn stdlib ([#1055](https://github.com/vibeunion/svadmin/issues/1055)) ([990e819](https://github.com/vibeunion/svadmin/commit/990e81946fed6dbff344f51c57e478380969198a))
* **horizon31:** 6-package zero-style Tailwind v4 closure (379 components), OpenUI timeline/audit/rate-limit/env-matrix & 117-fn stdlib ([#1056](https://github.com/vibeunion/svadmin/issues/1056)) ([deae1d3](https://github.com/vibeunion/svadmin/commit/deae1d3725bcc6c108877e145d8afb274c5971cc))
* **ui:** complete horizon-5 openui copilot sessions, styled xlsx, devtools, and cli ([#1035](https://github.com/vibeunion/svadmin/issues/1035)) ([5c5f87e](https://github.com/vibeunion/svadmin/commit/5c5f87ee320c32e07b74020b386462b47df83c7f))
* **ui:** wire horizon-2 runtime primitives, streaming openui ast, and catalog ([#1032](https://github.com/vibeunion/svadmin/issues/1032)) ([4e3874c](https://github.com/vibeunion/svadmin/commit/4e3874c2846e1b1afa349a39154a050a4c94064f))
* **ui:** wire live openui canvas, branched copilot, designlab matrix, and 86 semantic slots ([#1034](https://github.com/vibeunion/svadmin/issues/1034)) ([a83f02e](https://github.com/vibeunion/svadmin/commit/a83f02efee2efccfe3debcb7b6024faf38432670))
* **webmcp,docs:** align document.modelContext with W3C WebMCP and enable starlight-llms-txt ([#1012](https://github.com/vibeunion/svadmin/issues/1012)) ([603044c](https://github.com/vibeunion/svadmin/commit/603044c8672231630aa9ceb239546d02717349a3))


### =' Miscellaneous Chores

* **deps:** refresh parity docs and Svelte toolchain ([#948](https://github.com/vibeunion/svadmin/issues/948)) ([262971f](https://github.com/vibeunion/svadmin/commit/262971ff1f48d935885b6539fe9b88558ee20d1b))
</details>

<details><summary>surface: 0.39.0</summary>

## [0.39.0](https://github.com/vibeunion/svadmin/compare/surface-v0.38.0...surface-v0.39.0) (2026-12-24)


###   BREAKING CHANGES

* **ecosystem:** Removed retired static CSS entries (@svadmin/ui/app.css,   @svadmin/ui/app.theme.css, chrome sub-entries) and svadmin-u-* utility shims   in favor of @svadmin/ui/tailwind.css with @tailwindcss/vite. Run   bunx @svadmin/create migrate --write to upgrade downstream projects.

### =€ Features

* **ecosystem:** add design-system MCP, compact reactive OpenUI, OKLCH/DTCG, 16 locales, and npm block publisher ([#1030](https://github.com/vibeunion/svadmin/issues/1030)) ([332e90d](https://github.com/vibeunion/svadmin/commit/332e90d15a17ebbc00f877cd3300a71101b4f65b))
* **ecosystem:** close ecosystem gaps with V5 extension wave and Tailwind v4 single-entry migration ([#1016](https://github.com/vibeunion/svadmin/issues/1016)) ([d89dfa2](https://github.com/vibeunion/svadmin/commit/d89dfa2dfe7c481914d294a87deb822f5bec04f9))
* **generative-ui:** permission-filtered surface DSL, AG-UI action loop, and MCP-Apps views ([d4d3cc3](https://github.com/vibeunion/svadmin/commit/d4d3cc31936b35c93ec32c55d25d9fa091d5adea))
* **generative-ui:** wire permission-filtered surface DSL and AG-UI action loop ([5d1c53c](https://github.com/vibeunion/svadmin/commit/5d1c53cc6c169e96a79aa0a0a86dae5126630cfc))
* **horizon-32:** pure Tailwind v4 zero-style closure across charts/docs/example (404 components), OpenUI kanban/postmortem/flags/api (91 Rich / 125 stdlib) & ModelRoutingCard ([#1058](https://github.com/vibeunion/svadmin/issues/1058)) ([a2a7d7e](https://github.com/vibeunion/svadmin/commit/a2a7d7ec854aaaed59b6ee508a8b7e40736043aa))
* **horizon-33:** retire unlayered custom CSS & &lt;style&gt; codegen (411 zero-style components), OpenUI webhook/secret/queue/compliance (95 Rich / 133 stdlib) & AgentSandboxExecutionCard ([#1059](https://github.com/vibeunion/svadmin/issues/1059)) ([520b141](https://github.com/vibeunion/svadmin/commit/520b141e903827396481bbf66dcefc63f2b30396))
* **horizon10:** add nested OpenUI layout, unified schema, tz range, treetable & DTCG tokens ([#1041](https://github.com/vibeunion/svadmin/issues/1041)) ([85ff39e](https://github.com/vibeunion/svadmin/commit/85ff39e279bf52cbffd4ea60c336739d005ee0b8))
* **horizon11:** slim OpenUI subpaths, v1 envelope, query pushdown & standalone MCP ([#1042](https://github.com/vibeunion/svadmin/issues/1042)) ([810afe2](https://github.com/vibeunion/svadmin/commit/810afe2842bff67bce25ca6ec61b082154b394a8))
* **horizon12:** flat visual defaults, OpenUI 1.1 protocol, B2B & Copilot queue ([#1043](https://github.com/vibeunion/svadmin/issues/1043)) ([ee83697](https://github.com/vibeunion/svadmin/commit/ee83697ae9d41b244ff444ccdd9692c9e070c2d9))
* **horizon13:** flat trigger states, DSM importer, OpenUI AST & branching Copilot ([#1046](https://github.com/vibeunion/svadmin/issues/1046)) ([57c55ca](https://github.com/vibeunion/svadmin/commit/57c55ca84ae849bdd583ee035aeed71b455fcc34))
* **horizon14:** micro-pixel anatomy closure, OpenUI Web Component & multi-vendor AI ([#1048](https://github.com/vibeunion/svadmin/issues/1048)) ([f09b86c](https://github.com/vibeunion/svadmin/commit/f09b86cd26c2f3f386ed345c4ad80a91b9eb7424))
* **horizon15-18:** pure-Tailwind flat controls, OpenUI 1.3 MCP/stdlib & AI workbench closure ([96d735b](https://github.com/vibeunion/svadmin/commit/96d735bb0186f6e32ed30306e5a94d67b93828a7))
* **horizon19:** pure-Tailwind flat display/nav controls, OpenUI filter/date stdlib & AI HITL cards ([6fcecee](https://github.com/vibeunion/svadmin/commit/6fceceedf9631858fd31129dbddae69c4ee876a0))
* **horizon20:** pure-Tailwind style elimination, OpenUI feedback/metric stdlib & AI execution plan ([28810be](https://github.com/vibeunion/svadmin/commit/28810be93863c7faa0949fbc8bb1d3e0b1d99a1c))
* **horizon21:** pure-Tailwind style elimination, OpenUI workflow/string stdlib & AI ToolCallCard ([ee4e97d](https://github.com/vibeunion/svadmin/commit/ee4e97d7fbae943f8687b548a61f4a36f296b4db))
* **horizon22:** clean 26 legacy style blocks, add OpenUI control/diff widgets & AI ContextBudgetBar ([c5cbf3b](https://github.com/vibeunion/svadmin/commit/c5cbf3b37c649194605f8933a5da368220ad9d3a))
* **horizon23:** clean 25 legacy style blocks, add OpenUI matrix/stat stdlib & AI SubagentTaskCard ([355ffce](https://github.com/vibeunion/svadmin/commit/355ffcec8d0723eddf58836478ce39ee338c09b8))
* **horizon24-27:** pure-Tailwind CSS v4 closure (293 components), OpenUI ops/timeseries stdlib & AI governance/eval cards ([#1051](https://github.com/vibeunion/svadmin/issues/1051)) ([5614b95](https://github.com/vibeunion/svadmin/commit/5614b95797f91cb833f9e3298183f7cbde047970))
* **horizon28:** pure-Tailwind v4 zero-style closure (344 components), OpenUI pivot/SLA/finance stdlib & MemoryContextCard ([#1052](https://github.com/vibeunion/svadmin/issues/1052)) ([eb975b1](https://github.com/vibeunion/svadmin/commit/eb975b16478df718f96ef182b170346439c25834))
* **horizon29:** 5-package zero-palette Tailwind v4 closure (354 components), OpenUI Gantt/Transfer/RBAC & 101-fn stdlib ([#1054](https://github.com/vibeunion/svadmin/issues/1054)) ([3646ee7](https://github.com/vibeunion/svadmin/commit/3646ee7a2eae57acb6f9cc4f19e624c867196515))
* **horizon30:** 6-package zero-style Tailwind v4 closure (365 components), OpenUI rollout/schema/cost & 109-fn stdlib ([#1055](https://github.com/vibeunion/svadmin/issues/1055)) ([990e819](https://github.com/vibeunion/svadmin/commit/990e81946fed6dbff344f51c57e478380969198a))
* **horizon31:** 6-package zero-style Tailwind v4 closure (379 components), OpenUI timeline/audit/rate-limit/env-matrix & 117-fn stdlib ([#1056](https://github.com/vibeunion/svadmin/issues/1056)) ([deae1d3](https://github.com/vibeunion/svadmin/commit/deae1d3725bcc6c108877e145d8afb274c5971cc))
* **horizon6:** OpenUI v1 reactivity/security, dynamic overlays, B2B ergonomics & contrast ([#1036](https://github.com/vibeunion/svadmin/issues/1036)) ([270110c](https://github.com/vibeunion/svadmin/commit/270110c8db33e572c857712c6f2cd728122c5f33))
* **horizon7:** OpenUI catalog router, virtual editable table, Mermaid canvas & split DesignLab ([#1038](https://github.com/vibeunion/svadmin/issues/1038)) ([e1907a1](https://github.com/vibeunion/svadmin/commit/e1907a1760eda8562d3915af91329356b3bb2ab8))
* **horizon9:** OpenUI O(”) žÏÍÕT¨þh§Zß­FvL DAG ôþÔ‹§T SplitGroup ([#1039](https://github.com/vibeunion/svadmin/issues/1039)) ([da82001](https://github.com/vibeunion/svadmin/commit/da8200131b43becd72351c4843de2d2508285b5f))
* **ui:** complete horizon-5 openui copilot sessions, styled xlsx, devtools, and cli ([#1035](https://github.com/vibeunion/svadmin/issues/1035)) ([5c5f87e](https://github.com/vibeunion/svadmin/commit/5c5f87ee320c32e07b74020b386462b47df83c7f))
* **ui:** complete waves 23-31 enterprise components, charts, locales and modular styles ([#976](https://github.com/vibeunion/svadmin/issues/976)) ([21ea059](https://github.com/vibeunion/svadmin/commit/21ea059bed470f41bf086d3097ceb8fdf7f84381))
* **ui:** expand component parity, charts, and template coverage ([bf63d3d](https://github.com/vibeunion/svadmin/commit/bf63d3de0b2eb72f0a306f4e048971cf7e3f5031))
* **ui:** wire horizon-2 runtime primitives, streaming openui ast, and catalog ([#1032](https://github.com/vibeunion/svadmin/issues/1032)) ([4e3874c](https://github.com/vibeunion/svadmin/commit/4e3874c2846e1b1afa349a39154a050a4c94064f))
* **ui:** wire live openui canvas, branched copilot, designlab matrix, and 86 semantic slots ([#1034](https://github.com/vibeunion/svadmin/issues/1034)) ([a83f02e](https://github.com/vibeunion/svadmin/commit/a83f02efee2efccfe3debcb7b6024faf38432670))


### = Bug Fixes

* **ci:** clear horizon14 type, test, whitespace, and summary selector failures ([#1049](https://github.com/vibeunion/svadmin/issues/1049)) ([b4099d9](https://github.com/vibeunion/svadmin/commit/b4099d9fda929b0c4575a0e55ad6251aa9a92ce9))


### =… Elegance & Refactoring

* **monorepo:** complete stage 3 architecture consolidation and cleanup ([#979](https://github.com/vibeunion/svadmin/issues/979)) ([109383c](https://github.com/vibeunion/svadmin/commit/109383ca7d6294935b2c57c6a702b96c0f0c4d05))


### ¡ Performance Improvements

* **monorepo:** eliminate core cycle, slim startup bundle, and parallelize checks ([#983](https://github.com/vibeunion/svadmin/issues/983)) ([21efe8c](https://github.com/vibeunion/svadmin/commit/21efe8ce7afdd0f912029fe011a7bdea846a3636))


### =Ý Documentation

* **ui:** neutralize the remaining upstream brand references ([d8ee460](https://github.com/vibeunion/svadmin/commit/d8ee46091e274d598b1f764a93d56da22abab13c))


### =' Miscellaneous Chores

* **deps:** refresh parity docs and Svelte toolchain ([#948](https://github.com/vibeunion/svadmin/issues/948)) ([262971f](https://github.com/vibeunion/svadmin/commit/262971ff1f48d935885b6539fe9b88558ee20d1b))
* **release:** synchronize workspace metadata ([81746ce](https://github.com/vibeunion/svadmin/commit/81746ce7783b6f1b16aa50cd221f025c0454e931))
* **release:** synchronize workspace metadata ([325108e](https://github.com/vibeunion/svadmin/commit/325108efcb5e14b45cc77e9f1e0bad7c1dbb8e19))
* **release:** synchronize workspace metadata ([37ba180](https://github.com/vibeunion/svadmin/commit/37ba180bd548f22c5084f498596d219544bed12b))
* **release:** synchronize workspace metadata ([dbf42b3](https://github.com/vibeunion/svadmin/commit/dbf42b3af93db66cd0249da631a15167f8c66bc9))
* **release:** synchronize workspace metadata ([dc94d87](https://github.com/vibeunion/svadmin/commit/dc94d870129af22b49377f60d902e4b82b1e5049))
* **release:** synchronize workspace metadata ([a93e18f](https://github.com/vibeunion/svadmin/commit/a93e18ff3b147886f5c6b85c5cfa8b20f5a96a4b))
* **release:** synchronize workspace metadata ([f33a307](https://github.com/vibeunion/svadmin/commit/f33a307ca7f71290791505aac4bf1aa378697a0c))
* **release:** synchronize workspace metadata ([fa93ef3](https://github.com/vibeunion/svadmin/commit/fa93ef3c94c740c6a010d77ce630bfed89daceef))
* **release:** synchronize workspace metadata ([7afe7bd](https://github.com/vibeunion/svadmin/commit/7afe7bdb53bfdc642019cccb8683717ee7f5eabe))
* **tooling:** harden content mapper coverage and document workarounds ([4a0d2ff](https://github.com/vibeunion/svadmin/commit/4a0d2ff831f801a19fb87dfa577e5cd2ce6b6ef7))
* **tooling:** migrate svelte-check to tsgo content mapper ([113043b](https://github.com/vibeunion/svadmin/commit/113043b36f51170e83bef273f990a35755882db4))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @svadmin/charts bumped from ^0.10.0 to ^0.11.0
  * peerDependencies
    * @svadmin/ui bumped from >=0.127.0 <0.163.0 to >=0.163.0
</details>

<details><summary>ui: 0.163.0</summary>

## [0.163.0](https://github.com/vibeunion/svadmin/compare/ui-v0.162.0...ui-v0.163.0) (2026-12-24)


###   BREAKING CHANGES

* **ecosystem:** Removed retired static CSS entries (@svadmin/ui/app.css,   @svadmin/ui/app.theme.css, chrome sub-entries) and svadmin-u-* utility shims   in favor of @svadmin/ui/tailwind.css with @tailwindcss/vite. Run   bunx @svadmin/create migrate --write to upgrade downstream projects.

### =€ Features

* **ecosystem:** add design-system MCP, compact reactive OpenUI, OKLCH/DTCG, 16 locales, and npm block publisher ([#1030](https://github.com/vibeunion/svadmin/issues/1030)) ([332e90d](https://github.com/vibeunion/svadmin/commit/332e90d15a17ebbc00f877cd3300a71101b4f65b))
* **ecosystem:** close ecosystem gaps with V5 extension wave and Tailwind v4 single-entry migration ([#1016](https://github.com/vibeunion/svadmin/issues/1016)) ([d89dfa2](https://github.com/vibeunion/svadmin/commit/d89dfa2dfe7c481914d294a87deb822f5bec04f9))
* **generative-ui:** permission-filtered surface DSL, AG-UI action loop, and MCP-Apps views ([d4d3cc3](https://github.com/vibeunion/svadmin/commit/d4d3cc31936b35c93ec32c55d25d9fa091d5adea))
* **horizon-32:** pure Tailwind v4 zero-style closure across charts/docs/example (404 components), OpenUI kanban/postmortem/flags/api (91 Rich / 125 stdlib) & ModelRoutingCard ([#1058](https://github.com/vibeunion/svadmin/issues/1058)) ([a2a7d7e](https://github.com/vibeunion/svadmin/commit/a2a7d7ec854aaaed59b6ee508a8b7e40736043aa))
* **horizon-33:** retire unlayered custom CSS & &lt;style&gt; codegen (411 zero-style components), OpenUI webhook/secret/queue/compliance (95 Rich / 133 stdlib) & AgentSandboxExecutionCard ([#1059](https://github.com/vibeunion/svadmin/issues/1059)) ([520b141](https://github.com/vibeunion/svadmin/commit/520b141e903827396481bbf66dcefc63f2b30396))
* **horizon10:** add nested OpenUI layout, unified schema, tz range, treetable & DTCG tokens ([#1041](https://github.com/vibeunion/svadmin/issues/1041)) ([85ff39e](https://github.com/vibeunion/svadmin/commit/85ff39e279bf52cbffd4ea60c336739d005ee0b8))
* **horizon11:** slim OpenUI subpaths, v1 envelope, query pushdown & standalone MCP ([#1042](https://github.com/vibeunion/svadmin/issues/1042)) ([810afe2](https://github.com/vibeunion/svadmin/commit/810afe2842bff67bce25ca6ec61b082154b394a8))
* **horizon12:** flat visual defaults, OpenUI 1.1 protocol, B2B & Copilot queue ([#1043](https://github.com/vibeunion/svadmin/issues/1043)) ([ee83697](https://github.com/vibeunion/svadmin/commit/ee83697ae9d41b244ff444ccdd9692c9e070c2d9))
* **horizon13:** flat trigger states, DSM importer, OpenUI AST & branching Copilot ([#1046](https://github.com/vibeunion/svadmin/issues/1046)) ([57c55ca](https://github.com/vibeunion/svadmin/commit/57c55ca84ae849bdd583ee035aeed71b455fcc34))
* **horizon14:** micro-pixel anatomy closure, OpenUI Web Component & multi-vendor AI ([#1048](https://github.com/vibeunion/svadmin/issues/1048)) ([f09b86c](https://github.com/vibeunion/svadmin/commit/f09b86cd26c2f3f386ed345c4ad80a91b9eb7424))
* **horizon15-18:** pure-Tailwind flat controls, OpenUI 1.3 MCP/stdlib & AI workbench closure ([96d735b](https://github.com/vibeunion/svadmin/commit/96d735bb0186f6e32ed30306e5a94d67b93828a7))
* **horizon19:** pure-Tailwind flat display/nav controls, OpenUI filter/date stdlib & AI HITL cards ([6fcecee](https://github.com/vibeunion/svadmin/commit/6fceceedf9631858fd31129dbddae69c4ee876a0))
* **horizon20:** pure-Tailwind style elimination, OpenUI feedback/metric stdlib & AI execution plan ([28810be](https://github.com/vibeunion/svadmin/commit/28810be93863c7faa0949fbc8bb1d3e0b1d99a1c))
* **horizon21:** pure-Tailwind style elimination, OpenUI workflow/string stdlib & AI ToolCallCard ([ee4e97d](https://github.com/vibeunion/svadmin/commit/ee4e97d7fbae943f8687b548a61f4a36f296b4db))
* **horizon22:** clean 26 legacy style blocks, add OpenUI control/diff widgets & AI ContextBudgetBar ([c5cbf3b](https://github.com/vibeunion/svadmin/commit/c5cbf3b37c649194605f8933a5da368220ad9d3a))
* **horizon23:** clean 25 legacy style blocks, add OpenUI matrix/stat stdlib & AI SubagentTaskCard ([355ffce](https://github.com/vibeunion/svadmin/commit/355ffcec8d0723eddf58836478ce39ee338c09b8))
* **horizon24-27:** pure-Tailwind CSS v4 closure (293 components), OpenUI ops/timeseries stdlib & AI governance/eval cards ([#1051](https://github.com/vibeunion/svadmin/issues/1051)) ([5614b95](https://github.com/vibeunion/svadmin/commit/5614b95797f91cb833f9e3298183f7cbde047970))
* **horizon29:** 5-package zero-palette Tailwind v4 closure (354 components), OpenUI Gantt/Transfer/RBAC & 101-fn stdlib ([#1054](https://github.com/vibeunion/svadmin/issues/1054)) ([3646ee7](https://github.com/vibeunion/svadmin/commit/3646ee7a2eae57acb6f9cc4f19e624c867196515))
* **horizon30:** 6-package zero-style Tailwind v4 closure (365 components), OpenUI rollout/schema/cost & 109-fn stdlib ([#1055](https://github.com/vibeunion/svadmin/issues/1055)) ([990e819](https://github.com/vibeunion/svadmin/commit/990e81946fed6dbff344f51c57e478380969198a))
* **horizon31:** 6-package zero-style Tailwind v4 closure (379 components), OpenUI timeline/audit/rate-limit/env-matrix & 117-fn stdlib ([#1056](https://github.com/vibeunion/svadmin/issues/1056)) ([deae1d3](https://github.com/vibeunion/svadmin/commit/deae1d3725bcc6c108877e145d8afb274c5971cc))
* **horizon6:** OpenUI v1 reactivity/security, dynamic overlays, B2B ergonomics & contrast ([#1036](https://github.com/vibeunion/svadmin/issues/1036)) ([270110c](https://github.com/vibeunion/svadmin/commit/270110c8db33e572c857712c6f2cd728122c5f33))
* **horizon7:** OpenUI catalog router, virtual editable table, Mermaid canvas & split DesignLab ([#1038](https://github.com/vibeunion/svadmin/issues/1038)) ([e1907a1](https://github.com/vibeunion/svadmin/commit/e1907a1760eda8562d3915af91329356b3bb2ab8))
* **horizon9:** OpenUI O(”) žÏÍÕT¨þh§Zß­FvL DAG ôþÔ‹§T SplitGroup ([#1039](https://github.com/vibeunion/svadmin/issues/1039)) ([da82001](https://github.com/vibeunion/svadmin/commit/da8200131b43becd72351c4843de2d2508285b5f))
* **monorepo:** close SSR, charts, CLI, and devtools parity waves ([ce36c38](https://github.com/vibeunion/svadmin/commit/ce36c38cfc44c6a5f01247212b9898046a68622a))
* **monorepo:** complete wave R8 overlay, layout, export and devtools parity ([fe8c7e7](https://github.com/vibeunion/svadmin/commit/fe8c7e78585dd1edda4816f0bc8415e8c65d0b06))
* **styles:** achieve 100% zero-&lt;style&gt; across example/charts/ui-enterprise/ai-elements & zero-hex [@layer](https://github.com/layer) bridge CSS ([#1063](https://github.com/vibeunion/svadmin/issues/1063)) ([82f959d](https://github.com/vibeunion/svadmin/commit/82f959da3964960c22f3235728201e7f9feaa68d))
* **ui,docs,e2e:** deepen Pro surfaces, table/tree interactions, DTCG, and docs ([531067c](https://github.com/vibeunion/svadmin/commit/531067c6033db7af2e0f95d9a3803b92bca3c9a2))
* **ui,docs,e2e:** deepen Pro surfaces, table/tree interactions, DTCG, and docs ([98ec158](https://github.com/vibeunion/svadmin/commit/98ec158b136336f8ce51124ac351eaa9f5d7e047))
* **ui,docs:** expand component token registry to 35 groups and 149 tokens ([4c53670](https://github.com/vibeunion/svadmin/commit/4c5367099d119a4a3df9294937597a5937ec7e61))
* **ui,sso:** prompt/choice dialogs, palette polish, sheet size persistence, updateSession CAS ([afc3c11](https://github.com/vibeunion/svadmin/commit/afc3c115611fac737f0d13301db84886028f5743))
* **ui:** add active and animation aliases and loading children to skeletons ([#901](https://github.com/vibeunion/svadmin/issues/901)) ([4e4fc33](https://github.com/vibeunion/svadmin/commit/4e4fc332f9d31d2bbf44920fcce4a576a35bd6c0))
* **ui:** add activeTab, direction, size, and onChange options to Tabs ([#919](https://github.com/vibeunion/svadmin/issues/919)) ([6d58d97](https://github.com/vibeunion/svadmin/commit/6d58d9770895c95f9c6868b693823858b9b9f7f7))
* **ui:** add allowClear, prefix, and suffix support to Input ([#837](https://github.com/vibeunion/svadmin/issues/837)) ([4d73766](https://github.com/vibeunion/svadmin/commit/4d737662a81c96d1e2972685e4cefb1d0fe29d20))
* **ui:** add allowHalf, readonly, and size options to Rate ([#872](https://github.com/vibeunion/svadmin/issues/872)) ([8711fe8](https://github.com/vibeunion/svadmin/commit/8711fe8d048e547455b785c457f64433094814fd))
* **ui:** add an opt-in AppShellPage sidebar footer ([#947](https://github.com/vibeunion/svadmin/issues/947)) ([12891c8](https://github.com/vibeunion/svadmin/commit/12891c8819893523ec43e2a1092aabc28e2420cf))
* **ui:** add Arco IP access rule editor and whitelist drawer ([#798](https://github.com/vibeunion/svadmin/issues/798)) ([d06642d](https://github.com/vibeunion/svadmin/commit/d06642d816562136613bb8e0038262c4ab8d821e))
* **ui:** add AudioVisualInspector and MediaAuthenticityAuditCard suite ([#812](https://github.com/vibeunion/svadmin/issues/812)) ([71c8c5f](https://github.com/vibeunion/svadmin/commit/71c8c5fdd039f1cdbf0bae9f95194fe09b344ad4))
* **ui:** add bold and primary to TypographyText and prefix and options to MentionsInput ([#893](https://github.com/vibeunion/svadmin/issues/893)) ([635d883](https://github.com/vibeunion/svadmin/commit/635d8838c8f2d62017c58513e8f2a8b920d97cc3))
* **ui:** add bordered and icon to QRCode, panel to Calendar, and mask to Tour ([#890](https://github.com/vibeunion/svadmin/issues/890)) ([2535bb1](https://github.com/vibeunion/svadmin/commit/2535bb1a7504448553c83dc125867644dc64760b))
* **ui:** add camelCase callbacks and default keys across Tree, TreeSelect, Cascader ([#924](https://github.com/vibeunion/svadmin/issues/924)) ([8767c4c](https://github.com/vibeunion/svadmin/commit/8767c4c31f9667ae7b2a1de83667f999ca71e8ae))
* **ui:** add card mode option to Calendar ([#856](https://github.com/vibeunion/svadmin/issues/856)) ([dbdc2e1](https://github.com/vibeunion/svadmin/commit/dbdc2e1737192c4ba809bc82a9629cc420aed09a))
* **ui:** add character to Rate, error to Image, and presetColors to ColorPicker ([#892](https://github.com/vibeunion/svadmin/issues/892)) ([2de0015](https://github.com/vibeunion/svadmin/commit/2de001590cbdb69b8e419d9505a74594d88b6bee))
* **ui:** add collapsible disclosure mode and h4 headingLevel to DataPanel ([#965](https://github.com/vibeunion/svadmin/issues/965)) ([1b8cb30](https://github.com/vibeunion/svadmin/commit/1b8cb30fec4ecbfd06228efcc5277bc6adaf8304))
* **ui:** add compact option to InputGroup, okText to ModalForm/DrawerForm, and maxCount to Badge ([#861](https://github.com/vibeunion/svadmin/issues/861)) ([f8389a7](https://github.com/vibeunion/svadmin/commit/f8389a7f9c27cf02f3909d4e76ec2bfd70d26b6b))
* **ui:** add content and okLoading to Popconfirm and activeKey, header, extra to Collapse ([#888](https://github.com/vibeunion/svadmin/issues/888)) ([67b47af](https://github.com/vibeunion/svadmin/commit/67b47af576362b2bdfa2cda1e443e93f699ced7f))
* **ui:** add content, closeText, type normal to Alert and size aliases to Switch ([#879](https://github.com/vibeunion/svadmin/issues/879)) ([9a9352d](https://github.com/vibeunion/svadmin/commit/9a9352de8feb05a47ba4898c52ec6a7dd7defbe1))
* **ui:** add ContractClauseDiffViewer and ElectronicSealInspector suite ([bee7a42](https://github.com/vibeunion/svadmin/commit/bee7a4245650cf55df20aa5f79d147cdb84bebc9))
* **ui:** add ContractClauseDiffViewer and ElectronicSealInspector suite ([e43b2f5](https://github.com/vibeunion/svadmin/commit/e43b2f50a92e0ecf2cf5b673cb471110435a5d54))
* **ui:** add ContractClauseDiffViewer and ElectronicSealInspector suite ([#808](https://github.com/vibeunion/svadmin/issues/808)) ([bee7a42](https://github.com/vibeunion/svadmin/commit/bee7a4245650cf55df20aa5f79d147cdb84bebc9))
* **ui:** add countStyle, dotStyle to Badge and color option to TooltipContent ([#923](https://github.com/vibeunion/svadmin/issues/923)) ([8c63dc6](https://github.com/vibeunion/svadmin/commit/8c63dc63e11a545fe18e7c43c568a44f941f5370))
* **ui:** add cover, actions, headerStyle, and bodyStyle options to Card and ProCard ([#914](https://github.com/vibeunion/svadmin/issues/914)) ([4004b3a](https://github.com/vibeunion/svadmin/commit/4004b3a1675ac5c545bbdb0eb2ef7dc111312997))
* **ui:** add data and column to ProDescriptions and okText and content to ConfirmDialog ([118a784](https://github.com/vibeunion/svadmin/commit/118a784fc7c3622febddb10ac9cd26fff6510939))
* **ui:** add data, column, colon options to DescriptionList and orientationMargin to Divider ([#916](https://github.com/vibeunion/svadmin/issues/916)) ([c36d2b4](https://github.com/vibeunion/svadmin/commit/c36d2b49c6646c2323f3b17ad60d195b981e3b4c))
* **ui:** add data, titleText, oneWay to Transfer and limit, showUploadList to FileUpload ([#887](https://github.com/vibeunion/svadmin/issues/887)) ([ce46f51](https://github.com/vibeunion/svadmin/commit/ce46f5195c5121058a58300b8cdfe028f6b1198c))
* **ui:** add DataRetentionPolicyEditor and DataArchiveStudio enterprise suite ([#815](https://github.com/vibeunion/svadmin/issues/815)) ([981bd17](https://github.com/vibeunion/svadmin/commit/981bd17e04f39b711d1646bcd611663e91509e26))
* **ui:** add defaultChecked and onchange to Switch and Checkbox ([#907](https://github.com/vibeunion/svadmin/issues/907)) ([c5ade46](https://github.com/vibeunion/svadmin/commit/c5ade464f3df2434e311fe573ba181fec7e38ba8))
* **ui:** add defaultValue and onChange across AutoComplete, Transfer, Pagination ([#932](https://github.com/vibeunion/svadmin/issues/932)) ([aacfca2](https://github.com/vibeunion/svadmin/commit/aacfca2e96f62fe5c5d81a17576ee3e6a901360d))
* **ui:** add defaultValue and onChange across DatePicker and DateTimeInput ([#929](https://github.com/vibeunion/svadmin/issues/929)) ([e94e498](https://github.com/vibeunion/svadmin/commit/e94e4985cadeafa51ee776ea47d3948b6576aa4d))
* **ui:** add defaultValue, tooltipVisible, and reverse to Slider and RangeSlider ([#896](https://github.com/vibeunion/svadmin/issues/896)) ([7511078](https://github.com/vibeunion/svadmin/commit/751107800de698a47438915152cf349970dc17a0))
* **ui:** add direction alias and pending state to Timeline and visibleHeight to BackTop ([#882](https://github.com/vibeunion/svadmin/issues/882)) ([e7cb3a4](https://github.com/vibeunion/svadmin/commit/e7cb3a487dc525a3309865ab327539973149c915))
* **ui:** add directions and min/max to ResizeBox and font shortcuts to Watermark ([#898](https://github.com/vibeunion/svadmin/issues/898)) ([7a13ce9](https://github.com/vibeunion/svadmin/commit/7a13ce99d7256f6fc049cfa240fdd83fe22112ca))
* **ui:** add dot type and small size options to Steps ([#847](https://github.com/vibeunion/svadmin/issues/847)) ([3c83e5a](https://github.com/vibeunion/svadmin/commit/3c83e5a3808dbfd46adcce97ec4bfaf326c48b50))
* **ui:** add dot, custom icon, size options to Spin and status/size parity to Badge ([#875](https://github.com/vibeunion/svadmin/issues/875)) ([3c2c2c3](https://github.com/vibeunion/svadmin/commit/3c2c2c30997fb9d1597c291183059b41ccc1edba))
* **ui:** add EmployeeOffboardingAuditor and AccessRevocationMatrix suite ([#816](https://github.com/vibeunion/svadmin/issues/816)) ([0dfbc5e](https://github.com/vibeunion/svadmin/commit/0dfbc5ee4b6c3d7b63236dcb985812e95663cdbe))
* **ui:** add extra and button options across Popconfirm, Spin, EmptyState, and Rate ([#920](https://github.com/vibeunion/svadmin/issues/920)) ([c1bdee9](https://github.com/vibeunion/svadmin/commit/c1bdee944e424a36cd2ec5ddc2f178ce9e6cd4bc))
* **ui:** add extra slot to Result and size/showText to ColorPicker ([#864](https://github.com/vibeunion/svadmin/issues/864)) ([99f9afa](https://github.com/vibeunion/svadmin/commit/99f9afad29ae43c8dcc404501a23a8eb2a69f8d3))
* **ui:** add GatewayRouteEditor and RateLimitPolicyPanel suite ([3176dde](https://github.com/vibeunion/svadmin/commit/3176dde3b1a5e763093229d107a866a0e09d3c4c))
* **ui:** add GatewayRouteEditor and RateLimitPolicyPanel suite ([#806](https://github.com/vibeunion/svadmin/issues/806)) ([3176dde](https://github.com/vibeunion/svadmin/commit/3176dde3b1a5e763093229d107a866a0e09d3c4c))
* **ui:** add horizontal direction to RadioGroup and split slot to Space ([#838](https://github.com/vibeunion/svadmin/issues/838)) ([5310c8c](https://github.com/vibeunion/svadmin/commit/5310c8c9a8ab76133e780d6fd9aee0fc811c7c85))
* **ui:** add href and title aliases to Anchor and current and showArrow to Carousel ([#883](https://github.com/vibeunion/svadmin/issues/883)) ([b9d724a](https://github.com/vibeunion/svadmin/commit/b9d724ae08d25c725b7fbd627c4a129ac4ebd32d))
* **ui:** add I18nStudio and TranslationManager enterprise multilingual suite ([b032fc6](https://github.com/vibeunion/svadmin/commit/b032fc686a99355dcff5f6e20a2b82e54b680717))
* **ui:** add I18nStudio and TranslationManager enterprise multilingual suite ([#805](https://github.com/vibeunion/svadmin/issues/805)) ([b032fc6](https://github.com/vibeunion/svadmin/commit/b032fc686a99355dcff5f6e20a2b82e54b680717))
* **ui:** add items prop and separator option to Breadcrumbs ([#849](https://github.com/vibeunion/svadmin/issues/849)) ([6f1d10d](https://github.com/vibeunion/svadmin/commit/6f1d10df915128ebd58f806cb6c61698079fc99f))
* **ui:** add keywords and highlight class alias, and ellipsis rows and suffix ([#902](https://github.com/vibeunion/svadmin/issues/902)) ([0acd6c0](https://github.com/vibeunion/svadmin/commit/0acd6c024830082edc1b03907f937447e992cd3b))
* **ui:** add loading to Link, snippets to CheckCard, and tooltip to StatisticCard ([#894](https://github.com/vibeunion/svadmin/issues/894)) ([bc5bcc0](https://github.com/vibeunion/svadmin/commit/bc5bcc028d246136d64c187f42c6b724e87ae4c1))
* **ui:** add loading, animation, and children slots to Skeleton ([#857](https://github.com/vibeunion/svadmin/issues/857)) ([38de7dd](https://github.com/vibeunion/svadmin/commit/38de7dd8d69cf0a43e91f4a6471b44358cfa3ed5))
* **ui:** add loading, shape, and status options to Button ([#868](https://github.com/vibeunion/svadmin/issues/868)) ([63e3e90](https://github.com/vibeunion/svadmin/commit/63e3e90c4312b030c729e91a9e5fdd37a13fb460))
* **ui:** add marks and tick labels support to Slider and RangeSlider ([#840](https://github.com/vibeunion/svadmin/issues/840)) ([2108091](https://github.com/vibeunion/svadmin/commit/21080912b2cd44f5336d6df42ac820caf9b98c20))
* **ui:** add offset aliases to Affix/Anchor and separator to OtpInput ([#844](https://github.com/vibeunion/svadmin/issues/844)) ([23a184b](https://github.com/vibeunion/svadmin/commit/23a184bdeea441f02c1b5a0d57851a96c782db75))
* **ui:** add onChange and default options across Collapse, Carousel, Calendar, MentionsInput ([#925](https://github.com/vibeunion/svadmin/issues/925)) ([287634c](https://github.com/vibeunion/svadmin/commit/287634ce8823b77c449119aa4106a704e4ac8995))
* **ui:** add onChange and visible options across Slider, Tour, QRCode, Watermark ([#930](https://github.com/vibeunion/svadmin/issues/930)) ([33c9ef1](https://github.com/vibeunion/svadmin/commit/33c9ef12062ff58b8da2fc3366f47c2ec344ffd1))
* **ui:** add optional footer snippet to DataTableShell ([#959](https://github.com/vibeunion/svadmin/issues/959)) ([9829ddc](https://github.com/vibeunion/svadmin/commit/9829ddc9642a088ee17f0c419092a2d880edbb5c))
* **ui:** add percent, type, showText aliases, size scale, and steps to Progress ([#870](https://github.com/vibeunion/svadmin/issues/870)) ([ecdcc0c](https://github.com/vibeunion/svadmin/commit/ecdcc0c277c72eee0ec136d00356312b8de3e275))
* **ui:** add placement and width to DrawerForm and size and maskClosable to ModalForm ([#886](https://github.com/vibeunion/svadmin/issues/886)) ([5d264fd](https://github.com/vibeunion/svadmin/commit/5d264fda3c7f625dad5609223cb2626326d7cb85))
* **ui:** add position and content to notification, children to Avatar ([#908](https://github.com/vibeunion/svadmin/issues/908)) ([69be1e0](https://github.com/vibeunion/svadmin/commit/69be1e044863b26edb077d571317e333cfc5b384))
* **ui:** add PrintTemplateDesigner and PrintPreviewModal enterprise suite ([#811](https://github.com/vibeunion/svadmin/issues/811)) ([1df03f5](https://github.com/vibeunion/svadmin/commit/1df03f522e44ac37751ed4ddd5a2fcc8194288ff))
* **ui:** add reverse and alternate mode options to Timeline ([#848](https://github.com/vibeunion/svadmin/issues/848)) ([91fc666](https://github.com/vibeunion/svadmin/commit/91fc6668fff9b1c03c089a0fd030a83f9b1e3365))
* **ui:** add routes and custom separator to Breadcrumbs and direction to Divider ([#878](https://github.com/vibeunion/svadmin/issues/878)) ([6844e72](https://github.com/vibeunion/svadmin/commit/6844e722a4b0c606d81e099f8177981763560f7b))
* **ui:** add scrollOwner prop to AppShellPage for fixed-viewport main scrolling ([5434b89](https://github.com/vibeunion/svadmin/commit/5434b89826bb2dce2e6261ccc548f5fa55701273))
* **ui:** add scrollOwner prop to AppShellPage for main-pane viewport scroll ownership ([58be2d8](https://github.com/vibeunion/svadmin/commit/58be2d8c4d262a15e9a78d43f723191323d72238))
* **ui:** add search loading to QueryFilter and data/value aliases to LightFilter ([#895](https://github.com/vibeunion/svadmin/issues/895)) ([78534b7](https://github.com/vibeunion/svadmin/commit/78534b7b992e46276aac35e13f03881b26f247e1))
* **ui:** add SensitiveWordAuditor and ContentModerationCenter enterprise suite ([#813](https://github.com/vibeunion/svadmin/issues/813)) ([c7e93cb](https://github.com/vibeunion/svadmin/commit/c7e93cb00b7044f7aa8676021658e9612ac50fcb))
* **ui:** add ServiceDeskTicketCard and CannedResponsePicker suite ([#802](https://github.com/vibeunion/svadmin/issues/802)) ([51d2fa2](https://github.com/vibeunion/svadmin/commit/51d2fa2ab35cb3ad2e86c4f8e0264fcb58b8e63b))
* **ui:** add showWordLimit, maxLength counter, and allowClear to Textarea ([#839](https://github.com/vibeunion/svadmin/issues/839)) ([257f189](https://github.com/vibeunion/svadmin/commit/257f18980cde0fa219be422ab4196f372704d2b6))
* **ui:** add size and shape options to Tag, imgSrc alias and Empty export ([#873](https://github.com/vibeunion/svadmin/issues/873)) ([7bb49bf](https://github.com/vibeunion/svadmin/commit/7bb49bf7d6514131028976eaf071672d1725b6a3))
* **ui:** add size and warning status options to Input and Textarea ([#876](https://github.com/vibeunion/svadmin/issues/876)) ([f449efb](https://github.com/vibeunion/svadmin/commit/f449efb5e5977da1c578c012a1991f2b852c10cf))
* **ui:** add size options to Card and Checkbox and Snippet title to Result ([#881](https://github.com/vibeunion/svadmin/issues/881)) ([fcb9434](https://github.com/vibeunion/svadmin/commit/fcb94345bab802a2c17784e40f51a77a88b9e8aa))
* **ui:** add size options to Cascader and TreeSelect ([#866](https://github.com/vibeunion/svadmin/issues/866)) ([64daea4](https://github.com/vibeunion/svadmin/commit/64daea4b4188a170cba4a89a36388fb15cba21e3))
* **ui:** add size options to Collapse and type context to Tabs ([#860](https://github.com/vibeunion/svadmin/issues/860)) ([2094ecb](https://github.com/vibeunion/svadmin/commit/2094ecbd7683ec80042e9fa7880100328be804e6))
* **ui:** add size options to SegmentedControl and heading alias to Typography ([#867](https://github.com/vibeunion/svadmin/issues/867)) ([b252154](https://github.com/vibeunion/svadmin/commit/b25215485c68c0774fbf655786b31f498bb5b48f))
* **ui:** add size, disabled, current and showTotal options to ListPagination ([#874](https://github.com/vibeunion/svadmin/issues/874)) ([516414d](https://github.com/vibeunion/svadmin/commit/516414d9a273999f49649a022abc6cdb6315084c))
* **ui:** add size, status, and allowClear to DatePicker and separator to DateRange ([#897](https://github.com/vibeunion/svadmin/issues/897)) ([2885d83](https://github.com/vibeunion/svadmin/commit/2885d8369893815db60057b260ebb9c5c7924196))
* **ui:** add size, status, and defaultValue to TagsInput, OtpInput, and PasswordInput ([#899](https://github.com/vibeunion/svadmin/issues/899)) ([7e4b5f8](https://github.com/vibeunion/svadmin/commit/7e4b5f87f00fa69c8a2d133314a384d902b6e982))
* **ui:** add slot classNames merging, core component recipes, and [@theme](https://github.com/theme) token utilities ([8e9d8ed](https://github.com/vibeunion/svadmin/commit/8e9d8ed85180907e2367815e932c2694e9179dae))
* **ui:** add square shape option to Avatar ([#850](https://github.com/vibeunion/svadmin/issues/850)) ([2c2591f](https://github.com/vibeunion/svadmin/commit/2c2591f2dda2f1178a7e5b662ebf9821b7afa732))
* **ui:** add SsoConnectionStudio and IdentityProviderManager suite ([#810](https://github.com/vibeunion/svadmin/issues/810)) ([f4c9480](https://github.com/vibeunion/svadmin/commit/f4c94805f6ded14b2142e3738f5e8b6243ee3f11))
* **ui:** add status overlay and refresh options to QRCode ([#854](https://github.com/vibeunion/svadmin/issues/854)) ([eeb3cd0](https://github.com/vibeunion/svadmin/commit/eeb3cd02c818523d5d10f4f98b27a8d941be0899))
* **ui:** add StepUpAuthModal and AuditSnapshotCapture suite ([#803](https://github.com/vibeunion/svadmin/issues/803)) ([2455637](https://github.com/vibeunion/svadmin/commit/24556378a19fc1e9885f8b9eb5a56f1367121f08))
* **ui:** add string options and block to SegmentedControl and bordered to Barcode ([#900](https://github.com/vibeunion/svadmin/issues/900)) ([ec9916d](https://github.com/vibeunion/svadmin/commit/ec9916d02898691600306b08630954bd99b47fd9))
* **ui:** add structured text, image, and round options to Skeleton ([#922](https://github.com/vibeunion/svadmin/issues/922)) ([045e9c6](https://github.com/vibeunion/svadmin/commit/045e9c6d3e9ff6757e064e30686ccbdb59db0d3c))
* **ui:** add subTitle and size options to Steps and size parity to Avatar ([#880](https://github.com/vibeunion/svadmin/issues/880)) ([040d885](https://github.com/vibeunion/svadmin/commit/040d88556d2c73237c3123fdc4afdf48f7b596dd))
* **ui:** add TableToolbar suite, enhance Switch text/spinner and StepsForm halo ([#832](https://github.com/vibeunion/svadmin/issues/832)) ([52a53f6](https://github.com/vibeunion/svadmin/commit/52a53f6c0aee1e1f400008b26abcd83d24ac645b))
* **ui:** add tabList, backIcon, and valueStyle across PageContainer, PageHeader, and Statistic ([#921](https://github.com/vibeunion/svadmin/issues/921)) ([c6ba77e](https://github.com/vibeunion/svadmin/commit/c6ba77e21763502c0f160cdc4ee069ed05c5fd54))
* **ui:** add Tag color presets, icon slot, and Notification error alias ([#842](https://github.com/vibeunion/svadmin/issues/842)) ([47716c0](https://github.com/vibeunion/svadmin/commit/47716c0309af25d3159b31053679848c5348b7f2))
* **ui:** add theme and accordion options to Menu ([#862](https://github.com/vibeunion/svadmin/issues/862)) ([5afc97d](https://github.com/vibeunion/svadmin/commit/5afc97d071fe152f038a7656dd2c0b0763c48134))
* **ui:** add tip and tooltip options to Statistic ([#904](https://github.com/vibeunion/svadmin/issues/904)) ([836b189](https://github.com/vibeunion/svadmin/commit/836b18973fd2ad2ec5c99c73fdfa72322d9354df))
* **ui:** add title and extra props to Card and type alias to Alert ([#859](https://github.com/vibeunion/svadmin/issues/859)) ([0a2e4a5](https://github.com/vibeunion/svadmin/commit/0a2e4a56149b5db6752389decb4d04d4d5fcbdbb))
* **ui:** add title, description, and hover preview overlay to Image ([#855](https://github.com/vibeunion/svadmin/issues/855)) ([dc4838b](https://github.com/vibeunion/svadmin/commit/dc4838b5d72fe721c327404ca4fca8e84a9182d5))
* **ui:** add title, extra slot, and size options to DescriptionList ([#846](https://github.com/vibeunion/svadmin/issues/846)) ([172e8b4](https://github.com/vibeunion/svadmin/commit/172e8b47086bb7a8e80cb5f5548fae0ceffa8b97))
* **ui:** add tooltips and grading to Rate, popupVisible to Popconfirm, size to DateTimeInput ([#903](https://github.com/vibeunion/svadmin/issues/903)) ([1485c33](https://github.com/vibeunion/svadmin/commit/1485c33653630447d9c7194b55bc55c3b048269e))
* **ui:** add TrafficTopologyInspector and SslCertificateMonitorCard suite ([#814](https://github.com/vibeunion/svadmin/issues/814)) ([47d8d33](https://github.com/vibeunion/svadmin/commit/47d8d33f6ef502c5129b55e9854636aa58ba7922))
* **ui:** add treeData alias and size to Tree and placement aliases to Ribbon ([#884](https://github.com/vibeunion/svadmin/issues/884)) ([3324ed5](https://github.com/vibeunion/svadmin/commit/3324ed59d0c69f41c49cd9cb7c3ee588d2a28737))
* **ui:** add treeData and showSearch to TreeSelect and data to Cascader ([#889](https://github.com/vibeunion/svadmin/issues/889)) ([cd74985](https://github.com/vibeunion/svadmin/commit/cd74985139671282ac8a3ecc2be9bb2c685fe74e))
* **ui:** add tuple size to Space, align aliases to Row, xs to Col, and tooltip to FloatButton ([#891](https://github.com/vibeunion/svadmin/issues/891)) ([0090fdd](https://github.com/vibeunion/svadmin/commit/0090fdd0243f01cadee403dcaa7a00e917ad1da1))
* **ui:** add type button and size options to RadioGroup ([#869](https://github.com/vibeunion/svadmin/issues/869)) ([2941bcb](https://github.com/vibeunion/svadmin/commit/2941bcbeb74acac674beb89181b7d6187cc541b1))
* **ui:** add value, format, now, start options to Countdown and separator to Statistic ([#877](https://github.com/vibeunion/svadmin/issues/877)) ([09bb71f](https://github.com/vibeunion/svadmin/commit/09bb71f1801c1c733651a5dd7a1128d3ca9cde09))
* **ui:** add visible and afterClose to Alert, color and trackColor to Progress ([#906](https://github.com/vibeunion/svadmin/issues/906)) ([1c55152](https://github.com/vibeunion/svadmin/commit/1c551526c5f998514fe42b3601b4b554b5fecb03))
* **ui:** add visible and afterClose to Tag, onClick to BackTop, onChange to Affix ([#911](https://github.com/vibeunion/svadmin/issues/911)) ([3efc10b](https://github.com/vibeunion/svadmin/commit/3efc10b866cd5051391522b349b041c0c9261668))
* **ui:** add visible, destroyOnClose, onOk, and footer options to ModalForm and DrawerForm ([#913](https://github.com/vibeunion/svadmin/issues/913)) ([4c8073a](https://github.com/vibeunion/svadmin/commit/4c8073ae3a7c2975ad3e1fbf5d965e6e1ae8aaf9))
* **ui:** align affix, mark, radio, and tag control metrics ([#843](https://github.com/vibeunion/svadmin/issues/843)) ([b3880b5](https://github.com/vibeunion/svadmin/commit/b3880b5edf74cfa942772fd42e0dafca5ba292b8))
* **ui:** align calendar, image, and QR panel metrics ([#858](https://github.com/vibeunion/svadmin/issues/858)) ([99468b3](https://github.com/vibeunion/svadmin/commit/99468b38f4299a63d0d59db36163a04f6fc008b7))
* **ui:** align filled inputs, component tokens, micro-interactions, and Form useWatch ([fc69b16](https://github.com/vibeunion/svadmin/commit/fc69b16f2f4b4298d58a027832961fc373bb7429))
* **ui:** align remaining visual and interaction contracts ([27489d2](https://github.com/vibeunion/svadmin/commit/27489d28ac312c0baf20d88e3f49c8547f8ba012))
* **ui:** complete horizon-5 openui copilot sessions, styled xlsx, devtools, and cli ([#1035](https://github.com/vibeunion/svadmin/issues/1035)) ([5c5f87e](https://github.com/vibeunion/svadmin/commit/5c5f87ee320c32e07b74020b386462b47df83c7f))
* **ui:** complete waves 23-31 enterprise components, charts, locales and modular styles ([#976](https://github.com/vibeunion/svadmin/issues/976)) ([21ea059](https://github.com/vibeunion/svadmin/commit/21ea059bed470f41bf086d3097ceb8fdf7f84381))
* **ui:** default KpiCard to h-full and add subtitleLines clamping ([e12b7fd](https://github.com/vibeunion/svadmin/commit/e12b7fdfb92e55ab10539beb6decb18bca0c0912))
* **ui:** enhance Alert semantic icon/banner and Link external icon with Arco patterns ([#834](https://github.com/vibeunion/svadmin/issues/834)) ([0ce435d](https://github.com/vibeunion/svadmin/commit/0ce435df7c467e4f5e13ff215ceac09bd6704581))
* **ui:** enhance BackTop icon/target, TagsInput clear/collapse, and AvatarGroup alias ([#833](https://github.com/vibeunion/svadmin/issues/833)) ([8db866f](https://github.com/vibeunion/svadmin/commit/8db866f95260a31e1373688064771ab2d62c6cd3))
* **ui:** enhance Card hoverable/loading and Progress semantic icons with Arco patterns ([#835](https://github.com/vibeunion/svadmin/issues/835)) ([3780367](https://github.com/vibeunion/svadmin/commit/378036790218060e297e58b15afd664f5ba732ba))
* **ui:** enhance EmptyState vertical layout, Carousel hover arrows, and Statistic extra ([#836](https://github.com/vibeunion/svadmin/issues/836)) ([4309844](https://github.com/vibeunion/svadmin/commit/4309844c13362d95f0359e64b22da39b440b1684))
* **ui:** expand component parity, charts, and template coverage ([bf63d3d](https://github.com/vibeunion/svadmin/commit/bf63d3de0b2eb72f0a306f4e048971cf7e3f5031))
* **ui:** expand component token registry to 20 groups and add slot recipes ([eb541f6](https://github.com/vibeunion/svadmin/commit/eb541f6a53a512e92ead616bb4268930aa34cde3))
* **ui:** localize RowActions default moreLabel and respect Escape defaultPrevented ([e087959](https://github.com/vibeunion/svadmin/commit/e087959093908235afa3dfac87a3fe27ce246667))
* **ui:** localize RowActions default moreLabel via i18n and guard Escape defaultPrevented ([166c3fd](https://github.com/vibeunion/svadmin/commit/166c3fda527379164cf1285cd4788b9395da2aab))
* **ui:** normalize shared desktop control states ([9a78cca](https://github.com/vibeunion/svadmin/commit/9a78cca44ed8da8dbd387829b2f7aeee33b3aebb))
* **ui:** support headingLevel, eyebrow and toolbar slot on DashboardPage ([#966](https://github.com/vibeunion/svadmin/issues/966)) ([f83b1d8](https://github.com/vibeunion/svadmin/commit/f83b1d87adf302482372ff5d08922b5bfcf9a05e))
* **ui:** support interactive navigation and truncation tooltips on MetricBlock ([#964](https://github.com/vibeunion/svadmin/issues/964)) ([1601078](https://github.com/vibeunion/svadmin/commit/16010786a070225e832ef2bd536dc838086b11be))
* **ui:** support width="full", min-w-0 containment, and HTML attribute forwarding on ContentPageShell ([4061a2a](https://github.com/vibeunion/svadmin/commit/4061a2a22cede2cd315d0f43ad750cf567b67ff6))
* **ui:** support width="full", min-w-0 containment, and restProps on ContentPageShell ([4e8bb0c](https://github.com/vibeunion/svadmin/commit/4e8bb0c0aa3c2760ffbbbe9ce289f4e5c1c3b758))
* **ui:** wire horizon-2 runtime primitives, streaming openui ast, and catalog ([#1032](https://github.com/vibeunion/svadmin/issues/1032)) ([4e3874c](https://github.com/vibeunion/svadmin/commit/4e3874c2846e1b1afa349a39154a050a4c94064f))
* **ui:** wire live openui canvas, branched copilot, designlab matrix, and 86 semantic slots ([#1034](https://github.com/vibeunion/svadmin/issues/1034)) ([a83f02e](https://github.com/vibeunion/svadmin/commit/a83f02efee2efccfe3debcb7b6024faf38432670))
* **v6:** wire global OKLCH live skinning, [@widget](https://github.com/widget) ChatDialog surgical loop, and native confirmDirtyDiff forms ([#1019](https://github.com/vibeunion/svadmin/issues/1019)) ([d5d250d](https://github.com/vibeunion/svadmin/commit/d5d250d6743ff8fba34973c35460eca233c86507))
* **webmcp,docs:** align document.modelContext with W3C WebMCP and enable starlight-llms-txt ([#1012](https://github.com/vibeunion/svadmin/issues/1012)) ([603044c](https://github.com/vibeunion/svadmin/commit/603044c8672231630aa9ceb239546d02717349a3))


### = Bug Fixes

* **ci,ui:** register new modular CSS files in contract tests and fix VirtualTable prop ([a94fa0a](https://github.com/vibeunion/svadmin/commit/a94fa0af28408bf96c74801c62347fad9abce238))
* **ci:** clear horizon14 type, test, whitespace, and summary selector failures ([#1049](https://github.com/vibeunion/svadmin/issues/1049)) ([b4099d9](https://github.com/vibeunion/svadmin/commit/b4099d9fda929b0c4575a0e55ad6251aa9a92ce9))
* **ci:** support tagged historical npm backfills ([#871](https://github.com/vibeunion/svadmin/issues/871)) ([1a4768e](https://github.com/vibeunion/svadmin/commit/1a4768ea633e4a06033289158744b145956526d8))
* **design:** align radius aliases with reference contract ([f0aee82](https://github.com/vibeunion/svadmin/commit/f0aee82b375c780d4ba5c901222a47f3be2afd2d))
* **example:** modernize workspace pages with design system inputs and controls ([#909](https://github.com/vibeunion/svadmin/issues/909)) ([5d7df89](https://github.com/vibeunion/svadmin/commit/5d7df89b8ae1ec95eb4e40876271b249828abffb))
* **monorepo:** restore brand and release peer contracts ([7a376b5](https://github.com/vibeunion/svadmin/commit/7a376b51b384502e53a80c892f01655ab4bd7c0d))
* **test:** use tree-local i18n scopes in RowActions and PdfDocumentViewer tests ([e7060f7](https://github.com/vibeunion/svadmin/commit/e7060f786002786a00758f4667ee40876f4e408b))
* **tooling:** stabilize svelte-check tsgo CI and reminders ([7c1c285](https://github.com/vibeunion/svadmin/commit/7c1c28563f9347a2e090d91bbdd2b449b722187d))
* **ui,ui-enterprise,example:** resolve V6 svelte2tsx types, surgical schema, and layered CSS E2E regressions ([#1021](https://github.com/vibeunion/svadmin/issues/1021)) ([8323c3c](https://github.com/vibeunion/svadmin/commit/8323c3cf0911f972a42a3599f884d33768e6dd93))
* **ui,ui-enterprise:** keep modules under 800 lines and exclude test host from tarball ([39b9912](https://github.com/vibeunion/svadmin/commit/39b9912bcb13379a37245ef9d848baf4f8c216b2))
* **ui:** add desktop Chrome 105 theme fallbacks ([#945](https://github.com/vibeunion/svadmin/issues/945)) ([e0f48d1](https://github.com/vibeunion/svadmin/commit/e0f48d123e356f0834279a318dd9db5e10c66d21))
* **ui:** align button type aliases ([ed62b21](https://github.com/vibeunion/svadmin/commit/ed62b2191f88c31858a206071f7ce5c672d0e335))
* **ui:** align contract diff and seal inspector with token and type contracts ([da8d4fe](https://github.com/vibeunion/svadmin/commit/da8d4fe3a1be93b7a60c12f89179daf924a50aa9))
* **ui:** align navigation labels and refresh PR evidence ([1e14b20](https://github.com/vibeunion/svadmin/commit/1e14b203d565c3ac86b0de856a6ce8ccd7a5fde1))
* **ui:** align style migration reference and destructive contrast ([7ea6150](https://github.com/vibeunion/svadmin/commit/7ea6150b72774dd5187a7286760fa193ea242044))
* **ui:** align the i18n studio with derived and select contracts ([1ab934a](https://github.com/vibeunion/svadmin/commit/1ab934a94cc1fe49b7be9403b51d30d11d8b15d6))
* **ui:** annotate component registry types so declarations still emit ([39149e8](https://github.com/vibeunion/svadmin/commit/39149e8a27952403d8f77140cbbb4807b5600a5f))
* **ui:** approve component-token surface migration and hover contrast ([eec41d9](https://github.com/vibeunion/svadmin/commit/eec41d99edeb514182dc6bbc4682cabb6aa00f2f))
* **ui:** avoid non-null assertions in controlled popup and ellipsis state ([3cc53b4](https://github.com/vibeunion/svadmin/commit/3cc53b4529057d79fd14b8b536e38d8ef0f1cc09))
* **ui:** clear current lint regressions ([3859b1e](https://github.com/vibeunion/svadmin/commit/3859b1ec30ae72d9d33f01932c71a499af0b3b4c))
* **ui:** close row action menus with trigger Escape ([#940](https://github.com/vibeunion/svadmin/issues/940)) ([de2458b](https://github.com/vibeunion/svadmin/commit/de2458b9ea4baa5053d21becc98fbf807323e85a))
* **ui:** complete zh-CN translations and expose overflow tooltips ([a8ec517](https://github.com/vibeunion/svadmin/commit/a8ec5173b39c6b5b452a6a64a2196070d93cf7f8))
* **ui:** complete zh-CN translations and expose overflow tooltips ([#953](https://github.com/vibeunion/svadmin/issues/953)) ([d6a323f](https://github.com/vibeunion/svadmin/commit/d6a323f84d6f4e3ed5256855a8443fa5112d57f4))
* **ui:** constrain narrow print columns and satisfy regression contracts ([627ba9f](https://github.com/vibeunion/svadmin/commit/627ba9f8f88f6df708877c0590db0bc6be7cadd3))
* **ui:** correct contract selection and seal verification lifecycle ([2a5c9e9](https://github.com/vibeunion/svadmin/commit/2a5c9e92186f1c2f5bd017d5443cea6f63e54d6c))
* **ui:** declare drawer loading before use and default the editable tab disabled flag ([f560851](https://github.com/vibeunion/svadmin/commit/f5608512125f527ef2d463ac7572693f46da116d))
* **ui:** declare form loading state before derived busy ([a5f2648](https://github.com/vibeunion/svadmin/commit/a5f26486ab5c52cc6ae64d352220f635cc5ca294))
* **ui:** declare modal loading before its derived reader ([9b8991d](https://github.com/vibeunion/svadmin/commit/9b8991d8ef76974101dad1a508e1a85998575900))
* **ui:** document the state reset that the lint rule misreads ([adee740](https://github.com/vibeunion/svadmin/commit/adee7403a9d92250f3b0550226223ba1d525d0bd))
* **ui:** drop a stale svelte-ignore and an unused tooltip import ([2b63f44](https://github.com/vibeunion/svadmin/commit/2b63f447e3ddc7ffe693e67e65bf319fec9b49e0))
* **ui:** drop a stale svelte-ignore in the datetime input ([decd873](https://github.com/vibeunion/svadmin/commit/decd8730bcec91b94d6e93ae113532b49e4768f9))
* **ui:** drop the unused seal inspector icon import ([7dffc80](https://github.com/vibeunion/svadmin/commit/7dffc806cd6e3286ff0caa60c23bd965968ae16a))
* **ui:** expose filter toolbar search semantics ([bf06922](https://github.com/vibeunion/svadmin/commit/bf06922f661aeb6e6dc245ee50db866b0813e40d))
* **ui:** expose filter toolbar search semantics ([908ccaf](https://github.com/vibeunion/svadmin/commit/908ccaf02c4dd8b3052421955c5986bb68443e1b))
* **ui:** finish the tree select and upload guard types ([3179139](https://github.com/vibeunion/svadmin/commit/3179139216e318b622604225f16a22d3a6b17941))
* **ui:** finish the tree select value normalization ([a2e1ce7](https://github.com/vibeunion/svadmin/commit/a2e1ce739b873d95d8c56a1f1e0cd6e3f06c3bcb))
* **ui:** fix ConfirmDialog cancel/loading guard and PageHeader i18n backLabel ([#960](https://github.com/vibeunion/svadmin/issues/960)) ([493cc61](https://github.com/vibeunion/svadmin/commit/493cc61f530e427a5505273d1a869c9e12dda98f))
* **ui:** forward DashboardPage layout props and localize ProjectCard ([#968](https://github.com/vibeunion/svadmin/issues/968)) ([d04eb24](https://github.com/vibeunion/svadmin/commit/d04eb24adfd716f13849fd494fcf3896319da347))
* **ui:** guard optional tooltip color and carousel dot lookups ([40d083c](https://github.com/vibeunion/svadmin/commit/40d083cc796f6dd82e4f37c83328e3a719c6c086))
* **ui:** guard optional tree select values and labels ([6a396fb](https://github.com/vibeunion/svadmin/commit/6a396fb0337f51c8b10ea7c243755fc462746366))
* **ui:** honor the password default value and drop unused test imports ([981235d](https://github.com/vibeunion/svadmin/commit/981235d1f2154d002e6656af31c90cc57b68aee1))
* **ui:** honour the back top duration and drop non-null assertions in its tests ([1c141bd](https://github.com/vibeunion/svadmin/commit/1c141bd94966889cfca5897921d29a7b1cc82008))
* **ui:** import the class helper used by the StepsForm step indicator ([3130d34](https://github.com/vibeunion/svadmin/commit/3130d3497609ee571f28a5a8028dfbfbfb143bdf))
* **ui:** import Vitest mock helper in parity test ([#933](https://github.com/vibeunion/svadmin/issues/933)) ([f154a10](https://github.com/vibeunion/svadmin/commit/f154a10b2dd09998b81ad343dc5267fc7ab9b906))
* **ui:** improve mobile safe-area, PageContainer spacing, and WebView touch ergonomics ([#951](https://github.com/vibeunion/svadmin/issues/951)) ([071ec53](https://github.com/vibeunion/svadmin/commit/071ec53a2b6be91ef68ebb8bc91d8c2d94e495ce))
* **ui:** isolate gateway drafts and await configuration saves ([bbfc47d](https://github.com/vibeunion/svadmin/commit/bbfc47d4d0e0d09df5633e7fb36c5b203c5944de))
* **ui:** keep a cleared date range null while tolerating missing values ([c2e0f61](https://github.com/vibeunion/svadmin/commit/c2e0f6197e3d64542263f3b197f9eed7595d9b42))
* **ui:** keep AutoTable column actions within module limits ([ea09577](https://github.com/vibeunion/svadmin/commit/ea095771c7fa454bf3daa58aaaa1e2d90046e795))
* **ui:** keep Breadcrumbs crumb types exact-optional safe ([8fb4b3f](https://github.com/vibeunion/svadmin/commit/8fb4b3f2bede7fc98310d122e3a977aedbc6e379))
* **ui:** keep dark-mode selector contracts while adding theme-dark aliases ([817ff76](https://github.com/vibeunion/svadmin/commit/817ff766bcd730eee14f5db5cb8d754c93a5b72e))
* **ui:** keep filtered tree select nodes normalized ([a350dc5](https://github.com/vibeunion/svadmin/commit/a350dc5fa7214befa3eef13b164b36b4c23ce04a))
* **ui:** keep optional notification keys exact ([28e6522](https://github.com/vibeunion/svadmin/commit/28e65229432f211fc083bc4191b201bc7821ac69))
* **ui:** keep segmented selection bound and style the page header footer ([5d7e415](https://github.com/vibeunion/svadmin/commit/5d7e415e553577a55e1b09d50e1df6446db719a5))
* **ui:** keep tenant switcher callback optional without doc drift ([f89e6ad](https://github.com/vibeunion/svadmin/commit/f89e6adb5a5ea6de12e8557653511b4d24d55b19))
* **ui:** keep upload limits and snippet-only tests type and lint clean ([84e6104](https://github.com/vibeunion/svadmin/commit/84e6104274a3506216a911825723a8c2ccf215d6))
* **ui:** localize filter builder operators and constrained choices ([#822](https://github.com/vibeunion/svadmin/issues/822)) ([8472da1](https://github.com/vibeunion/svadmin/commit/8472da11397e684f1961e06826315893f045dbcf))
* **ui:** localize FilterToolbar defaults, add onClear, and honor Textarea HTML maxlength ([#967](https://github.com/vibeunion/svadmin/issues/967)) ([5de6ec8](https://github.com/vibeunion/svadmin/commit/5de6ec8cf6ea1dcc9c52aeff52ef27a74a2f1bbf))
* **ui:** make KpiCard subtitle clamping reliable ([0fd9bd8](https://github.com/vibeunion/svadmin/commit/0fd9bd8914df9a9c448cb8a16131321f5fd85a15))
* **ui:** narrow the Card title snippet for the type checker ([44d273d](https://github.com/vibeunion/svadmin/commit/44d273dacdc956ac7666294981ba9362f61811ff))
* **ui:** normalize TreeSelect option values for typed indexes ([c3dab7f](https://github.com/vibeunion/svadmin/commit/c3dab7f01af0cdf88d1032331fdcbb4f74664496))
* **ui:** preserve DetailDrawer header clearance under host Tailwind layers ([#958](https://github.com/vibeunion/svadmin/issues/958)) ([f3f3bc6](https://github.com/vibeunion/svadmin/commit/f3f3bc60ad832704498bc9c8dc00dab65dbc99e0))
* **ui:** preserve translation drafts and isolate save results ([ccdcec7](https://github.com/vibeunion/svadmin/commit/ccdcec7c10e922792389e378745b5097a64c6758))
* **ui:** preserve WorkspaceLayout desktop columns across Tailwind layer cascade ([#969](https://github.com/vibeunion/svadmin/issues/969)) ([f748118](https://github.com/vibeunion/svadmin/commit/f748118e9a7e2031998c662fce04d0a9c2523256))
* **ui:** prevent implicit alert grid columns ([#823](https://github.com/vibeunion/svadmin/issues/823)) ([fa4c3e3](https://github.com/vibeunion/svadmin/commit/fa4c3e391aa7a57a42a76391f7d933f05a6d1f29))
* **ui:** read visible node keys through the option helper ([1f4bb0d](https://github.com/vibeunion/svadmin/commit/1f4bb0d79a1b09a21b6c472c10bc49adb8f4a7fe))
* **ui:** reconcile browser and content migration contracts ([e4835c9](https://github.com/vibeunion/svadmin/commit/e4835c9351d5a5a5b7c0010f5b85ab6c6aa22e16))
* **ui:** release workspace keep-alive and scope hidden e2e matches ([a180519](https://github.com/vibeunion/svadmin/commit/a180519ffb4dedbda99e3e22a3da06fe217aa57d))
* **ui:** repair CSV, financial printing, and media audit contracts ([713b50d](https://github.com/vibeunion/svadmin/commit/713b50da9ce0ae7bc3870021c04f6f875d2008d8))
* **ui:** repair gateway route and rate limit panel contracts ([fe902ed](https://github.com/vibeunion/svadmin/commit/fe902eddea7dfc5f69d254950ad56170d309f60c))
* **ui:** repair import printing and media audit contracts ([ca02195](https://github.com/vibeunion/svadmin/commit/ca02195d64dfe53440dc934330ce6b2de18c8aaf))
* **ui:** reset auto table refresh to first page ([#942](https://github.com/vibeunion/svadmin/issues/942)) ([719b491](https://github.com/vibeunion/svadmin/commit/719b491f84a5a692ddfc97a64efcda19dbe1f210))
* **ui:** resolve responsive layout, density i18n, and pageRoutes title ([#950](https://github.com/vibeunion/svadmin/issues/950)) ([ba5ad17](https://github.com/vibeunion/svadmin/commit/ba5ad17d8f70f94becdbcf3ee635d00710fd3d4b))
* **ui:** restore Arabic week-start default and .svadmin-select height/focus contract ([b5907cc](https://github.com/vibeunion/svadmin/commit/b5907cc6d09cf5fa9e565b3f541e54d6caad86bf))
* **ui:** restore CI contracts broken by the parity pass ([6634a32](https://github.com/vibeunion/svadmin/commit/6634a3205408928c6c72f4d223b82e6d498ce0e3))
* **ui:** restore CI contracts broken by the parity pass ([e5f2233](https://github.com/vibeunion/svadmin/commit/e5f22334c523fe6d22739cd5d7917c5e0ac062c1))
* **ui:** restore feedback config typing and generated docs ([02ae134](https://github.com/vibeunion/svadmin/commit/02ae134d94d9bf952b9db2b458e1252921028065))
* **ui:** restore keep-alive and dialog contracts ([969b0d4](https://github.com/vibeunion/svadmin/commit/969b0d44932bcc885c117832385c069a72569db5))
* **ui:** restore main CI after waves 23-31 ([#978](https://github.com/vibeunion/svadmin/issues/978)) ([738d98f](https://github.com/vibeunion/svadmin/commit/738d98fc3a8623f5f9c0e2c63ec65234e19d3775))
* **ui:** restore SSR portal and layout evidence contracts ([1f5b226](https://github.com/vibeunion/svadmin/commit/1f5b226648b082f6cca19824cba90a7d8a2924c2))
* **ui:** restore the native button type and drop upstream names from the new option tests ([8f70d35](https://github.com/vibeunion/svadmin/commit/8f70d35f8c31e39fcd24f4c50e8ac567436d9a8b))
* **ui:** retain page-size controls after results fit on one page ([#826](https://github.com/vibeunion/svadmin/issues/826)) ([ffe7ef5](https://github.com/vibeunion/svadmin/commit/ffe7ef5ae0822ce515ffefa1f93a46a6ba98a27e))
* **ui:** satisfy strict optional property contracts ([e80f4a8](https://github.com/vibeunion/svadmin/commit/e80f4a8e1abfd7b41e5f012ad5b6f4e65ee6d8d4))
* **ui:** set relative positioning on DataTableShell viewport ([#972](https://github.com/vibeunion/svadmin/issues/972)) ([848c339](https://github.com/vibeunion/svadmin/commit/848c3399771a5ec2c0b64f0b0388c09a7a16782d))
* **ui:** stabilize form binding and component token contracts ([af4121f](https://github.com/vibeunion/svadmin/commit/af4121f4175291b7b6cb02ebc8e8fbfdbff716d4))
* **ui:** support timeline and steps option aliases and checkbox snippet scoping ([09aa383](https://github.com/vibeunion/svadmin/commit/09aa3831c97810ecc057e445e71a74f6f6d4fd3d))
* **ui:** tolerate a null date range value ([36231fb](https://github.com/vibeunion/svadmin/commit/36231fbdf445a7ccd0edc73c15ac7a987102452f))
* **ui:** type ConfigProvider component defaults ([b88c7f8](https://github.com/vibeunion/svadmin/commit/b88c7f8e6c6a16d2fa82897ce63d5ac334de6a07))
* **ui:** type the normalized tree nodes and guard optional labels ([51218d5](https://github.com/vibeunion/svadmin/commit/51218d5c7a2565e97ebfa30a74b387556c9e553f))
* **ui:** type the normalized tree select options ([f86cb01](https://github.com/vibeunion/svadmin/commit/f86cb01a72de09a2068309f20542c4a5c59062af))
* **ui:** type the popconfirm button passthrough props ([208c56b](https://github.com/vibeunion/svadmin/commit/208c56b0f0c651ee0e8acdb915c9fed17e01efde))
* **ui:** use writable locale derivations and precise test types ([43b1a82](https://github.com/vibeunion/svadmin/commit/43b1a82c77cf19964df1b64ac88fc75a9d38273e))


### =… Elegance & Refactoring

* **monorepo:** complete stage 3 architecture consolidation and cleanup ([#979](https://github.com/vibeunion/svadmin/issues/979)) ([109383c](https://github.com/vibeunion/svadmin/commit/109383ca7d6294935b2c57c6a702b96c0f0c4d05))
* post-release CSS-first convergence and module decoupling ([#1026](https://github.com/vibeunion/svadmin/issues/1026)) ([f3124bd](https://github.com/vibeunion/svadmin/commit/f3124bd68e22d15fa6997f29c5307d30be1a1f0f))


### ¡ Performance Improvements

* **monorepo:** deduplicate UI CSS, slim startup bundle, and eliminate O(N*M) hot paths ([#985](https://github.com/vibeunion/svadmin/issues/985)) ([2e804db](https://github.com/vibeunion/svadmin/commit/2e804db749503e7eeccc0b32a8f76676e8d7c298))
* **monorepo:** eliminate core cycle, slim startup bundle, and parallelize checks ([#983](https://github.com/vibeunion/svadmin/issues/983)) ([21efe8c](https://github.com/vibeunion/svadmin/commit/21efe8ce7afdd0f912029fe011a7bdea846a3636))


### =Ý Documentation

* **ui:** clarify Arco workflow alignment ([5061cdc](https://github.com/vibeunion/svadmin/commit/5061cdc034b7ab9a9dee94107824c5a7408989b2))
* **ui:** neutralize the remaining upstream brand references ([d8ee460](https://github.com/vibeunion/svadmin/commit/d8ee46091e274d598b1f764a93d56da22abab13c))


### =' Miscellaneous Chores

* **deps:** refresh parity docs and Svelte toolchain ([#948](https://github.com/vibeunion/svadmin/issues/948)) ([262971f](https://github.com/vibeunion/svadmin/commit/262971ff1f48d935885b6539fe9b88558ee20d1b))
* drop fixes already present on main ([76edbb5](https://github.com/vibeunion/svadmin/commit/76edbb589b25e30f828e96f0413a96180cee6962))
* **example:** sync the branch with main ([f48d31d](https://github.com/vibeunion/svadmin/commit/f48d31dbc14308eacd7200d4e8c91e8263b41d6d))
* **release:** synchronize workspace metadata ([7afe7bd](https://github.com/vibeunion/svadmin/commit/7afe7bdb53bfdc642019cccb8683717ee7f5eabe))
* **tooling:** harden content mapper coverage and document workarounds ([4a0d2ff](https://github.com/vibeunion/svadmin/commit/4a0d2ff831f801a19fb87dfa577e5cd2ce6b6ef7))
* **tooling:** migrate svelte-check to tsgo content mapper ([113043b](https://github.com/vibeunion/svadmin/commit/113043b36f51170e83bef273f990a35755882db4))
* **ui:** drop upstream brand names from comments and test descriptions ([b675083](https://github.com/vibeunion/svadmin/commit/b675083e840ecd2516d469b31ec5314c5f9c7a52))
* **ui:** merge origin/main into feat/pro-surface-depth-and-docs ([bb19d48](https://github.com/vibeunion/svadmin/commit/bb19d4828384b7620a687a61b695c865ea54ab24))
* **ui:** reconcile gateway and contract component exports ([7a03f09](https://github.com/vibeunion/svadmin/commit/7a03f0960029ad3cf9edd8dd4dbe337391aaba19))
* **ui:** reconcile translation studio with reviewed enterprise suites ([fa90d4b](https://github.com/vibeunion/svadmin/commit/fa90d4bda061fdbf02f9fa92951daaa7d9c034bf))
* **ui:** rename component tests and evidence notes without upstream brand names ([79f7959](https://github.com/vibeunion/svadmin/commit/79f795919429eceba0a6a851b52cde6b9a3bcf84))
* **ui:** sync gateway regression type fix ([378669e](https://github.com/vibeunion/svadmin/commit/378669e8df883446977f58348ae84d0f90b25df2))
* **ui:** sync reviewed regression type fix ([f3d5d4d](https://github.com/vibeunion/svadmin/commit/f3d5d4d67fe7d66e06be82d7ebaea4b2988b671d))
* **ui:** sync the branch with main ([800ea73](https://github.com/vibeunion/svadmin/commit/800ea734b8dcc968192811ac81698d7397e18c9c))
* **ui:** sync the branch with main ([70e2f8c](https://github.com/vibeunion/svadmin/commit/70e2f8ce35fea637aab65a077d64497282f10bce))
* **ui:** sync the branch with main ([b3bd1dc](https://github.com/vibeunion/svadmin/commit/b3bd1dc594816ca62efa2aba85d015afd99558e2))
* **ui:** sync the branch with main ([b4a6f0f](https://github.com/vibeunion/svadmin/commit/b4a6f0fb9bcfe212adf6f7b2e96571dfbca7ff2e))
* **ui:** sync the branch with main ([b4e28c4](https://github.com/vibeunion/svadmin/commit/b4e28c471f7f652af635134f87eb5dd2c81f1446))
* **ui:** sync the branch with main ([6644883](https://github.com/vibeunion/svadmin/commit/6644883624eaf7062738e7348c3909555a2392b5))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @svadmin/charts bumped to 0.11.0
</details>

<details><summary>ui-enterprise: 0.10.0</summary>

## [0.10.0](https://github.com/vibeunion/svadmin/compare/ui-enterprise-v0.9.0...ui-enterprise-v0.10.0) (2026-12-24)


###   BREAKING CHANGES

* **ecosystem:** Removed retired static CSS entries (@svadmin/ui/app.css,   @svadmin/ui/app.theme.css, chrome sub-entries) and svadmin-u-* utility shims   in favor of @svadmin/ui/tailwind.css with @tailwindcss/vite. Run   bunx @svadmin/create migrate --write to upgrade downstream projects.

### =€ Features

* **ecosystem:** close ecosystem gaps with V5 extension wave and Tailwind v4 single-entry migration ([#1016](https://github.com/vibeunion/svadmin/issues/1016)) ([d89dfa2](https://github.com/vibeunion/svadmin/commit/d89dfa2dfe7c481914d294a87deb822f5bec04f9))
* **horizon24-27:** pure-Tailwind CSS v4 closure (293 components), OpenUI ops/timeseries stdlib & AI governance/eval cards ([#1051](https://github.com/vibeunion/svadmin/issues/1051)) ([5614b95](https://github.com/vibeunion/svadmin/commit/5614b95797f91cb833f9e3298183f7cbde047970))
* **monorepo:** close SSR, charts, CLI, and devtools parity waves ([ce36c38](https://github.com/vibeunion/svadmin/commit/ce36c38cfc44c6a5f01247212b9898046a68622a))
* **monorepo:** complete wave R8 overlay, layout, export and devtools parity ([fe8c7e7](https://github.com/vibeunion/svadmin/commit/fe8c7e78585dd1edda4816f0bc8415e8c65d0b06))
* **styles:** achieve 100% zero-&lt;style&gt; across example/charts/ui-enterprise/ai-elements & zero-hex [@layer](https://github.com/layer) bridge CSS ([#1063](https://github.com/vibeunion/svadmin/issues/1063)) ([82f959d](https://github.com/vibeunion/svadmin/commit/82f959da3964960c22f3235728201e7f9feaa68d))
* **ui-enterprise:** default PdfDocumentViewer to EmbedPDF ([ff8f115](https://github.com/vibeunion/svadmin/commit/ff8f1154d7218c45b99f9fdfa5c81401fc2c34b1))
* **ui-enterprise:** localize PdfDocumentViewer toolbar and add allowPrint/allowDownload/onerror ([162c8ce](https://github.com/vibeunion/svadmin/commit/162c8ce9366472d0f63ede152bda56344cd8c3bf))
* **ui-enterprise:** localize PdfDocumentViewer toolbar and add allowPrint/allowDownload/onerror ([6ec1696](https://github.com/vibeunion/svadmin/commit/6ec1696b272498b43adad17fc2a1cce0c3f56712))
* **ui:** expand component parity, charts, and template coverage ([bf63d3d](https://github.com/vibeunion/svadmin/commit/bf63d3de0b2eb72f0a306f4e048971cf7e3f5031))
* **ui:** localize RowActions default moreLabel and respect Escape defaultPrevented ([e087959](https://github.com/vibeunion/svadmin/commit/e087959093908235afa3dfac87a3fe27ce246667))


### = Bug Fixes

* **test:** use tree-local i18n scopes in RowActions and PdfDocumentViewer tests ([e7060f7](https://github.com/vibeunion/svadmin/commit/e7060f786002786a00758f4667ee40876f4e408b))
* **toolchain,fmt:** make Bun 1.5.0 scripts Windows-safe and align bun fmt config ([3c965f9](https://github.com/vibeunion/svadmin/commit/3c965f919b415c7f311aacce487d1bd2b32533e9))
* **tooling:** stabilize svelte-check tsgo CI and reminders ([7c1c285](https://github.com/vibeunion/svadmin/commit/7c1c28563f9347a2e090d91bbdd2b449b722187d))
* **ui-enterprise:** publish CSS-first dist/tailwind.css targeting packaged components ([d651950](https://github.com/vibeunion/svadmin/commit/d65195010442cb1886757e72590c7f6c7c76dd2a))
* **ui,ui-enterprise,example:** resolve V6 svelte2tsx types, surgical schema, and layered CSS E2E regressions ([#1021](https://github.com/vibeunion/svadmin/issues/1021)) ([8323c3c](https://github.com/vibeunion/svadmin/commit/8323c3cf0911f972a42a3599f884d33768e6dd93))
* **ui,ui-enterprise:** keep modules under 800 lines and exclude test host from tarball ([39b9912](https://github.com/vibeunion/svadmin/commit/39b9912bcb13379a37245ef9d848baf4f8c216b2))


### =… Elegance & Refactoring

* **monorepo:** complete stage 3 architecture consolidation and cleanup ([#979](https://github.com/vibeunion/svadmin/issues/979)) ([109383c](https://github.com/vibeunion/svadmin/commit/109383ca7d6294935b2c57c6a702b96c0f0c4d05))


### ¡ Performance Improvements

* **monorepo:** deduplicate UI CSS, slim startup bundle, and eliminate O(N*M) hot paths ([#985](https://github.com/vibeunion/svadmin/issues/985)) ([2e804db](https://github.com/vibeunion/svadmin/commit/2e804db749503e7eeccc0b32a8f76676e8d7c298))
* **monorepo:** eliminate core cycle, slim startup bundle, and parallelize checks ([#983](https://github.com/vibeunion/svadmin/issues/983)) ([21efe8c](https://github.com/vibeunion/svadmin/commit/21efe8ce7afdd0f912029fe011a7bdea846a3636))


### =' Miscellaneous Chores

* **release:** synchronize workspace metadata ([81746ce](https://github.com/vibeunion/svadmin/commit/81746ce7783b6f1b16aa50cd221f025c0454e931))
* **release:** synchronize workspace metadata ([325108e](https://github.com/vibeunion/svadmin/commit/325108efcb5e14b45cc77e9f1e0bad7c1dbb8e19))
* **release:** synchronize workspace metadata ([37ba180](https://github.com/vibeunion/svadmin/commit/37ba180bd548f22c5084f498596d219544bed12b))
* **release:** synchronize workspace metadata ([dbf42b3](https://github.com/vibeunion/svadmin/commit/dbf42b3af93db66cd0249da631a15167f8c66bc9))
* **release:** synchronize workspace metadata ([dc94d87](https://github.com/vibeunion/svadmin/commit/dc94d870129af22b49377f60d902e4b82b1e5049))
* **release:** synchronize workspace metadata ([a93e18f](https://github.com/vibeunion/svadmin/commit/a93e18ff3b147886f5c6b85c5cfa8b20f5a96a4b))
* **release:** synchronize workspace metadata ([f33a307](https://github.com/vibeunion/svadmin/commit/f33a307ca7f71290791505aac4bf1aa378697a0c))
* **tooling:** migrate svelte-check to tsgo content mapper ([113043b](https://github.com/vibeunion/svadmin/commit/113043b36f51170e83bef273f990a35755882db4))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @svadmin/charts bumped to 0.11.0
    * @svadmin/ui bumped to 0.163.0
  * peerDependencies
    * @svadmin/charts bumped from >=0.3.0 <0.11.0 to >=0.11.0
    * @svadmin/ui bumped from >=0.140.0 <0.163.0 to >=0.163.0
</details>

---
This PR was generated with [Release Please](https://github.com/googleapis/release-please). See [documentation](https://github.com/googleapis/release-please#release-please).