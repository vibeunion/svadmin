# Changelog

## [0.98.0](https://github.com/vibeunion/svadmin/compare/core-v0.97.0...core-v0.98.0) (2027-01-02)


### 🚀 Features

* **architecture:** add gpui target, zero-dom kernel, multi-target surface codegen, and tier gate ([9a0cd87](https://github.com/vibeunion/svadmin/commit/9a0cd87c0b408b9eac5bbc1b283b30ce0280302b))


### 💅 Elegance & Refactoring

* **patches:** migrate runtime patches into adapters and upgrade xyflow, elysia, supabase ([1c91a67](https://github.com/vibeunion/svadmin/commit/1c91a6785fbaf32888aba024ba77fe909ae33c0e))

## [0.97.0](https://github.com/vibeunion/svadmin/compare/core-v0.96.0...core-v0.97.0) (2027-01-02)


### 🚀 Features

* **core:** slim 7 runtime dependencies and decouple contract subpaths ([4a210cd](https://github.com/vibeunion/svadmin/commit/4a210cd890100519b24e4494d88e383240458d98))
* **data:** add local-first sync DataProvider and SvelteKit 3 remote functions ([465a267](https://github.com/vibeunion/svadmin/commit/465a267e5faa598b1f00dae847b9e78077a516ff))

## [0.96.0](https://github.com/vibeunion/svadmin/compare/core-v0.95.0...core-v0.96.0) (2026-12-29)


### 🚀 Features

* **horizon-74:** all-7 anatomy CSS, ProForm parity widgets and MCP DCR guard ([#1118](https://github.com/vibeunion/svadmin/issues/1118)) ([280a729](https://github.com/vibeunion/svadmin/commit/280a729370307b6c3c1660d2837045264deabcb1))


### 💅 Elegance & Refactoring

* **deps:** replace hand-rolled implementations with mature libs and harden security ([e424248](https://github.com/vibeunion/svadmin/commit/e424248b049d47822ea26a0c8af2a027251658be))

## [0.95.0](https://github.com/vibeunion/svadmin/compare/core-v0.94.0...core-v0.95.0) (2026-12-26)


### 🚀 Features

* **ui,core,example:** unify Tailwind v4 single-entry closure, clean-flat layout preset, zero-FOUC storage & default CRUD baseline ([#1069](https://github.com/vibeunion/svadmin/issues/1069)) ([ba2fb2a](https://github.com/vibeunion/svadmin/commit/ba2fb2aecd1e9d001d98f3e2f97cbc3cf1288a52))
* **ui,core,example:** unify Tailwind v4 single-entry closure, clean-flat layout preset, zero-FOUC storage & default CRUD baseline ([#1070](https://github.com/vibeunion/svadmin/issues/1070)) ([8df30bd](https://github.com/vibeunion/svadmin/commit/8df30bd7e2ee1cc584798f9f5aaa722604e38d12))
* **ui,surface,ai-elements,mcp:** zero-style UI closure, Pro controls & OpenUI a11y/handoff suite ([#1074](https://github.com/vibeunion/svadmin/issues/1074)) ([7ca13c7](https://github.com/vibeunion/svadmin/commit/7ca13c7e847e321f5b82049d1761623302ccc479))

## [0.94.0](https://github.com/vibeunion/svadmin/compare/core-v0.93.0...core-v0.94.0) (2026-12-22)


### 🚀 Features

* **horizon11:** slim OpenUI subpaths, v1 envelope, query pushdown & standalone MCP ([#1042](https://github.com/vibeunion/svadmin/issues/1042)) ([810afe2](https://github.com/vibeunion/svadmin/commit/810afe2842bff67bce25ca6ec61b082154b394a8))

## [0.93.0](https://github.com/vibeunion/svadmin/compare/core-v0.92.2...core-v0.93.0) (2026-12-22)


### 🚀 Features

* **ui:** complete horizon-5 openui copilot sessions, styled xlsx, devtools, and cli ([#1035](https://github.com/vibeunion/svadmin/issues/1035)) ([5c5f87e](https://github.com/vibeunion/svadmin/commit/5c5f87ee320c32e07b74020b386462b47df83c7f))

## [0.92.2](https://github.com/vibeunion/svadmin/compare/core-v0.92.1...core-v0.92.2) (2026-12-21)


### 💅 Elegance & Refactoring

* post-release CSS-first convergence and module decoupling ([#1026](https://github.com/vibeunion/svadmin/issues/1026)) ([f3124bd](https://github.com/vibeunion/svadmin/commit/f3124bd68e22d15fa6997f29c5307d30be1a1f0f))

## [0.92.1](https://github.com/vibeunion/svadmin/compare/core-v0.92.0...core-v0.92.1) (2026-12-20)


### 🔧 Miscellaneous Chores

* **toolchain:** pin Bun 1.5.0 across local dev, CI, and @types/bun ([80fef0e](https://github.com/vibeunion/svadmin/commit/80fef0e6b981ecd29aa6e4ca6c35366b5ddeb13e))

## [0.92.0](https://github.com/vibeunion/svadmin/compare/core-v0.91.0...core-v0.92.0) (2026-12-20)


### ⚠ BREAKING CHANGES

* **ecosystem:** Removed retired static CSS entries (@svadmin/ui/app.css,   @svadmin/ui/app.theme.css, chrome sub-entries) and svadmin-u-* utility shims   in favor of @svadmin/ui/tailwind.css with @tailwindcss/vite. Run   bunx @svadmin/create migrate --write to upgrade downstream projects.

### 🚀 Features

* **ecosystem:** close ecosystem gaps with V5 extension wave and Tailwind v4 single-entry migration ([#1016](https://github.com/vibeunion/svadmin/issues/1016)) ([d89dfa2](https://github.com/vibeunion/svadmin/commit/d89dfa2dfe7c481914d294a87deb822f5bec04f9))

## [0.91.0](https://github.com/vibeunion/svadmin/compare/core-v0.90.0...core-v0.91.0) (2026-12-19)


### 🚀 Features

* **core,docs:** add standalone SWR refreshing, dynamic cacheKey, and DataState primitives ([#1014](https://github.com/vibeunion/svadmin/issues/1014)) ([cf8a581](https://github.com/vibeunion/svadmin/commit/cf8a5816d6eb73a78448ac1428e35a014c82f40f))

## [0.90.0](https://github.com/vibeunion/svadmin/compare/core-v0.89.0...core-v0.90.0) (2026-12-18)


### 🚀 Features

* **webmcp,docs:** align document.modelContext with W3C WebMCP and enable starlight-llms-txt ([#1012](https://github.com/vibeunion/svadmin/issues/1012)) ([603044c](https://github.com/vibeunion/svadmin/commit/603044c8672231630aa9ceb239546d02717349a3))

## [0.89.0](https://github.com/vibeunion/svadmin/compare/core-v0.88.1...core-v0.89.0) (2026-12-18)


### 🚀 Features

* **core:** add controlled browser IndexedDB draft and outbox primitives ([#1010](https://github.com/vibeunion/svadmin/issues/1010)) ([0bfed98](https://github.com/vibeunion/svadmin/commit/0bfed98a847ee36bb6fbc39f9b4841c88e140b54))

## [0.88.1](https://github.com/vibeunion/svadmin/compare/core-v0.88.0...core-v0.88.1) (2026-12-16)


### 🐛 Bug Fixes

* **tooling:** stabilize svelte-check tsgo CI and reminders ([7c1c285](https://github.com/vibeunion/svadmin/commit/7c1c28563f9347a2e090d91bbdd2b449b722187d))


### 🔧 Miscellaneous Chores

* **tooling:** migrate svelte-check to tsgo content mapper ([113043b](https://github.com/vibeunion/svadmin/commit/113043b36f51170e83bef273f990a35755882db4))

## [0.88.0](https://github.com/vibeunion/svadmin/compare/core-v0.87.0...core-v0.88.0) (2026-12-10)


### 🚀 Features

* **ui:** align filled inputs, component tokens, micro-interactions, and Form useWatch ([fc69b16](https://github.com/vibeunion/svadmin/commit/fc69b16f2f4b4298d58a027832961fc373bb7429))


### 🐛 Bug Fixes

* **core:** ignore superseded query sessions during refresh ([6a54fbb](https://github.com/vibeunion/svadmin/commit/6a54fbb4099bfe5bb154105597c169f69bfcd271))
* **core:** ignore superseded query sessions during refresh ([d157fec](https://github.com/vibeunion/svadmin/commit/d157fec2a3cf2204c40c9779f5c8297a3da729d0))

## [0.87.0](https://github.com/vibeunion/svadmin/compare/core-v0.86.0...core-v0.87.0) (2026-12-09)


### 🚀 Features

* **monorepo:** close SSR, charts, CLI, and devtools parity waves ([ce36c38](https://github.com/vibeunion/svadmin/commit/ce36c38cfc44c6a5f01247212b9898046a68622a))
* **monorepo:** complete wave R8 overlay, layout, export and devtools parity ([fe8c7e7](https://github.com/vibeunion/svadmin/commit/fe8c7e78585dd1edda4816f0bc8415e8c65d0b06))

## [0.86.0](https://github.com/vibeunion/svadmin/compare/core-v0.85.1...core-v0.86.0) (2026-12-09)


### 🚀 Features

* **ui:** expand component parity, charts, and template coverage ([bf63d3d](https://github.com/vibeunion/svadmin/commit/bf63d3de0b2eb72f0a306f4e048971cf7e3f5031))


### 🐛 Bug Fixes

* **ui:** restore CI contracts broken by the parity pass ([6634a32](https://github.com/vibeunion/svadmin/commit/6634a3205408928c6c72f4d223b82e6d498ce0e3))
* **ui:** restore CI contracts broken by the parity pass ([e5f2233](https://github.com/vibeunion/svadmin/commit/e5f22334c523fe6d22739cd5d7917c5e0ac062c1))

## [0.85.1](https://github.com/vibeunion/svadmin/compare/core-v0.85.0...core-v0.85.1) (2026-12-08)


### ⚡ Performance Improvements

* **monorepo:** deduplicate UI CSS, slim startup bundle, and eliminate O(N*M) hot paths ([#985](https://github.com/vibeunion/svadmin/issues/985)) ([2e804db](https://github.com/vibeunion/svadmin/commit/2e804db749503e7eeccc0b32a8f76676e8d7c298))
* **monorepo:** eliminate core cycle, slim startup bundle, and parallelize checks ([#983](https://github.com/vibeunion/svadmin/issues/983)) ([21efe8c](https://github.com/vibeunion/svadmin/commit/21efe8ce7afdd0f912029fe011a7bdea846a3636))

## [0.85.0](https://github.com/vibeunion/svadmin/compare/core-v0.84.6...core-v0.85.0) (2026-12-07)


### 🚀 Features

* **ui:** complete waves 23-31 enterprise components, charts, locales and modular styles ([#976](https://github.com/vibeunion/svadmin/issues/976)) ([21ea059](https://github.com/vibeunion/svadmin/commit/21ea059bed470f41bf086d3097ceb8fdf7f84381))


### 💅 Elegance & Refactoring

* **monorepo:** complete stage 3 architecture consolidation and cleanup ([#979](https://github.com/vibeunion/svadmin/issues/979)) ([109383c](https://github.com/vibeunion/svadmin/commit/109383ca7d6294935b2c57c6a702b96c0f0c4d05))

## [0.84.6](https://github.com/vibeunion/svadmin/compare/core-v0.84.5...core-v0.84.6) (2026-12-06)


### 🐛 Bug Fixes

* **ui:** forward DashboardPage layout props and localize ProjectCard ([#968](https://github.com/vibeunion/svadmin/issues/968)) ([d04eb24](https://github.com/vibeunion/svadmin/commit/d04eb24adfd716f13849fd494fcf3896319da347))

## [0.84.5](https://github.com/vibeunion/svadmin/compare/core-v0.84.4...core-v0.84.5) (2026-11-25)


### 🐛 Bug Fixes

* **ui:** complete zh-CN translations and expose overflow tooltips ([#953](https://github.com/vibeunion/svadmin/issues/953)) ([d6a323f](https://github.com/vibeunion/svadmin/commit/d6a323f84d6f4e3ed5256855a8443fa5112d57f4))

## [0.84.4](https://github.com/vibeunion/svadmin/compare/core-v0.84.3...core-v0.84.4) (2026-11-24)


### 🐛 Bug Fixes

* **ui:** resolve responsive layout, density i18n, and pageRoutes title ([#950](https://github.com/vibeunion/svadmin/issues/950)) ([ba5ad17](https://github.com/vibeunion/svadmin/commit/ba5ad17d8f70f94becdbcf3ee635d00710fd3d4b))


### 🔧 Miscellaneous Chores

* **deps:** refresh parity docs and Svelte toolchain ([#948](https://github.com/vibeunion/svadmin/issues/948)) ([262971f](https://github.com/vibeunion/svadmin/commit/262971ff1f48d935885b6539fe9b88558ee20d1b))

## [0.84.3](https://github.com/vibeunion/svadmin/compare/core-v0.84.2...core-v0.84.3) (2026-11-20)


### 🐛 Bug Fixes

* **ui:** add desktop Chrome 105 theme fallbacks ([#945](https://github.com/vibeunion/svadmin/issues/945)) ([e0f48d1](https://github.com/vibeunion/svadmin/commit/e0f48d123e356f0834279a318dd9db5e10c66d21))

## [0.84.2](https://github.com/vibeunion/svadmin/compare/core-v0.84.1...core-v0.84.2) (2026-11-17)


### 📝 Documentation

* **ui:** neutralize the remaining upstream brand references ([d8ee460](https://github.com/vibeunion/svadmin/commit/d8ee46091e274d598b1f764a93d56da22abab13c))

## [0.84.1](https://github.com/vibeunion/svadmin/compare/core-v0.84.0...core-v0.84.1) (2026-11-16)


### 🔧 Miscellaneous Chores

* **ui:** drop upstream brand names from comments and test descriptions ([b675083](https://github.com/vibeunion/svadmin/commit/b675083e840ecd2516d469b31ec5314c5f9c7a52))

## [0.84.0](https://github.com/vibeunion/svadmin/compare/core-v0.83.1...core-v0.84.0) (2026-11-16)


### 🚀 Features

* **core:** add query-scoped cursor list controller ([#824](https://github.com/vibeunion/svadmin/issues/824)) ([c5efa9d](https://github.com/vibeunion/svadmin/commit/c5efa9dd93ba29cdf3664d8fa56f22269a6b721b))

## [0.83.1](https://github.com/vibeunion/svadmin/compare/core-v0.83.0...core-v0.83.1) (2026-11-15)


### 🐛 Bug Fixes

* **ui:** repair CSV, financial printing, and media audit contracts ([713b50d](https://github.com/vibeunion/svadmin/commit/713b50da9ce0ae7bc3870021c04f6f875d2008d8))
* **ui:** repair import printing and media audit contracts ([ca02195](https://github.com/vibeunion/svadmin/commit/ca02195d64dfe53440dc934330ce6b2de18c8aaf))

## [0.83.0](https://github.com/vibeunion/svadmin/compare/core-v0.82.0...core-v0.83.0) (2026-11-14)


### 🚀 Features

* **ui:** finish remaining shared control contracts ([#787](https://github.com/vibeunion/svadmin/issues/787)) ([66399cf](https://github.com/vibeunion/svadmin/commit/66399cf3fae19ea767a3c9046e5946118291e0b5))

## [0.82.0](https://github.com/vibeunion/svadmin/compare/core-v0.81.1...core-v0.82.0) (2026-11-14)


### 🚀 Features

* **ui:** align shared visual tokens and interaction contracts ([#784](https://github.com/vibeunion/svadmin/issues/784)) ([279bbf1](https://github.com/vibeunion/svadmin/commit/279bbf15d9fc5915080911d3ec013a4f31350287))

## [0.81.1](https://github.com/vibeunion/svadmin/compare/core-v0.81.0...core-v0.81.1) (2026-11-13)


### 🐛 Bug Fixes

* **ui:** localize filter and freshness aria labels ([#779](https://github.com/vibeunion/svadmin/issues/779)) ([5485836](https://github.com/vibeunion/svadmin/commit/54858363e3af8bc5bf1f4f0464dbf1e4571bb345))

## [0.81.0](https://github.com/vibeunion/svadmin/compare/core-v0.80.0...core-v0.81.0) (2026-11-12)


### 🚀 Features

* **ui:** add WorkflowGraphDesigner, ExecutionTracker, and DataScope suite ([#752](https://github.com/vibeunion/svadmin/issues/752)) ([c22a730](https://github.com/vibeunion/svadmin/commit/c22a7309d982610f0828b75e81106c2d2c0885b7))

## [0.80.0](https://github.com/vibeunion/svadmin/compare/core-v0.79.0...core-v0.80.0) (2026-11-10)


### 🚀 Features

* **ui:** add enterprise safe-delete confirm and slider captcha verification suite ([#696](https://github.com/vibeunion/svadmin/issues/696)) ([1fd5976](https://github.com/vibeunion/svadmin/commit/1fd5976dd36c040be307266aa7245ca612d44c25))


### 🔧 Miscellaneous Chores

* **deps:** upgrade workspace dependencies to latest ([#703](https://github.com/vibeunion/svadmin/issues/703)) ([d18b595](https://github.com/vibeunion/svadmin/commit/d18b59506375207193d3d9f76d71c33afc023066))

## [0.79.0](https://github.com/vibeunion/svadmin/compare/core-v0.78.0...core-v0.79.0) (2026-11-10)


### 🚀 Features

* **ui:** add enterprise workflow, org picker, excel and visual suite ([#691](https://github.com/vibeunion/svadmin/issues/691)) ([6d522f2](https://github.com/vibeunion/svadmin/commit/6d522f2313ae99c3b9dcae11a768e02f3abd52fd))

## [0.78.0](https://github.com/vibeunion/svadmin/compare/core-v0.77.0...core-v0.78.0) (2026-11-09)


### 🚀 Features

* **ui:** add FullscreenButton, EllipsisText, CopyableText and ellipsis support ([d9faffa](https://github.com/vibeunion/svadmin/commit/d9faffa79d4f05e5452f5ca948b05a454fe4300e))
* **ui:** add LockScreen, rich Badge indicators and GlobalShortcuts suite ([13e3b88](https://github.com/vibeunion/svadmin/commit/13e3b88cfc031a24fb534b386090e70af76a00ab))


### 🐛 Bug Fixes

* **clickhouse:** preserve and validate filter semantics ([9234a60](https://github.com/vibeunion/svadmin/commit/9234a602dd5be40730dd7a1399831eb279993363))
* **ui:** harden session guard and merge release baseline ([403dea8](https://github.com/vibeunion/svadmin/commit/403dea84438e79e9db1cc1824f38fcc87597e146))
* **ui:** preserve text controls and merge release baseline ([a7e9700](https://github.com/vibeunion/svadmin/commit/a7e97009cdac2de4eaee17ba87bac82711cab375))


### 🔧 Miscellaneous Chores

* **merge:** include security controls in fullscreen PR ([b0303d9](https://github.com/vibeunion/svadmin/commit/b0303d9dcd8c6182667c9952d431181037f73efb))
* **merge:** reconcile latest main with fullscreen PR ([2916430](https://github.com/vibeunion/svadmin/commit/29164305c99608b6eaee9d7ef43d48750fcfdc7a))

## [0.77.0](https://github.com/vibeunion/svadmin/compare/core-v0.76.0...core-v0.77.0) (2026-11-09)


### 🚀 Features

* **ecosystem:** complete parity with auth0, socketio, saas and pro cards ([#680](https://github.com/vibeunion/svadmin/issues/680)) ([8c99dd0](https://github.com/vibeunion/svadmin/commit/8c99dd0e26628d57aa0a8e00e360342bccea8efe))


### 🐛 Bug Fixes

* **core:** support injected websocket transports ([#687](https://github.com/vibeunion/svadmin/issues/687)) ([9f38f33](https://github.com/vibeunion/svadmin/commit/9f38f33f1707cd7bad73be4d0535e4514e0b3153))

## [0.76.0](https://github.com/vibeunion/svadmin/compare/core-v0.75.0...core-v0.76.0) (2026-11-04)


### 🚀 Features

* **platform:** expand materials and adaptive AI surfaces ([332600e](https://github.com/vibeunion/svadmin/commit/332600ef14e32902d9b614d41d9d5480e6be55d4))

## [0.75.0](https://github.com/vibeunion/svadmin/compare/core-v0.74.0...core-v0.75.0) (2026-11-03)


### 🚀 Features

* **ecosystem:** add provider adapters and admin UI capabilities ([#657](https://github.com/vibeunion/svadmin/issues/657)) ([3c4663e](https://github.com/vibeunion/svadmin/commit/3c4663e24a29c0367e4e6adb7c2e31f5fdaef11f))

## [0.74.0](https://github.com/vibeunion/svadmin/compare/core-v0.73.0...core-v0.74.0) (2026-11-03)


### 🚀 Features

* **ecosystem:** govern materials, theme contrast, and schema layout ([fb97091](https://github.com/vibeunion/svadmin/commit/fb97091a517fcef385f12cede79b826e1fd2ddc7))
* **ecosystem:** govern materials, theme contrast, and schema layout ([2690dc8](https://github.com/vibeunion/svadmin/commit/2690dc8abc4a33a2bd780d1191ad1235624eed3f))


### 🐛 Bug Fixes

* **core:** keep DTCG preset colors assignable ([0bfdc26](https://github.com/vibeunion/svadmin/commit/0bfdc265c2f7930546e1a0767269344a45786372))
* **core:** keep DTCG preset colors assignable ([af73bdd](https://github.com/vibeunion/svadmin/commit/af73bdd6132c084e114a31f8d7d7cf41759add98))

## [0.73.0](https://github.com/vibeunion/svadmin/compare/core-v0.72.0...core-v0.73.0) (2026-11-02)


### 🚀 Features

* **ecosystem:** align reference ecosystem capabilities ([f828443](https://github.com/vibeunion/svadmin/commit/f8284434bf57a0e1c20b9a9a3d01d43532928526))

## [0.72.0](https://github.com/vibeunion/svadmin/compare/core-v0.71.0...core-v0.72.0) (2026-11-02)


### 🚀 Features

* **core:** integrate safeMutate with typed Result into mutation hooks ([0f17bad](https://github.com/vibeunion/svadmin/commit/0f17badd9f9740c0ac17a69174d70c94dc6eb692))
* **core:** introduce typed Result, domain errors, and resilience primitives ([bdcd2a6](https://github.com/vibeunion/svadmin/commit/bdcd2a62baec9790eb4cb968b53748e1cb3fd3c3))
* **core:** introduce typed Result, domain errors, and resilience primitives ([02a7a96](https://github.com/vibeunion/svadmin/commit/02a7a9634fa8caaac3839b195a52743781450197))


### 🐛 Bug Fixes

* **core:** preserve cancellation, undo, and transport metadata ([1deac96](https://github.com/vibeunion/svadmin/commit/1deac960252937da1fb711c12caa72dd252c60cc))
* **core:** preserve cancellation, undo, and transport metadata ([12a56ba](https://github.com/vibeunion/svadmin/commit/12a56bafbe62c9c852c6d9181cecf6ffbb51bdec))
* **core:** resolve linter assertions and EOF whitespace in core ([b994c97](https://github.com/vibeunion/svadmin/commit/b994c9713170922bf65d31bb5a81d07d67efb55a))

## [0.71.0](https://github.com/vibeunion/svadmin/compare/core-v0.70.0...core-v0.71.0) (2026-11-02)


### 🚀 Features

* **vibecoding:** add schema generator, visual writeback protocol, mock sandbox, and governance guard ([d72fe89](https://github.com/vibeunion/svadmin/commit/d72fe89b09fb213b17f6a83bb7dcce360bd49380))
* **vibecoding:** add schema generator, writeback patch protocol, mock sandbox, and governance guard ([8d654ee](https://github.com/vibeunion/svadmin/commit/8d654ee88966047198133f8d41a05765243857c3))


### 🐛 Bug Fixes

* **vibecoding:** clear lint, exact optional types, and UI evidence ([6c9fee5](https://github.com/vibeunion/svadmin/commit/6c9fee5dc53f2b6a84115796376e7c44628ec657))
* **vibecoding:** enforce real governance checks and strict type safety ([3a7ed9d](https://github.com/vibeunion/svadmin/commit/3a7ed9d98a1be870ea7468aafd7793548eaabcce))

## [0.70.0](https://github.com/vibeunion/svadmin/compare/core-v0.69.3...core-v0.70.0) (2026-11-01)


### ⚠ BREAKING CHANGES

* **core:** Remove useRelation, UseRelationOptions, appendTenantCacheKey, and queryKeyMatchesTenant. Use contract-bound list/many/select hooks and Query Key v2.

### 💅 Elegance & Refactoring

* **core:** retire unused compatibility APIs ([727cd5a](https://github.com/vibeunion/svadmin/commit/727cd5a4d3a0c5265f977bbb676e0aff6804095c))


### 📝 Documentation

* real-app verification baseline after [#636](https://github.com/vibeunion/svadmin/issues/636) ([#638](https://github.com/vibeunion/svadmin/issues/638)) ([61f4295](https://github.com/vibeunion/svadmin/commit/61f42958622101e558397cdb9d617ae8be2bb847))

## [0.69.3](https://github.com/vibeunion/svadmin/compare/core-v0.69.2...core-v0.69.3) (2026-11-01)


### 🐛 Bug Fixes

* **ci:** bind generated resourceName and keep lazy pages out of startup JS ([#628](https://github.com/vibeunion/svadmin/issues/628)) ([f008ad0](https://github.com/vibeunion/svadmin/commit/f008ad00e5784d3aed3e8d56997f9ff8f1cb5380))
* **core:** preserve Refine filter operators and conditional keys, infer closed JSON contracts, and validate editable-table responses while honoring query options ([#629](https://github.com/vibeunion/svadmin/pull/629)) ([f332b7f](https://github.com/vibeunion/svadmin/commit/f332b7f0e36ffacbacad9bbeb9a4f45926d8cd34))

## [0.69.2](https://github.com/vibeunion/svadmin/compare/core-v0.69.1...core-v0.69.2) (2026-10-31)


### 🐛 Bug Fixes

* **tasks:** avoid retrying unconfirmed task submissions ([#617](https://github.com/vibeunion/svadmin/issues/617)) ([f8fcd48](https://github.com/vibeunion/svadmin/commit/f8fcd48e5c41362d912c7ad5b1e0f1c4741e3927))

## [0.69.1](https://github.com/vibeunion/svadmin/compare/core-v0.69.0...core-v0.69.1) (2026-10-30)


### 💅 Elegance & Refactoring

* **theme:** rename the default color preset id to `default` ([a30e707](https://github.com/vibeunion/svadmin/commit/a30e70728b99962d3ff2ef4cfb0c4d4982ebbc61))

## [0.69.0](https://github.com/vibeunion/svadmin/compare/core-v0.68.0...core-v0.69.0) (2026-10-29)


### 🚀 Features

* **core:** close Refine parity gaps ([968ea7b](https://github.com/vibeunion/svadmin/commit/968ea7b67903ce0427dd6bdfc6a1a2e70b9f5b13))

## [0.68.0](https://github.com/vibeunion/svadmin/compare/core-v0.67.0...core-v0.68.0) (2026-10-29)


### 🚀 Features

* **ui:** complete templates and rewrite legacy utility sources ([953f242](https://github.com/vibeunion/svadmin/commit/953f2425273aeda0a2432e48075d8230136e30b5))

## [0.67.0](https://github.com/vibeunion/svadmin/compare/core-v0.66.3...core-v0.67.0) (2026-10-29)


### 🚀 Features

* **ui:** unify the default visual system ([#580](https://github.com/vibeunion/svadmin/issues/580)) ([2d4b645](https://github.com/vibeunion/svadmin/commit/2d4b6450e46b6ff8e370c11974c41a2c09be7046))

## [0.66.3](https://github.com/vibeunion/svadmin/compare/core-v0.66.2...core-v0.66.3) (2026-10-29)


### 🐛 Bug Fixes

* **quality:** resolve findings and pin vendor patch integrity ([3e508cd](https://github.com/vibeunion/svadmin/commit/3e508cd9d029d1662bd46b6aec566a12e205f820))

## [0.66.2](https://github.com/vibeunion/svadmin/compare/core-v0.66.1...core-v0.66.2) (2026-10-28)


### 🐛 Bug Fixes

* **core:** keep sanitized query codes off the default toast ([7cbc1f9](https://github.com/vibeunion/svadmin/commit/7cbc1f9c7831b9864bca13e978b922f8945d0bcf))
* **core:** report sanitized query failures ([3f5cf00](https://github.com/vibeunion/svadmin/commit/3f5cf00245bbf87fdd3506c37df9ec68a755756c))
* **core:** report sanitized query failures ([1e45695](https://github.com/vibeunion/svadmin/commit/1e4569560609d9ec53905cd4e747a667417a0c2f))

## [0.66.1](https://github.com/vibeunion/svadmin/compare/core-v0.66.0...core-v0.66.1) (2026-10-28)


### 🔧 Miscellaneous Chores

* **ci:** refresh pull request head ([d15aaca](https://github.com/vibeunion/svadmin/commit/d15aacae9c01956611abc73a0e0ba743a9bb0bb4))

## [0.66.0](https://github.com/vibeunion/svadmin/compare/core-v0.65.0...core-v0.66.0) (2026-10-27)


### 🚀 Features

* **enterprise:** harden UI feedback and add isolated service CI acceptance ([#549](https://github.com/vibeunion/svadmin/issues/549)) ([bda1fa2](https://github.com/vibeunion/svadmin/commit/bda1fa21a9162050b5d1742f2a82adc8d173a342))


### 🐛 Bug Fixes

* **ui:** show one inline error for a failed form save ([873f099](https://github.com/vibeunion/svadmin/commit/873f099e5a5b015ca9fe02c16b710d716017bda4))
* **ui:** show one inline error for a failed form save ([c3a6bb1](https://github.com/vibeunion/svadmin/commit/c3a6bb111d39e2d4127b70bfa8c6ccee56c99de9))

## [0.65.0](https://github.com/vibeunion/svadmin/compare/core-v0.64.0...core-v0.65.0) (2026-10-27)


### 🚀 Features

* **ui:** close remaining local enterprise UI contracts ([c08ec27](https://github.com/vibeunion/svadmin/commit/c08ec27f18248b1d8aad6f78abfc5f22e0b10be2))
* **ui:** close remaining local enterprise UI contracts ([8fd3c73](https://github.com/vibeunion/svadmin/commit/8fd3c734b3f9cf8477167960f8ff8160910a87be))


### 🐛 Bug Fixes

* **ci:** build devtools contract and drop duplicate core test types ([b2f1353](https://github.com/vibeunion/svadmin/commit/b2f1353e66d98828712772ad7815d19def0f9870))
* **ci:** resolve advisories and stabilize browser contracts ([e1f01e3](https://github.com/vibeunion/svadmin/commit/e1f01e3703c01188b65c2de6ec76e54d9a6b4df8))
* **ci:** restore main and release gates ([5bc68e2](https://github.com/vibeunion/svadmin/commit/5bc68e2560d387cb8aab75d71c18834035b21dc9))

## [0.64.0](https://github.com/vibeunion/svadmin/compare/core-v0.63.0...core-v0.64.0) (2026-10-26)


### 🚀 Features

* **core:** add static safe command error diagnostics ([#537](https://github.com/vibeunion/svadmin/issues/537)) ([0c8e7c4](https://github.com/vibeunion/svadmin/commit/0c8e7c4a6a3477c0571053e684e05dc2cc3b4458))
* **ui:** localize environment metadata and about-page resources ([#539](https://github.com/vibeunion/svadmin/issues/539)) ([42b4b8a](https://github.com/vibeunion/svadmin/commit/42b4b8a7a9575070d5f656c386995e8f6becffab))


### 🐛 Bug Fixes

* **ui:** localize remaining labels and harden global shortcuts ([#538](https://github.com/vibeunion/svadmin/issues/538)) ([6557f2b](https://github.com/vibeunion/svadmin/commit/6557f2b86bbe003261b80df6bd8456c443dfb32e))

## [0.63.0](https://github.com/vibeunion/svadmin/compare/core-v0.62.0...core-v0.63.0) (2026-10-23)


### 🚀 Features

* **ui:** record enterprise interaction contracts ([#541](https://github.com/vibeunion/svadmin/issues/541)) ([723001f](https://github.com/vibeunion/svadmin/commit/723001f73f75cbd3863c9c0a20388f8386454471))


### 🐛 Bug Fixes

* **ui:** restore main lint and typecheck after enterprise contracts ([#543](https://github.com/vibeunion/svadmin/issues/543)) ([5bd3c70](https://github.com/vibeunion/svadmin/commit/5bd3c7040e98e270b74142d39a5f85f208f9aadf))

## [0.62.0](https://github.com/vibeunion/svadmin/compare/core-v0.61.1...core-v0.62.0) (2026-10-20)


### 🚀 Features

* **ui:** complete page chrome and design token foundation ([376ead9](https://github.com/vibeunion/svadmin/commit/376ead9b98081ec959e14a34826c0de93b9c7c36))

## [0.61.1](https://github.com/vibeunion/svadmin/compare/core-v0.61.0...core-v0.61.1) (2026-10-20)


### 🐛 Bug Fixes

* validate product references and render surface states ([eb14247](https://github.com/vibeunion/svadmin/commit/eb1424748c30589be4e03b5fee0dab8dc69f99d0))
* validate product references and render surface states ([eb14247](https://github.com/vibeunion/svadmin/commit/eb1424748c30589be4e03b5fee0dab8dc69f99d0))

## [0.61.0](https://github.com/vibeunion/svadmin/compare/core-v0.60.0...core-v0.61.0) (2026-10-19)


### 🚀 Features

* add product-first vibe generation and review ([#500](https://github.com/vibeunion/svadmin/issues/500)) ([5c1816c](https://github.com/vibeunion/svadmin/commit/5c1816c4a60c8775f725f3ec7521ff12a6f51e9d))
* generate product workspace from product plans ([501ae2a](https://github.com/vibeunion/svadmin/commit/501ae2a2acd1ac7bb610e1c358797f38bc43faa4))
* generate product workspace from product plans ([501ae2a](https://github.com/vibeunion/svadmin/commit/501ae2a2acd1ac7bb610e1c358797f38bc43faa4))

## [0.60.0](https://github.com/vibeunion/svadmin/compare/core-v0.59.0...core-v0.60.0) (2026-10-10)


### 🚀 Features

* **devtools:** expand diagnostics and inferencer review ([ade38ba](https://github.com/vibeunion/svadmin/commit/ade38baad5b744e29a978b06e0031c4f12a85258))

## [0.59.0](https://github.com/vibeunion/svadmin/compare/core-v0.58.0...core-v0.59.0) (2026-10-05)


### ⚠ BREAKING CHANGES

* **deps:** upgrade to TypeBox 1.3

### 🔧 Miscellaneous Chores

* **deps:** upgrade to TypeBox 1.3 ([b1e9bcc](https://github.com/vibeunion/svadmin/commit/b1e9bcc832526c029d4f1f8c3a608c6133a1b9b4))

## [0.58.0](https://github.com/vibeunion/svadmin/compare/core-v0.57.0...core-v0.58.0) (2026-09-24)


### 🚀 Features

* **create-svadmin:** ship vibe workspace catalog and read-only MCP ([10325c9](https://github.com/vibeunion/svadmin/commit/10325c9c5903e28dccca33c71c0f4a4d30ac227d))


### 🐛 Bug Fixes

* **ci:** retain shipped acceptance tests and install strict consumer compiler peers ([10325c9](https://github.com/vibeunion/svadmin/commit/10325c9c5903e28dccca33c71c0f4a4d30ac227d))
* **core:** deliver CSV declaration dependency to published source consumers ([10325c9](https://github.com/vibeunion/svadmin/commit/10325c9c5903e28dccca33c71c0f4a4d30ac227d))

## [0.57.0](https://github.com/vibeunion/svadmin/compare/core-v0.56.0...core-v0.57.0) (2026-09-23)


### 🚀 Features

* **ui:** unify Stripe-inspired design system ([09a5ef0](https://github.com/vibeunion/svadmin/commit/09a5ef023619a0c43a90679d0649771775ef8fa2))

## [0.56.0](https://github.com/vibeunion/svadmin/compare/core-v0.55.0...core-v0.56.0) (2026-09-22)


### 🚀 Features

* **app:** application platform layer (defineAdminConfig, plugins, AI manifest, CLI add) ([#455](https://github.com/vibeunion/svadmin/issues/455)) ([960cc2e](https://github.com/vibeunion/svadmin/commit/960cc2ea633feb9d2c49d9e43b45b27bd2457d68))

## [0.55.0](https://github.com/vibeunion/svadmin/compare/core-v0.54.0...core-v0.55.0) (2026-09-22)


### 🚀 Features

* **architecture:** enforce feature and type boundaries ([34430d8](https://github.com/vibeunion/svadmin/commit/34430d87a49706fae4530da488301c9fd548b36a))


### 🔧 Miscellaneous Chores

* **merge:** integrate architecture and type safety ([cc77e09](https://github.com/vibeunion/svadmin/commit/cc77e09192c916a1b123f8ceb483d70fb7edff41))

## [0.54.0](https://github.com/vibeunion/svadmin/compare/core-v0.53.0...core-v0.54.0) (2026-09-21)


### 🚀 Features

* **ui:** complete enterprise contracts and migration docs ([84e1549](https://github.com/vibeunion/svadmin/commit/84e1549c68e26f88d5a0b4f61c38bd9d3a412306))
* **ui:** replace Panda with Tailwind OpenUI and complete example remediation ([d5196a8](https://github.com/vibeunion/svadmin/commit/d5196a87e3f81a27bff421f86738fe91fb58e182))


### 🐛 Bug Fixes

* **example:** complete runtime and delivery acceptance ([85f1b21](https://github.com/vibeunion/svadmin/commit/85f1b210a45cec0721ed391a541ae4d264e4d1c9))
* **surface:** integrate business widgets with current Tailwind contracts ([db9aa62](https://github.com/vibeunion/svadmin/commit/db9aa62ba38a15b052cea869d64f1efff2e05df9))
* **ui:** neutralize design naming and complete migration regressions ([36651a0](https://github.com/vibeunion/svadmin/commit/36651a03fa06bcf11046692d1e03c97cba67380c))

## [0.53.0](https://github.com/vibeunion/svadmin/compare/core-v0.52.0...core-v0.53.0) (2026-09-20)


### 🚀 Features

* **ui:** migrate admin styling to Panda CSS ([f23e290](https://github.com/vibeunion/svadmin/commit/f23e2909b1dd6ec3ca89339cb2eb72f75149e8ad))


### 🐛 Bug Fixes

* **ci:** restore strict PR contracts ([5155153](https://github.com/vibeunion/svadmin/commit/5155153faef9c2edb12be86eb291114ae35f36e9))
* **core:** preserve temporal shapes in generated schemas ([5129935](https://github.com/vibeunion/svadmin/commit/51299356dd2eca0636094baefabadc63c0fbb1d8))
* **core:** restore processing labels in both built-in locales ([ee581b8](https://github.com/vibeunion/svadmin/commit/ee581b873106ec341872e30a0d169f26348e3777))
* **i18n:** reconcile processing labels when syncing main into Panda migration ([7b2f036](https://github.com/vibeunion/svadmin/commit/7b2f036ca797e2c9349fc041c3b640d1138fdaba))
* preserve query error contracts and integrate current main ([b7f11be](https://github.com/vibeunion/svadmin/commit/b7f11be5e57ed60337df1f87358d587f00b35fdb))
* reconcile reviewed UI, Surface and Panda PRs for combined validation ([d298ace](https://github.com/vibeunion/svadmin/commit/d298ace8dbca35eb898a0157427a31bbb232a80b))
* reconcile TypeBox migration with merged field contracts ([1a30604](https://github.com/vibeunion/svadmin/commit/1a3060434f5a59bdb8d84510ba5044e48fe1f83e))
* **styles:** reconcile content recipes with current strict field contracts ([3431127](https://github.com/vibeunion/svadmin/commit/34311272a1b5dd556049645e57d108123a9902d7))
* **surface:** enforce pre-dispatch scope isolation and repair workflow prerequisites ([0994a52](https://github.com/vibeunion/svadmin/commit/0994a52e9faf44e6baf56a33fc55855dcad43bcb))
* **surface:** integrate edit preview with native main and scoped source loading ([0a6d22d](https://github.com/vibeunion/svadmin/commit/0a6d22dbbfbfa68615f99dffa4966062acbc683f))
* **ui:** close strict optional, field and scoped-locale integration gaps ([469ed93](https://github.com/vibeunion/svadmin/commit/469ed9351000bddc6fc7b3994d811714eb8bd198))
* **ui:** integrate enterprise components with current Panda contracts ([1565f54](https://github.com/vibeunion/svadmin/commit/1565f549af42a04bc63d9189a267e01c58ffedf2))
* **ui:** preserve async session and enterprise interaction correctness ([19c8b94](https://github.com/vibeunion/svadmin/commit/19c8b94c31b6123db1060dc494fd8e6de42775eb))
* **ui:** reconcile async interaction repairs with current main ([b39b495](https://github.com/vibeunion/svadmin/commit/b39b4953af4166548b21b8ab7fd2c7af80d6a027))
* **ui:** reconcile enterprise validation with recursive form and host-filter contracts ([034eb73](https://github.com/vibeunion/svadmin/commit/034eb737b1ad4caca02fcd42c5f83559aaedb592))
* **ui:** reconcile product recipes and nested forms with current main ([f1f46c5](https://github.com/vibeunion/svadmin/commit/f1f46c5c48832f29f5ff7695d0d7faf6db82ba73))
* **ui:** repair typed field contracts and isolate regression test state ([ec4f273](https://github.com/vibeunion/svadmin/commit/ec4f27340a95bc8152bc7657d647e340b67ea623))


### 🔧 Miscellaneous Chores

* **design:** reconcile svadmin specimens with merged reference assets on main ([3a9bbad](https://github.com/vibeunion/svadmin/commit/3a9bbad1ea829b32ef25c094e071a1113bde5f8c))
* **review:** integrate current main into PR [#445](https://github.com/vibeunion/svadmin/issues/445) without altering either side ([3e156fb](https://github.com/vibeunion/svadmin/commit/3e156fb050f926514c41e62f86b30a4eebc2c517))
* **review:** integrate current main into PR [#446](https://github.com/vibeunion/svadmin/issues/446) without altering either side ([5578055](https://github.com/vibeunion/svadmin/commit/5578055d65d9e0264f43f9fc7bd473860776ee3f))
* **styles:** reconcile content recipes with native primitives on main ([ae608de](https://github.com/vibeunion/svadmin/commit/ae608de888de8e06c3f6aeebd92e5de1b8ae9af3))

## [0.52.0](https://github.com/vibeunion/svadmin/compare/core-v0.51.6...core-v0.52.0) (2026-09-19)


### 🚀 Features

* **permissions:** add catalog snapshot adapter ([#425](https://github.com/vibeunion/svadmin/issues/425)) ([49a1433](https://github.com/vibeunion/svadmin/commit/49a143383a10df6be8b5f8e4b02e9af8dccc161f))

## [0.51.6](https://github.com/vibeunion/svadmin/compare/core-v0.51.5...core-v0.51.6) (2026-09-16)


### 🐛 Bug Fixes

* **i18n:** localize file and date controls ([a5e109a](https://github.com/vibeunion/svadmin/commit/a5e109a769cfe72d5836986c256f827c807d00a7))

## [0.51.5](https://github.com/vibeunion/svadmin/compare/core-v0.51.4...core-v0.51.5) (2026-09-16)

### Bug Fixes

* Republish the route identity and form contract fixes from the corrected release verification baseline. Version 0.51.4 was tagged but never published.

## [0.51.4](https://github.com/vibeunion/svadmin/compare/core-v0.51.3...core-v0.51.4) (2026-09-15)


### 🐛 Bug Fixes

* **ui:** restore visible row edit and demo form contracts ([#415](https://github.com/vibeunion/svadmin/issues/415)) ([77a1318](https://github.com/vibeunion/svadmin/commit/77a1318cdea18384bff269aa43936baff81fa1bf))

## [0.51.3](https://github.com/vibeunion/svadmin/compare/core-v0.51.2...core-v0.51.3) (2026-09-13)


### 🐛 Bug Fixes

* **ci:** close workspace validation gates ([#403](https://github.com/vibeunion/svadmin/issues/403)) ([9e92f77](https://github.com/vibeunion/svadmin/commit/9e92f7772ff1eb69e3a660e48ceee8f834387822))
* **ci:** standardize Bun 1.4.2 toolchain ([#405](https://github.com/vibeunion/svadmin/issues/405)) ([23e36e8](https://github.com/vibeunion/svadmin/commit/23e36e8906c8b3eae702bca913d87e78c1f7854f))

## [0.51.2](https://github.com/vibeunion/svadmin/compare/core-v0.51.1...core-v0.51.2) (2026-09-13)


### 🐛 Bug Fixes

* **ci:** close strict validation gates ([2f24ff6](https://github.com/vibeunion/svadmin/commit/2f24ff65f04f406939d3767fe4def710fa2a96d2))
* **ci:** normalize repository URLs to canonical git+https form ([a150174](https://github.com/vibeunion/svadmin/commit/a150174999475d7ab78d3e3ee10e966ac4bfab88))
* **ci:** repair lite and contract test failures ([ed986a5](https://github.com/vibeunion/svadmin/commit/ed986a556a7dd10f4e45e5c7538583b015ae92ee))
* **ci:** restore green main — SSR-safe resource serialization and scaffold hygiene ([912836c](https://github.com/vibeunion/svadmin/commit/912836ca814d7ba6408fef6fd3cf78e6d90a0097))
* **core:** make window-mocking tests order-independent ([6cac46c](https://github.com/vibeunion/svadmin/commit/6cac46c07d646afcb6934a63caa5ab05f93da172))

## [0.51.1](https://github.com/vibeunion/svadmin/compare/core-v0.51.0...core-v0.51.1) (2026-09-12)


### 🐛 Bug Fixes

* **lint:** resolve repository-wide eslint violations on main ([#395](https://github.com/vibeunion/svadmin/issues/395)) ([971da87](https://github.com/vibeunion/svadmin/commit/971da874dd252e49b32cfcf4bd030094ce000b7e))
* **lite,core:** isolate contract schema exports from client runes in ssr ([#397](https://github.com/vibeunion/svadmin/issues/397)) ([a3b7b66](https://github.com/vibeunion/svadmin/commit/a3b7b66657d2b9554d0880efcfe4ca8dc2f40ca5))

## [0.51.0](https://github.com/vibeunion/svadmin/compare/core-v0.50.0...core-v0.51.0) (2026-09-12)


### 🚀 Features

* **core:** close out schema-based type safety and strict gates ([#391](https://github.com/vibeunion/svadmin/issues/391)) ([2a84e3d](https://github.com/vibeunion/svadmin/commit/2a84e3d32835b7f91d0990a303f9f3b1e4c8bb09))

## [0.50.0](https://github.com/vibeunion/svadmin/compare/core-v0.49.1...core-v0.50.0) (2026-09-08)


### 🚀 Features

* **core:** TypeBox validation adapter for useForm ([#390](https://github.com/vibeunion/svadmin/issues/390)) ([31bbc34](https://github.com/vibeunion/svadmin/commit/31bbc34c67132c2841c3f490590ecea4101af5c1))


### 🐛 Bug Fixes

* **core:** propagate query cancellation to data providers ([#388](https://github.com/vibeunion/svadmin/issues/388)) ([e5866a2](https://github.com/vibeunion/svadmin/commit/e5866a24e41c90c9cdb5b99deb436a65d519ea06))

## [0.49.1](https://github.com/vibeunion/svadmin/compare/core-v0.49.0...core-v0.49.1) (2026-09-06)


### 🐛 Bug Fixes

* **ci:** drop bun test --isolate, harden window restore instead ([#378](https://github.com/vibeunion/svadmin/issues/378)) ([2442b0f](https://github.com/vibeunion/svadmin/commit/2442b0f6062583da805a53c24bd5fdbf2d52b5a0))

## [0.49.0](https://github.com/vibeunion/svadmin/compare/core-v0.48.0...core-v0.49.0) (2026-09-01)


### 🚀 Features

* **ai-elements:** align Svelte AI component ecosystem ([#367](https://github.com/vibeunion/svadmin/issues/367)) ([b495a93](https://github.com/vibeunion/svadmin/commit/b495a934456c4f6fb34f8325bcb270bff194f66c))

## [0.48.0](https://github.com/vibeunion/svadmin/compare/core-v0.47.1...core-v0.48.0) (2026-09-01)


### ⚠ BREAKING CHANGES

* **ai-elements:** remove legacy AI component exports from @svadmin/ui.

### 🚀 Features

* **ai-elements:** add Svelte 5 AI component library ([#362](https://github.com/vibeunion/svadmin/issues/362)) ([6ae760d](https://github.com/vibeunion/svadmin/commit/6ae760dba8da58052654326b51ae4673bf2da385))

## [0.47.1](https://github.com/vibeunion/svadmin/compare/core-v0.47.0...core-v0.47.1) (2026-08-30)


### 💅 Elegance & Refactoring

* **core:** standardize validation on TypeBox ([4bccaf1](https://github.com/vibeunion/svadmin/commit/4bccaf182be23c458ba5d992805a063660dbaa1e))

## [0.47.0](https://github.com/vibeunion/svadmin/compare/core-v0.46.0...core-v0.47.0) (2026-08-28)


### 🚀 Features

* **ui,lite,cli:** add enterprise data interaction components and generate command ([41c233e](https://github.com/vibeunion/svadmin/commit/41c233e1a9a313eaf0cc58d66801d90a649b0b34))

## [0.46.0](https://github.com/vibeunion/svadmin/compare/core-v0.45.0...core-v0.46.0) (2026-08-28)


### 🚀 Features

* **lite,ui:** add enterprise components, complete lite parity tracking, and update docs ([cbc7649](https://github.com/vibeunion/svadmin/commit/cbc7649ab61f2c7df4a4bff4e8c093aed0257767))


### 🐛 Bug Fixes

* **core,lite:** expand field type union and refine show field type assertions ([6ecc24b](https://github.com/vibeunion/svadmin/commit/6ecc24bb294db9452183cbc2e534f99ffbd7627a))

## [0.45.0](https://github.com/vibeunion/svadmin/compare/core-v0.44.0...core-v0.45.0) (2026-08-28)


### 🚀 Features

* **lite:** implement dynamic catch-all routes and example resources support ([d94a481](https://github.com/vibeunion/svadmin/commit/d94a481da67c1ae6440e7c360afe901d6d23313d))

## [0.44.0](https://github.com/vibeunion/svadmin/compare/core-v0.43.0...core-v0.44.0) (2026-08-28)


### 🚀 Features

* **core,create:** add graphql inferencer and automated inference cli ([6512c94](https://github.com/vibeunion/svadmin/commit/6512c9435ad91bdc83c13bd0e874db82b7cb6ac4))
* **core,surface,lite:** complete full monorepo migration to typebox ([#344](https://github.com/vibeunion/svadmin/issues/344)) ([9ba73bb](https://github.com/vibeunion/svadmin/commit/9ba73bb06e5e7b1f0bf0ac37167ff97c968c7ad0))


### 🔧 Miscellaneous Chores

* **lockfile,core:** prune zod from lockfile and update doc examples to typebox ([#345](https://github.com/vibeunion/svadmin/issues/345)) ([3ed64f0](https://github.com/vibeunion/svadmin/commit/3ed64f09bfbf367ee88d7a2c3a51a18914b9f780))

## [0.43.0](https://github.com/vibeunion/svadmin/compare/core-v0.42.1...core-v0.43.0) (2026-08-28)


### 🚀 Features

* **core:** add schema validator adapter and component code inferencer ([2b6b5aa](https://github.com/vibeunion/svadmin/commit/2b6b5aa295fa54910edad6cb5c54bc248a773389))

## [0.42.1](https://github.com/vibeunion/svadmin/compare/core-v0.42.0...core-v0.42.1) (2026-08-28)


### 🔧 Miscellaneous Chores

* refresh PR evidence ([f9b928b](https://github.com/vibeunion/svadmin/commit/f9b928b57be04e33f136859a903ccf1d827b958f))

## [0.42.0](https://github.com/vibeunion/svadmin/compare/core-v0.41.1...core-v0.42.0) (2026-08-27)


### 🚀 Features

* **ui:** complete resource CRUD workflows ([1880dda](https://github.com/vibeunion/svadmin/commit/1880ddab509d2b314809bbd6e1a3346acd7ece8c))

## [0.41.1](https://github.com/vibeunion/svadmin/compare/core-v0.41.0...core-v0.41.1) (2026-08-27)


### 🐛 Bug Fixes

* **release:** synchronize existing release PRs reliably ([#317](https://github.com/vibeunion/svadmin/issues/317)) ([4c55c79](https://github.com/vibeunion/svadmin/commit/4c55c7925be2288e002fe99fe2474f975bdb0032))
* **ui:** remove fake integration connection toggles ([#322](https://github.com/vibeunion/svadmin/issues/322)) ([c41e901](https://github.com/vibeunion/svadmin/commit/c41e901f53fc641b10c39c85df64f7d1da5c2cad))

## [0.41.0](https://github.com/vibeunion/svadmin/compare/core-v0.40.1...core-v0.41.0) (2026-08-27)


### 🚀 Features

* **ui:** add enterprise table toolbars, action button slots, and description list grids ([#297](https://github.com/vibeunion/svadmin/issues/297)) ([bf15c15](https://github.com/vibeunion/svadmin/commit/bf15c15658017561b006f976d2b3820a078c9720))

## [0.40.1](https://github.com/vibeunion/svadmin/compare/core-v0.40.0...core-v0.40.1) (2026-08-26)


### 🐛 Bug Fixes

* **core:** reject explicit blank request identifiers ([06aff89](https://github.com/vibeunion/svadmin/commit/06aff89873d2484d950ccf1d2a0b3cc1ae179564))

## [0.40.0](https://github.com/vibeunion/svadmin/compare/core-v0.39.0...core-v0.40.0) (2026-08-26)


### 🚀 Features

* **core:** add strict enterprise request contexts ([#281](https://github.com/vibeunion/svadmin/issues/281)) ([ce51952](https://github.com/vibeunion/svadmin/commit/ce519522203cbf7536e23f82d44564ece68afa29))


### 🐛 Bug Fixes

* **ui:** close svadmin issue regressions ([cd31431](https://github.com/vibeunion/svadmin/commit/cd314312191393f71ebf1ff6d8dcfd319bc9fc3e))

## [0.39.0](https://github.com/vibeunion/svadmin/compare/core-v0.38.0...core-v0.39.0) (2026-08-25)


### 🚀 Features

* **enterprise:** add production provider contracts ([4555e3e](https://github.com/vibeunion/svadmin/commit/4555e3e5d74d33d60f82e692fa14d26d97bfa1d1))
* **ui:** add layout skip-to-content control ([#275](https://github.com/vibeunion/svadmin/issues/275)) ([2e2d0a7](https://github.com/vibeunion/svadmin/commit/2e2d0a76a4b34109fb11ff3ce1cf489058e21c5b))

## [0.38.0](https://github.com/vibeunion/svadmin/compare/core-v0.37.0...core-v0.38.0) (2026-08-25)


### 🚀 Features

* **ui:** formalize feedback and generation guidance ([26db9da](https://github.com/vibeunion/svadmin/commit/26db9da44f8b9961a6d59c70e41a64bc51f11ad1))


### 🐛 Bug Fixes

* **surface:** support core 0.38 and ui 0.45 ([#264](https://github.com/vibeunion/svadmin/issues/264)) ([59e7644](https://github.com/vibeunion/svadmin/commit/59e7644d92088474e66e871133ff8b8d79e2480d))

## [0.37.0](https://github.com/vibeunion/svadmin/compare/core-v0.36.3...core-v0.37.0) (2026-08-25)


### 🚀 Features

* **ui:** diversify example application layouts ([f74f47b](https://github.com/vibeunion/svadmin/commit/f74f47b855f5640899e203bf9181fafcb399a689))

## [0.36.3](https://github.com/vibeunion/svadmin/compare/core-v0.36.2...core-v0.36.3) (2026-08-21)


### 🐛 Bug Fixes

* **ui:** keep layout mounted during auth rechecks ([#251](https://github.com/vibeunion/svadmin/issues/251)) ([3984bf2](https://github.com/vibeunion/svadmin/commit/3984bf2422ae100ba1249bad09fc0f57ddbc952d))

## [0.36.2](https://github.com/vibeunion/svadmin/compare/core-v0.36.1...core-v0.36.2) (2026-08-17)


### 🐛 Bug Fixes

* **core:** complete Query Key v2 cache restoration ([b2cacb4](https://github.com/vibeunion/svadmin/commit/b2cacb45660578739437ebf466f8ed79b81dbb73))

## [0.36.1](https://github.com/vibeunion/svadmin/compare/core-v0.36.0...core-v0.36.1) (2026-08-16)


### 🐛 Bug Fixes

* **core:** keep appendTenantCacheKey/queryKeyMatchesTenant as deprecated until 0.39 ([8fc753d](https://github.com/vibeunion/svadmin/commit/8fc753d1296ec33da25a86ef62833450bfd8184a))


### 🔧 Miscellaneous Chores

* **deps:** bump the bun-minor-and-patch group across 3 directories with 35 updates ([71d0419](https://github.com/vibeunion/svadmin/commit/71d0419922a11379b8e89bdc5295ec24d2af71a5))
* **deps:** bump the bun-minor-and-patch group across 3 directories with 35 updates ([9c8337a](https://github.com/vibeunion/svadmin/commit/9c8337a9c0a7eb4b566caa4670691b965f699cb5))
* **repo:** transfer to vibeunion org ([0fbdf8b](https://github.com/vibeunion/svadmin/commit/0fbdf8bdd6b0559135d1c3636323e963d688dda3))
* **repo:** transfer to vibeunion org ([78f26be](https://github.com/vibeunion/svadmin/commit/78f26be1b53d0fbe74e1c3a6c6c21547833c2334))
* **repo:** transfer to vibeunion org ([a2fdf96](https://github.com/vibeunion/svadmin/commit/a2fdf966a822dfe7f3de6990567a5689e6732857))

## [0.36.0](https://github.com/zuohuadong/svadmin/compare/core-v0.35.0...core-v0.36.0) (2026-08-13)


### 🚀 Features

* **core:** freeze Svelte hook contracts ([b76cb4a](https://github.com/zuohuadong/svadmin/commit/b76cb4a9a72f3340a381111c44ea7b2980ed796b))

## [0.35.0](https://github.com/zuohuadong/svadmin/compare/core-v0.34.2...core-v0.35.0) (2026-08-11)


### 🚀 Features

* **admin:** align capabilities with Refine v5 ([#229](https://github.com/zuohuadong/svadmin/issues/229)) ([37b7fb9](https://github.com/zuohuadong/svadmin/commit/37b7fb9d06b367fb4ef7060f16251df5f9b97822))

## [0.34.2](https://github.com/zuohuadong/svadmin/compare/core-v0.34.1...core-v0.34.2) (2026-08-10)


### 🔧 Miscellaneous Chores

* **deps:** upgrade dependencies to latest ([01b5b4f](https://github.com/zuohuadong/svadmin/commit/01b5b4fe65df4bab2d409cbb4a880b14946c4fe0))

## [0.34.1](https://github.com/zuohuadong/svadmin/compare/core-v0.34.0...core-v0.34.1) (2026-08-05)


### 🐛 Bug Fixes

* **auth:** combine trusted permission resolvers with UI-only hints ([#211](https://github.com/zuohuadong/svadmin/issues/211)) ([246cf3e](https://github.com/zuohuadong/svadmin/commit/246cf3e15120b933da0c23fa4eaf4a67f14acc56))

## [0.34.0](https://github.com/zuohuadong/svadmin/compare/core-v0.33.0...core-v0.34.0) (2026-08-05)


### 🚀 Features

* **example:** complete reference pages and responsive styling ([#207](https://github.com/zuohuadong/svadmin/issues/207)) ([57c5af0](https://github.com/zuohuadong/svadmin/commit/57c5af05a0521b2a763b5c8d61962d11de9965ed))

## [0.33.0](https://github.com/zuohuadong/svadmin/compare/core-v0.32.3...core-v0.33.0) (2026-08-04)


### 🚀 Features

* **ui:** expand admin example pages ([7d7dc5e](https://github.com/zuohuadong/svadmin/commit/7d7dc5eb1039191d606bf0deea0fd87bc51772f6))

## [0.32.3](https://github.com/zuohuadong/svadmin/compare/core-v0.32.2...core-v0.32.3) (2026-07-30)


### 🔧 Miscellaneous Chores

* **deps:** upgrade workspace dependencies ([f86acb7](https://github.com/zuohuadong/svadmin/commit/f86acb7115099a9e5222da0cca9f55ce9834fe01))
* **deps:** upgrade workspace dependencies ([7585402](https://github.com/zuohuadong/svadmin/commit/75854020b577f82f8ca0a43a0fc1f85864bec229))

## [0.32.2](https://github.com/zuohuadong/svadmin/compare/core-v0.32.1...core-v0.32.2) (2026-07-22)


### 🔧 Miscellaneous Chores

* **deps:** bump dependencies and bun to 1.3.14 ([35c8b2a](https://github.com/zuohuadong/svadmin/commit/35c8b2a1f599bb70fd2a0733225f48788eba62c3))

## [0.32.1](https://github.com/zuohuadong/svadmin/compare/core-v0.32.0...core-v0.32.1) (2026-07-18)


### 🐛 Bug Fixes

* **core:** harden export and sso validation ([#187](https://github.com/zuohuadong/svadmin/issues/187)) ([35f286d](https://github.com/zuohuadong/svadmin/commit/35f286dada562609d104f8617b3abe4997eae2fd))

## [0.32.0](https://github.com/zuohuadong/svadmin/compare/core-v0.31.2...core-v0.32.0) (2026-07-18)


### 🚀 Features

* **sso:** add rotation-safe browser session lifecycle ([#185](https://github.com/zuohuadong/svadmin/issues/185)) ([9fa0881](https://github.com/zuohuadong/svadmin/commit/9fa08818ed175958669e2e227d29d381f115b0de))

## [0.31.2](https://github.com/zuohuadong/svadmin/compare/core-v0.31.1...core-v0.31.2) (2026-07-15)


### 🔧 Miscellaneous Chores

* **deps:** bump the bun-minor-and-patch group across 4 directories with 50 updates ([#182](https://github.com/zuohuadong/svadmin/issues/182)) ([b1d05ae](https://github.com/zuohuadong/svadmin/commit/b1d05ae88caaa96b8697c14a2882af76e33eaf34))

## [0.31.1](https://github.com/zuohuadong/svadmin/compare/core-v0.31.0...core-v0.31.1) (2026-07-11)


### 🔧 Miscellaneous Chores

* **all:** sync all packages ([f1c5115](https://github.com/zuohuadong/svadmin/commit/f1c5115d190e7168bb4ae2a588f16a452ccf1ced))

## [0.31.0](https://github.com/zuohuadong/svadmin/compare/core-v0.30.0...core-v0.31.0) (2026-06-23)


### 🚀 Features

* **core:** align refinedev auth and access edge cases ([a3df3e1](https://github.com/zuohuadong/svadmin/commit/a3df3e15607599aa4acb3b4dc90b6cfdc494cc21))
* **example:** complete menu coverage and high-value admin modules ([84384f2](https://github.com/zuohuadong/svadmin/commit/84384f299553c4962fbfc805a2af57478df675b6))
* **example:** expand reference app pages ([39ae832](https://github.com/zuohuadong/svadmin/commit/39ae8320e8a07297cd77fc0ba669cd590b3a300c))


### 🐛 Bug Fixes

* point permissions export to Svelte source ([#176](https://github.com/zuohuadong/svadmin/issues/176)) ([e18824c](https://github.com/zuohuadong/svadmin/commit/e18824ca6aa189ff8086b3ce08c55cb9f8f10a04))

## [0.30.0](https://github.com/zuohuadong/svadmin/compare/core-v0.29.0...core-v0.30.0) (2026-06-14)


### 🚀 Features

* **example:** refine admin demo shell ([e8070d2](https://github.com/zuohuadong/svadmin/commit/e8070d2f492627166dd5b0a1845d0f12f483aa8b))

## [0.29.0](https://github.com/zuohuadong/svadmin/compare/core-v0.28.0...core-v0.29.0) (2026-06-12)


### 🚀 Features

* **ui:** refine sidebar and content pages ([bba29e0](https://github.com/zuohuadong/svadmin/commit/bba29e0e6c00b0dc05aac4d499e9fef88623f29e))

## [0.28.0](https://github.com/zuohuadong/svadmin/compare/core-v0.27.1...core-v0.28.0) (2026-06-11)


### 🚀 Features

* **example:** polish admin demo shell ([65559dd](https://github.com/zuohuadong/svadmin/commit/65559dddb4531ecbe5540312864dec0f3d35ae1a))
* **ui:** add clean-flat layout preset for high contrast modern aesthetics ([8dba20b](https://github.com/zuohuadong/svadmin/commit/8dba20b7049362ca7e4c9a3de3063660ea8f97db))
* **ui:** add reference-inspired admin pages ([bfa10db](https://github.com/zuohuadong/svadmin/commit/bfa10db87a80c6781e4668340437259705ed6fdc))
* **ui:** add Settings sub-pages, ErrorPage, Dashboard expansion and i18n ([eb55054](https://github.com/zuohuadong/svadmin/commit/eb55054458928ae2033113e8fd577628a9261819))

## [0.27.1](https://github.com/zuohuadong/svadmin/compare/core-v0.27.0...core-v0.27.1) (2026-06-04)


### 🔧 Miscellaneous Chores

* **deps:** upgrade all dependencies and fix lint errors ([509f285](https://github.com/zuohuadong/svadmin/commit/509f28531f9f61d019f15aeb555160c24f64b48b))

## [0.27.0](https://github.com/zuohuadong/svadmin/compare/core-v0.26.0...core-v0.27.0) (2026-06-03)


### 🚀 Features

* svelte 5 runes migration, AI review workflow, eslint baseline, and dependabot config ([3b7a0b0](https://github.com/zuohuadong/svadmin/commit/3b7a0b0f89470f43f7ca3685ee25f1ad86353fc6))


### 🐛 Bug Fixes

* **core:** remove hardcoded role hierarchy from createFeatureGate ([4cbdaa2](https://github.com/zuohuadong/svadmin/commit/4cbdaa22b72b1820402d48cc9eed2ae8a3ee197c))

## [0.26.0](https://github.com/zuohuadong/svadmin/compare/core-v0.25.5...core-v0.26.0) (2026-06-03)


### 🚀 Features

* **core:** add fetchWithInterceptor and createFeatureGate ([6d2c7d7](https://github.com/zuohuadong/svadmin/commit/6d2c7d79c19252761796850998b2f2eb88ef930d))
* **core:** add fetchWithInterceptor and createFeatureGate ([c48c4b7](https://github.com/zuohuadong/svadmin/commit/c48c4b7d2e6ea1eab854894ee2d5d7ee76078c2b))


### 🐛 Bug Fixes

* **core:** make fetch interceptor SSR-safe ([4cd386e](https://github.com/zuohuadong/svadmin/commit/4cd386efa88fa1083fc23f76b91b10096d884f8a))

## [0.25.5](https://github.com/zuohuadong/svadmin/compare/core-v0.25.4...core-v0.25.5) (2026-05-23)


### 🐛 Bug Fixes

* **ui:** stabilize AutoTable E2E rendering ([9795318](https://github.com/zuohuadong/svadmin/commit/9795318e3f9163152fef500e55aeeb4135335a3d))

## [0.25.4](https://github.com/zuohuadong/svadmin/compare/core-v0.25.3...core-v0.25.4) (2026-05-12)


### 🔧 Miscellaneous Chores

* **deps:** bump TanStack packages ([6468031](https://github.com/zuohuadong/svadmin/commit/646803168e6f55685febb312cd05ce171387554a))

## [0.25.3](https://github.com/zuohuadong/svadmin/compare/core-v0.25.2...core-v0.25.3) (2026-05-04)


### 🐛 Bug Fixes

* **ci:** e2e selectors, publish hygiene, MarkdownField XSS, eslint ignores ([d922639](https://github.com/zuohuadong/svadmin/commit/d9226399d120b326c7161055f93d3594ce299b57))

## [0.25.2](https://github.com/zuohuadong/svadmin/compare/core-v0.25.1...core-v0.25.2) (2026-04-26)


### 🐛 Bug Fixes

* **core:** allow nullable task record fields ([#144](https://github.com/zuohuadong/svadmin/issues/144)) ([7260fb4](https://github.com/zuohuadong/svadmin/commit/7260fb4cc528a738c362429bc16311c21b3739a3))

## [0.25.1](https://github.com/zuohuadong/svadmin/compare/core-v0.25.0...core-v0.25.1) (2026-04-25)


### 🐛 Bug Fixes

* **ui:** normalize task queue records ([#142](https://github.com/zuohuadong/svadmin/issues/142)) ([1619fd4](https://github.com/zuohuadong/svadmin/commit/1619fd418f623533ea774ae5dbd4102a8d93ce23))

## [0.25.0](https://github.com/zuohuadong/svadmin/compare/core-v0.24.0...core-v0.25.0) (2026-04-19)


### 🚀 Features

* **task:** add provider-first task center ([08ef269](https://github.com/zuohuadong/svadmin/commit/08ef269db4d000736f3bf92d90b2f620a4b6276c))


### 💅 Elegance & Refactoring

* **ui:** clean reactive task center bindings ([31118dd](https://github.com/zuohuadong/svadmin/commit/31118dd29bdb2b8a5d7ae8283d0f4e7ae1c4dc8a))

## [0.24.0](https://github.com/zuohuadong/svadmin/compare/core-v0.23.6...core-v0.24.0) (2026-04-14)


### 🚀 Features

* **ui:** support component icons in menu & migrate tanstack v9 standalone functions ([#134](https://github.com/zuohuadong/svadmin/issues/134)) ([e47ca73](https://github.com/zuohuadong/svadmin/commit/e47ca7389c631eb7772b0583697c1b083e015a2f))
* **ui:** support passing Svelte components directly as menu/sidebar icons ([af54e3e](https://github.com/zuohuadong/svadmin/commit/af54e3e7d0bc0fee06f0d25d1a42ad1cf7624177))

## [0.23.6](https://github.com/zuohuadong/svadmin/compare/core-v0.23.5...core-v0.23.6) (2026-04-14)


### 🐛 Bug Fixes

* **core:** restore MaybeGetter and getter params compatibility with Svelte 5 proxy fix ([4347ffd](https://github.com/zuohuadong/svadmin/commit/4347ffd197e6c59f0e4710598a420f5957a679c9))
* **supabase:** throw clear error when @refinedev/supabase is missing ([3ff0925](https://github.com/zuohuadong/svadmin/commit/3ff092597e4f58d6210c29a9aa84cbbf98a6d7d8))

## [0.23.5](https://github.com/zuohuadong/svadmin/compare/core-v0.23.4...core-v0.23.5) (2026-04-13)


### 🐛 Bug Fixes

* **providers:** resolve relative import path in firebase adapter and mock router test environment ([235091f](https://github.com/zuohuadong/svadmin/commit/235091fc9fccc77f9a8217d75d1094190fbc29fc))

## [0.23.4](https://github.com/zuohuadong/svadmin/compare/core-v0.23.3...core-v0.23.4) (2026-04-13)


### 🐛 Bug Fixes

* **core:** break circular import TDZ causing router crashes ([dea90af](https://github.com/zuohuadong/svadmin/commit/dea90af81365c3b4d6e5348ba0fc42eec0c045e1))

## [0.23.3](https://github.com/zuohuadong/svadmin/compare/core-v0.23.2...core-v0.23.3) (2026-04-13)


### 🐛 Bug Fixes

* **core:** apply minor utility patches and listener deduplication ([300da96](https://github.com/zuohuadong/svadmin/commit/300da96ca280f75a7c63f6b238c7c72c469756de))
* **core:** export publishLiveEvent out of mutation hooks to resolve TS error ([b477c26](https://github.com/zuohuadong/svadmin/commit/b477c265204935715cd9a40cc792751f310306b5))
* **core:** resolve TS typing and Svelte 5 rune strictness issues across hooks and components ([b8021e4](https://github.com/zuohuadong/svadmin/commit/b8021e4dbe765838c1cf0e3cc0287d4fa5cadb1d))


### 🔧 Miscellaneous Chores

* **deps:** mark peer dependencies as optional to fix bun workspace resolution lock ([e928690](https://github.com/zuohuadong/svadmin/commit/e928690734161b133eb5227fb0454b92d1887149))

## [0.23.2](https://github.com/zuohuadong/svadmin/compare/core-v0.23.1...core-v0.23.2) (2026-04-12)


### 🐛 Bug Fixes

* **core:** improve query invalidation scopes, add bulk live events, and fix sidebar collapse state ([92bc1f7](https://github.com/zuohuadong/svadmin/commit/92bc1f7c58c8e80023ac958b7988a0e8ba913cf1))
* **core:** improve useForm autoSave queuing and dataProvider scope passing ([a115db4](https://github.com/zuohuadong/svadmin/commit/a115db4a59e9d5c575a97a44d6773d40308ad96a))


### 💅 Elegance & Refactoring

* **core:** migrate permissions and core utilities to Svelte 5 runes ([8e3ed99](https://github.com/zuohuadong/svadmin/commit/8e3ed9950b56ffcbe4877f46987bd8eb69ef21f1))

## [0.23.1](https://github.com/zuohuadong/svadmin/compare/core-v0.23.0...core-v0.23.1) (2026-04-12)


### 🐛 Bug Fixes

* **core:** convert colorThemes derived export to function ([cb12bf6](https://github.com/zuohuadong/svadmin/commit/cb12bf65f2eb9456f0a9ff8413b738cbf616ba90))

## [0.23.0](https://github.com/zuohuadong/svadmin/compare/core-v0.22.1...core-v0.23.0) (2026-04-12)


### 🚀 Features

* **ui:** refine AutoTable to fluid borderless design and Sidebar to pill-style elevated states ([de92adc](https://github.com/zuohuadong/svadmin/commit/de92adc3fbf0077fb68c5a49009b546397916786))


### 🐛 Bug Fixes

* **core:** add authentication error delegation (401/403) to all data hooks matching refine parity ([8b28cf9](https://github.com/zuohuadong/svadmin/commit/8b28cf99d0bb67509851b8c6813c83383dad4914))
* **core:** align mutation/query hooks with refine patterns — onSettled invalidation, many-query optimistic updates, live event publishing, reactive useResource, notification dedup guards ([1123472](https://github.com/zuohuadong/svadmin/commit/112347253f22607988c105e80ba7c7050db8eb0b))
* **core:** complete refine dev logic parity and ui memory leak resolutions ([3b5c29a](https://github.com/zuohuadong/svadmin/commit/3b5c29ac171affb17e96dc749482d25f06c7cad7))
* **core:** improve query caching and optimistic update recovery ([a18356e](https://github.com/zuohuadong/svadmin/commit/a18356e0f777b8d21e5f58bee8d9d2250a64f1ef))
* **core:** plug autoSaveTimer memory leaks and solidify mutation reactivity ([f2ec660](https://github.com/zuohuadong/svadmin/commit/f2ec6609389f0ce9aa3914bbaf5af90dd3ef4545))
* **core:** upgrade cache invalidation to use query predicates and refine hook utilities ([b1c2749](https://github.com/zuohuadong/svadmin/commit/b1c2749159bed2dafc79393108f9306d99012001))


### 💅 Elegance & Refactoring

* **core:** extract pure utilities to helpers-pure.ts and add 21 unit tests ([9519061](https://github.com/zuohuadong/svadmin/commit/9519061e432204c673b0ce98da0c5d164b5d7661))

## [0.22.1](https://github.com/zuohuadong/svadmin/compare/core-v0.22.0...core-v0.22.1) (2026-04-11)


### 🐛 Bug Fixes

* **core & ui:** resolve layout remounts, auth retention and action leaks ([4d75ddb](https://github.com/zuohuadong/svadmin/commit/4d75ddbd0ef307a08da76fcb47e75f89c72dba47))
* **core:** batch resolve lite routing, forms, theme mapping and proxy logic ([26318fe](https://github.com/zuohuadong/svadmin/commit/26318fe59afd905874fd6f2bf4b6ecd169809a93))
* **core:** patch useImport parsing, hooks reactivity, and route bindings ([ca478c0](https://github.com/zuohuadong/svadmin/commit/ca478c0ac964796ad92930945f7200e7a08513aa))
* **core:** refactor query hooks runtime reactivity and patch mcp/ws logic ([07897d7](https://github.com/zuohuadong/svadmin/commit/07897d715a2731f595f84395f8f4fa9285b2f616))
* **core:** resolve crud action targets, pb promises, sso decodes, and i18n missing keys ([53c77cb](https://github.com/zuohuadong/svadmin/commit/53c77cb8962aa21ed19e2a15a1934a4fc6a8cb55))
* **core:** router formatting, breadcrumb parsing, and hook caching ([2b31b0b](https://github.com/zuohuadong/svadmin/commit/2b31b0bc1587514c030bb6788116deb3f7269f34))
* **ui & core:** patch xss vulnerability, approval bridge, access lockout and type errors ([046ed42](https://github.com/zuohuadong/svadmin/commit/046ed42ca1e4011718cf616f374e3aa2397b08dc))

## [0.22.0](https://github.com/zuohuadong/svadmin/compare/core-v0.21.2...core-v0.22.0) (2026-04-11)


### ⚠ BREAKING CHANGES

* **core & ui:** useList, useOne, useShow, useMany now return the Tanstack Query result directly instead of wrapping it in { query, overtime }.

### 🐛 Bug Fixes

* **core & ui:** resolve critical Svelte 5 context bounds, proxy loops, and package exports ([#110](https://github.com/zuohuadong/svadmin/issues/110)) ([b0a1fd7](https://github.com/zuohuadong/svadmin/commit/b0a1fd72b20e6a1d92de445ee2a95fbbf182d218))
* **core:** restore live subscription callback typing and arrow function wrapper ([d11c986](https://github.com/zuohuadong/svadmin/commit/d11c986219df71d1846fe8583742045fd6411d67))

## [0.21.2](https://github.com/zuohuadong/svadmin/compare/core-v0.21.1...core-v0.21.2) (2026-04-11)


### 🐛 Bug Fixes

* **core,hasura:** add ssr guard for csv export, migrate hasura to async import ([722dd3d](https://github.com/zuohuadong/svadmin/commit/722dd3da5a92cacc2681221736463b79e6beea05))
* **core,ui:** ssr guards for router/theme, pin tanstack table alpha.10 ([d7025b9](https://github.com/zuohuadong/svadmin/commit/d7025b97842902cd6d171d0b60f60e1b8c687728))
* **core:** resolve clone mode routing, actual path templates, and nested redirect bugs ([5a2636f](https://github.com/zuohuadong/svadmin/commit/5a2636fe30adea28a3eb4cf04a46534c90930060))
* **core:** resolve custom primary keys, pessimistic mutation contexts, useParsed deps, and live sync ([323e8f4](https://github.com/zuohuadong/svadmin/commit/323e8f4b805cb8c35492823bc34ea12cddb89d77))
* **core:** resolve P2 lifecycle and routing bugs ([f9e3969](https://github.com/zuohuadong/svadmin/commit/f9e3969cb30b6ff94ef69a66ba19d939ef4998bb))
* **core:** resolve reactivity and routing issues across hooks, ui, and auth ([0311806](https://github.com/zuohuadong/svadmin/commit/03118069696e16452aa16d6c737ee303348ef1f4))
* **core:** restore Svelte 5 reactivity context for data hooks and live subscriptions ([d788148](https://github.com/zuohuadong/svadmin/commit/d7881486f35c3a5720db3338ceaa6ea94c3b158e))
* **lite:** resolve modal action binding, auth/delete redirects, and select components schemas ([f4da5cd](https://github.com/zuohuadong/svadmin/commit/f4da5cd9e5c81cf0c4673eb05777999b34632c4f))
* **ui:** resolve routing, formatLink, and optional auth provider bugs ([acf7344](https://github.com/zuohuadong/svadmin/commit/acf73447b4fdb3aa3ae19b31147cdd5f347a3fe3))
* **ui:** upgrade tanstack table to 9.0.0-alpha.32, fix autotable api compat ([8868f96](https://github.com/zuohuadong/svadmin/commit/8868f96762ec00f9ab40eec2e4600d389bc5c00a))

## [0.21.1](https://github.com/zuohuadong/svadmin/compare/core-v0.21.0...core-v0.21.1) (2026-04-10)


### 🐛 Bug Fixes

* **core:** complete clone routing, SSR hardening, refine-adapter safety ([e896f2a](https://github.com/zuohuadong/svadmin/commit/e896f2ae786dde01cb82dbb38ecbe2f4bc4830fa))
* **core:** resolve data provider regressions and type errors ([8728fcc](https://github.com/zuohuadong/svadmin/commit/8728fcc737cbf6ece7400de7282984e3f2dce9f0))
* **core:** resolve functional regressions in routing, forms, and live providers ([09e4f69](https://github.com/zuohuadong/svadmin/commit/09e4f69246ae96c1e4357391e2b53aaad8756902))
* **core:** resolve regressions across SSR auth, mutation hooks, lite components and editor types ([5b716e2](https://github.com/zuohuadong/svadmin/commit/5b716e22dd1f0664b3a884b8d74a583590467065))
* **core:** resolve routing, auth SSR, live events and clone logic regressions from audit ([a025c8c](https://github.com/zuohuadong/svadmin/commit/a025c8c66847dd7fae5fa9ce5bfe81d7a8550dc4))
* **ui,supabase:** clone route support, SSR localStorage guards, missing i18n key ([e1e96ad](https://github.com/zuohuadong/svadmin/commit/e1e96ad991ae1bb545aade3033b9776ae8805347))

## [0.21.0](https://github.com/zuohuadong/svadmin/compare/core-v0.20.4...core-v0.21.0) (2026-04-09)


### ⚠ BREAKING CHANGES

* **core:** useList, useOne, useShow, useMany now return the Tanstack Query result directly instead of wrapping it in { query, overtime }.

### 🚀 Features

* **core:** flatten query hook return values ([#107](https://github.com/zuohuadong/svadmin/issues/107)) ([6082bd1](https://github.com/zuohuadong/svadmin/commit/6082bd1c6290701219b2b5eaf72f4b52845cd258))

## [0.20.4](https://github.com/zuohuadong/svadmin/compare/core-v0.20.3...core-v0.20.4) (2026-04-09)


### 🐛 Bug Fixes

* **quality:** address build warnings and test noise ([19a7637](https://github.com/zuohuadong/svadmin/commit/19a7637a6cd09bc660d71d058ca275124271254f))

## [0.20.3](https://github.com/zuohuadong/svadmin/compare/core-v0.20.2...core-v0.20.3) (2026-04-09)


### 🐛 Bug Fixes

* **core:** add bun types to tsconfig.json to resolve test compilation errors ([ce6fb1e](https://github.com/zuohuadong/svadmin/commit/ce6fb1e5f0de00d844513f0d68c37ba81b2149d1))

## [0.20.2](https://github.com/zuohuadong/svadmin/compare/core-v0.20.1...core-v0.20.2) (2026-04-08)


### 🐛 Bug Fixes

* **build:** resolve vite 8 rolldown and svelte-table compatibility ([#100](https://github.com/zuohuadong/svadmin/issues/100)) ([e6d26f3](https://github.com/zuohuadong/svadmin/commit/e6d26f300312684b3831c9f7b61f4886f8dae955))

## [0.20.1](https://github.com/zuohuadong/svadmin/compare/core-v0.20.0...core-v0.20.1) (2026-04-07)


### 🐛 Bug Fixes

* **core,ui:** connect color theme switching to CSS variable overrides ([4a62936](https://github.com/zuohuadong/svadmin/commit/4a62936be2d2ab9b17d8ebb1b945cc8238d9d4f7))

## [0.20.0](https://github.com/zuohuadong/svadmin/compare/core-v0.19.5...core-v0.20.0) (2026-04-06)


### 🚀 Features

* **ui:** add siteUrl prop to optionally render a Go To Site button in the header ([#97](https://github.com/zuohuadong/svadmin/issues/97)) ([abf5de0](https://github.com/zuohuadong/svadmin/commit/abf5de07d581b1b59a8deab4e01657591dc10025))

## [0.19.5](https://github.com/zuohuadong/svadmin/compare/core-v0.19.4...core-v0.19.5) (2026-04-05)


### 🐛 Bug Fixes

* **i18n:** add missing common.noDataHint translation keys ([#91](https://github.com/zuohuadong/svadmin/issues/91)) ([7842107](https://github.com/zuohuadong/svadmin/commit/78421072c182f3076f2cf71078fc82ad0c21509b))

## [0.19.4](https://github.com/zuohuadong/svadmin/compare/core-v0.19.3...core-v0.19.4) (2026-04-03)


### 🐛 Bug Fixes

* **ui:** fix unclosed string literal in ConfigErrorScreen ternary ([#85](https://github.com/zuohuadong/svadmin/issues/85)) ([cee2db1](https://github.com/zuohuadong/svadmin/commit/cee2db17c87b314f8cbf7f1822b63bb57645f87d))

## [0.19.3](https://github.com/zuohuadong/svadmin/compare/core-v0.19.2...core-v0.19.3) (2026-03-31)


### 💅 Elegance & Refactoring

* **core:** decouple sonner-svelte from core to make it truly headless ([e9ea226](https://github.com/zuohuadong/svadmin/commit/e9ea226cd1765fe3d43a0d53705a14ec27e5be44))
* **core:** make core fully headless by decoupling sonner-svelte ([6f6c561](https://github.com/zuohuadong/svadmin/commit/6f6c5618597df5fcb8257f3bd09ba813710bce6c))
* **nestjsx-crud:** remove unused query-string dependency ([e9ea226](https://github.com/zuohuadong/svadmin/commit/e9ea226cd1765fe3d43a0d53705a14ec27e5be44))

## [0.19.2](https://github.com/zuohuadong/svadmin/compare/core-v0.19.1...core-v0.19.2) (2026-03-30)


### 💅 Elegance & Refactoring

* **core:** architectural refinements (notify, auth hooks, SSR, protective guards) ([f2e9333](https://github.com/zuohuadong/svadmin/commit/f2e93333826ab585ec1d72a2fe4d3cd8f524514f))
* **core:** architectural refinements (notify, auth hooks, SSR, protective guards) ([59a8ad1](https://github.com/zuohuadong/svadmin/commit/59a8ad1e6051cf1fea2fa816878c2ce0bd997790))

## [0.19.1](https://github.com/zuohuadong/svadmin/compare/core-v0.19.0...core-v0.19.1) (2026-03-30)


### Bug Fixes

* **core:** quality refinements — error handling, memory leaks, Svelte 5 compat ([01013db](https://github.com/zuohuadong/svadmin/commit/01013dbd3741d1e3abc11e6158e5358694ff8269))
* **core:** quality refinements — error handling, memory leaks, Svelte 5 compat ([a92829a](https://github.com/zuohuadong/svadmin/commit/a92829aa34910f4df2b850bc33c076e9f1ceb66c))

## [0.19.0](https://github.com/zuohuadong/svadmin/compare/core-v0.18.1...core-v0.19.0) (2026-03-30)


### ⚠ BREAKING CHANGES

* **core:** useTranslation now returns { t, locale, setLocale, getAvailableLocales } instead of { translate, getLocale, changeLocale }. The locale is a reactive property instead of a getter function.

### Features

* **core:** enterprise improvements for i18n and routing ([9388aa9](https://github.com/zuohuadong/svadmin/commit/9388aa92b687287f27280cff20345339107af28e))


### Code Refactoring

* **core:** adopt elegant useTranslation API ([ae97678](https://github.com/zuohuadong/svadmin/commit/ae976780076f695f013d53136fd496b7cc9a20bb))

## [0.18.1](https://github.com/zuohuadong/svadmin/compare/core-v0.18.0...core-v0.18.1) (2026-03-30)


### Bug Fixes

* **core:** sync casl and casbin adapters with AccessControlProvider CanParams update ([47dedac](https://github.com/zuohuadong/svadmin/commit/47dedac167b72bc0814367912c8709d93567363a))
* **core:** sync casl/casbin adapters with CanParams[] update ([ba2cee2](https://github.com/zuohuadong/svadmin/commit/ba2cee24882afe054582d5625321b8a5a868906f))

## [0.18.0](https://github.com/zuohuadong/svadmin/compare/core-v0.17.1...core-v0.18.0) (2026-03-30)


### ⚠ BREAKING CHANGES

* Deprecated legacy useHasPermission API. usePermissions now returns immediate .has() and .can() methods and drops .data envelope. AutoTable drops global cellRenderer prop in favor of columns definitions map. Sidebar now defaults to SvelteKit path routing instead of hash-based (#).

### Code Refactoring

* modernize enterprise architecture and resolve technical debt ([860ae60](https://github.com/zuohuadong/svadmin/commit/860ae607b1d3002e3318c51047d6219bc073050f))

## [0.17.1](https://github.com/zuohuadong/svadmin/compare/core-v0.17.0...core-v0.17.1) (2026-03-30)


### Bug Fixes

* **deps:** replace svelte-sonner with sonner-svelte to resolve Tailwind CSS v4 Vite plugin compile error ([98b330a](https://github.com/zuohuadong/svadmin/commit/98b330a8cea21bd81debd2a85b4923c5f3edf6cb))

## [0.17.0](https://github.com/zuohuadong/svadmin/compare/core-v0.16.0...core-v0.17.0) (2026-03-29)


### Features

* **core:** add AgentProvider with tool calling, approval gates, and generative UI events ([40f6952](https://github.com/zuohuadong/svadmin/commit/40f6952c9f04aecac0ea833bb0205f82cc4da30d))
* implement FieldRenderer component and initialize rich text editor package with modular toolbar and extension support ([3d99335](https://github.com/zuohuadong/svadmin/commit/3d993350c9a2b476d51bd49e9d83bcd664b6aad6))

## [0.16.0](https://github.com/zuohuadong/svadmin/compare/core-v0.15.0...core-v0.16.0) (2026-03-29)


### Features

* **ui:** add ArrayField for nested dynamic form groups ([0407757](https://github.com/zuohuadong/svadmin/commit/04077572b3d6a668df136d6a22375206735d775c))
* **ui:** add enterprise RBAC, audit logs, tenant switcher, task queue, and draggable grid ([449dfaf](https://github.com/zuohuadong/svadmin/commit/449dfaf73febe25a08073c4ea63f0d76f38a2f51))


### Bug Fixes

* **core:** migrate CanAccess and useCan logic to support Svelte 5 closures ([38d4f78](https://github.com/zuohuadong/svadmin/commit/38d4f785e2ca3d7dfc6b62445b29f230e74df284))

## [0.15.0](https://github.com/zuohuadong/svadmin/compare/core-v0.14.0...core-v0.15.0) (2026-03-29)


### Features

* **ui:** add Settings Hub with profile, appearance, and system info pages ([a1b284d](https://github.com/zuohuadong/svadmin/commit/a1b284d613ffe20234e05f2df7c052c9fd1fac00))

## [0.14.0](https://github.com/zuohuadong/svadmin/compare/core-v0.13.0...core-v0.14.0) (2026-03-28)


### ⚠ BREAKING CHANGES

* **core:** trigger major release for removed deprecated APIs

### Features

* **core,sso:** add AccessControlProvider, CASL/Casbin adapters, and @svadmin/sso OIDC plugin ([271e135](https://github.com/zuohuadong/svadmin/commit/271e135aead8c32cea080e807912a51dec9fb48e))
* **core,ui,drizzle:** enterprise features sprint - useCan type fix, responsive table, field inference ([52c44b8](https://github.com/zuohuadong/svadmin/commit/52c44b84b363aad25ee866346fd6cb3208eb29d9))
* **core,ui,lite:** add multi-level menu support with MenuItem type and recursive SidebarItem ([25603ae](https://github.com/zuohuadong/svadmin/commit/25603ae08ee576beda973ee3acfa43ff92cc1cea))
* **core:** add useHasPermission() reactive Rune closure ([4911d3b](https://github.com/zuohuadong/svadmin/commit/4911d3be9421a4a80b948717c755ed18c2279c8f))
* **core:** implement native theme preset system ([031c7b5](https://github.com/zuohuadong/svadmin/commit/031c7b53c15813bd219dfb1a16fc5a5a144fb088))
* **core:** support dark-first theme mode and custom CSS token ([8311787](https://github.com/zuohuadong/svadmin/commit/8311787b62df1252492780c7df2f7549b25c5964))
* **core:** support dark-first theme mode and custom CSS token override ([6526b58](https://github.com/zuohuadong/svadmin/commit/6526b58be3e61896101fa7faed6310f4a1bd3904))
* svadmin — headless admin framework for Svelte 5 ([d67041a](https://github.com/zuohuadong/svadmin/commit/d67041a4b6aec77702b0490fe934d3207a88daac))
* **ui:** enhance ChatDialog with context-awareness, persistence, and action buttons ([26b40f0](https://github.com/zuohuadong/svadmin/commit/26b40f015aad5ebf7db356091fe1895db4ffac02))
* **ui:** Sheet, Collapsible, 8 new components + 12 UI enhancements (v0.3.19-v0.3.22) ([58b0a57](https://github.com/zuohuadong/svadmin/commit/58b0a57e24f7caaa9cd5d445a4ada1b20edda261))


### Bug Fixes

* **core,ui:** resolve tanstack query v6 type errors and select element constraint ([30cc3ae](https://github.com/zuohuadong/svadmin/commit/30cc3ae3f2a6ebf2673465c87c5dcf74ad9e8cca))
* **core:** rename rune-using .ts files to .svelte.ts to fix runtime errors ([d007d75](https://github.com/zuohuadong/svadmin/commit/d007d75aa5ad3e1112efb568e269dba5311c2fbf))
* **core:** resolve strict ts constraints across all data providers and stabilize tests ([028a2a6](https://github.com/zuohuadong/svadmin/commit/028a2a6205a9bbe2afd2db558546fb862a4a8bac))
* **core:** update missing import paths in context.svelte.ts for live.svelte ([9b07010](https://github.com/zuohuadong/svadmin/commit/9b070108647210ded9ec94a18113d851137c913d))
* **core:** verify automatic release pipeline recovery ([8e67f4b](https://github.com/zuohuadong/svadmin/commit/8e67f4bec332b2a41483fade5a98c8299f9f9968))
* **packages:** add repository URLs to all package.json for npm provenance ([e84978c](https://github.com/zuohuadong/svadmin/commit/e84978cda2d616d37caf388d48adf5315dfe6f13))
* resolve code standards violations and add engineering config ([91b2c8a](https://github.com/zuohuadong/svadmin/commit/91b2c8a0c92b61223187b8e78900444188386cbf))
* **ui:** adapt LoginPage to generic identifier and restore core index encoding ([ee849cf](https://github.com/zuohuadong/svadmin/commit/ee849cfceeaf0f1f5e0b8ae5a227628d9d8df1e5))
* **ui:** use [@theme](https://github.com/theme) instead of [@theme](https://github.com/theme) inline to preserve Tailwind defaults; add i18n keys ([052d436](https://github.com/zuohuadong/svadmin/commit/052d4368084c246ed92d06ebc8c945c4743ab0e1))


### Code Refactoring

* **core:** trigger major release for removed deprecated APIs ([d84d348](https://github.com/zuohuadong/svadmin/commit/d84d34862d0151ac30b52dd4a9371f5f449a2e68))

## [0.13.0](https://github.com/zuohuadong/svadmin/compare/core-v0.12.0...core-v0.13.0) (2026-03-28)


### ⚠ BREAKING CHANGES

* **core:** trigger major release for removed deprecated APIs

### Code Refactoring

* **core:** trigger major release for removed deprecated APIs ([d84d348](https://github.com/zuohuadong/svadmin/commit/d84d34862d0151ac30b52dd4a9371f5f449a2e68))

## [0.12.0](https://github.com/zuohuadong/svadmin/compare/core-v0.11.0...core-v0.12.0) (2026-03-28)


### Features

* **core:** add useHasPermission() reactive Rune closure ([4911d3b](https://github.com/zuohuadong/svadmin/commit/4911d3be9421a4a80b948717c755ed18c2279c8f))

## [0.11.0](https://github.com/zuohuadong/svadmin/compare/core-v0.10.0...core-v0.11.0) (2026-03-27)


### Features

* **core,ui,lite:** add multi-level menu support with MenuItem type and recursive SidebarItem ([25603ae](https://github.com/zuohuadong/svadmin/commit/25603ae08ee576beda973ee3acfa43ff92cc1cea))

## [0.10.0](https://github.com/zuohuadong/svadmin/compare/core-v0.9.0...core-v0.10.0) (2026-03-27)


### Features

* **core:** implement native theme preset system ([031c7b5](https://github.com/zuohuadong/svadmin/commit/031c7b53c15813bd219dfb1a16fc5a5a144fb088))

## [0.9.0](https://github.com/zuohuadong/svadmin/compare/core-v0.8.0...core-v0.9.0) (2026-03-27)


### Features

* **core:** support dark-first theme mode and custom CSS token ([8311787](https://github.com/zuohuadong/svadmin/commit/8311787b62df1252492780c7df2f7549b25c5964))
* **core:** support dark-first theme mode and custom CSS token override ([6526b58](https://github.com/zuohuadong/svadmin/commit/6526b58be3e61896101fa7faed6310f4a1bd3904))

## [0.8.0](https://github.com/zuohuadong/svadmin/compare/core-v0.7.0...core-v0.8.0) (2026-03-27)


### Features

* **ui:** enhance ChatDialog with context-awareness, persistence, and action buttons ([26b40f0](https://github.com/zuohuadong/svadmin/commit/26b40f015aad5ebf7db356091fe1895db4ffac02))

## [0.7.0](https://github.com/zuohuadong/svadmin/compare/core-v0.6.1...core-v0.7.0) (2026-03-27)


### Features

* **core,ui,drizzle:** enterprise features sprint - useCan type fix, responsive table, field inference ([52c44b8](https://github.com/zuohuadong/svadmin/commit/52c44b84b363aad25ee866346fd6cb3208eb29d9))


### Bug Fixes

* **core,ui:** resolve tanstack query v6 type errors and select element constraint ([30cc3ae](https://github.com/zuohuadong/svadmin/commit/30cc3ae3f2a6ebf2673465c87c5dcf74ad9e8cca))

## [0.6.1](https://github.com/zuohuadong/svadmin/compare/core-v0.6.0...core-v0.6.1) (2026-03-27)


### Bug Fixes

* **core:** verify automatic release pipeline recovery ([8e67f4b](https://github.com/zuohuadong/svadmin/commit/8e67f4bec332b2a41483fade5a98c8299f9f9968))
* **ui:** adapt LoginPage to generic identifier and restore core index encoding ([ee849cf](https://github.com/zuohuadong/svadmin/commit/ee849cfceeaf0f1f5e0b8ae5a227628d9d8df1e5))

## [0.6.0](https://github.com/zuohuadong/svadmin/compare/core-v0.5.14...core-v0.6.0) (2026-03-26)


### Features

* **core,sso:** add AccessControlProvider, CASL/Casbin adapters, and @svadmin/sso OIDC plugin ([271e135](https://github.com/zuohuadong/svadmin/commit/271e135aead8c32cea080e807912a51dec9fb48e))
* svadmin — headless admin framework for Svelte 5 ([d67041a](https://github.com/zuohuadong/svadmin/commit/d67041a4b6aec77702b0490fe934d3207a88daac))
* **ui:** Sheet, Collapsible, 8 new components + 12 UI enhancements (v0.3.19-v0.3.22) ([58b0a57](https://github.com/zuohuadong/svadmin/commit/58b0a57e24f7caaa9cd5d445a4ada1b20edda261))


### Bug Fixes

* **core:** rename rune-using .ts files to .svelte.ts to fix runtime errors ([d007d75](https://github.com/zuohuadong/svadmin/commit/d007d75aa5ad3e1112efb568e269dba5311c2fbf))
* **core:** resolve strict ts constraints across all data providers and stabilize tests ([028a2a6](https://github.com/zuohuadong/svadmin/commit/028a2a6205a9bbe2afd2db558546fb862a4a8bac))
* **core:** update missing import paths in context.svelte.ts for live.svelte ([9b07010](https://github.com/zuohuadong/svadmin/commit/9b070108647210ded9ec94a18113d851137c913d))
* **packages:** add repository URLs to all package.json for npm provenance ([e84978c](https://github.com/zuohuadong/svadmin/commit/e84978cda2d616d37caf388d48adf5315dfe6f13))
* resolve code standards violations and add engineering config ([91b2c8a](https://github.com/zuohuadong/svadmin/commit/91b2c8a0c92b61223187b8e78900444188386cbf))
* **ui:** use [@theme](https://github.com/theme) instead of [@theme](https://github.com/theme) inline to preserve Tailwind defaults; add i18n keys ([052d436](https://github.com/zuohuadong/svadmin/commit/052d4368084c246ed92d06ebc8c945c4743ab0e1))
