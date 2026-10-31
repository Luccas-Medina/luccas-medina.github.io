# PlayStore Screenshot Gen

A browser-based batch generator for localized Play Store screenshots. It is a
JavaScript port of the `image_text_overlay.py` script, wrapped in a small
studio UI with live preview, simple image edits and ZIP export.

Everything runs locally in the browser. Images are read with the File API,
rendered on `<canvas>` and packed into a ZIP in memory — nothing is uploaded.

## Features

- **Batch generation**: every selected image × every valid translation.
- **Translations sidebar**: add rows manually, duplicate/remove them, or paste
  many at once (`LANG=text`, `LANG|text`, tab-separated, JSON or a `.txt`/`.json`
  file).
- **Live preview**: click a translation row or use the toolbar selector to
  experiment before generating.
- **Styles**: `gradient`, `card`, `pill`, `glass`, `marker`, `outline`.
- **Themes**: auto, dark, light, glass and accent.
- **Placement**: 9 anchors, margin, max width/height, offset, font size,
  opacity, drop shadow.
- **Script-aware fonts**: Latin languages use Inter; Arabic, Cyrillic, Indic,
  CJK, Thai, Hebrew and others automatically use the matching Noto family.
- **Simple image edits**: brightness, contrast, saturation, blur, rotate 90°,
  flip horizontal/vertical and a background color for transparent images.
- **Outputs**: PNG, JPG or WebP. Download the current preview individually or
  generate the full batch and download individual files or a single ZIP.
- **ZIP writer**: a tiny store-only ZIP implementation is included, so no
  external ZIP library is required.

## How to use

1. Add one or more images (button, drag & drop, or `Ctrl`/`Cmd` + `V`).
2. Fill in the translations on the left. The language code is used for the
   output filename and for choosing the font.
3. Adjust style, theme, position and image edits on the right.
4. Use the **Prévia** selector to preview each translation.
5. Click **Gerar lote**. The results appear below the preview; download each
   file individually or click **Baixar ZIP**.

`Ctrl`/`Cmd` + `Enter` triggers batch generation.

## Output naming

Files are named `image-slug-language-slug.ext` (for example
`home-screen-pt-br.png`). Duplicate names get a numeric suffix.

## Implementation notes

- The layout engine is a direct port of the Python script's `wrap_text`,
  `measure`, `fit_layout` and `place_badge` functions.
- Theme resolution (`auto`, `dark`, `light`, `glass`, `accent`) matches the
  original logic, including the marker style's accent-contrast text.
- The badge region's luminance is sampled from the edited image so the `auto`
  theme can choose a readable panel/text pair.
- Canvas rendering happens at full resolution for downloads and at up to
  1600 px on the longest side for the live preview.
- The ZIP is stored (no compression) because PNG/JPG/WebP files are already
  compressed. UTF-8 filenames are supported.

## Files

- `index.html` — page structure and controls.
- `styles.css` — studio layout and responsive styles.
- `app.js` — rendering, translation parsing, image handling and ZIP writer.
