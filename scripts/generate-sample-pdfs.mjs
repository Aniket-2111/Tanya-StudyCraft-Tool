import fs from 'node:fs';
import path from 'node:path';
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';

const OUT_DIR = path.join(process.cwd(), 'tmp', 'sample-pdfs');
fs.mkdirSync(OUT_DIR, { recursive: true });

async function buildSample(name, builder) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  await builder(doc, font);
  const bytes = await doc.save();
  fs.writeFileSync(path.join(OUT_DIR, name), bytes);
  console.log(`Generated ${path.join('tmp/sample-pdfs', name)} (${bytes.byteLength} bytes)`);
}

await buildSample('dark-slides.pdf', (doc, font) => {
  for (let i = 1; i <= 6; i++) {
    const p = doc.addPage([640, 360]);
    p.drawRectangle({ x: 0, y: 0, width: 640, height: 360, color: rgb(0.08, 0.1, 0.16) });
    p.drawText(`Dark Lecture Slide ${i}`, { x: 48, y: 260, size: 28, font, color: rgb(0.95, 0.96, 1) });
    p.drawText('Key takeaway: study smart with StudyCraft FLOW.', { x: 48, y: 190, size: 16, font, color: rgb(0.7, 0.8, 1) });
  }
});

await buildSample('white-slides.pdf', (doc, font) => {
  for (let i = 1; i <= 4; i++) {
    const p = doc.addPage([640, 360]);
    p.drawRectangle({ x: 0, y: 0, width: 640, height: 360, color: rgb(1, 1, 1) });
    p.drawText(`White Slide ${i}`, { x: 48, y: 260, size: 28, font, color: rgb(0.1, 0.12, 0.2) });
  }
});

await buildSample('mixed-with-blank-and-rotated.pdf', (doc, font) => {
  const p1 = doc.addPage([595, 842]);
  p1.drawText('Page 1 - Selectable Text (Portrait)', { x: 48, y: 780, size: 18, font });
  doc.addPage([595, 842]); // Blank page
  const p3 = doc.addPage([595, 842]);
  p3.drawRectangle({ x: 0, y: 0, width: 595, height: 842, color: rgb(0.05, 0.05, 0.1) });
  p3.drawText('Page 3 - Dark & Rotated 90', { x: 48, y: 400, size: 20, font, color: rgb(1, 1, 1) });
  p3.setRotation(degrees(90));
  const p4 = doc.addPage([300, 600]);
  p4.drawText('Unusual Tall Page', { x: 30, y: 300, size: 16, font });
});
