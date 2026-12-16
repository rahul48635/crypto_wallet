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
        className={`mx-auto w-fit p-1.5 rounded-3xl bg-gradient-to-br ${chain.gradient} shadow-xl`}
      >
        <div className="bg-white p-4 rounded-[1.25rem]">
          <QRCodeSVG value={account.address} size={196} level="M" marginSize={0} />
        </div>
      </motion.div>

      <div>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
          Your {chain.name} address (Account {account.index + 1})
        </p>
        <motion.button
          whileTap={{ scale: 0.98 }}
          onClick={() => copy(account.address)}
          className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 font-mono text-sm break-all hover:border-indigo-400 transition-colors"
        >
          {account.address}
        </motion.button>
        <button
          onClick={() => copy(account.address)}
          className={`mt-3 w-full py-3 rounded-xl font-semibold text-white bg-gradient-to-r ${chain.gradient} flex items-center justify-center gap-2`}
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          {copied ? "Copied" : "Copy address"}
        </button>
      </div>

      <p className="text-xs text-left text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-900/30 rounded-xl p-3 flex gap-2">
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
              className="w-full py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {airdrop === "loading" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Droplets className="w-4 h-4" />}
              {airdrop === "done" ? "1 test SOL requested" : "Request 1 test SOL (devnet airdrop)"}
            </button>
          )}
          {airdrop === "error" && (
            <p className="text-red-600 dark:text-red-400 text-xs break-words">
              {airdropError}. The devnet faucet is often rate-limited; try the web faucet below.
            </p>
          )}
          {chain.faucet && (
            <a
              href={chain.faucet}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Get free test {chain.symbol} from a faucet <ExternalLink className="w-4 h-4" />
            </a>
          )}
        </div>
      )}
    </div>
  );
}
