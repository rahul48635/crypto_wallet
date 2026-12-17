import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { formatUnits } from "ethers";
import { ArrowDownLeft, ArrowUpRight, Check, ChevronDown, Copy, ExternalLink, Plus, RefreshCw } from "lucide-react";
import type { ChainAdapter, DerivedAccount } from "../../lib/chains";
import { shortAddress } from "../../lib/format";
import { formatPct, formatUsd } from "../../lib/display";
import type { PriceQuote } from "../../hooks/usePrices";
import { IS_TESTNET } from "../../config/network";
import { LazyWalletCoin } from "../three/LazyScenes";
import { AnimatedNumber } from "./ui";
import { useCopy } from "./helpers";

interface Props {
  chain: ChainAdapter;
  account: DerivedAccount | null;
  accounts: DerivedAccount[];
  balance: bigint | null;
  price: PriceQuote | null;
  status: "idle" | "loading" | "ready" | "error";
  error: string | null;
  onRefresh: () => void;
  onSelectAccount: (index: number) => void;
  onAddAccount: () => void;
  onSend: () => void;
  onReceive: () => void;
}

export function BalanceHero(props: Props) {
  const { chain, account, accounts, balance, price, status, error } = props;
  const reduced = useReducedMotion() ?? false;
  const { copied, copy } = useCopy();
  const numeric = balance === null ? 0 : Number(formatUnits(balance, chain.decimals));

  return (
    <section className="panel relative overflow-hidden">
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full blur-3xl"
        style={{ background: `${chain.color}1f` }}
        aria-hidden
      />
      <div className="relative grid gap-2 p-6 md:grid-cols-[1fr_200px] md:p-7">
        <div className="min-w-0 space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-zinc-400">
              {chain.name} · {chain.networkLabel}
            </span>
            <label className="relative">
              <span className="sr-only">Account</span>
              <select
                value={account?.index ?? 0}
                onChange={(e) => props.onSelectAccount(Number(e.target.value))}
                className="appearance-none rounded-full border border-white/10 bg-transparent py-1 pl-2.5 pr-7 text-[11px] text-zinc-300 focus:outline-none focus:ring-2 focus:ring-brass-400/30 [&>option]:bg-ink-900"
              >
                {accounts.map((a) => (
                  <option key={a.index} value={a.index}>
                    Account {a.index + 1}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-zinc-500" />
            </label>
            <button
              onClick={props.onAddAccount}
              className="flex items-center gap-1 rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-zinc-400 hover:border-white/20 hover:text-zinc-200"
            >
              <Plus className="h-3 w-3" /> Add account
            </button>
          </div>

          <div>
            <p className="text-xs text-zinc-500">Available balance</p>
            <div className="mt-1 flex items-end gap-3">
              <AnimatePresence mode="wait">
                <motion.div
                  key={chain.id + (account?.address ?? "")}
                  initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -8, filter: "blur(4px)" }}
                  transition={{ duration: 0.25 }}
                  className="font-mono text-4xl tabular-nums tracking-tight text-zinc-50 md:text-5xl"
                >
                  {balance === null ? (
                    <span className="inline-block h-10 w-40 animate-pulse rounded-lg bg-white/[0.06] align-middle" />
                  ) : (
                    <AnimatedNumber value={numeric} decimals={chain.decimals > 8 ? 6 : 8} />
                  )}
                </motion.div>
              </AnimatePresence>
              <span className="pb-1.5 text-lg text-zinc-500">{chain.symbol}</span>
              <motion.button
                onClick={props.onRefresh}
                aria-label="Refresh balance"
                className="mb-2 rounded-full p-1.5 text-zinc-500 hover:bg-white/5 hover:text-zinc-200"
                whileTap={{ scale: 0.85 }}
                animate={status === "loading" ? { rotate: 360 } : { rotate: 0 }}
                transition={status === "loading" ? { repeat: Infinity, duration: 1, ease: "linear" } : { duration: 0.2 }}
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </motion.button>
            </div>
            <p className="mt-1.5 font-mono text-sm tabular-nums text-zinc-500">
              {price && balance !== null ? (
                <>
                  ≈ {formatUsd(numeric * price.price)}
                  {price.change24h !== null && (
                    <span className={price.change24h >= 0 ? "ml-2 text-emerald-300/80" : "ml-2 text-rose-300/80"}>
                      {formatPct(price.change24h)} 24h
                    </span>
                  )}
                </>
              ) : (
                <span className="text-zinc-600">
                  {IS_TESTNET ? "Test coins have no market value" : "USD value shows once live prices are on"}
                </span>
              )}
            </p>
            <AnimatePresence>
              {status === "error" && error && (
                <motion.p
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-3 rounded-lg border border-rose-400/20 bg-rose-400/5 px-3 py-2 text-xs text-rose-200/90"
                  title={error}
                >
                  Couldn&apos;t reach the {chain.name} network. Retrying automatically, or tap refresh.
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          {account && (
            <div className="flex items-center gap-1.5 text-sm">
              <code className="truncate rounded-lg border border-white/[0.06] bg-ink-900 px-3 py-1.5 font-mono text-xs text-zinc-300" title={account.address}>
                {shortAddress(account.address, 8)}
              </code>
              <button
                onClick={() => copy(account.address)}
                className="rounded-lg p-2 text-zinc-500 hover:bg-white/5 hover:text-zinc-200"
                aria-label="Copy address"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-300" /> : <Copy className="h-4 w-4" />}
              </button>
              <a
                href={chain.explorerAddress(account.address)}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg p-2 text-zinc-500 hover:bg-white/5 hover:text-zinc-200"
                aria-label="View on explorer"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          )}

          <div className="flex gap-2">
            <button onClick={props.onSend} disabled={!account} className="btn-primary flex-1 sm:flex-none sm:px-6">
              <ArrowUpRight className="h-4 w-4" /> Send
            </button>
            <button onClick={props.onReceive} disabled={!account} className="btn-ghost flex-1 sm:flex-none sm:px-6">
              <ArrowDownLeft className="h-4 w-4" /> Receive
            </button>
          </div>
        </div>

        <div className="order-first -mx-6 h-44 md:order-none md:mx-0 md:h-auto md:min-h-[220px]">
          <LazyWalletCoin color={chain.color} symbol={chain.icon} reducedMotion={reduced} />
        </div>
      </div>
    </section>
  );
}
