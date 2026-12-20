# 04 — PDF Tools Specification (18 Dedicated Pages)

*Classification: Independently designed (`ID`) implementations covering publicly documented (`PD`) student PDF utility categories.*

| # | Route | Tool | Processing Mode | Engine |
|---|---|---|---|---|
| 1 | `/tools-pdf/merge` | Merge PDF | Local vector-preserving | `pdf-lib` |
| 2 | `/tools-pdf/split` | Split PDF | Local vector-preserving | `pdf-lib` |
| 3 | `/tools-pdf/compress` | Compress PDF | Local object-stream optimization (honest disclaimer) | `pdf-lib` |
| 4 | `/tools-pdf/organise` | Organise PDF | Local vector-preserving | `pdf-lib` + `pdfjs-dist` |
| 5 | `/tools-pdf/pdf-to-images` | PDF to Images | Local raster PNG/JPEG export | `pdfjs-dist` canvas |
| 6 | `/tools-pdf/images-to-pdf` | Images to PDF | Local image embedding | `pdf-lib` |
| 7 | `/tools-pdf/page-numbers` | Add Page Numbers | Local vector text stamp | `pdf-lib` |
| 8 | `/tools-pdf/invert` | Invert PDF | Local raster pixel invert (smart dark-slide option) | `pdfjs-dist` + canvas + `pdf-lib` |
| 9 | `/tools-pdf/crop` | Crop PDF | Local vector cropBox update | `pdf-lib` |
| 10 | `/tools-pdf/rotate` | Rotate PDF | Local vector rotation | `pdf-lib` |
| 11 | `/tools-pdf/extract` | Extract PDF Pages | Local vector page copy | `pdf-lib` |
| 12 | `/tools-pdf/delete` | Delete PDF Pages | Local vector page filter | `pdf-lib` |
| 13 | `/tools-pdf/reorder` | Reorder PDF Pages | Local vector reorder | `pdf-lib` |
| 14 | `/tools-pdf/margins` | Add Margins | Local vector re-layout with binding gutter | `pdf-lib` |
| 15 | `/tools-pdf/add-blank` | Add Blank Pages | Local vector blank insertion | `pdf-lib` |
| 16 | `/tools-pdf/remove-blank` | Remove Blank Pages | Local luminance analysis + vector removal | `pdfjs-dist` canvas + `pdf-lib` |
| 17 | `/tools-pdf/image-convert` | Image Conversion | Local PNG/JPEG/WebP conversion & resize | HTML Canvas |
| 18 | `/tools-pdf/focus-timer` | Focus Timer | Local offline Pomodoro / countdown | React state |

Every tool runs 100% locally in the browser with zero document uploads, file validation, progress state, download action, and error recovery.
