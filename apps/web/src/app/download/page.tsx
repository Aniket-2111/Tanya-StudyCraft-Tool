import Link from 'next/link';
import { ShieldCheck, Smartphone, Terminal } from 'lucide-react';

export default function DownloadPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-fade-in">
      <div>
        <span className="sc-badge bg-neutral-100 text-neutral-900 dark:bg-neutral-900/60 dark:text-neutral-400">
          <Smartphone className="h-3.5 w-3.5" /> React Native + Expo Android App
        </span>
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Download Android Application</h1>
        <p className="text-sm text-neutral-500">
          Built from the same shared monorepo with device-local storage and native Android sharing.
        </p>
      </div>

      <div className="sc-card space-y-4 p-6 text-sm text-neutral-600 dark:text-neutral-300">
        <p>
          <strong>Important:</strong> Vercel hosts the <em>website</em> (`apps/web`). The installable Android <strong>APK / AAB</strong> is compiled separately using <strong>Expo EAS</strong> (`apps/mobile/eas.json`).
        </p>
        <div className="rounded-xl bg-neutral-950 p-4 font-mono text-xs text-neutral-100">
          <p className="flex items-center gap-1.5 text-neutral-400">
            <Terminal className="h-3.5 w-3.5" /> Build Preview APK (sideload for friends):
          </p>
          <p className="mt-2">cd apps/mobile</p>
          <p>npx eas-cli login</p>
          <p>npx eas-cli build -p android --profile preview</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-900 dark:text-neutral-400">
          <ShieldCheck className="h-4 w-4" />
          No Play Store account or backend database required for local-first study features.
        </div>
        <Link href="/flow" className="sc-btn-primary">Or Use Web FLOW Studio Right Now</Link>
      </div>
    </div>
  );
}
