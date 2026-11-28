"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

const FAQS = [
  {
    q: "How does ContentApp render videos without needing a desktop install?",
    a: "On the Starter plan, videos render directly inside your browser using modern WebCodecs and Remotion—so exports are private and cost $0 in server fees. Paid plans also unlock fast cloud rendering for batch workflows.",
  },
  {
    q: "Can I edit the script and scene timing before exporting?",
    a: "Yes. Every generated video opens in a scene-by-scene studio where you can rewrite narration, switch typography layouts, regenerate audio for a single card, and watch the 9:16 preview update immediately.",
  },
  {
    q: "Which voiceover and AI models are supported?",
    a: "The AI Director supports Gemini, Groq, and OpenAI models for structured script generation. Voiceovers run on official studio TTS APIs (OpenAI TTS and Azure Speech) so audio never breaks mid-render.",
  },
  {
    q: "Is direct YouTube Shorts and Instagram Reels publishing safe?",
    a: "Yes. Publishing uses official Google OAuth 2.0 and Meta Graph APIs. You only grant upload scopes when you explicitly connect a channel, and you can revoke access anytime from Settings.",
  },
  {
    q: "Do I own commercial rights to the videos I export?",
    a: "100%. Every MP4 you render on ContentApp belongs to you—including monetized YouTube channels, client retainers, and paid social campaigns.",
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="border-t border-ink/8 py-24">
      <div className="mx-auto grid max-w-6xl gap-12 px-6 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="font-mono text-xs uppercase tracking-widest text-accent">
            FAQ
          </p>
          <h2 className="mt-3 font-serif text-4xl tracking-tight text-ink">
            Questions, answered plainly.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            Built for creators who want clean 2D storytelling without spending
            six hours fighting keyframes.
          </p>
        </div>

        <div className="divide-y divide-ink/10 border-y border-ink/10 lg:col-span-8">
          {FAQS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.q} className="py-5">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 text-left"
                >
                  <span className="text-base font-medium text-ink">{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-muted transition-transform duration-200 ${
                      isOpen ? "rotate-180 text-accent" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="mt-3 pr-8 text-sm leading-relaxed text-muted">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}