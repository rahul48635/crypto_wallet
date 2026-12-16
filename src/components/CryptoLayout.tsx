import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FlaskConical, Wallet } from "lucide-react";
import { IS_TESTNET } from "../config/network";
import { useMnemonic } from "../contexts/MneumonicContext";
import { useAccounts, useAccountState, useSeed } from "../hooks/useWallet";
import { CHAINS, type ChainId } from "../lib/chains";
import { BalanceHero } from "./wallet/BalanceHero";
import { ChainSelector } from "./wallet/ChainSelector";
import { ReceivePanel } from "./wallet/ReceivePanel";
import { SeedPhraseCard } from "./wallet/SeedPhraseCard";
import { SendPanel } from "./wallet/SendPanel";
import { SpendingSection } from "./wallet/SpendingSection";
import { Modal } from "./wallet/ui";

export const CryptoLayout = () => {
  const [chainId, setChainId] = useState<ChainId>("SOL");
  const [panel, setPanel] = useState<"send" | "receive" | null>(null);
  const chain = CHAINS[chainId];

  const { mnemonic } = useMnemonic();
  const seed = useSeed(mnemonic);
  const { accounts, account, addAccount, selectAccount } = useAccounts(seed, chainId);
  const { balance, quote, status, error, spending, refresh, send } = useAccountState(account);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 text-gray-900 dark:text-gray-100">
      <div className="container mx-auto px-4 py-6 space-y-6 max-w-5xl">
        <motion.header
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row md:items-center md:justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <motion.div
              className="w-11 h-11 rounded-2xl bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center shadow-lg"
              whileHover={{ rotate: -10, scale: 1.05 }}
            >
              <Wallet className="w-5 h-5 text-white" />
            </motion.div>
            <div>
              <h1 className="text-2xl font-bold leading-tight">Crypto Wallet</h1>
              {IS_TESTNET && (
                <p className="text-xs font-medium text-amber-600 dark:text-amber-400 flex items-center gap-1">
                  <FlaskConical className="w-3 h-3" /> Test networks: no real money
                </p>
              )}
            </div>
          </div>
          <ChainSelector value={chainId} onChange={setChainId} />
        </motion.header>

        <AnimatePresence mode="wait">
          <motion.div
            key={chainId}
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 260, damping: 28 }}
            className="space-y-6"
          >
            <BalanceHero
              chain={chain}
              account={account}
              accounts={accounts}
              balance={balance}
              status={status}
              error={error}
              onRefresh={refresh}
              onSelectAccount={selectAccount}
              onAddAccount={addAccount}
              onSend={() => setPanel("send")}
              onReceive={() => setPanel("receive")}
            />
            <SpendingSection chain={chain} balance={balance} quote={quote} spending={spending} />
          </motion.div>
        </AnimatePresence>

        <SeedPhraseCard />
      </div>

      <Modal open={panel === "send" && !!account} onClose={() => setPanel(null)} title={`Send ${chain.symbol}`}>
        {account && (
          <SendPanel
            chain={chain}
            account={account}
            balance={balance}
            quote={quote}
            onSend={send}
            onClose={() => setPanel(null)}
          />
        )}
      </Modal>
      <Modal open={panel === "receive" && !!account} onClose={() => setPanel(null)} title={`Receive ${chain.symbol}`}>
        {account && <ReceivePanel chain={chain} account={account} onFunded={refresh} />}
      </Modal>
    </div>
  );
};
