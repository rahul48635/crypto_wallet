/** Chain identity used across the site: a quiet disc with the chain's glyph and a thin coloured ring. */
export const COIN_STYLE = {
  SOL: { glyph: "◎", name: "Solana", color: "#a78bfa" },
  ETH: { glyph: "⟠", name: "Ethereum", color: "#93a5f8" },
  BTC: { glyph: "₿", name: "Bitcoin", color: "#f5b971" },
} as const;

export type CoinSymbol = keyof typeof COIN_STYLE;

export function CoinBadge({ symbol, size = 36 }: { symbol: CoinSymbol; size?: number }) {
  const { glyph, color } = COIN_STYLE[symbol];
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-ink-800 font-medium"
      style={{
        width: size,
        height: size,
        color,
        fontSize: size * 0.45,
        boxShadow: `inset 0 0 0 1px ${color}40, 0 0 18px -6px ${color}80`,
      }}
      aria-hidden
    >
      {glyph}
    </span>
  );
}
