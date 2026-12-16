import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { mnemonicToSeed } from "bip39";
import { CHAINS, type ChainId, type DerivedAccount, type FeeQuote } from "../lib/chains";
import { loadSpending, recordSpend, type SpendRecord } from "../lib/spending";

const REFRESH_MS = 20_000;

/** BIP39 seed for the current phrase (PBKDF2 runs async so the UI doesn't freeze). */
export function useSeed(mnemonic: string) {
  const [seed, setSeed] = useState<{ mnemonic: string; seed: Uint8Array } | null>(null);

  useEffect(() => {
    let cancelled = false;
    mnemonicToSeed(mnemonic).then((buf) => {
      if (!cancelled) setSeed({ mnemonic, seed: new Uint8Array(buf) });
    });
    return () => {
      cancelled = true;
    };
  }, [mnemonic]);

  // Never hand out a seed that belongs to a previous phrase.
  return seed?.mnemonic === mnemonic ? seed.seed : null;
}

/** Accounts per chain. Each chain keeps its own list of derived indices. */
export function useAccounts(seed: Uint8Array | null, chain: ChainId) {
  const [counts, setCounts] = useState<Record<ChainId, number>>({ SOL: 1, ETH: 1, BTC: 1 });
  const [selected, setSelected] = useState<Record<ChainId, number>>({ SOL: 0, ETH: 0, BTC: 0 });

  // A new seed means a new wallet: start again from the first account.
  useEffect(() => {
    setCounts({ SOL: 1, ETH: 1, BTC: 1 });
    setSelected({ SOL: 0, ETH: 0, BTC: 0 });
  }, [seed]);

  const accounts = useMemo<DerivedAccount[]>(() => {
    if (!seed) return [];
    return Array.from({ length: counts[chain] }, (_, i) => CHAINS[chain].derive(seed, i));
  }, [seed, chain, counts]);

  const addAccount = useCallback(() => {
    setCounts((c) => ({ ...c, [chain]: c[chain] + 1 }));
    setSelected((s) => ({ ...s, [chain]: counts[chain] }));
  }, [chain, counts]);

  const selectAccount = useCallback(
    (index: number) => setSelected((s) => ({ ...s, [chain]: index })),
    [chain],
  );

  return {
    accounts,
    account: accounts[selected[chain]] ?? accounts[0] ?? null,
    addAccount,
    selectAccount,
  };
}

type Status = "idle" | "loading" | "ready" | "error";

/** Live balance, fee quote and spending history for one account. */
export function useAccountState(account: DerivedAccount | null) {
  const [balance, setBalance] = useState<bigint | null>(null);
  const [quote, setQuote] = useState<FeeQuote | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [spending, setSpending] = useState<SpendRecord[]>([]);
  // Responses for an account the user has already switched away from are dropped.
  const current = useRef(account);
  current.current = account;

  const refresh = useCallback(async () => {
    if (!account) return;
    const adapter = CHAINS[account.chain];
    const stillCurrent = () => current.current === account;
    setStatus((s) => (s === "ready" ? "ready" : "loading"));
    try {
      const bal = await adapter.getBalance(account.address);
      if (!stillCurrent()) return;
      setBalance(bal);
      setError(null);
      setStatus("ready");
      try {
        const q = await adapter.quote(account, bal);
        if (stillCurrent()) setQuote(q);
      } catch {
        if (stillCurrent()) setQuote(null);
      }
    } catch (e) {
      if (!stillCurrent()) return;
      setError(e instanceof Error ? e.message : "Could not load balance");
      setStatus("error");
    }
  }, [account]);

  useEffect(() => {
    setBalance(null);
    setQuote(null);
    setError(null);
    setStatus("idle");
    setSpending(account ? loadSpending(account.chain, account.address) : []);
    if (!account) return;
    refresh();
    const timer = setInterval(refresh, REFRESH_MS);
    return () => clearInterval(timer);
  }, [account, refresh]);

  const send = useCallback(
    async (to: string, amount: bigint) => {
      if (!account) throw new Error("No account selected");
      const result = await CHAINS[account.chain].send(account, to, amount);
      setSpending(
        recordSpend(account.address, {
          chain: account.chain,
          txid: result.txid,
          to,
          amount: amount.toString(),
          fee: result.fee.toString(),
          time: Date.now(),
        }),
      );
      // Give the network a moment, then pick up the new balance.
      setTimeout(refresh, 4000);
      return result;
    },
    [account, refresh],
  );

  return { balance, quote, status, error, spending, refresh, send };
}
