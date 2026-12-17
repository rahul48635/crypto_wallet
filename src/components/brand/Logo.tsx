import { BRAND } from "@/config/brand";

/** Shield with a keyhole: the AssGuard mark. Pure SVG, so it stays sharp at any size. */
export function LogoMark({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden fill="none">
      <defs>
        <linearGradient id="ag-shield" x1="6" y1="3" x2="26" y2="29" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ecdcb8" />
          <stop offset="1" stopColor="#9c7c43" />
        </linearGradient>
      </defs>
      <path
        d="M16 2.5 4.5 6.8v8.4c0 7 4.9 12.4 11.5 14.3 6.6-1.9 11.5-7.3 11.5-14.3V6.8L16 2.5Z"
        fill="#111115"
        stroke="url(#ag-shield)"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="13.5" r="3.2" fill="url(#ag-shield)" />
      <path d="M14.6 15.8h2.8l.9 6.2h-4.6l.9-6.2Z" fill="url(#ag-shield)" />
    </svg>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark />
      {!compact && (
        <span className="text-[15px] font-semibold tracking-tight text-zinc-100">
          {BRAND.name}
          <span className="ml-1 font-normal text-zinc-500">Wallet</span>
        </span>
      )}
    </span>
  );
}
