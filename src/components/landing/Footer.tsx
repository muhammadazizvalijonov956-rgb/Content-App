import Link from "next/link";
import { CurrentYear } from "./CurrentYear";
import { BrandLogo } from "@/components/BrandLogo"

export function Footer() {
  return (
    <footer className="border-t border-ink/8 bg-surface/40 py-14">
      <div className="mx-auto flex max-w-6xl flex-col justify-between gap-10 px-6 md:flex-row">
        <div className="max-w-xs">
          <div className="flex items-center gap-2.5">
            <BrandLogo size="sm" />
          </div>
          <p className="mt-3 text-xs leading-relaxed text-subtle">
            Automated 2D short-form video studio for creators. Script, voice,
            and render in 1080×1920 directly from your browser.
          </p>
        </div>

        <div className="flex flex-wrap gap-12 text-xs">
          <div className="space-y-2.5">
            <p className="font-mono uppercase tracking-widest text-muted">Product</p>
            <ul className="space-y-2 text-subtle">
              <li>
                <a href="#workflow" className="hover:text-ink">
                  Workflow
                </a>
              </li>
              <li>
                <a href="#plans" className="hover:text-ink">
                  Plans
                </a>
              </li>
              <li>
                <a href="#faq" className="hover:text-ink">
                  FAQ
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <p className="font-mono uppercase tracking-widest text-muted">Legal</p>
            <ul className="space-y-2 text-subtle">
              <li>
                <Link href="/privacy" className="hover:text-ink">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-ink">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-12 flex max-w-6xl items-center justify-between border-t border-ink/8 px-6 pt-6 text-xs text-subtle">
        <span>© <CurrentYear /> ContentApp. All rights reserved.</span>
        <span className="font-mono">contentapp.cfd</span>
      </div>
    </footer>
  );
}
