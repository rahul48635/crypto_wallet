import { useState } from "react";
import { motion } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import { AlertTriangle, Check, Copy, Droplets, ExternalLink, Loader2 } from "lucide-react";
import { IS_TESTNET } from "../../config/network";
import type { ChainAdapter, DerivedAccount } from "../../lib/chains";
import { requestSolAirdrop } from "../../lib/chains/solana";
import { useCopy } from "./helpers";

interface Props {
  chain: ChainAdapter;
  account: DerivedAccount;
  onFunded: () => void;
}

export function ReceivePanel({ chain, account, onFunded }: Props) {
  const { copied, copy } = useCopy();
  const [airdrop, setAirdrop] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [airdropError, setAirdropError] = useState("");

  const requestAirdrop = async () => {
    setAirdrop("loading");
    try {
      await requestSolAirdrop(account.address);
      setAirdrop("done");
      setTimeout(onFunded, 3000);
    } catch (e) {
      setAirdrop("error");
      setAirdropError(e instanceof Error ? e.message : "Airdrop failed");
    }
  };

  return (
    <div className="space-y-5 text-center">
      <motion.div
        initial={{ scale: 0.8, rotate: -6, opacity: 0 }}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 220, damping: 18 }}
        className="mx-auto w-fit rounded-2xl border border-white/10 bg-ink-900 p-2"
      >
        <div className="rounded-xl bg-zinc-100 p-4">
          <QRCodeSVG value={account.address} size={196} level="M" marginSize={0} />
        </div>
      </motion.div>

      <div>
        <p className="mb-2 text-xs text-zinc-500">
          Your {chain.name} address (Account {account.index + 1})
        </p>
        <motion.button
          whileTap={{ scale: 0.98 }}
          onClick={() => copy(account.address)}
          className="w-full break-all rounded-xl border border-white/10 bg-ink-900 p-3 font-mono text-sm text-zinc-200 transition-colors hover:border-white/20"
        >
          {account.address}
        </motion.button>
        <button
          onClick={() => copy(account.address)}
          className="btn-primary mt-3 w-full py-3"
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          {copied ? "Copied" : "Copy address"}
        </button>
      </div>

      <p className="flex gap-2 rounded-xl border border-amber-300/15 bg-amber-300/[0.04] p-3 text-left text-xs text-amber-100/80">
        <AlertTriangle className="w-4 h-4 shrink-0" />
        Only send {chain.symbol} on {chain.name} {chain.networkLabel} to this address. Other coins or networks
        sent here can be lost.
      </p>

      {IS_TESTNET && (
        <div className="space-y-2 text-sm">
          {chain.id === "SOL" && (
            <button
              onClick={requestAirdrop}
              disabled={airdrop === "loading" || airdrop === "done"}
              className="btn-ghost w-full"
            >
              {airdrop === "loading" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Droplets className="w-4 h-4" />}
              {airdrop === "done" ? "1 test SOL requested" : "Request 1 test SOL (devnet airdrop)"}
            </button>
          )}
          {airdrop === "error" && (
            <p className="break-words text-xs text-rose-300">
              {airdropError}. The devnet faucet is often rate-limited; try the web faucet below.
            </p>
          )}
          {chain.faucet && (
            <a
              href={chain.faucet}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-brass-300 hover:underline"
            >
              Get free test {chain.symbol} from a faucet <ExternalLink className="w-4 h-4" />
            </a>
          )}
        </div>
      )}
    </div>
  );
}
