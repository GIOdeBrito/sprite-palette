# AGENTS.md

## Project

- Sprite viewer: one static page where the user selects an image and sees it previewed.
- No build system, package manifest, tests, lint, or typecheck config exists. Open `index.html` directly; all asset paths are relative.
- Fixed layout: page in `index.html`, CSS only in `styles/`, JS only in `src/main.js`. Do not add frameworks, a bundler, or server upload.

## Wiring

- Keep the element IDs in sync across `index.html` and `src/main.js`: `picture-upload`, `picture-preview`, `palette-cubes`, `palette-hex`, `preview-area`, and `color-picker`.
- `src/main.js` shows the selected file through an object URL and revokes the previous URL on replacement. Preserve both behaviors.
- The preview image starts with the `hidden` attribute. Never give it an author `display` value such as `block`, since that overrides `hidden` and exposes an empty broken frame.

## Design

- Settled direction: white page background, minimal visible text, blue skeuomorphic styling confined to the file input, its button, and the preview frame.
- Keep the skeuomorphic cues on the controls: gradient, bevel highlights, drop shadow, pressed active state, and visible focus outline.
- Sprites must render pixel perfect: keep `image-rendering: pixelated` and the fixed preview width in `styles/styles.css`.
- Layout is controls on the left, preview centered, palette cubes on the right. Cube size shrinks as palette count grows; preserve that adaptive sizing in `src/main.js`. Palette order is neutrals first, then hue families, darkest to lightest within each family. Hovering a cube shows its hex value in the palette readout. Clicking a cube opens the native color picker and recolors every matching pixel in the image.
- The preview supports move and zoom through dragging and wheel. The view transform uses translate and scale and resets whenever a new image is selected.

## Style

- Existing files use tabs for indentation and Allman braces. Match them instead of reformatting.
- Use single line comments only. Keep the page minimal; do not reintroduce decorative panels, extra copy, or explanatory text.

## Verify

- No automated checks exist. After an edit, confirm ID references still match with `grep -n "picture-" index.html src/main.js`, then load `index.html` and select an image.
