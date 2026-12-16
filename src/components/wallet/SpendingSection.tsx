import { AnimatePresence, motion } from "framer-motion";
import { formatUnits } from "ethers";
import { ArrowUpRight, ExternalLink, Fuel, PiggyBank, Wallet as WalletIcon } from "lucide-react";
import type { ChainAdapter, FeeQuote } from "../../lib/chains";
import { formatAmount, shortAddress } from "../../lib/format";
import { spentWithin, type SpendRecord } from "../../lib/spending";
import { AnimatedNumber } from "./ui";
import { cardVariants, staggerContainer } from "./helpers";

interface Props {
  chain: ChainAdapter;
  balance: bigint | null;
  quote: FeeQuote | null;
  spending: SpendRecord[];
}

const relativeTime = (time: number) => {
  const mins = Math.round((Date.now() - time) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  return new Date(time).toLocaleDateString();
};

/**
 * Spending balance: how much of the balance can actually be spent right now
 * (balance minus the reserve needed for network fees), plus what this wallet
 * has sent recently.
 */
export function SpendingSection({ chain, balance, quote, spending }: Props) {
  const toNum = (v: bigint) => Number(formatUnits(v, chain.decimals));
  const available = balance ?? 0n;
  const spendable = quote?.maxSendable ?? 0n;
  const reserved = available > spendable ? available - spendable : 0n;
  const share = available > 0n ? toNum(spendable) / toNum(available) : 0;
  const spent30 = spentWithin(spending, 30);
  const digits = chain.decimals > 8 ? 6 : 8;

  const stats = [
    {
      label: "Available balance",
      value: balance === null ? null : toNum(available),
      icon: WalletIcon,
      tint: "bg-blue-100 text-blue-600 dark:bg-blue-900/50 dark:text-blue-300",
    },
    {
      label: "Spendable now",
      value: balance === null || quote === null ? null : toNum(spendable),
      icon: PiggyBank,
      tint: "bg-emerald-100 text-emerald-600 dark:bg-emerald-900/50 dark:text-emerald-300",
    },
    {
      label: "Reserved for fees",
      value: balance === null || quote === null ? null : toNum(reserved),
      icon: Fuel,
      tint: "bg-amber-100 text-amber-600 dark:bg-amber-900/50 dark:text-amber-300",
    },
    {
      label: "Spent (30 days)",
      value: toNum(spent30),
      icon: ArrowUpRight,
      tint: "bg-rose-100 text-rose-600 dark:bg-rose-900/50 dark:text-rose-300",
    },
  ];

  return (
    <motion.section
      variants={staggerContainer}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.2 }}
      className="bg-white dark:bg-gray-800 rounded-3xl shadow-lg border border-gray-200 dark:border-gray-700 p-6 space-y-6"
    >
      <motion.div variants={cardVariants} className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold">Spending balance</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            What you can spend on {chain.name} after keeping enough for network fees.
          </p>
        </div>
      </motion.div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map(({ label, value, icon: Icon, tint }) => (
          <motion.div
            key={label}
            variants={cardVariants}
            whileHover={{ y: -4 }}
            className="rounded-2xl border border-gray-100 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-900/40 p-4"
          >
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${tint}`}>
              <Icon className="w-4 h-4" />
            </div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">{label}</p>
            <p className="text-lg font-bold tabular-nums truncate">
              {value === null ? (
                <span className="inline-block w-20 h-5 rounded bg-gray-200 dark:bg-gray-700 animate-pulse" />
              ) : (
                <>
                  <AnimatedNumber value={value} decimals={digits} />{" "}
                  <span className="text-sm text-gray-400">{chain.symbol}</span>
                </>
              )}
            </p>
          </motion.div>
        ))}
      </div>

      <motion.div variants={cardVariants}>
        <div className="flex justify-between text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">
          <span>Spendable share of balance</span>
          <span>{Math.round(share * 100)}%</span>
        </div>
        <div className="h-3 rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden">
          <motion.div
            className={`h-full rounded-full bg-gradient-to-r ${chain.gradient}`}
            initial={{ width: 0 }}
            animate={{ width: `${share * 100}%` }}
            transition={{ type: "spring", stiffness: 80, damping: 20 }}
          />
        </div>
      </motion.div>

      <motion.div variants={cardVariants}>
        <h3 className="font-semibold mb-3">Recent sends</h3>
        {spending.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400 rounded-2xl border border-dashed border-gray-200 dark:border-gray-700 p-6 text-center">
            Nothing sent from this account yet. Transfers you make here will show up in this list.
          </p>
        ) : (
          <ul className="divide-y divide-gray-100 dark:divide-gray-700">
            <AnimatePresence initial={false}>
              {spending.slice(0, 8).map((r) => (
                <motion.li
                  key={r.txid}
                  layout
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 shrink-0 rounded-full bg-rose-100 dark:bg-rose-900/40 text-rose-600 dark:text-rose-300 flex items-center justify-center">
                      <ArrowUpRight className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">To {shortAddress(r.to, 6)}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{relativeTime(r.time)}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-semibold tabular-nums">
                      −{formatAmount(BigInt(r.amount), chain.decimals, digits)} {chain.symbol}
                    </p>
                    <a
                      href={chain.explorerTx(r.txid)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-indigo-600 dark:text-indigo-400 inline-flex items-center gap-1 hover:underline"
                    >
                      Details <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </motion.div>
    </motion.section>
  );
}
