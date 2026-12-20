import Link from 'next/link';
import { HeartHandshake, ShieldCheck } from 'lucide-react';

export default function SupportPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-5 animate-fade-in">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Support STUDYCRAFT</h1>
      <div className="sc-card space-y-4 p-6 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
        <div className="flex items-center gap-2 text-neutral-900 dark:text-neutral-400">
          <HeartHandshake className="h-6 w-6" />
          <span className="font-bold">Keep Student Tools Free &amp; Ad-Free</span>
        </div>
        <p>
          The best way to support StudyCraft is sharing it with classmates, reporting bugs, contributing translations (Hindi, Marathi, or new languages), or helping test on different Android devices.
        </p>
        <div className="rounded-xl bg-neutral-100 p-4 text-xs text-neutral-900 dark:bg-neutral-900/30 dark:text-neutral-200">
          <ShieldCheck className="mr-1.5 inline h-4 w-4" />
          No payment SDKs or donation trackers are bundled automatically. All core features remain free regardless of support.
        </div>
        <Link href="/download" className="sc-btn-primary">Get the Android App</Link>
      </div>
    </div>
  );
}
