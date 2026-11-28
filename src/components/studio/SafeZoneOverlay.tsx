"use client";

import { Heart, MessageCircle, Share2, Music2 } from "lucide-react";

export function SafeZoneOverlay() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden select-none"
    >
      {/* Top Danger Zone: Status Bar + Following / For You Tabs (~11%) */}
      <div className="absolute inset-x-0 top-0 flex h-[11%] items-end justify-center border-b border-dashed border-accent/60 bg-accent/12 pb-1.5">
        <span className="rounded bg-canvas/80 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-widest text-accent">
          Top UI Zone
        </span>
      </div>

      {/* Right Danger Zone: Like / Comment / Share Column (~17% width) */}
      <div className="absolute right-0 bottom-[21%] flex h-[38%] w-[17%] flex-col items-center justify-end gap-3.5 border-l border-dashed border-accent/60 bg-accent/12 pb-3 text-ink/55">
        <Heart className="h-4 w-4" />
        <MessageCircle className="h-4 w-4" />
        <Share2 className="h-4 w-4" />
        <Music2 className="h-4 w-4" />
      </div>

      {/* Bottom Danger Zone: Handle, Caption & Nav Bar (~21%) */}
      <div className="absolute inset-x-0 bottom-0 flex h-[21%] flex-col justify-start border-t border-dashed border-accent/60 bg-accent/12 px-3 pt-2">
        <span className="w-fit rounded bg-canvas/80 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-widest text-accent">
          Platform Caption &amp; Nav Zone
        </span>
        <div className="mt-2 h-2 w-24 rounded bg-ink/20" />
        <div className="mt-1.5 h-1.5 w-40 rounded bg-ink/12" />
      </div>

      {/* Inner Safe Frame */}
      <div className="absolute top-[11%] right-[17%] bottom-[21%] left-[4%] border border-dashed border-sand/35" />
    </div>
  );
}