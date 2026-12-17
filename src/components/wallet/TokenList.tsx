import { Coins } from "lucide-react";
import type { TokenHolding } from "../../lib/chains";
import { shortAddress } from "../../lib/format";

/** ERC-20 balances for the Ethereum account, from Alchemy's Token API. */
export function TokenList({ tokens, loading, error }: { tokens: TokenHolding[] | null; loading: boolean; error: string | null }) {
  return (
    <section className="panel overflow-hidden">
      <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-3.5">
        <h2 className="text-sm font-medium text-zinc-100">Tokens</h2>
        <span className="text-[11px] text-zinc-500">ERC-20 · via Alchemy</span>
      </div>
      {tokens === null ? (
        <p className="px-5 py-6 text-center text-xs text-zinc-500">
          {loading
            ? "Looking up tokens…"
            : error?.includes("ALCHEMY_API_KEY")
              ? "Token balances need an Alchemy key on the server (ALCHEMY_API_KEY)."
              : "Couldn't load tokens right now."}
        </p>
      ) : tokens.length === 0 ? (
        <p className="flex items-center justify-center gap-2 px-5 py-6 text-xs text-zinc-500">
          <Coins className="h-3.5 w-3.5" /> No ERC-20 tokens on this account
        </p>
      ) : (
        <ul className="divide-y divide-white/[0.05]">
          {tokens.map((t) => (
            <li key={t.contract} className="flex items-center gap-3 px-5 py-3">
              {t.logo ? (
                // eslint-disable-next-line @next/next/no-img-element -- remote token logos from many hosts
                <img src={t.logo} alt="" className="h-7 w-7 rounded-full bg-ink-800" />
              ) : (
                <span className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 text-[10px] text-zinc-400">
                  {t.symbol.slice(0, 3)}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm text-zinc-200">{t.name}</p>
                <p className="font-mono text-[11px] text-zinc-600">{shortAddress(t.contract, 4)}</p>
              </div>
              <p className="font-mono text-sm tabular-nums text-zinc-300">
                {t.amount.toLocaleString(undefined, { maximumFractionDigits: 4 })} <span className="text-xs text-zinc-500">{t.symbol}</span>
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
