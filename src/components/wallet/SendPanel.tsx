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
              <span className="text-xs text-zinc-400">Recipient address</span>
              <input
                value={to}
                onChange={(e) => setTo(e.target.value)}
                placeholder={`${chain.name} address`}
                spellCheck={false}
                autoComplete="off"
                className="field mt-1.5 font-mono"
              />
            </label>

            <label className="block">
              <span className="flex justify-between text-xs text-zinc-400">
                Amount
                <span className="text-zinc-500">
                  Balance: {balance === null ? "…" : fmt(balance)}
                </span>
              </span>
              <div className="mt-1.5 flex rounded-xl border border-white/10 bg-ink-900 focus-within:border-brass-400/60 focus-within:ring-2 focus-within:ring-brass-400/20">
                <input
                  value={amountText}
                  onChange={(e) => setAmountText(e.target.value)}
                  placeholder="0.0"
                  inputMode="decimal"
                  className="min-w-0 flex-1 bg-transparent px-4 py-3 font-mono text-lg text-zinc-100 placeholder:text-zinc-700 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={!maxSendable}
                  onClick={() => maxSendable && setAmountText(toInputString(maxSendable, chain.decimals))}
                  className="m-1.5 rounded-lg border border-white/10 px-3 text-[11px] font-medium tracking-wide text-zinc-300 hover:bg-white/5 disabled:opacity-40"
                >
                  MAX
                </button>
                <span className="flex items-center px-4 text-sm text-zinc-500">{chain.symbol}</span>
              </div>
            </label>

            <div className="flex justify-between text-xs text-zinc-500">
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
                  className="flex gap-2 text-xs text-rose-300"
                >
                  <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" /> {p}
                </motion.p>
              ))}
            </AnimatePresence>

            <motion.button
              whileTap={{ scale: 0.97 }}
              disabled={!canReview}
              onClick={() => setStep("review")}
              className="btn-primary w-full py-3"
            >
              Review
            </motion.button>
          </motion.div>
        )}

        {(step === "review" || step === "sending") && amount !== null && (
          <motion.div key="review" {...slide} className="space-y-4">
            <div className="space-y-3 rounded-xl border border-white/[0.06] bg-ink-900 p-4 text-sm">
              <Row label="From" value={shortAddress(account.address, 8)} mono />
              <Row label="To" value={shortAddress(to.trim(), 8)} mono />
              <Row label="Network" value={`${chain.name} ${chain.networkLabel}`} />
              <Row label="Amount" value={fmt(amount)} />
              <Row label="Network fee (max)" value={fee === null ? "—" : fmt(fee)} />
              <div className="border-t border-white/[0.06] pt-3">
                <Row label="Total" value={fee === null ? fmt(amount) : fmt(amount + fee)} bold />
              </div>
            </div>
            <p className="flex gap-2 text-xs text-zinc-500">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300/80" />
              Blockchain transfers can&apos;t be reversed. Check the address before you confirm.
            </p>
            {error && <p className="break-words text-xs text-rose-300">{error}</p>}
            <div className="flex gap-3">
              <button
                onClick={() => setStep("form")}
                disabled={step === "sending"}
                className="btn-ghost py-3"
              >
                <ArrowLeft className="w-4 h-4" /> Edit
              </button>
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={submit}
                disabled={step === "sending"}
                className="btn-primary flex-1 py-3"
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
              <p className="text-lg font-medium text-zinc-100">Transaction sent</p>
              <p className="text-sm text-zinc-500">
                It can take a little while to confirm on {chain.name}.
              </p>
            </div>
            <a
              href={chain.explorerTx(result.txid)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sm text-brass-300 hover:underline"
            >
              View on explorer <ExternalLink className="w-4 h-4" />
            </a>
            <button onClick={onClose} className="btn-ghost w-full py-3">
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
      <span className="text-zinc-500">{label}</span>
      <span className={`text-right break-all ${mono ? "font-mono" : ""} ${bold ? "font-semibold text-zinc-50" : "text-zinc-200"}`}>{value}</span>
    </div>
  );
}
