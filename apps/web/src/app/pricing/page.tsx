import Link from 'next/link';
import { CheckCircle2, ShieldCheck } from 'lucide-react';

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-fade-in">
      <div>
        <span className="sc-badge bg-neutral-100 text-neutral-900 dark:bg-neutral-900/60 dark:text-neutral-400">
          <ShieldCheck className="h-3.5 w-3.5" /> ₹0 Forever for Local Study Tools
        </span>
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Free Access &amp; Transparent Costs</h1>
        <p className="text-sm text-neutral-500">No subscriptions, no login walls, no ads, and no processing credits for ordinary document tools.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="sc-card space-y-3 border-neutral-300 p-6 dark:border-neutral-700">
          <h2 className="text-lg font-bold">Core Platform — ₹0 Free</h2>
          <ul className="space-y-2 text-sm text-neutral-600 dark:text-neutral-300">
            {[
              'FLOW Studio (dark-slide cleanup, filters, 1–16 up imposition)',
              'All 18 dedicated PDF Tools with zero page caps or credits',
              'Notes Studio, Subjects, Planner, Quizzes, Flashcards & Study Rooms',
              'Student Tools (scientific calculator, GPA, units, citations, timers)',
              'Zero advertising and zero mandatory registration',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-neutral-700" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <Link href="/flow" className="sc-btn-primary mt-2">Open FLOW Studio</Link>
        </div>

        <div className="sc-card space-y-3 p-6">
          <h2 className="text-lg font-bold">Optional External Services</h2>
          <p className="text-sm text-neutral-600 dark:text-neutral-300">
            Two optional areas involve real-world costs outside your browser:
          </p>
          <ul className="list-disc space-y-2 pl-5 text-sm text-neutral-600 dark:text-neutral-300">
            <li>
              <strong>Physical Print Studio:</strong> Printing, paper, binding, and courier delivery are quoted separately by your chosen print shop or authorised provider.
            </li>
            <li>
              <strong>Optional AI Tutor:</strong> StudyCraft never charges students, though external AI APIs may impose usage fees and rate limits on whoever hosts the AI key.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
