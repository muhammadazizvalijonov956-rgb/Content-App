"use client";

import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, LogOut, ExternalLink, Settings, X, User, Mail, Sparkles, Send, X as XIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { updateEmailAction } from "@/app/dashboard/actions";

interface ProfileMenuProps {
  user: {
    id: string;
    email: string;
    displayName: string;
    avatarUrl?: string | null;
  };
  ttsQuota: {
    usedToday: number;
    limit: number;
    remainingChars: number;
  };
  stats: {
    projectCount: number;
    exportCount: number;
  };
}

export function ProfileMenu({ user, ttsQuota, stats }: ProfileMenuProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [settingsName, setSettingsName] = useState(user.displayName);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [isUpdatingEmail, setIsUpdatingEmail] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [emailSuccess, setEmailSuccess] = useState<string | null>(null);
  const [showPlanInfo, setShowPlanInfo] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (triggerRef.current && !triggerRef.current.contains(event.target as Node)) {
        if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
          setIsOpen(false);
        }
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  // Close on Escape
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        setShowSettingsModal(false);
        setShowEmailForm(false);
        setShowPlanInfo(false);
      }
    };
    if (isOpen || showSettingsModal) {
      document.addEventListener("keydown", handleEscape);
    }
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen, showSettingsModal]);

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      const res = await fetch("/auth/signout", { method: "POST" });
      if (res.ok || res.redirected) {
        router.push("/");
        router.refresh();
      }
    } catch {
      // Fallback: redirect anyway
      router.push("/");
    } finally {
      setIsSigningOut(false);
    }
  };

  const handleSaveSettings = async () => {
    if (!settingsName.trim() || settingsName === user.displayName) {
      setShowSettingsModal(false);
      return;
    }
    setIsSavingSettings(true);
    try {
      const res = await fetch("/api/auth/update-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name: settingsName.trim() }),
      });
      if (res.ok) {
        router.refresh();
        setShowSettingsModal(false);
      }
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleUpdateEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.trim() || newEmail.trim().toLowerCase() === user.email?.toLowerCase()) {
      return;
    }
    setIsUpdatingEmail(true);
    setEmailError(null);
    setEmailSuccess(null);
    try {
      const result = await updateEmailAction(newEmail.trim());
      if (result.error) {
        setEmailError(result.error);
      } else {
        setEmailSuccess("Confirmation link sent to your new email.");
        setShowEmailForm(false);
        setNewEmail("");
        // Refresh user data after a short delay
        setTimeout(() => router.refresh(), 1500);
      }
    } finally {
      setIsUpdatingEmail(false);
    }
  };

  const scrollToRecentExports = () => {
    const section = document.getElementById("recent-exports");
    if (section) {
      section.scrollIntoView({ behavior: "smooth" });
    }
    setIsOpen(false);
  };

  const openSettingsModal = () => {
    setIsOpen(false);
    setShowSettingsModal(true);
  };

  // Progress bar shows remaining percentage (filled = remaining)
  const remainingPercent = ttsQuota.limit > 0
    ? Math.min(100, (ttsQuota.remainingChars / ttsQuota.limit) * 100)
    : 0;

  const renderModal = () => {
    if (!mounted) return null;
    return createPortal(
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in-0 duration-150"
        onClick={() => setShowSettingsModal(false)}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
      >
        <div
          className="w-full max-w-md rounded-2xl border border-ink/12 bg-surface p-6 shadow-2xl shadow-black/60 animate-in zoom-in-95 fade-in-0 duration-150"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-6">
            <h2 id="settings-title" className="font-serif text-xl text-ink">
              Account Settings
            </h2>
            <button
              type="button"
              onClick={() => setShowSettingsModal(false)}
              className="rounded-lg p-1 text-subtle hover:text-ink hover:bg-elevated transition-colors"
              aria-label="Close settings"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="display-name" className="block font-mono text-[10px] uppercase tracking-widest text-subtle mb-1.5">
                Display Name
              </label>
              <input
                id="display-name"
                type="text"
                value={settingsName}
                onChange={(e) => setSettingsName(e.target.value)}
                maxLength={80}
                disabled={isSavingSettings}
                className="w-full rounded-lg border border-ink/10 bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none disabled:opacity-50"
              />
            </div>

            <div className="rounded-lg border border-ink/8 bg-canvas/50 p-4 space-y-4">
              {/* Email Row */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <Mail className="h-5 w-5 text-subtle shrink-0" />
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] uppercase tracking-widest text-subtle">Email</p>
                    <p className="text-sm text-ink truncate">{user.email}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowEmailForm(!showEmailForm);
                    setEmailError(null);
                    setEmailSuccess(null);
                    setNewEmail("");
                  }}
                  className="shrink-0 text-xs font-medium text-sand hover:text-accent transition-colors whitespace-nowrap"
                >
                  Change email
                </button>
              </div>

              {/* Email Form */}
              {showEmailForm && (
                <form onSubmit={handleUpdateEmail} className="animate-in slide-in-from-top-2 fade-in-0 duration-150">
                  <div className="pt-2 border-t border-ink/8 mt-2">
                    <div className="flex items-center gap-2 mt-3">
                      <input
                        type="email"
                        value={newEmail}
                        onChange={(e) => {
                          setNewEmail(e.target.value);
                          setEmailError(null);
                        }}
                        placeholder="new@email.com"
                        disabled={isUpdatingEmail}
                        className="flex-1 rounded-lg border border-ink/10 bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none disabled:opacity-50"
                        autoFocus
                      />
                      <button
                        type="submit"
                        disabled={isUpdatingEmail || !newEmail.trim() || newEmail.trim().toLowerCase() === user.email?.toLowerCase()}
                        className="shrink-0 inline-flex items-center gap-1.5 rounded-lg bg-ink px-3 py-2 text-xs font-medium text-canvas transition-colors hover:bg-sand disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isUpdatingEmail ? (
                          <>
                            <svg className="h-3.5 w-3.5 animate-spin" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" fill="none" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                          </>
                        ) : (
                          <Send className="h-3.5 w-3.5" />
                        )}
                        Send Link
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowEmailForm(false);
                          setEmailError(null);
                          setEmailSuccess(null);
                          setNewEmail("");
                        }}
                        disabled={isUpdatingEmail}
                        className="shrink-0 rounded-lg px-3 py-2 text-xs font-medium text-muted hover:text-ink hover:bg-elevated transition-colors disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    </div>
                    {emailError && (
                      <p className="mt-2 text-[11px] text-accent">{emailError}</p>
                    )}
                    {emailSuccess && (
                      <p className="mt-2 text-[11px] text-sand">{emailSuccess}</p>
                    )}
                  </div>
                </form>
              )}

              <div className="pt-2 border-t border-ink/8">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <Sparkles className="h-5 w-5 text-subtle shrink-0" />
                    <div className="min-w-0">
                      <p className="font-mono text-[10px] uppercase tracking-widest text-subtle">Plan</p>
                      <p className="text-sm text-ink">Beta Studio</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPlanInfo(!showPlanInfo)}
                    className="shrink-0 rounded-lg border border-accent/40 bg-accent/12 px-2.5 py-1 text-xs font-medium text-sand hover:bg-accent/20 transition-colors whitespace-nowrap"
                  >
                    Upgrade Plan
                  </button>
                </div>

                {/* Plan Info Card */}
                {showPlanInfo && (
                  <div className="mt-3 animate-in slide-in-from-top-2 fade-in-0 duration-150">
                    <div className="rounded-lg border border-ink/8 bg-canvas/50 p-4 space-y-2">
                      <p className="font-medium text-ink">Pro Studio · Coming Soon</p>
                      <ul className="space-y-1.5 pl-4">
                        <li className="flex items-center gap-2 text-sm text-muted">
                          <span className="h-1.5 w-1.5 rounded-full bg-sand shrink-0" />
                          Higher daily voiceover quota
                        </li>
                        <li className="flex items-center gap-2 text-sm text-muted">
                          <span className="h-1.5 w-1.5 rounded-full bg-sand shrink-0" />
                          Custom watermark & brand kit
                        </li>
                        <li className="flex items-center gap-2 text-sm text-muted">
                          <span className="h-1.5 w-1.5 rounded-full bg-sand shrink-0" />
                          Priority beta features
                        </li>
                      </ul>
                      <p className="pt-1 font-mono text-[10px] text-subtle">
                        You&apos;re currently on free Beta Studio access.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowSettingsModal(false)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-ink/10 bg-surface px-4 py-2 text-sm text-muted transition-colors hover:border-ink/20 hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveSettings}
              disabled={isSavingSettings || !settingsName.trim() || settingsName === user.displayName}
              className="inline-flex items-center gap-1.5 rounded-lg bg-ink px-4 py-2 text-sm font-medium text-canvas transition-colors hover:bg-sand disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSavingSettings ? (
                <>
                  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </button>
          </div>
        </div>
      </div>,
      document.body
    );
  };

  return (
    <div className="relative">
      {/* Trigger Button */}
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="true"
        className="inline-flex items-center gap-2 rounded-full p-0.5 hover:bg-elevated transition-colors"
        aria-label="Profile menu"
      >
        {user.avatarUrl ? (
          <img
            src={user.avatarUrl}
            alt=""
            onError={(e) => {
              e.currentTarget.style.display = "none";
              e.currentTarget.nextElementSibling?.removeAttribute("hidden");
            }}
            className="h-8 w-8 rounded-full bg-surface object-cover"
          />
        ) : null}
        <span
          hidden={!!user.avatarUrl}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-ink/15 bg-surface font-mono text-xs text-sand"
        >
          {getInitials(user.displayName)}
        </span>
        <ChevronDown className="h-3.5 w-3.5 text-subtle" />
      </button>

      {/* Dropdown Popover */}
      {isOpen && (
        <div
          ref={dropdownRef}
          className="fixed right-6 top-full mt-2 z-50 w-72 origin-top-right rounded-2xl border border-ink/12 bg-surface shadow-2xl shadow-black/60 animate-in fade-in-0 zoom-in-95 duration-150"
          role="menu"
        >
          {/* Section 1: Identity */}
          <div className="px-4 py-3 border-b border-ink/8">
            <div className="flex items-center gap-3">
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt=""
                  className="h-10 w-10 rounded-full bg-surface object-cover"
                />
              ) : (
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-ink/15 bg-surface font-mono text-sm text-sand">
                  {getInitials(user.displayName)}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-ink">{user.displayName}</p>
                <p className="truncate font-mono text-[11px] text-subtle">{user.email}</p>
              </div>
              <span className="shrink-0 rounded border border-ink/10 bg-canvas px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-muted">
                BETA
              </span>
            </div>
          </div>

          {/* Section 2: Personalized Activity */}
          <div className="px-4 py-3 border-b border-ink/8 space-y-3">
            {/* Daily Voiceover Quota */}
            <div>
              <div className="flex items-center justify-between gap-4 mb-1.5 flex-wrap">
                <span className="font-mono text-[11px] text-ink whitespace-nowrap">Voiceover Quota</span>
                <span className="font-mono text-[11px] text-sand tabular-nums whitespace-nowrap">
                  {ttsQuota.remainingChars.toLocaleString("en-US")} / {ttsQuota.limit.toLocaleString("en-US")}
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-ink/10">
                <div
                  className="h-full rounded-full bg-accent transition-all duration-300"
                  style={{ width: `${remainingPercent}%` }}
                />
              </div>
            </div>

            {/* Stats Strip */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="rounded-xl border border-ink/8 bg-canvas/50 p-3 text-center">
                <p className="font-serif text-2xl text-ink">{stats.projectCount}</p>
                <p className="font-mono text-[10px] uppercase tracking-widest text-subtle">Projects</p>
              </div>
              <div className="rounded-xl border border-ink/8 bg-canvas/50 p-3 text-center">
                <p className="font-serif text-2xl text-ink">{stats.exportCount}</p>
                <p className="font-mono text-[10px] uppercase tracking-widest text-subtle">Exports</p>
              </div>
            </div>
          </div>

          {/* Section 3: Actions */}
          <div className="px-2 py-2 space-y-1">
            <button
              type="button"
              onClick={openSettingsModal}
              className="w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-ink hover:bg-elevated transition-colors"
              role="menuitem"
            >
              <Settings className="h-4 w-4 text-subtle" />
              Account Settings
            </button>

            <button
              type="button"
              onClick={scrollToRecentExports}
              className="w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-ink hover:bg-elevated transition-colors"
              role="menuitem"
            >
              <ExternalLink className="h-4 w-4 text-subtle" />
              Recent Exports
            </button>

            <div className="border-t border-ink/8 my-1" />

            <button
              type="button"
              onClick={handleSignOut}
              disabled={isSigningOut}
              className="w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-accent hover:bg-accent/10 transition-colors disabled:opacity-50"
              role="menuitem"
            >
              {isSigningOut ? (
                <>
                  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Signing out...
                </>
              ) : (
                <>
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Settings Modal (Portaled to document.body) */}
      {showSettingsModal && renderModal()}
    </div>
  );
}