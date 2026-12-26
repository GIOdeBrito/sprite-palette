# AGENTS.md

## Project

- Sprite viewer: one static page where the user selects an image and previews and recolors it locally. No server upload.
- The tracked app has no tests, lint, or typecheck config. `index.html` loads the built `dist/main.bundle.js`, not the sources, so rebuild after JS edits or the page runs stale code.
- Fixed layout: page in `index.html`, CSS only in `styles/styles.css`, JS as flat modules in `src/` with `src/entrypoint.js` as the main script (`palette.js`, `paletteView.js`, `recolor.js`, `view.js` beside it). Do not add frameworks, extra pages, or nested source folders.

## Build

- Webpack (in `webpack/`) bundles `src/entrypoint.js` (entry `./sourcejs/entrypoint.js`, where compose mounts `./src` at `/app/sourcejs`) to `dist/main.bundle.js`; compose mounts `./dist` at `/app/dist`. Locally the output path resolves inside `webpack/dist`, so the docker mount is the path that lands in the repo `dist/`.
- Commands: `npm run debug` in `webpack/` (development watch) or `docker compose up webpack-debug`; `npm run release` in `webpack/` (production, with the aggressive obfuscator in `webpack/webpack.config.js`). Prefer `debug` when testing bundler changes.

## Wiring

- Keep the element IDs in sync across `index.html` and `src/entrypoint.js`: `picture-upload`, `picture-preview`, `palette-cubes`, `palette-hex`, `preview-area`, and `color-picker`.
- The preview image starts with the `hidden` attribute. Never give the `img` rule an author `display` value, since that overrides `hidden` and exposes an empty broken frame.
- On file replacement, revoke the previous object URL (`currentPreviewUrl`) before creating the new one. After a recolor, `picturePreview.src` is a canvas data URL, not an object URL.
- Palette extraction (the `load` handler in `src/entrypoint.js`, delegating to `extractPalette` in `src/palette.js`) samples at most 128 px on the longest side and ignores pixels with alpha below 128. Exact colors are used up to 256; above that `paletteQuantized` buckets each channel by `>> 4`. `applySelectedColor` must use the same mode (bucket vs exact) and the same alpha cutoff, or recoloring silently misses pixels. Keep the thresholds on both sides in sync.
- Recolor flow: clicking a cube snapshots the edit canvas into `colorEditSource`, sets the hidden `color-picker` value, and clicks it programmatically. Both `input` and `change` call `applySelectedColor`, which rebuilds from that snapshot via `recolorPixels` in `src/recolor.js` and writes a PNG data URL to the preview. Preserve the snapshot so live picker updates do not compound bucket matches.
- Palette order is neutrals first (chroma at most 10), then hue families, darkest to lightest within each family. Cube size shrinks as palette count grows (32/24/16/10/5 px tiers); preserve that adaptive sizing.
- Hovering a cube shows its hex in `palette-hex`; leaving clears it.
- Drag and wheel move and zoom the preview via `translate(moveX, moveY) scale(zoomLevel)`, zoom clamped to 0.25 through 8, wheel handler non-passive with `preventDefault`. Reset zoom, move, and palette whenever a new image is selected.

## Design

- Settled direction: white page background, minimal visible text, blue skeuomorphic styling confined to the file input, its button, and the preview frame. Keep the cues on the controls: gradient, bevel highlights, drop shadow, pressed active state, and visible focus outline. Do not spread them to panels or the page.
- Sprites must render pixel perfect: keep `image-rendering: pixelated` (with the `crisp-edges` fallback before it) and the fixed 320px preview width in `styles/styles.css`.
- Layout is controls on the left, preview centered, palette cubes on the right (sticky and scrolling on desktop, stacked below 640px).

## Style

- Tracked files use tabs for indentation and Allman braces. Match them instead of reformatting.
- Use single line comments only. Keep the page minimal; do not reintroduce decorative panels, extra copy, or explanatory text.

## Verify

- No automated checks exist for the tracked app. Confirm ID references still match with `grep -nE "picture-upload|picture-preview|palette-cubes|palette-hex|preview-area|color-picker" index.html src/entrypoint.js`.
- Rebuild the bundle after JS edits, then load `index.html` and select an image. Test both a sprite with at most 256 colors and a photo-like image (quantized path): drag, wheel zoom, hover a cube, click a cube and pick a color, then replace the file and confirm the view and palette reset.
