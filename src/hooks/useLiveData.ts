"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CHAINS, type ActivityItem, type DerivedAccount, type TokenHolding } from "@/lib/chains";

type LoadState<T> = { data: T | null; error: string | null; loading: boolean };

/** Loads something for the current account, drops answers for accounts the user has left. */
function useAccountQuery<T>(account: DerivedAccount | null, load: ((a: DerivedAccount) => Promise<T>) | null, refreshMs: number) {
  const [state, setState] = useState<LoadState<T>>({ data: null, error: null, loading: false });
  const current = useRef(account);
  current.current = account;

  const run = useCallback(async () => {
    if (!account || !load) return;
    setState((s) => ({ ...s, loading: true }));
    try {
      const data = await load(account);
      if (current.current === account) setState({ data, error: null, loading: false });
    } catch (e) {
      if (current.current === account)
        setState((s) => ({ data: s.data, error: e instanceof Error ? e.message : "Unavailable", loading: false }));
    }
  }, [account, load]);

  useEffect(() => {
    setState({ data: null, error: null, loading: !!account && !!load });
    run();
    const timer = setInterval(run, refreshMs);
    return () => clearInterval(timer);
  }, [run, account, load, refreshMs]);

  return { ...state, refresh: run };
}

const activityOf = (a: DerivedAccount) => CHAINS[a.chain].getActivity(a.address);
const tokensOf = (a: DerivedAccount) => CHAINS[a.chain].getTokens!(a.address);

export function useActivity(account: DerivedAccount | null) {
  return useAccountQuery<ActivityItem[]>(account, activityOf, 45_000);
}

export function useTokens(account: DerivedAccount | null) {
  const supported = !!account && !!CHAINS[account.chain].getTokens;
  return useAccountQuery<TokenHolding[]>(account, supported ? tokensOf : null, 90_000);
}
