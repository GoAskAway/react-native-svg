# @goaskaway/react-native-svg

GoAskAway's fork of [`react-native-svg`](https://github.com/software-mansion/react-native-svg), based on **v15.15.5**.

## 15.15.5-goaskaway.3

- **SVG XML** parses escaped quotes in Mermaid font names and preserves semicolons and colons inside quoted strings and CSS functions.
- **Apple Fabric** preserves text coordinates with units such as `1em` and `25%`, fixing misplaced Mermaid Gantt dates on macOS.
- **Windows Fabric** keeps text visible when a child span inherits its font size.

Regenerate native code and rebuild the app when upgrading. Windows Fabric still requires numeric text offsets.

## 15.15.5-goaskaway.2

- **macOS** keeps masked D2 lines aligned with their arrowheads at fractional scales. Filter crops and offsets now apply the device transform once.
- **iOS and macOS** resolve percentage `dy` against the viewport height in `feOffset`.
- **Windows Fabric and Paper** support a single `feOffset` on `SourceGraphic` with rectangular clipping. JSX and SVG XML can specify the filter directly or through styles. Fabric also clips separately drawn text and markers.
- **Android** keeps its existing native implementation.

On Windows, define the filter inside the SVG. Use a viewBox or numeric viewport dimensions for percentages. Object bounds are available for rectangles, images, circles and ellipses. For paths and groups, set `filterUnits="userSpaceOnUse"` and keep `primitiveUnits="userSpaceOnUse"`. General filter chains and Fabric SVG masks remain unsupported.

## Changes vs. upstream

### Windows (Fabric renderer)

1. **Text** — D2D1's `ID2D1SvgDocument` ignores `text` / `tspan`, so all diagram text was missing; text is now drawn on top with DirectWrite (font, size, weight, textAnchor, `dominant-baseline`).
2. **Nested `<svg>`** — the inner svg's viewBox/width/height were never applied (d2 emits nested svgs), clipping diagram edges; they are now set and their transform accumulates into the text transform.
3. **Arrowheads** — D2D1 ignores `<marker>` as well, so arrowheads were missing; markers are now collected and drawn manually following SVG marker semantics (`refX/refY`, `markerUnits`, `orient`, viewBox mapping).

### Apple platforms (iOS / macOS / tvOS / visionOS)

4. **`<marker>` is no longer painted as content** — markers are definitions, and d2/mermaid emit theirs outside `<defs>`, which used to paint stray arrowheads at the canvas origin.
5. **`mask` / `clipPath` that are direct `<svg>` children** — still registered, but no longer painted over the diagram (d2's mask used to cover the connection lines).
6. **Mask / filter offscreen bitmaps** — now sized and placed correctly; masked content (e.g. d2's connection lines) used to be drawn outside the bitmap and vanished. The placement is derived from the content's bounding box, which also handles UIKit's flipped CTM (iOS).

## Usage

Drop-in replacement for `react-native-svg`:

```bash
npm install @goaskaway/react-native-svg@goaskaway
```

Windows Fabric hosts additionally need to build `RNSVG.dll` from the package's `windows/` directory.

See [CHANGE.md](./CHANGE.md) for detailed root-cause write-ups and build notes.
