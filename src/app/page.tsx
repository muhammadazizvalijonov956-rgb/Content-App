"use client";

import { useRef, useState } from "react";
import { Navbar } from "@/components/landing/Navbar";
import { AuthCard } from "@/components/landing/AuthCard";
import { VideoShowcase } from "@/components/landing/VideoShowcase";
import { PricingSection } from "@/components/landing/PricingSection";
import { FaqSection } from "@/components/landing/FaqSection";
import { Footer } from "@/components/landing/Footer";
const WORKFLOW_STEPS = [
  {
    num: "01",
    title: "Direct with one prompt",
    desc: "Drop a topic, article, or rough note. The AI Director splits it into tight, paced 9:16 scenes with visual cues—never robotic walls of text.",
  },
  {
    num: "02",
    title: "Refine scenes like cards",
    desc: "Swap narration lines, adjust typography themes, and preview voiceover timing live in the browser without touching a cluttered timeline.",
  },
  {
    num: "03",
    title: "Render & publish in HD",
    desc: "Export crisp 1080×1920 MP4s locally in your browser or via cloud workers, ready for YouTube Shorts and Instagram Reels.",
  },
];

export default function LandingPage() {
  const emailInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);

  const scrollToAuth = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => {
      emailInputRef.current?.focus();
    }, 350);
  };

  const handleSelectPlan = (planName: string) => {
    setSelectedPlan(planName);
    scrollToAuth();
  };

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <Navbar onFocusAuth={scrollToAuth} />

      <main>
        {/* Split Editorial Hero */}
        <section className="relative overflow-hidden py-16 lg:py-24">
          {/* Warm, restrained studio backlight (zero neon) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-32 right-0 h-[520px] w-[520px] rounded-full bg-accent/8 blur-[120px]"
          />

          <div className="mx-auto grid max-w-6xl items-center gap-14 px-6 lg:grid-cols-12">
            {/* Left: Headline + Auth */}
            <div className="space-y-8 lg:col-span-6">
              <div className="space-y-4">
                <p className="font-mono text-xs uppercase tracking-widest text-accent">
                  2D Short-Form Video Studio
                </p>
                <h1 className="font-serif text-5xl leading-[1.02] tracking-tight text-ink sm:text-6xl lg:text-[68px]">
                  Direct short films,{" "}
                  <span className="italic text-sand">without</span> the timeline.
                </h1>
                <p className="max-w-md text-base leading-relaxed text-muted">
                  Turn an idea into a narrated, typographically sharp 9:16 video
                  in minutes—scripted by AI, previewed live, and exported in
                  clean 1080p.
                </p>
              </div>

              <AuthCard
                emailInputRef={emailInputRef}
                selectedPlan={selectedPlan}
                onClearPlan={() => setSelectedPlan(null)}
              />
            </div>

            {/* Right: Interactive 9:16 Stage */}
            <div className="lg:col-span-6">
              <VideoShowcase />
            </div>
          </div>
        </section>

        {/* Numbered Editorial Workflow */}
        <section id="workflow" className="border-t border-ink/8 py-24">
          <div className="mx-auto max-w-6xl px-6">
            <div className="max-w-xl">
              <p className="font-mono text-xs uppercase tracking-widest text-accent">
                Workflow
              </p>
              <h2 className="mt-3 font-serif text-4xl tracking-tight text-ink sm:text-5xl">
                Built like an editor’s desk, not an airplane cockpit.
              </h2>
            </div>

            <div className="mt-14 grid gap-10 md:grid-cols-3">
              {WORKFLOW_STEPS.map((step) => (
                <div
                  key={step.num}
                  className="border-t border-ink/12 pt-6"
                >
                  <span className="font-mono text-xs text-accent">
                    {step.num}
                  </span>
                  <h3 className="mt-3 font-serif text-2xl text-ink">
                    {step.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-muted">
                    {step.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <PricingSection onSelectPlan={handleSelectPlan} />
        <FaqSection />
      </main>

      <section className="border-t border-ink/8 py-14">
  <div className="mx-auto max-w-6xl px-6">
    <div className="max-w-2xl space-y-3">
      <p className="font-mono text-xs uppercase tracking-widest text-accent">
        Data &amp; Privacy
      </p>
      <h2 className="font-serif text-2xl text-ink">
        Why ContentApp requests Google sign-in
      </h2>
      <p className="text-sm leading-relaxed text-muted">
        When you sign in with Google, ContentApp only requests your basic
        account profile (name, email address, and profile photo) to create and
        authenticate your studio account, save your video projects, and manage
        your workspace. We do not access your Google Drive, Gmail, or other
        Google services, and we never sell your data. Read our full{" "}
        <a
          href="/privacy"
          className="text-ink underline underline-offset-4 hover:text-accent"
        >
          Privacy Policy
        </a>
        .
      </p>
    </div>
  </div>
</section>

      <Footer />
    </div>
  );
}
