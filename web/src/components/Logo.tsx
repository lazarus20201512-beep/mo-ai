/** The mark: an open ring with a bright core, drawn once and reused everywhere. */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="omg" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
          <stop stopColor="#5B8CFF" />
          <stop offset="1" stopColor="#9B6BFF" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="19" fill="none" stroke="url(#omg)" strokeWidth="5" strokeLinecap="round" />
      <circle cx="32" cy="32" r="6.5" fill="#7C9CFF" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <div className="flex items-center gap-2.5">
      <Logo size={26} />
      <div className="leading-tight">
        <div className="font-latin text-[15px] font-semibold tracking-[0.02em] text-ink">OPEN MIND AI</div>
        <div className="text-[10px] text-faint">From the developer MUHAMMED ESSAM</div>
      </div>
    </div>
  );
}
