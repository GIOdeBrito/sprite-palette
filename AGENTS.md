# AGENTS.md

## Project

- Sprite viewer: one static page where the user selects an image and previews and recolors it locally. No server upload.
- The tracked app has no build system, manifest, tests, lint, or typecheck config. Open `index.html` directly; all asset paths are relative.
- Fixed layout: page in `index.html`, CSS only in `styles/styles.css`, JS only in `src/main.js`. Do not add frameworks or extra pages.

## Untracked webpack scaffolding

- `webpack/`, `docker-compose.yml`, `dist/`, and `.gitignore` are untracked work in progress; only `AGENTS.md`, `index.html`, `src/main.js`, and `styles/styles.css` are tracked. Do not delete this scaffolding or treat it as a working build.
- `index.html` loads `src/main.js` directly, never a `dist/` bundle, so the webpack path is not live yet.
- It is currently inconsistent: `docker-compose.yml` builds `./webpack-bundler` (missing; the directory is `webpack/`), `webpack/webpack.config.js` entries `./sourcejs/entrypoint.js` (`src/` contains only `main.js`), and compose mounts `./src` to `/app/sourcejs` and `./dist` to `/app/dist`. Fix the build directory, entrypoint, and mount/output together before relying on it.
- `webpack/package.json` defines `debug` (development watch) and `release` (production, with the aggressive obfuscator in `webpack/webpack.config.js`). Neither is verified working; prefer `debug` when testing bundler fixes.

## Wiring

- Keep the element IDs in sync across `index.html` and `src/main.js`: `picture-upload`, `picture-preview`, `palette-cubes`, `palette-hex`, `preview-area`, and `color-picker`.
- The preview image starts with the `hidden` attribute. Never give the `img` rule an author `display` value, since that overrides `hidden` and exposes an empty broken frame.
- On file replacement, revoke the previous object URL (`currentPreviewUrl`) before creating the new one. After a recolor, `picturePreview.src` is a canvas data URL, not an object URL.
- Palette extraction (the `load` handler in `src/main.js`) samples at most 128 px on the longest side and ignores pixels with alpha below 128. Exact colors are used up to 256; above that `paletteQuantized` buckets each channel by `>> 4`. `applySelectedColor` must use the same mode (bucket vs exact) and the same alpha cutoff, or recoloring silently misses pixels. Keep the thresholds on both sides in sync.
- Recolor flow: clicking a cube snapshots the edit canvas into `colorEditSource`, sets the hidden `color-picker` value, and clicks it programmatically. Both `input` and `change` call `applySelectedColor`, which rebuilds from that snapshot and writes a PNG data URL to the preview. Preserve the snapshot so live picker updates do not compound bucket matches.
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

- No automated checks exist for the tracked app. Confirm ID references still match with `grep -nE "picture-upload|picture-preview|palette-cubes|palette-hex|preview-area|color-picker" index.html src/main.js`.
- Load `index.html` and select an image. Test both a sprite with at most 256 colors and a photo-like image (quantized path): drag, wheel zoom, hover a cube, click a cube and pick a color, then replace the file and confirm the view and palette reset.
