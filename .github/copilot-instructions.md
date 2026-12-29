# Copilot Instructions

## Project Overview

This is a Jekyll-based interactive math visualization site powered by **JSXGraph** (`JXG`) and a shared global helper library exposed at `window.GardenJXG` (`assets/js/jxg-theme.js`). Interactive widgets live in `assets/js/` (for example, `assets/js/mod10-functions.js`, `assets/js/binary-operators.js`, `assets/js/integers-number-line.js`, `assets/js/single-apple-basket.js`, and `assets/js/scales-addition.js`).

## Build and Preview

From the repository root, install the Ruby dependencies if needed, then build the site, generate the Pagefind search index, and start the local server:

```sh
bundle install
bundle exec jekyll build &&
  npx -y pagefind --site _site &&
  bundle exec jekyll serve --skip-initial-build
```

The site is served at `http://127.0.0.1:4000`. Run the Jekyll build and Pagefind indexing steps again after content changes so search reflects the latest generated pages.

## Visual UI Verification

- For frontend changes, verify the generated site in a browser at the reference viewport when one is provided.
- Run Pagefind after each Jekyll build before checking the search UI; Jekyll alone does not generate the Pagefind assets.
- Inspect the real generated page rather than relying on injected CSS or markup for final verification.
- If a build or preview is blocked, report the exact error and distinguish missing generated assets from a styling defect. Check the installed Ruby and Bundler against `Gemfile.lock` rather than changing dependency files to bypass a local version mismatch.

## Module Structure & Initialization

- Wrap every widget script in `document.addEventListener("DOMContentLoaded", () => { ... });` with a `const containerId = "...";` string matching the target element ID.
- Provide pulsating brightness halos to sequentially guide user attention to each interactable item.
- Guard early at the top of the handler:
  `if (!container || typeof JXG === "undefined" || !window.GardenJXG) return;`
- Prefer `new Array(...)` over bracket array literals when constructing JSXGraph coordinate pairs, bounding boxes, and indexed arrays, and update pre-sized arrays via `.splice(index, 1, value)` and `.at(index)` to match existing module style.
- Keep `const` declarations and code formatting compatible with Prettier.

## `window.GardenJXG` Helpers

Use existing `GardenJXG` helpers instead of duplicating boilerplate:

- `GardenJXG.getPalette()` — Returns `{ active, dimmed }` theme tokens from `window.JXG_THEME` with dark-mode fallbacks. Merge local `DARK_THEME` defaults safely (`{ ...DARK_THEME.active, ...(basePalette.active || {}) }`).
- `GardenJXG.createColorGetter(PALETTE)` — Returns a helper `getColors(isDimmed)` for resolving active vs. dimmed colors.
- `GardenJXG.createBoard(containerId, boundingbox, width, height, extraOptions)` — Initializes a fixed JSXGraph board (`axis: false`, `showNavigation: false`, `showCopyright: false`, pan/zoom disabled) and resizes the container. Match bounding-box aspect ratio to pixel dimensions so circles stay geometrically round (for example, `10.66 / 9.825` for `380 x 350`).
- `GardenJXG.createText(board, coords, content, role, overrides)` — Creates fixed text using `GardenJXG.FONTS` presets (`equation`, `operator`, `title`, `badge`, `control`, `caption`) and `GardenJXG.FONT_FAMILY`.
- `GardenJXG.onTap(node, handler)` — Attaches pointer tap handling with `cursor: pointer` and a 10px movement threshold.
- `GardenJXG.placeOverlay(board, container, element, x, y)` — Positions HTML overlay controls relative to board coordinates.
- `GardenJXG.createResetButton(board, PALETTE, coords, onReset)` — Adds a standardized board reset control.
- `GardenJXG.enableNativeScroll(containerId)` — Keeps native browser scrolling enabled on board wrappers.
- `GardenJXG.registerPulse(el, { min, max, offset })` / `GardenJXG.unregisterPulse(el)` — Syncs JSXGraph element `fillOpacity` with the 1800ms CSS `jxg-basket-pulse` ease-in-out animation via `document.timeline`.

## Dark Theme & Color Palette

Use the established dark palette across boards, SVG roots (`board.renderer.svgRoot.style.backgroundColor`), overlays, and controls:

- Surfaces & text: `pageBg: "#181a1b"`, `bg: "#202324"`, `border: "#3a3e41"`, `primary: "#e8e6e3"`, `subtext: "#9e9689"` (dimmed: `bg: "#181a1b"`, `border: "#2c2f31"`, `primary: "#57534e"`, `subtext: "#44403c"`).
- Accents: `blue: "#3391ff"`, `amber: "#e5a93c"`, `appleFill: "#e05252"`, `appleStroke: "#9e2a2b"`, `leafFill: "#52b788"`, `leafStroke: "#2d6a4f"`, `purple: "#a78bfa"`, `teal: "#2dd4bf"`, `pink: "#f472b6"`, `coral: "#fb923c"`.
- For dark symbol labels placed on bright accents or rainbow points, use `#111315`.

## Controls, Accessibility & Animation

- Build Firefox-safe custom stepper controls (`role="button"`, `aria-label`, `aria-disabled`, `user-select: none`) wired through `GardenJXG.onTap`, using `style.setProperty(..., "important")` when stylesheet overrides would otherwise hide button styles.
- Visually dim disabled controls (`opacity`, dimmed background/border/text colors, and `cursor: not-allowed`), such as blocking negative exponents when `opSelect.value === "^"`.
- Auto-apply valid control changes immediately (`input`, `keyup`, `change`, `Enter`), validate inputs before updating state, and report invalid input messages cleanly in the board status caption.
- Cancel any in-flight `requestAnimationFrame` before starting a new transition, wrap per-frame JSXGraph position updates in `board.suspendUpdate()` / `board.unsuspendUpdate()`, and use cubic ease-in-out timing.
