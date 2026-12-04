# PR #958 UI Evidence — DetailDrawer Header Close-Button Clearance

Chromium Playwright captures (`scripts/fixtures/enterprise-ui/detail-drawer-status.spec.ts`) with simulated Tailwind v4 host `@layer utilities { .px-6 { padding-inline: 1.5rem; } }`:

- `1440x900.png`: desktop viewport `1440x900` — computed `paddingRight >= 48px`, gap between `extra` and `.svadmin-sheet-close` `>= 8px`.
- `1920x1080.png`: desktop viewport `1920x1080` — computed `paddingRight >= 48px`, gap between `extra` and `.svadmin-sheet-close` `>= 8px`.
