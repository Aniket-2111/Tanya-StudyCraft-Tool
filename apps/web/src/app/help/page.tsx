import Link from 'next/link';

export default function HelpPage() {
  const steps = [
    { step: '1', title: 'Upload or pick your PDF locally', desc: 'Open FLOW Studio or any PDF Tool and drag-and-drop your lecture slides or notes. Files stay on your device.' },
    { step: '2', title: 'Select, reorder & enhance pages', desc: 'Select/invert pages, drag to reorder, duplicate, reverse, rotate, or apply dark-slide inversion, grayscale, B&W, brightness, contrast, and exposure.' },
    { step: '3', title: 'Choose slides per page', desc: 'Pick 1, 2, 3, 4, 6, 8, 9, 12, or 16 slides per sheet (or custom rows × columns), paper size (A4, A3, Letter), arrangement, margins, and binding gutter.' },
    { step: '4', title: 'Preview & export verified PDF', desc: 'Inspect Before/After and Sheet Preview, then export. StudyCraft re-checks the generated PDF before downloading.' },
    { step: '5', title: 'Optional: Print Studio', desc: 'Generate a transparent cost estimate and hand off via WhatsApp or downloadable order spec only after giving explicit consent.' },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Help &amp; Tutorials</h1>
        <p className="text-sm text-neutral-500">Quick guide to using StudyCraft locally without creating an account.</p>
      </div>
      <div className="space-y-3">
        {steps.map((s) => (
          <div key={s.step} className="sc-card flex gap-4 p-5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-neutral-950 text-xs font-bold text-white dark:bg-white dark:text-neutral-950">
              {s.step}
            </span>
            <div>
              <h2 className="text-sm font-semibold">{s.title}</h2>
              <p className="mt-1 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">{s.desc}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href="/flow" className="sc-btn-primary">Open FLOW Studio</Link>
        <Link href="/tools-pdf" className="sc-btn-secondary">Browse PDF Tools</Link>
        <Link href="/faq" className="sc-btn-secondary">Read FAQ</Link>
      </div>
    </div>
  );
}
