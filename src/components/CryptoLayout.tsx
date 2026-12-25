import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FlaskConical, Radio } from "lucide-react";
import { IS_TESTNET } from "../config/network";
import { useMnemonic } from "../contexts/MneumonicContext";
import { useAccounts, useAccountState, useSeed } from "../hooks/useWallet";
import { useActivity, useTokens } from "../hooks/useLiveData";
import { usePrices } from "../hooks/usePrices";
import { CHAINS, type ChainId } from "../lib/chains";
import { ActivityFeed } from "./wallet/ActivityFeed";
import { BalanceHero } from "./wallet/BalanceHero";
import { ChainSelector } from "./wallet/ChainSelector";
import { ReceivePanel } from "./wallet/ReceivePanel";
import { SeedPhraseCard } from "./wallet/SeedPhraseCard";
import { SendPanel } from "./wallet/SendPanel";
import { SpendingSection } from "./wallet/SpendingSection";
import { TokenList } from "./wallet/TokenList";
import { Modal } from "./wallet/ui";

export const CryptoLayout = () => {
  const [chainId, setChainId] = useState<ChainId>("SOL");
  const [panel, setPanel] = useState<"send" | "receive" | null>(null);
  const chain = CHAINS[chainId];

  const { mnemonic } = useMnemonic();
  const seed = useSeed(mnemonic);
  const { accounts, account, addAccount, selectAccount } = useAccounts(seed, chainId);
  const { balance, quote, status, error, spending, refresh, prepareSend, send } = useAccountState(account);
  const activity = useActivity(account);
  const tokens = useTokens(account);
  const { data: prices } = usePrices();
  // On test networks the coins have no market value, so no dollar figure is shown.
  const price = !IS_TESTNET && prices?.configured ? (prices.prices[chainId] ?? null) : null;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const refreshAll = () => {
    refresh();
    activity.refresh();
  };

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-5 pb-10 pt-8">
      <motion.header
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between"
      >
        <div>
          <h1 className="font-serif text-4xl tracking-tight text-zinc-50">Wallet</h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500">
            {IS_TESTNET ? (
              <span className="flex items-center gap-1 text-amber-200/80">
                <FlaskConical className="h-3 w-3" /> Test networks, no real money
              </span>
            ) : (
              <span className="flex items-center gap-1">
                <Radio className="h-3 w-3" /> Mainnet
              </span>
            )}
            <span>Keys held in this tab only</span>
          </p>
        </div>
        <ChainSelector value={chainId} onChange={setChainId} />
      </motion.header>

      <AnimatePresence mode="wait">
        <motion.div
          key={chainId}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]"
        >
          <div className="min-w-0 space-y-6">
            <BalanceHero
              chain={chain}
              account={account}
              accounts={accounts}
              balance={balance}
              price={price}
              status={status}
              error={error}
              onRefresh={refreshAll}
              onSelectAccount={selectAccount}
              onAddAccount={addAccount}
              onSend={() => setPanel("send")}
              onReceive={() => setPanel("receive")}
            />
            <SpendingSection chain={chain} balance={balance} quote={quote} spending={spending} />
          </div>
          <aside className="space-y-6">
            <ActivityFeed chain={chain} items={activity.data} loading={activity.loading} error={activity.error} />
            {chain.getTokens && <TokenList tokens={tokens.data} loading={tokens.loading} error={tokens.error} />}
          </aside>
        </motion.div>
      </AnimatePresence>

      <SeedPhraseCard />

      <Modal open={panel === "send" && !!account} onClose={() => setPanel(null)} title={`Send ${chain.symbol}`}>
        {account && (
          <SendPanel
            chain={chain}
            account={account}
            balance={balance}
            quote={quote}
            onPrepare={prepareSend}
            onSend={async (to, amount, prepared) => {
              const sent = await send(to, amount, prepared);
              setTimeout(activity.refresh, 5000);
              sent.settled.then(activity.refresh);
              return sent;
            }}
            onClose={() => setPanel(null)}
          />
        )}
      </Modal>
      <Modal open={panel === "receive" && !!account} onClose={() => setPanel(null)} title={`Receive ${chain.symbol}`}>
        {account && <ReceivePanel chain={chain} account={account} onFunded={refreshAll} />}
      </Modal>
    </main>
  );
};
