interface BrandLogoProps {
  showWordmark?: boolean;
  size?: "sm" | "md" | "lg";
}

const SIZE_MAP = {
  sm: { box: "h-6 w-6", text: "text-xl" },
  md: { box: "h-8 w-8", text: "text-2xl" },
  lg: { box: "h-10 w-10", text: "text-3xl" },
};

export function BrandLogo({ showWordmark = true, size = "md" }: BrandLogoProps) {
  const dims = SIZE_MAP[size];

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${dims.box} shrink-0`}
        aria-hidden="true"
      >
        {/* Subtle studio container */}
        <rect
          x="1"
          y="1"
          width="30"
          height="30"
          rx="8"
          fill="#1A1917"
          stroke="#F2EFE9"
          strokeOpacity="0.14"
        />
        {/* 9:16 vertical cinema frame forming a 'C' */}
        <path
          d="M22.5 10.5V8.5C22.5 6.84315 21.1569 5.5 19.5 5.5H12.5C10.8431 5.5 9.5 6.84315 9.5 8.5V23.5C9.5 25.1569 10.8431 26.5 12.5 26.5H19.5C21.1569 26.5 22.5 25.1569 22.5 23.5V21.5"
          stroke="#F2EFE9"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        {/* Film playhead bar */}
        <path
          d="M14 11.5V20.5"
          stroke="#E5D3B3"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Terracotta REC / aperture dot */}
        <circle cx="22.5" cy="16" r="2.35" fill="#D47353" />
      </svg>

      {showWordmark && (
        <span className={`font-serif tracking-tight text-ink ${dims.text}`}>
          Content<span className="italic text-sand">App</span>
        </span>
      )}
    </span>
  );
}