import Link from "next/link";

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-canvas px-6 py-16 text-ink">
      <div className="mx-auto max-w-2xl space-y-6">
        <Link href="/" className="font-mono text-xs text-accent hover:underline">
          ← Back to ContentApp
        </Link>
        <h1 className="font-serif text-5xl">Privacy Policy</h1>
        <p className="text-sm text-subtle">Last updated: November 2026</p>
        <div className="space-y-4 text-sm leading-relaxed text-muted">
          <p>
            ContentApp is a web-based 2D short-form video creation studio. We
            collect only the account details required to authenticate your
            workspace (such as your email address and basic profile info when
            signing in with Google).
          </p>
          <p>
            Scripts, scene configurations, and rendered videos belong solely to
            you. If you connect a YouTube or Instagram account, OAuth tokens are
            used exclusively to upload videos you explicitly choose to publish
            and are never shared with third parties.
          </p>
          <p>
            ContentApp strictly prohibits the creation or distribution of
            non-consensual intimate imagery (NCII), illegal content, or
            deceptive impersonation media.
          </p>
        </div>
      </div>
    </main>
  );
}