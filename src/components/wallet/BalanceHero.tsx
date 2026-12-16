import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { formatUnits } from "ethers";
import { ArrowDownLeft, ArrowUpRight, Check, Copy, ExternalLink, Plus, RefreshCw } from "lucide-react";
import type { ChainAdapter, DerivedAccount } from "../../lib/chains";
import { shortAddress } from "../../lib/format";
import { LazyWalletCoin } from "../three/LazyScenes";
import { AnimatedNumber } from "./ui";
import { useCopy } from "./helpers";

interface Props {
  chain: ChainAdapter;
  account: DerivedAccount | null;
  accounts: DerivedAccount[];
  balance: bigint | null;
  status: "idle" | "loading" | "ready" | "error";
  error: string | null;
  onRefresh: () => void;
  onSelectAccount: (index: number) => void;
  onAddAccount: () => void;
  onSend: () => void;
  onReceive: () => void;
}

export function BalanceHero(props: Props) {
  const { chain, account, accounts, balance, status, error } = props;
  const reduced = useReducedMotion() ?? false;
  const { copied, copy } = useCopy();
  const numeric = balance === null ? 0 : Number(formatUnits(balance, chain.decimals));

  return (
    <motion.section
      layout
      className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${chain.gradient} text-white shadow-2xl`}
    >
      {/* Soft animated light blobs behind the content. */}
      <motion.div
        aria-hidden
        className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-white/20 blur-3xl"
        animate={reduced ? undefined : { x: [0, 40, 0], y: [0, 20, 0] }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        aria-hidden
        className="absolute -bottom-32 right-0 w-96 h-96 rounded-full bg-black/20 blur-3xl"
        animate={reduced ? undefined : { x: [0, -30, 0], y: [0, -25, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
      />

      <div className="relative grid md:grid-cols-[1fr_minmax(0,320px)] gap-4 p-6 md:p-8">
        <div className="space-y-5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-1 rounded-full bg-white/20 text-xs font-semibold tracking-wide">
              {chain.name} · {chain.networkLabel}
            </span>
            <select
              aria-label="Account"
              value={account?.index ?? 0}
              onChange={(e) => props.onSelectAccount(Number(e.target.value))}
              className="px-2.5 py-1 rounded-full bg-white/20 text-xs font-semibold border-0 focus:ring-2 focus:ring-white/60 [&>option]:text-gray-900"
            >
              {accounts.map((a) => (
                <option key={a.index} value={a.index}>
                  Account {a.index + 1}
                </option>
              ))}
            </select>
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={props.onAddAccount}
              className="px-2.5 py-1 rounded-full bg-white/20 hover:bg-white/30 text-xs font-semibold flex items-center gap-1"
            >
              <Plus className="w-3 h-3" /> Add account
            </motion.button>
          </div>

          <div>
            <p className="text-sm text-white/80 font-medium">Available balance</p>
            <div className="flex items-end gap-3 mt-1">
              <AnimatePresence mode="wait">
                <motion.div
                  key={chain.id + (account?.address ?? "")}
                  initial={{ opacity: 0, y: 12, filter: "blur(6px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -12, filter: "blur(6px)" }}
                  transition={{ duration: 0.3 }}
                  className="text-4xl md:text-5xl font-extrabold tracking-tight tabular-nums"
                >
                  {balance === null ? (
                    <span className="inline-block w-40 h-10 md:h-12 rounded-xl bg-white/20 animate-pulse align-middle" />
                  ) : (
                    <AnimatedNumber value={numeric} decimals={chain.decimals > 8 ? 6 : 8} />
                  )}
                </motion.div>
              </AnimatePresence>
              <span className="text-xl font-bold text-white/90 pb-1">{chain.symbol}</span>
              <motion.button
                onClick={props.onRefresh}
                aria-label="Refresh balance"
                className="mb-2 p-1.5 rounded-full hover:bg-white/20"
                whileTap={{ scale: 0.85 }}
                animate={status === "loading" ? { rotate: 360 } : { rotate: 0 }}
                transition={status === "loading" ? { repeat: Infinity, duration: 1, ease: "linear" } : { duration: 0.2 }}
              >
                <RefreshCw className="w-4 h-4" />
              </motion.button>
            </div>
            <AnimatePresence>
              {status === "error" && error && (
                <motion.p
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-2 text-sm bg-black/20 rounded-lg px-3 py-2"
                  title={error}
                >
                  Couldn&apos;t reach the {chain.name} network. Retrying automatically, or tap refresh.
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          {account && (
            <div className="flex items-center gap-2 text-sm">
              <code className="px-3 py-1.5 rounded-lg bg-black/20 font-mono truncate" title={account.address}>
                {shortAddress(account.address, 8)}
              </code>
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={() => copy(account.address)}
                className="p-2 rounded-lg bg-white/15 hover:bg-white/25"
                aria-label="Copy address"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={copied ? "y" : "n"}
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.5, opacity: 0 }}
                    className="block"
                  >
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  </motion.span>
                </AnimatePresence>
              </motion.button>
              <a
                href={chain.explorerAddress(account.address)}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-lg bg-white/15 hover:bg-white/25"
                aria-label="View on explorer"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          )}

          <div className="flex gap-3 pt-1">
            <motion.button
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.95 }}
              onClick={props.onSend}
              disabled={!account}
              className="flex-1 sm:flex-none px-6 py-3 rounded-2xl bg-white text-gray-900 font-semibold shadow-lg flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <ArrowUpRight className="w-5 h-5" /> Send
            </motion.button>
            <motion.button
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.95 }}
              onClick={props.onReceive}
              disabled={!account}
              className="flex-1 sm:flex-none px-6 py-3 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/30 font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <ArrowDownLeft className="w-5 h-5" /> Receive
            </motion.button>
          </div>
        </div>

        <div className="h-56 md:h-auto md:min-h-[260px] -mx-6 md:mx-0 order-first md:order-none">
          <LazyWalletCoin color={chain.color} symbol={chain.icon} reducedMotion={reduced} />
        </div>
      </div>
    </motion.section>
  );
}
