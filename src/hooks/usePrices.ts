"use client";

import { useEffect, useState } from "react";
import type { PricesResponse } from "@/app/api/prices/route";

export type { PriceQuote, PricesResponse } from "@/app/api/prices/route";

// Kept apart from the wallet hooks so the landing page doesn't load any chain libraries.
/** Live USD prices from /api/prices (Alchemy). `configured` is false when the server has no key. */
export function usePrices(refreshMs = 60_000) {
  const [data, setData] = useState<PricesResponse | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch("/api/prices");
        if (!res.ok) throw new Error(String(res.status));
        const json = (await res.json()) as PricesResponse;
        if (!cancelled) {
          setData(json);
          setFailed(false);
        }
      } catch {
        if (!cancelled) setFailed(true);
      }
    };
    load();
    const timer = setInterval(load, refreshMs);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [refreshMs]);

  return { data, failed, loading: data === null && !failed };
}
