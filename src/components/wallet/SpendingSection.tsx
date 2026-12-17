import { motion } from "framer-motion";
import { formatUnits } from "ethers";
import { ArrowUpRight, Fuel, PiggyBank, Wallet as WalletIcon } from "lucide-react";
import type { ChainAdapter, FeeQuote } from "../../lib/chains";
import { spentWithin, type SpendRecord } from "../../lib/spending";
import { AnimatedNumber } from "./ui";
import { cardVariants, staggerContainer } from "./helpers";

interface Props {
  chain: ChainAdapter;
  balance: bigint | null;
  quote: FeeQuote | null;
  spending: SpendRecord[];
}

/**
 * Spending balance: how much of the balance can actually be spent right now
 * (balance minus the reserve needed for network fees), plus what this wallet sent in 30 days.
 */
export function SpendingSection({ chain, balance, quote, spending }: Props) {
  const toNum = (v: bigint) => Number(formatUnits(v, chain.decimals));
  const available = balance ?? 0n;
  const spendable = quote?.maxSendable ?? 0n;
  const reserved = available > spendable ? available - spendable : 0n;
  const share = available > 0n ? toNum(spendable) / toNum(available) : 0;
  const digits = chain.decimals > 8 ? 6 : 8;

  const stats = [
    { label: "Available", value: balance === null ? null : toNum(available), icon: WalletIcon },
    { label: "Spendable now", value: balance === null || quote === null ? null : toNum(spendable), icon: PiggyBank },
    { label: "Kept for fees", value: balance === null || quote === null ? null : toNum(reserved), icon: Fuel },
    { label: "Sent, 30 days", value: toNum(spentWithin(spending, 30)), icon: ArrowUpRight },
  ];

  return (
    <motion.section variants={staggerContainer} initial="hidden" animate="show" className="panel space-y-6 p-6">
      <motion.div variants={cardVariants}>
        <h2 className="text-base font-medium text-zinc-100">Spending balance</h2>
        <p className="mt-0.5 text-sm text-zinc-500">What you can send on {chain.name} after keeping enough for network fees.</p>
      </motion.div>

      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-white/[0.06] bg-white/[0.06] lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon }) => (
          <motion.div key={label} variants={cardVariants} className="bg-ink-850 p-4">
            <p className="flex items-center gap-1.5 text-xs text-zinc-500">
              <Icon className="h-3.5 w-3.5" /> {label}
            </p>
            <p className="mt-2 truncate font-mono text-base tabular-nums text-zinc-100">
              {value === null ? (
                <span className="inline-block h-4 w-20 animate-pulse rounded bg-white/[0.06]" />
              ) : (
                <>
                  <AnimatedNumber value={value} decimals={digits} /> <span className="text-xs text-zinc-500">{chain.symbol}</span>
                </>
              )}
            </p>
          </motion.div>
        ))}
      </div>

      <motion.div variants={cardVariants}>
        <div className="mb-2 flex justify-between text-xs text-zinc-500">
          <span>Spendable share of balance</span>
          <span className="font-mono">{Math.round(share * 100)}%</span>
        </div>
        <div className="flex h-2 overflow-hidden rounded-full bg-white/[0.05]">
          <motion.div
            className="h-full rounded-full bg-zinc-200"
            initial={{ width: 0 }}
            animate={{ width: `${share * 100}%` }}
            transition={{ type: "spring", stiffness: 80, damping: 20 }}
          />
        </div>
      </motion.div>
    </motion.section>
  );
}
