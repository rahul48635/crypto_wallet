import { AnimatePresence, motion } from "framer-motion";
import { ArrowDownLeft, ArrowUpRight, Clock, ExternalLink, Inbox, Repeat, XCircle } from "lucide-react";
import type { ActivityItem, ChainAdapter } from "../../lib/chains";
import { shortAddress } from "../../lib/format";
import { relativeTime } from "../../lib/display";

const fmtAmount = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: n < 1 ? 6 : 4 });

/** On-chain history for the selected account: Alchemy for Ethereum and Solana, mempool.space for Bitcoin. */
export function ActivityFeed({
  chain,
  items,
  loading,
  error,
}: {
  chain: ChainAdapter;
  items: ActivityItem[] | null;
  loading: boolean;
  error: string | null;
}) {
  return (
    <section className="panel overflow-hidden">
      <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-3.5">
        <h2 className="text-sm font-medium text-zinc-100">Activity</h2>
        <span className="text-[11px] text-zinc-500">{chain.id === "BTC" ? "via mempool.space" : "via Alchemy"}</span>
      </div>

      {items === null && loading && (
        <ul className="divide-y divide-white/[0.05]">
          {[0, 1, 2].map((i) => (
            <li key={i} className="flex items-center gap-3 px-5 py-3.5">
              <span className="h-8 w-8 animate-pulse rounded-full bg-white/[0.05]" />
              <span className="h-3 flex-1 animate-pulse rounded bg-white/[0.05]" />
            </li>
          ))}
        </ul>
      )}

      {items === null && !loading && error && (
        <p className="px-5 py-8 text-center text-xs leading-relaxed text-zinc-500">
          {error.includes("ALCHEMY_API_KEY")
            ? "Transaction history for Ethereum needs an Alchemy key on the server (ALCHEMY_API_KEY)."
            : "Couldn't load activity right now. It will retry shortly."}
        </p>
      )}

      {items !== null && items.length === 0 && (
        <div className="flex flex-col items-center gap-2 px-5 py-10 text-center">
          <Inbox className="h-5 w-5 text-zinc-600" />
          <p className="text-sm text-zinc-400">No transactions yet</p>
          <p className="max-w-[16rem] text-xs text-zinc-600">Fund this address with Receive and it will show up here.</p>
        </div>
      )}

      {items !== null && items.length > 0 && (
        <ul className="max-h-[420px] divide-y divide-white/[0.05] overflow-y-auto">
          <AnimatePresence initial={false}>
            {items.map((it) => {
              const Icon = it.status === "failed" ? XCircle : it.direction === "in" ? ArrowDownLeft : it.direction === "out" ? ArrowUpRight : Repeat;
              const tone =
                it.status === "failed"
                  ? "border-rose-400/20 text-rose-300"
                  : it.direction === "in"
                    ? "border-emerald-400/20 text-emerald-300"
                    : "border-white/10 text-zinc-400";
              const label = it.status === "failed" ? "Failed" : it.direction === "in" ? "Received" : it.direction === "out" ? "Sent" : "Contract call";
              return (
                <motion.li
                  key={`${it.txid}-${it.asset}`}
                  layout
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="group flex items-center gap-3 px-5 py-3"
                >
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${tone}`}>
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-zinc-200">
                      {label}
                      {it.counterparty && (
                        <span className="ml-1.5 font-mono text-xs text-zinc-500">
                          {it.direction === "in" ? "from" : "to"} {shortAddress(it.counterparty, 4)}
                        </span>
                      )}
                    </p>
                    <p className="flex items-center gap-1 text-xs text-zinc-600">
                      {it.time ? relativeTime(it.time) : (
                        <>
                          <Clock className="h-3 w-3" /> Pending
                        </>
                      )}
                    </p>
                  </div>
                  <div className="text-right">
                    {it.amount !== null && it.amount > 0 && (
                      <p className={`font-mono text-sm tabular-nums ${it.direction === "in" ? "text-emerald-300" : "text-zinc-300"}`}>
                        {it.direction === "in" ? "+" : it.direction === "out" ? "−" : ""}
                        {fmtAmount(it.amount)} <span className="text-xs text-zinc-500">{it.asset}</span>
                      </p>
                    )}
                    <a
                      href={chain.explorerTx(it.txid)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-zinc-600 hover:text-zinc-300"
                    >
                      Explorer <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
    </section>
  );
}
