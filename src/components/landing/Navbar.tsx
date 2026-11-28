"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo"

interface NavbarProps {
  onFocusAuth: () => void;
}

export function Navbar({ onFocusAuth }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleAuthClick = () => {
    setMobileOpen(false);
    onFocusAuth();
  };

  return (
    <header className="sticky top-0 z-50 border-b border-ink/8 bg-canvas/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        {/* Editorial Brand Mark */}
        <Link href="/" className="transition-opacity hover:opacity-90">
  <BrandLogo size="md" />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-8 text-sm text-muted md:flex">
          <a href="#workflow" className="transition-colors hover:text-ink">
            Workflow
          </a>
          <a href="#plans" className="transition-colors hover:text-ink">
            Plans
          </a>
          <a href="#faq" className="transition-colors hover:text-ink">
            FAQ
          </a>
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-3 md:flex">
          <button
            type="button"
            onClick={handleAuthClick}
            className="cursor-pointer px-3 py-1.5 text-sm text-muted transition-colors hover:text-ink"
          >
            Log in
          </button>
          <button
            type="button"
            onClick={handleAuthClick}
            className="cursor-pointer rounded-lg bg-ink px-4 py-2 text-sm font-medium text-canvas transition-colors hover:bg-sand"
          >
            Start creating
          </button>
        </div>

        {/* Mobile Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle menu"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-ink/10 text-ink md:hidden"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-ink/8 bg-surface px-6 py-5 md:hidden">
          <div className="flex flex-col gap-4 text-sm">
            <a
              href="#workflow"
              onClick={() => setMobileOpen(false)}
              className="text-muted hover:text-ink"
            >
              Workflow
            </a>
            <a
              href="#plans"
              onClick={() => setMobileOpen(false)}
              className="text-muted hover:text-ink"
            >
              Plans
            </a>
            <a
              href="#faq"
              onClick={() => setMobileOpen(false)}
              className="text-muted hover:text-ink"
            >
              FAQ
            </a>
            <hr className="border-ink/10" />
            <button
              type="button"
              onClick={handleAuthClick}
              className="w-full rounded-lg bg-ink py-2.5 text-center font-medium text-canvas"
            >
              Start creating
            </button>
          </div>
        </div>
      )}
    </header>
  );
}