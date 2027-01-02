# Changelog

## [0.2.0](https://github.com/vibeunion/svadmin/compare/gpui-v0.1.0...gpui-v0.2.0) (2027-01-02)


### 🚀 Features

* **architecture:** add gpui target, zero-dom kernel, multi-target surface codegen, and tier gate ([9a0cd87](https://github.com/vibeunion/svadmin/commit/9a0cd87c0b408b9eac5bbc1b283b30ce0280302b))


### Dependencies

* The following workspace dependencies were updated
  * peerDependencies
    * @svadmin/core bumped to 0.98.0

## 0.1.0

### Features

- Initial experimental release of `@svadmin/gpui` (Route A: Svelte 5 custom renderer + GPUI via `gpuix-svelte`).
- Zero-DOM reactive desktop workbench state machine (`createDesktopWorkbench`) over `defineAdminConfig` and `DataProvider`.
- Pure TypeScript batched FFI mutation sink (`createMemoryGpuiSink`) and tree inspection helpers for headless Linux CI verification.
- Cross-target GPUI/DOM Svelte 5 components (`GpuiAdminApp`, `GpuiAutoTable`, `GpuiAutoForm`, `GpuiShowPanel`, `GpuiCommandPalette`) using semantic `--sv-gpui-*` tokens and controlled inputs without `bind:value`.
