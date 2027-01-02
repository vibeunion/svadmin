# Changelog

## 0.1.0

### Features

- Initial experimental release of `@svadmin/gpui` (Route A: Svelte 5 custom renderer + GPUI via `gpuix-svelte`).
- Zero-DOM reactive desktop workbench state machine (`createDesktopWorkbench`) over `defineAdminConfig` and `DataProvider`.
- Pure TypeScript batched FFI mutation sink (`createMemoryGpuiSink`) and tree inspection helpers for headless Linux CI verification.
- Cross-target GPUI/DOM Svelte 5 components (`GpuiAdminApp`, `GpuiAutoTable`, `GpuiAutoForm`, `GpuiShowPanel`, `GpuiCommandPalette`) using semantic `--sv-gpui-*` tokens and controlled inputs without `bind:value`.
