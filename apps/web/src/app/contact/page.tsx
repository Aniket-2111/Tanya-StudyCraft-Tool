import Link from 'next/link';
import { Mail, MessageSquare } from 'lucide-react';

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-5 animate-fade-in">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Contact</h1>
      <div className="sc-card space-y-4 p-6 text-sm text-neutral-600 dark:text-neutral-300">
        <p>
          STUDYCRAFT does not collect contact form submissions into a hidden database. When hosting publicly, configure your preferred public support email or repository issue tracker below.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-neutral-50 p-4 dark:bg-neutral-800/60">
            <Mail className="h-5 w-5 text-neutral-700" />
            <p className="mt-2 font-semibold text-neutral-900 dark:text-white">Project Owner Email</p>
            <p className="mt-1 text-xs">Configure your public email in deployment docs before launch.</p>
          </div>
          <div className="rounded-xl bg-neutral-50 p-4 dark:bg-neutral-800/60">
            <MessageSquare className="h-5 w-5 text-neutral-700" />
            <p className="mt-2 font-semibold text-neutral-900 dark:text-white">Bug Reports &amp; Ideas</p>
            <p className="mt-1 text-xs">Use your GitHub repository Issues page so improvements stay transparent.</p>
          </div>
        </div>
        <Link href="/faq" className="sc-btn-secondary">Read FAQ First</Link>
      </div>
    </div>
  );
}
