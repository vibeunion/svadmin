# KpiCard subtitle lines evidence

The fixture in `scripts/fixtures/pr955/` mounts the real `KpiCard` component with
two-line and four-line subtitles, a warning state, a target-progress state, and
sparkline content.

## Browser results

- Chromium at `1440x900`: `scrollWidth === 1440`, four card heights `240px`,
  zero console errors.
- Chromium at `1920x1080`: `scrollWidth === 1920`, four card heights `240px`,
  zero console errors.
- Subtitle styles expose the shared `--line-clamp` contract and retain the
  complete text in the native `title` attribute.

## Screenshots

- `1440x900.png`: four KPI cards with long supporting copy and equal-height
  grid alignment at the standard desktop viewport.
- `1920x1080.png`: the same component states at the wide desktop viewport.
