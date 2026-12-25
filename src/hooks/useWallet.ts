import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { mnemonicToSeed } from "bip39";
import { CHAINS, type ChainId, type DerivedAccount, type FeeQuote, type PreparedSend, type TxStatus } from "../lib/chains";
import { loadSpending, markSpendFailed, recordSpend, type SpendRecord } from "../lib/spending";

const REFRESH_MS = 20_000;
const STATUS_POLL_MS = 2_000;
const STATUS_WAIT_MS = 90_000;

/** Polls until the network confirms or rejects a transaction, or gives up as "pending". */
async function waitForStatus(chain: ChainId, txid: string): Promise<TxStatus> {
  const deadline = Date.now() + STATUS_WAIT_MS;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, STATUS_POLL_MS));
    // A failed lookup says nothing about the transaction, so keep asking.
    const status = await CHAINS[chain].getStatus(txid).catch((): TxStatus => "pending");
    if (status !== "pending") return status;
  }
  return "pending";
}

export interface SentTransfer {
  txid: string;
  /** Resolves with the on-chain outcome; "pending" if it's still open after the wait. */
  settled: Promise<TxStatus>;
}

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
        // Keep the last quote: a missed fee lookup shouldn't block sending.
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

  const prepareSend = useCallback(
    async (to: string, amount: bigint) => {
      if (!account) throw new Error("No account selected");
      return CHAINS[account.chain].prepare(account, to, amount);
    },
    [account],
  );

  const send = useCallback(
    async (to: string, amount: bigint, prepared: PreparedSend): Promise<SentTransfer> => {
      if (!account) throw new Error("No account selected");
      const { chain, address } = account;
      // The user may have switched accounts while this was in flight.
      const show = (records: SpendRecord[]) => {
        if (current.current === account) setSpending(records);
      };
      const { txid, fee } = await prepared.submit();
      show(recordSpend(address, { chain, txid, to, amount: amount.toString(), fee: fee.toString(), time: Date.now() }));
      const settled = waitForStatus(chain, txid).then((status) => {
        if (status === "failed") show(markSpendFailed(chain, address, txid));
        refresh();
        return status;
      });
      // Bitcoin takes minutes to confirm, but the balance changes as soon as it's broadcast.
      setTimeout(refresh, 4000);
      return { txid, settled };
    },
    [account, refresh],
  );

  return { balance, quote, status, error, spending, refresh, prepareSend, send };
}
