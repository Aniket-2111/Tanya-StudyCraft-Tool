# 09 — Unknowns and Limitations

*Classification: Explicitly tracks `UN` (Unknown third-party internals) and technical constraints.*

## Unknown Third-Party Reference Details (`UN`)
- Exact proprietary server/client algorithms, native Android rasterisation libraries, live print pricing tables, fulfilment courier APIs, and internal file limits of the reference products were **not** inspected, scraped, or decompiled.

## StudyCraft Technical Limitations
1. **Rasterisation Trade-off for Pixel Filters**: Color inversion, smart dark-slide conversion, brightness, contrast, sharpness, B&W, grayscale, and background clearing modify page pixels via Canvas and therefore rasterise filtered pages (disclosed clearly in UI). Unfiltered N-up, merge, split, rotate, reorder, crop, margins, page numbers, and blank-page tools preserve vector text selection!
2. **PDF Compression**: Local `pdf-lib` optimization packs object streams and strips redundant metadata; it does not perform lossy JPEG2000/JBIG2 re-encoding of embedded raster images.
3. **Scanned PDFs**: Blank-page detection uses pixel luminance sampling on rendered canvases; OCR text recognition is not bundled offline.
4. **Print Studio Live Fulfilment**: Live PIN serviceability, real courier tracking, and payment checkout require an authorised external print-fulfilment provider API/account. Until configured, `/print` acts as a transparent estimate calculator and consent-gated handoff generator.
5. **Android Pixel Filters**: Pure JS `pdf-lib` vector imposition & manipulation run natively on Android; heavy pixel-filter rasterisation requires a native image/PDF module or WebView bridge in a future release.
6. **Hardware/SDK Limits**: Real Android device testing and APK compilation require an Android emulator/device and Expo EAS credentials.
7. **Notes-to-PDF Devanagari Fonts**: Built-in Helvetica supports WinAnsi characters; embedding custom Devanagari `.ttf` fonts is a planned enhancement.
