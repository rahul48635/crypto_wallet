import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, ArrowLeft, ExternalLink, Loader2, XCircle } from "lucide-react";
import type { ChainAdapter, DerivedAccount, FeeQuote, PreparedSend, TxStatus } from "../../lib/chains";
import { formatAmount, parseAmount, shortAddress, toInputString } from "../../lib/format";
import { sendErrorMessage } from "../../lib/send-errors";
import type { SentTransfer } from "../../hooks/useWallet";
import { SuccessCheck } from "./ui";

type Step = "form" | "checking" | "review" | "sending" | "done";

interface Props {
  chain: ChainAdapter;
  account: DerivedAccount;
  balance: bigint | null;
  quote: FeeQuote | null;
  /** Checks this exact transfer with the network. Throws a readable message if it can't go through. */
  onPrepare: (to: string, amount: bigint) => Promise<PreparedSend>;
  onSend: (to: string, amount: bigint, prepared: PreparedSend) => Promise<SentTransfer>;
  onClose: () => void;
}

const slide = {
  initial: { opacity: 0, x: 40 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -40 },
  transition: { type: "spring" as const, stiffness: 300, damping: 30 },
};

const OUTCOME: Record<TxStatus | "waiting", { title: string; detail: (chain: string) => string }> = {
  waiting: { title: "Transaction sent", detail: (chain) => `Waiting for ${chain} to confirm it…` },
  pending: { title: "Transaction sent", detail: (chain) => `${chain} hasn't confirmed it yet. Follow it on the explorer.` },
  confirmed: { title: "Transaction confirmed", detail: (chain) => `It went through on ${chain}.` },
  failed: { title: "Transaction failed", detail: (chain) => `${chain} rejected it. The amount stayed in your wallet; only the fee was spent.` },
};

/** Ethereum and Bitcoin addresses can be written in more than one letter case. */
const sameAddress = (to: string, { chain, address }: DerivedAccount) =>
  chain === "SOL" ? to === address : to.toLowerCase() === address.toLowerCase();

export function SendPanel({ chain, account, balance, quote, onPrepare, onSend, onClose }: Props) {
  const [step, setStep] = useState<Step>("form");
  const [to, setTo] = useState("");
  const [amountText, setAmountText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [prepared, setPrepared] = useState<PreparedSend | null>(null);
  const [sent, setSent] = useState<{ txid: string; status: TxStatus | "waiting" } | null>(null);

  // Switching chain or account mid-flow starts over.
  useEffect(() => {
    setStep("form");
    setTo("");
    setAmountText("");
    setError(null);
    setPrepared(null);
    setSent(null);
  }, [account.address]);

  const amount = useMemo(() => parseAmount(amountText, chain.decimals), [amountText, chain.decimals]);
  const fee = prepared?.fee ?? quote?.fee ?? null;
  const maxSendable = quote?.maxSendable ?? null;

  const problems = useMemo(() => {
    const list: string[] = [];
    const trimmed = to.trim();
    if (trimmed && !chain.isValidAddress(trimmed)) list.push(`That isn't a valid ${chain.name} ${chain.networkLabel} address.`);
    if (trimmed && sameAddress(trimmed, account)) list.push("That's this wallet's own address.");
    if (amountText && amount === null) list.push(`Enter an amount like 0.5, with at most ${chain.decimals} decimal places.`);
    if (amount !== null && maxSendable !== null && amount > maxSendable)
      list.push(`Amount plus network fee is more than your balance. You can send up to ${formatAmount(maxSendable, chain.decimals, chain.decimals)} ${chain.symbol}.`);
    return list;
  }, [to, amountText, amount, maxSendable, chain, account]);

  const canReview = to.trim() !== "" && amount !== null && problems.length === 0 && balance !== null;

  const edit = (apply: () => void) => {
    apply();
    setError(null);
    setPrepared(null);
  };

  const review = async () => {
    if (amount === null) return;
    setStep("checking");
    setError(null);
    try {
      setPrepared(await onPrepare(to.trim(), amount));
      setStep("review");
    } catch (e) {
      setError(sendErrorMessage(e));
      setStep("form");
    }
  };

  const submit = async () => {
    if (amount === null || prepared === null) return;
    setStep("sending");
    setError(null);
    try {
      const { txid, settled } = await onSend(to.trim(), amount, prepared);
      setSent({ txid, status: "waiting" });
      setStep("done");
      settled.then((status) => setSent((s) => (s?.txid === txid ? { txid, status } : s)));
    } catch (e) {
      setError(sendErrorMessage(e, true));
      setStep("review");
    }
  };

  const fmt = (v: bigint) => `${formatAmount(v, chain.decimals, chain.decimals)} ${chain.symbol}`;

  return (
    <div className="relative overflow-hidden">
      <AnimatePresence mode="wait" initial={false}>
        {(step === "form" || step === "checking") && (
          <motion.div key="form" {...slide} className="space-y-4">
            <label className="block">
              <span className="text-xs text-zinc-400">Recipient address</span>
              <input
                value={to}
                onChange={(e) => edit(() => setTo(e.target.value))}
                disabled={step === "checking"}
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
                  onChange={(e) => edit(() => setAmountText(e.target.value))}
                  disabled={step === "checking"}
                  placeholder="0.0"
                  inputMode="decimal"
                  className="min-w-0 flex-1 bg-transparent px-4 py-3 font-mono text-lg text-zinc-100 placeholder:text-zinc-700 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={!maxSendable || step === "checking"}
                  onClick={() => maxSendable && edit(() => setAmountText(toInputString(maxSendable, chain.decimals)))}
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
              {[...problems, ...(error ? [error] : [])].map((p) => (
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
              disabled={!canReview || step === "checking"}
              onClick={review}
              className="btn-primary w-full py-3"
            >
              {step === "checking" ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" /> Checking…
                </>
              ) : (
                "Review"
              )}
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
                onClick={() => edit(() => setStep("form"))}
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

        {step === "done" && sent && (
          <motion.div key="done" {...slide} className="text-center space-y-4 py-2">
            {sent.status === "failed" ? (
              <XCircle className="mx-auto h-20 w-20 text-rose-300" strokeWidth={1.25} />
            ) : (
              <SuccessCheck />
            )}
            <div role="status">
              <p className="text-lg font-medium text-zinc-100">{OUTCOME[sent.status].title}</p>
              <p className="flex items-center justify-center gap-2 text-sm text-zinc-500">
                {sent.status === "waiting" && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {OUTCOME[sent.status].detail(chain.name)}
              </p>
            </div>
            <a
              href={chain.explorerTx(sent.txid)}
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
