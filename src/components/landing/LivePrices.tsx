"use client";

import { motion } from "framer-motion";
import { Radio } from "lucide-react";
import { usePrices, type PriceQuote } from "@/hooks/usePrices";
import { CoinBadge, COIN_STYLE, type CoinSymbol } from "@/components/ui/CoinBadge";
import { Sparkline } from "@/components/ui/Sparkline";
import { formatPct, formatUsd } from "@/lib/display";

const ORDER: CoinSymbol[] = ["BTC", "ETH", "SOL"];

/** Shape-only placeholder while there is no Alchemy key. Clearly labelled as sample data. */
const SAMPLE: Record<CoinSymbol, PriceQuote> = {
  BTC: { price: 0, change24h: null, spark: [5, 6, 5.5, 7, 6.8, 8, 7.6, 8.4, 9] },
  ETH: { price: 0, change24h: null, spark: [7, 6.5, 7.2, 6.8, 6, 6.4, 5.8, 6.1, 5.9] },
  SOL: { price: 0, change24h: null, spark: [4, 4.4, 5, 4.8, 5.6, 6.2, 6, 6.8, 7.1] },
};

export function LivePrices({ compact = false }: { compact?: boolean }) {
  const { data, loading, failed } = usePrices();
  const live = data?.configured === true;

  return (
    <div className="panel overflow-hidden">
      <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-3">
        <span className="eyebrow">Markets · 24h</span>
        <span className="flex items-center gap-1.5 text-[11px] text-zinc-500">
          {live ? (
            <>
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
              </span>
              Live via Alchemy
            </>
          ) : (
            <>
              <Radio className="h-3 w-3" /> {loading ? "Connecting…" : failed ? "Prices unavailable" : "Sample · add an Alchemy key"}
            </>
          )}
        </span>
      </div>
      <ul className="divide-y divide-white/[0.05]">
        {ORDER.map((symbol, i) => {
          const q = live ? data!.prices[symbol] : undefined;
          const shown = q ?? SAMPLE[symbol];
          return (
            <motion.li
              key={symbol}
              initial={{ opacity: 0, x: 12 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.08 * i }}
              className="flex items-center gap-4 px-5 py-3.5"
            >
              <CoinBadge symbol={symbol} size={compact ? 30 : 34} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-zinc-100">{COIN_STYLE[symbol].name}</p>
                <p className="text-xs text-zinc-500">{symbol}</p>
              </div>
              <Sparkline values={shown.spark} width={compact ? 72 : 96} height={30} className={q ? "" : "opacity-40"} />
              <div className="w-28 text-right">
                <p className="font-mono text-sm tabular-nums text-zinc-100">
                  {q ? formatUsd(q.price) : <span className="inline-block h-3.5 w-16 rounded bg-white/[0.06]" />}
                </p>
                <p
                  className={`font-mono text-xs tabular-nums ${
                    q?.change24h == null ? "text-zinc-600" : q.change24h >= 0 ? "text-emerald-300" : "text-rose-300"
                  }`}
                >
                  {q?.change24h == null ? "—" : formatPct(q.change24h)}
                </p>
              </div>
            </motion.li>
          );
        })}
      </ul>
    </div>
  );
}
