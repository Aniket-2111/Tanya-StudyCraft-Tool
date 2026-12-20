export default function FaqPage() {
  const items = [
    { q: 'Are my PDFs uploaded to a server in FLOW Studio or PDF Tools?', a: 'No. Every PDF operation in FLOW Studio and all 18 PDF Tools runs locally inside your browser using PDF.js, pdf-lib, and HTML Canvas.' },
    { q: 'Do I need to create an account or pay anything?', a: 'No mandatory registration, no ads, no processing credits, and no subscription fees for ordinary study and PDF features.' },
    { q: 'Why does applying dark-slide filters warn about rasterisation?', a: 'Pixel filters (invert, brightness, contrast, B&W, sharpness, background clearing) modify image pixels. Turning filters off keeps vector text sharp and selectable.' },
    { q: 'How do I study together with friends without a database?', a: 'Use Shared Resources to export portable .studycraft-pack.json files, QR codes, or WhatsApp invite messages and import them on your friend’s device.' },
    { q: 'Does Vercel host the Android APK?', a: 'No. Vercel hosts the Next.js website and optional /api/ai route. The Android APK/AAB is built separately with Expo EAS.' },
    { q: 'Are Print Studio prices live?', a: 'Until an authorised fulfilment provider is connected, Print Studio displays transparent illustrative estimates and exports a handoff spec sheet rather than a fake checkout.' },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-5 animate-fade-in">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Frequently Asked Questions</h1>
      <div className="space-y-3">
        {items.map((item) => (
          <div key={item.q} className="sc-card p-5">
            <h2 className="text-sm font-bold text-neutral-900 dark:text-white">{item.q}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">{item.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
