export type PdfToolSlug =
  | 'merge'
  | 'split'
  | 'compress'
  | 'organise'
  | 'pdf-to-images'
  | 'images-to-pdf'
  | 'page-numbers'
  | 'invert'
  | 'crop'
  | 'rotate'
  | 'extract'
  | 'delete'
  | 'reorder'
  | 'margins'
  | 'add-blank'
  | 'remove-blank'
  | 'image-convert'
  | 'focus-timer';

export interface PdfToolMeta {
  slug: PdfToolSlug;
  title: string;
  description: string;
  category: 'Organise' | 'Optimize & Visual' | 'Convert' | 'Study Utility';
  modeLabel: 'Vector (Text Preserved)' | 'Local Raster' | 'Offline Utility';
}

export const PDF_TOOLS_CATALOG: PdfToolMeta[] = [
  { slug: 'merge', title: 'Merge PDF', description: 'Combine two or more PDFs into one clean document locally.', category: 'Organise', modeLabel: 'Vector (Text Preserved)' },
  { slug: 'split', title: 'Split PDF', description: 'Break a multi-page PDF into separate single-page PDFs.', category: 'Organise', modeLabel: 'Vector (Text Preserved)' },
  { slug: 'compress', title: 'Compress PDF', description: 'Optimize PDF structure with object streams and metadata cleanup.', category: 'Optimize & Visual', modeLabel: 'Vector (Text Preserved)' },
  { slug: 'organise', title: 'Organise PDF', description: 'Reorder, rotate, and drop pages quickly in one workspace.', category: 'Organise', modeLabel: 'Vector (Text Preserved)' },
  { slug: 'pdf-to-images', title: 'PDF to Images', description: 'Render every PDF page into crisp PNG or JPEG images.', category: 'Convert', modeLabel: 'Local Raster' },
  { slug: 'images-to-pdf', title: 'Images to PDF', description: 'Pack PNG and JPEG photos or scans into an A4 PDF.', category: 'Convert', modeLabel: 'Vector (Text Preserved)' },
  { slug: 'page-numbers', title: 'Add Page Numbers', description: 'Stamp clean vector page numbers in header or footer.', category: 'Optimize & Visual', modeLabel: 'Vector (Text Preserved)' },
  { slug: 'invert', title: 'Invert PDF', description: 'Convert dark lecture slides into light printable backgrounds.', category: 'Optimize & Visual', modeLabel: 'Local Raster' },
  { slug: 'crop', title: 'Crop PDF', description: 'Trim outer whitespace margins in millimetres from all pages.', category: 'Optimize & Visual', modeLabel: 'Vector (Text Preserved)' },
  { slug: 'rotate', title: 'Rotate PDF', description: 'Rotate all or selected pages by 90°, 180°, or 270°.', category: 'Organise', modeLabel: 'Vector (Text Preserved)' },
  { slug: 'extract', title: 'Extract PDF Pages', description: 'Save only the pages you need using ranges like 1-3, 5.', category: 'Organise', modeLabel: 'Vector (Text Preserved)' },
  { slug: 'delete', title: 'Delete PDF Pages', description: 'Remove unwanted cover, promo, or appendix pages.', category: 'Organise', modeLabel: 'Vector (Text Preserved)' },
  { slug: 'reorder', title: 'Reorder PDF Pages', description: 'Specify an exact custom page sequence (e.g., 3,1,2).', category: 'Organise', modeLabel: 'Vector (Text Preserved)' },
  { slug: 'margins', title: 'Add Margins', description: 'Add writing space and alternating binding gutter margins.', category: 'Optimize & Visual', modeLabel: 'Vector (Text Preserved)' },
  { slug: 'add-blank', title: 'Add Blank Pages', description: 'Insert blank note pages at start, end, or between pages.', category: 'Organise', modeLabel: 'Vector (Text Preserved)' },
  { slug: 'remove-blank', title: 'Remove Blank Pages', description: 'Detect and drop blank near-white pages locally.', category: 'Optimize & Visual', modeLabel: 'Vector (Text Preserved)' },
  { slug: 'image-convert', title: 'Image Conversion', description: 'Convert and resize PNG, JPEG, or WebP images offline.', category: 'Convert', modeLabel: 'Local Raster' },
  { slug: 'focus-timer', title: 'Focus Timer', description: 'Offline Pomodoro & custom countdown timer while studying.', category: 'Study Utility', modeLabel: 'Offline Utility' },
];

export function getPdfToolBySlug(slug: string): PdfToolMeta | undefined {
  return PDF_TOOLS_CATALOG.find((t) => t.slug === slug);
}
