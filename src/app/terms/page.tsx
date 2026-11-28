import Link from "next/link";

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-canvas px-6 py-16 text-ink">
      <div className="mx-auto max-w-2xl space-y-6">
        <Link href="/" className="font-mono text-xs text-accent hover:underline">
          ← Back to ContentApp
        </Link>
        <h1 className="font-serif text-5xl">Terms of Service</h1>
        <p className="text-sm text-subtle">Last updated: November 2026</p>
        <div className="space-y-4 text-sm leading-relaxed text-muted">
          <p>
            By accessing ContentApp, you confirm that you have the necessary
            rights to all text, audio, and media you generate or upload through
            the platform.
          </p>
          <p>
            You retain full ownership and commercial rights to the videos you
            export. You agree not to abuse API quotas, attempt unauthorized
            scraping, or generate harmful or non-consensual content.
          </p>
          <p>
            Paid subscriptions may be canceled at any time before the next
            billing cycle.
          </p>
        </div>
      </div>
    </main>
  );
}