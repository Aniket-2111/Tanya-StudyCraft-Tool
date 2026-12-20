import type { Metadata } from 'next';
import './globals.css';
import { StudyCraftProvider } from '@/components/StudyCraftProvider';
import { AppShell } from '@/components/AppShell';

export const metadata: Metadata = {
  title: 'STUDYCRAFT — Free, Privacy-First Student Learning Platform',
  description:
    'A local-first, zero-database student workspace for notes, PDFs, quizzes, flashcards, study planning, collaboration packs, student tools, and optional AI tutoring.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans">
        <StudyCraftProvider>
          <AppShell>{children}</AppShell>
        </StudyCraftProvider>
      </body>
    </html>
  );
}
