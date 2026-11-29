"use client";

import { useState, RefObject } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface AuthCardProps {
  emailInputRef: RefObject<HTMLInputElement | null>;
  selectedPlan: string | null;
  onClearPlan: () => void;
}

export function AuthCard({
  emailInputRef,
  selectedPlan,
  onClearPlan,
}: AuthCardProps) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [magicLinkSent, setMagicLinkSent] = useState(false);
  const [loadingProvider, setLoadingProvider] = useState<"google" | "email" | null>(null);

  const getCallbackUrl = () => {
  if (selectedPlan) {
    document.cookie = `contentapp_pending_plan=${encodeURIComponent(selectedPlan)}; path=/; max-age=600; SameSite=Lax; Secure`;
  }
  return `${window.location.origin}/auth/callback`;
};

  const handleGoogleSignIn = async () => {
    const supabase = createClient();
    setLoadingProvider("google");
    setError(null);

    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: getCallbackUrl(),
      },
    });

    if (oauthError) {
      setError(oauthError.message);
      setLoadingProvider(null);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(trimmed)) {
      setError("Enter a valid email address to continue.");
      emailInputRef.current?.focus();
      return;
    }

    const supabase = createClient();
    setLoadingProvider("email");
    setError(null);
    const { error: otpError } = await supabase.auth.signInWithOtp({
      email: trimmed,
      options: {
        emailRedirectTo: getCallbackUrl(),
        data: {
          interested_plan: selectedPlan ?? "Starter",
        },
      },
    });

    setLoadingProvider(null);

    if (otpError) {
      setError(otpError.message);
      return;
    }

    setMagicLinkSent(true);
  };

  if (magicLinkSent) {
    return (
      <div className="w-full max-w-md rounded-2xl border border-ink/10 bg-surface/90 p-6 shadow-2xl shadow-black/40">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
          <div className="space-y-2">
            <h3 className="font-serif text-2xl text-ink">Check your inbox</h3>
            <p className="text-sm leading-relaxed text-muted">
              We sent a sign-in link to <strong className="text-ink">{email}</strong>.
              Click it to open your ContentApp studio.
            </p>
            <button
              type="button"
              onClick={() => {
                setMagicLinkSent(false);
                setError(null);
              }}
              className="mt-2 cursor-pointer text-xs text-accent underline underline-offset-4 hover:text-sand"
            >
              Use a different email
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md rounded-2xl border border-ink/10 bg-surface/90 p-6 shadow-2xl shadow-black/40">
      {selectedPlan && (
        <div className="mb-4 flex items-center justify-between rounded-lg border border-accent/30 bg-accent/10 px-3 py-2 text-xs text-sand">
          <span>
            Early access tier: <strong className="font-medium text-ink">{selectedPlan}</strong>
          </span>
          <button
            type="button"
            onClick={onClearPlan}
            aria-label="Clear selected plan"
            className="cursor-pointer text-muted hover:text-ink"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Google OAuth Button */}
      <button
        type="button"
        onClick={handleGoogleSignIn}
        disabled={loadingProvider !== null}
        className="flex w-full cursor-pointer items-center justify-center gap-3 rounded-xl border border-ink/15 bg-elevated px-4 py-3 text-sm font-medium text-ink transition-colors hover:border-ink/30 hover:bg-elevated/80 disabled:opacity-60"
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#EA4335"
            d="M12 5.04c1.94 0 3.51.68 4.75 1.81l3.51-3.51C18.14 1.38 15.32 0 12 0 7.31 0 3.25 2.69 1.25 6.63l4.11 3.19C6.34 6.89 8.95 5.04 12 5.04z"
          />
          <path
            fill="#4285F4"
            d="M23.49 12.27c0-.86-.08-1.69-.22-2.49H12v4.71h6.44c-.28 1.49-1.12 2.75-2.38 3.6l3.84 2.98c2.25-2.07 3.59-5.13 3.59-8.8z"
          />
          <path
            fill="#FBBC05"
            d="M5.36 14.18c-.25-.74-.39-1.53-.39-2.34s.14-1.6.39-2.34L1.25 6.31C.45 7.91 0 9.7 0 11.84s.45 3.93 1.25 5.53l4.11-3.19z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.84-2.98c-1.07.72-2.44 1.14-4.11 1.14-3.05 0-5.66-1.85-6.64-4.78l-4.11 3.19C3.25 21.31 7.31 24 12 24z"
          />
        </svg>
        {loadingProvider === "google" ? "Redirecting to Google..." : "Continue with Google"}
      </button>

      {/* Divider */}
      <div className="my-4 flex items-center gap-3">
        <div className="h-px flex-1 bg-ink/10" />
        <span className="font-mono text-[11px] uppercase tracking-widest text-subtle">or</span>
        <div className="h-px flex-1 bg-ink/10" />
      </div>

      {/* Email Magic Link Form */}
      <form onSubmit={handleEmailSubmit} className="space-y-3" noValidate>
        <div>
          <label htmlFor="hero-email" className="sr-only">
            Email address
          </label>
          <input
            ref={emailInputRef}
            id="hero-email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError(null);
            }}
            placeholder="name@studio.com"
            className="w-full rounded-xl border border-ink/12 bg-canvas px-4 py-3 text-sm text-ink placeholder:text-subtle transition-colors focus:border-accent focus:outline-none"
          />
          {error && <p className="mt-1.5 text-xs text-accent">{error}</p>}
        </div>

        <button
          type="submit"
          disabled={loadingProvider !== null}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-ink px-4 py-3 text-sm font-medium text-canvas transition-colors hover:bg-sand disabled:opacity-60"
        >
          {loadingProvider === "email" ? (
            "Sending sign-in link..."
          ) : (
            <>
              Continue with email
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      <p className="mt-4 text-center text-xs leading-relaxed text-subtle">
        By continuing, you agree to ContentApp&apos;s{" "}
        <Link href="/terms" className="text-muted underline underline-offset-4 hover:text-ink">
          Terms
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="text-muted underline underline-offset-4 hover:text-ink">
          Privacy Policy
        </Link>
        .
      </p>
    </div>
  );
}
