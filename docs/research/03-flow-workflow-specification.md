# 03 — Flow Studio Workflow Specification

*Classification: Independently designed (`ID`) to satisfy publicly documented (`PD`) slide-to-print workflows.*

## End-to-End Local Pipeline
1. **Input**: Drag-and-drop or file picker accepting one or more `.pdf` files (`%PDF-` magic-byte check, configurable local safety limit). Source buffers are never mutated.
2. **Inspection & Thumbnails**: `pdfjs-dist` renders low-resolution lazy thumbnails on demand; `pdf-lib` reads page counts and dimensions.
3. **Page Graph Operations**:
   - Select / deselect / select all / invert selection
   - Rotate (`+90°` / `-90°` / `180°`)
   - Delete / restore pages
   - Drag-and-drop reordering across merged inputs
4. **Filter Pipeline** *(explicitly warns when rasterisation is required)*:
   - Presets: Original, Smart Dark-Slide, Ink-Saver White, Crisp B&W, Soft Grayscale, High-Contrast Notes
   - Manual sliders: Invert, Smart Dark-Slide auto-detect, White-Background boost, Grayscale, B&W threshold, Brightness, Contrast, Sharpness (3×3 unsharp convolution), Background Clearing threshold
   - Preview: Toggle Original vs Processed and Side-by-Side comparison
5. **Sheet Imposition & Layout**:
   - Pages per sheet: `1, 2, 4, 6, 8, 10, 12, 16` or custom `rows × cols`
   - Orientation: Portrait / Landscape
   - Paper: A4, Letter, Legal, Custom (mm)
   - Margins (top/right/bottom/left in mm) + Binding gutter offset (left on odd / right on even pages)
   - Optional sheet page numbers (`Page X of Y`)
6. **Export & Recovery**:
   - **Vector-preserving fast path**: When no pixel filters are active, `pdf-lib` embeds original PDF pages (`embedPage`) so text selection and vector sharpness stay intact!
   - **Filtered high-DPI path**: When pixel filters are enabled, pages render at selectable DPI (`120 / 150 / 200 DPI`) via canvas, apply pixel pipeline, and compose onto sheets with explicit progress & Cancel button (`AbortController`).
   - Object URLs are revoked after download to avoid memory leaks.
