"use client";

import { useState } from "react";
import { Check } from "lucide-react";

interface PricingSectionProps {
  onSelectPlan: (planName: string) => void;
}

const PLANS = [
  {
    name: "Starter",
    tagline: "Test the studio and export your first Shorts.",
    monthly: 0,
    annual: 0,
    cta: "Start free",
    highlighted: false,
    features: [
      "5 browser-rendered 1080p MP4 exports / month",
      "3 editorial 9:16 templates",
      "Bring your own Gemini, Groq, or OpenAI key",
      "Standard voiceover sync & captions",
    ],
  },
  {
    name: "Creator",
    tagline: "For solo channels publishing consistently every week.",
    monthly: 19,
    annual: 15,
    cta: "Choose Creator",
    highlighted: true,
    features: [
      "Unlimited browser exports + 60 cloud renders / mo",
      "All editorial, documentary & typography themes",
      "Included AI Director & studio-grade TTS credits",
      "Direct YouTube Shorts & Instagram Reels publishing",
    ],
  },
  {
    name: "Studio",
    tagline: "For teams and agencies running multiple faceless brands.",
    monthly: 49,
    annual: 39,
    cta: "Choose Studio",
    highlighted: false,
    features: [
      "250 cloud Lambda renders / month (priority queue)",
      "Custom brand fonts, color palettes & watermarks",
      "Up to 10 connected social accounts",
      "API access & batch CSV script generation",
    ],
  },
];

export function PricingSection({ onSelectPlan }: PricingSectionProps) {
  const [annual, setAnnual] = useState(true);

  return (
    <section id="plans" className="border-t border-ink/8 py-24">
      <div className="mx-auto max-w-6xl px-6">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-accent">
              Plans
            </p>
            <h2 className="mt-3 font-serif text-4xl tracking-tight text-ink sm:text-5xl">
              Simple pricing, zero render surprises.
            </h2>
          </div>

          {/* Billing Toggle */}
          <div className="inline-flex items-center rounded-xl border border-ink/10 bg-surface p-1 text-xs">
            <button
              type="button"
              onClick={() => setAnnual(false)}
              className={`cursor-pointer rounded-lg px-3.5 py-2 font-medium transition-colors ${
                !annual ? "bg-elevated text-ink" : "text-muted hover:text-ink"
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setAnnual(true)}
              className={`cursor-pointer rounded-lg px-3.5 py-2 font-medium transition-colors ${
                annual ? "bg-elevated text-ink" : "text-muted hover:text-ink"
              }`}
            >
              Yearly <span className="ml-1 text-accent">-20%</span>
            </button>
          </div>
        </div>

        {/* Tier Cards */}
        <div className="mt-14 grid gap-6 lg:grid-cols-3">
          {PLANS.map((plan) => {
            const price = annual ? plan.annual : plan.monthly;
            return (
              <div
                key={plan.name}
                className={`flex flex-col justify-between rounded-2xl border p-7 transition-colors ${
                  plan.highlighted
                    ? "border-accent/50 bg-surface shadow-xl shadow-black/30"
                    : "border-ink/10 bg-surface/50"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-2xl text-ink">{plan.name}</h3>
                    {plan.highlighted && (
                      <span className="rounded-md border border-accent/30 bg-accent/10 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-accent">
                        Popular
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-sm text-muted">{plan.tagline}</p>

                  <div className="mt-6 flex items-baseline gap-1.5">
                    <span className="font-serif text-5xl text-ink">${price}</span>
                    <span className="text-sm text-subtle">
                      / month {annual && price > 0 ? "(billed yearly)" : ""}
                    </span>
                  </div>

                  <ul className="mt-7 space-y-3 border-t border-ink/8 pt-6 text-sm text-muted">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onSelectPlan(`${plan.name} (${annual ? "Yearly" : "Monthly"})`)
                  }
                  className={`mt-8 w-full cursor-pointer rounded-xl py-3 text-sm font-medium transition-colors ${
                    plan.highlighted
                      ? "bg-ink text-canvas hover:bg-sand"
                      : "border border-ink/15 bg-elevated text-ink hover:border-ink/30"
                  }`}
                >
                  {plan.cta}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}