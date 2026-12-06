# WorkspaceLayout Tailwind v4 cascade fix evidence

The Chromium browser fixture mounted `WorkspaceLayout` with both `primary` and `secondary`
columns under a simulated host `@layer utilities { .grid-cols-1 }` rule before `@layer utilities.svadmin-ui`.

## Browser results

- Chromium at `1440x900`: `scrollWidth === 1440`, zero console/page errors, `secondary` renders to the
  right of `primary` at the same vertical offset (`grid-template-columns: minmax(0, 1fr) minmax(0, 22rem)`).
- Chromium at `1920x1080`: `scrollWidth === 1920`, zero console/page errors, side-by-side two-column layout intact.

## Screenshots

- `1440x900.png`: standard desktop viewport evidence.
- `1920x1080.png`: wide desktop viewport evidence.
