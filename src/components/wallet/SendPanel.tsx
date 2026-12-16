import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, ArrowLeft, ExternalLink, Loader2 } from "lucide-react";
import type { ChainAdapter, DerivedAccount, FeeQuote, SendResult } from "../../lib/chains";
import { formatAmount, parseAmount, shortAddress, toInputString } from "../../lib/format";
import { SuccessCheck } from "./ui";

type Step = "form" | "review" | "sending" | "done";

interface Props {
  chain: ChainAdapter;
  account: DerivedAccount;
  balance: bigint | null;
  quote: FeeQuote | null;
  onSend: (to: string, amount: bigint) => Promise<SendResult>;
  onClose: () => void;
}

const slide = {
  initial: { opacity: 0, x: 40 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -40 },
  transition: { type: "spring" as const, stiffness: 300, damping: 30 },
};

export function SendPanel({ chain, account, balance, quote, onSend, onClose }: Props) {
  const [step, setStep] = useState<Step>("form");
  const [to, setTo] = useState("");
  const [amountText, setAmountText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SendResult | null>(null);

  // Switching chain or account mid-flow starts over.
  useEffect(() => {
    setStep("form");
    setTo("");
    setAmountText("");
    setError(null);
    setResult(null);
  }, [account.address]);

  const amount = useMemo(() => parseAmount(amountText, chain.decimals), [amountText, chain.decimals]);
  const fee = quote?.fee ?? null;
  const maxSendable = quote?.maxSendable ?? null;

  const problems = useMemo(() => {
    const list: string[] = [];
    const trimmed = to.trim();
    if (trimmed && !chain.isValidAddress(trimmed)) list.push(`That isn't a valid ${chain.name} ${chain.networkLabel} address.`);
    if (trimmed && trimmed === account.address) list.push("That's this wallet's own address.");
    if (amountText && amount === null) list.push(`Enter an amount with at most ${chain.decimals} decimal places.`);
    if (amount !== null && maxSendable !== null && amount > maxSendable)
      list.push(`Amount plus network fee is more than your balance. You can send up to ${formatAmount(maxSendable, chain.decimals, chain.decimals)} ${chain.symbol}.`);
    return list;
  }, [to, amountText, amount, maxSendable, chain, account.address]);

  const canReview = to.trim() !== "" && amount !== null && problems.length === 0 && quote !== null;

  const submit = async () => {
    if (amount === null) return;
    setStep("sending");
    setError(null);
    try {
      setResult(await onSend(to.trim(), amount));
      setStep("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "The transaction failed");
      setStep("review");
    }
  };

  const fmt = (v: bigint) => `${formatAmount(v, chain.decimals, chain.decimals)} ${chain.symbol}`;

  return (
    <div className="relative overflow-hidden">
      <AnimatePresence mode="wait" initial={false}>
        {step === "form" && (
          <motion.div key="form" {...slide} className="space-y-4">
            <label className="block">
              <span className="text-sm font-medium text-gray-600 dark:text-gray-300">Recipient address</span>
              <input
                value={to}
                onChange={(e) => setTo(e.target.value)}
                placeholder={`${chain.name} address`}
                spellCheck={false}
                autoComplete="off"
                className="mt-1 w-full px-4 py-3 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </label>

            <label className="block">
              <span className="flex justify-between text-sm font-medium text-gray-600 dark:text-gray-300">
                Amount
                <span className="text-gray-400">
                  Balance: {balance === null ? "…" : fmt(balance)}
                </span>
              </span>
              <div className="mt-1 flex rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 focus-within:ring-2 focus-within:ring-indigo-500">
                <input
                  value={amountText}
                  onChange={(e) => setAmountText(e.target.value)}
                  placeholder="0.0"
                  inputMode="decimal"
                  className="flex-1 min-w-0 px-4 py-3 bg-transparent text-lg font-semibold focus:outline-none"
                />
                <button
                  type="button"
                  disabled={!maxSendable}
                  onClick={() => maxSendable && setAmountText(toInputString(maxSendable, chain.decimals))}
                  className="px-3 m-1.5 rounded-lg text-xs font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-300 disabled:opacity-40"
                >
                  MAX
                </button>
                <span className="px-4 flex items-center font-semibold text-gray-500">{chain.symbol}</span>
              </div>
            </label>

            <div className="text-sm text-gray-500 dark:text-gray-400 flex justify-between">
              <span>Estimated network fee</span>
              <span>{fee === null ? "Calculating…" : fmt(fee)}</span>
            </div>

            <AnimatePresence>
              {problems.map((p) => (
                <motion.p
                  key={p}
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="text-sm text-red-600 dark:text-red-400 flex gap-2"
                >
                  <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" /> {p}
                </motion.p>
              ))}
            </AnimatePresence>

            <motion.button
              whileTap={{ scale: 0.97 }}
              disabled={!canReview}
              onClick={() => setStep("review")}
              className={`w-full py-3 rounded-xl font-semibold text-white bg-gradient-to-r ${chain.gradient} shadow-lg disabled:opacity-40 disabled:shadow-none`}
            >
              Review
            </motion.button>
          </motion.div>
        )}

        {(step === "review" || step === "sending") && amount !== null && (
          <motion.div key="review" {...slide} className="space-y-4">
            <div className="rounded-2xl bg-gray-50 dark:bg-gray-800 p-4 space-y-3 text-sm">
              <Row label="From" value={shortAddress(account.address, 8)} mono />
              <Row label="To" value={shortAddress(to.trim(), 8)} mono />
              <Row label="Network" value={`${chain.name} ${chain.networkLabel}`} />
              <Row label="Amount" value={fmt(amount)} />
              <Row label="Network fee (max)" value={fee === null ? "—" : fmt(fee)} />
              <div className="border-t border-gray-200 dark:border-gray-700 pt-3">
                <Row label="Total" value={fee === null ? fmt(amount) : fmt(amount + fee)} bold />
              </div>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 flex gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-500" />
              Blockchain transfers can&apos;t be reversed. Check the address before you confirm.
            </p>
            {error && <p className="text-sm text-red-600 dark:text-red-400 break-words">{error}</p>}
            <div className="flex gap-3">
              <button
                onClick={() => setStep("form")}
                disabled={step === "sending"}
                className="px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 font-semibold flex items-center gap-1 disabled:opacity-40"
              >
                <ArrowLeft className="w-4 h-4" /> Edit
              </button>
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={submit}
                disabled={step === "sending"}
                className={`flex-1 py-3 rounded-xl font-semibold text-white bg-gradient-to-r ${chain.gradient} shadow-lg flex items-center justify-center gap-2 disabled:opacity-70`}
              >
                {step === "sending" ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" /> Sending…
                  </>
                ) : (
                  "Confirm & send"
                )}
              </motion.button>
            </div>
          </motion.div>
        )}

        {step === "done" && result && (
          <motion.div key="done" {...slide} className="text-center space-y-4 py-2">
            <SuccessCheck />
            <div>
              <p className="text-lg font-bold">Transaction sent</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                It can take a little while to confirm on {chain.name}.
              </p>
            </div>
            <a
              href={chain.explorerTx(result.txid)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              View on explorer <ExternalLink className="w-4 h-4" />
            </a>
            <button onClick={onClose} className="w-full py-3 rounded-xl font-semibold bg-gray-100 dark:bg-gray-800">
              Done
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Row({ label, value, mono, bold }: { label: string; value: string; mono?: boolean; bold?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-gray-500 dark:text-gray-400">{label}</span>
      <span className={`text-right break-all ${mono ? "font-mono" : ""} ${bold ? "font-bold" : "font-medium"}`}>{value}</span>
    </div>
  );
}
