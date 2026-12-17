import { NextResponse } from "next/server";
import { pricesUrl } from "@/lib/server/alchemy";

/**
 * GET /api/prices: live USD prices for SOL, ETH and BTC from Alchemy's Prices API,
 * with the last 24 hours as hourly points for sparklines and the 24h change.
 * Cached for a minute in memory so every visitor doesn't spend an API call.
 */
const SYMBOLS = ["BTC", "ETH", "SOL"] as const;
type Symbol = (typeof SYMBOLS)[number];

export interface PriceQuote {
  price: number;
  change24h: number | null;
  spark: number[];
}
export interface PricesResponse {
  configured: boolean;
  prices: Partial<Record<Symbol, PriceQuote>>;
  updatedAt: string | null;
}

const TTL_MS = 60_000;
let cache: { at: number; data: PricesResponse } | null = null;

async function current(): Promise<Partial<Record<Symbol, number>>> {
  const qs = SYMBOLS.map((s) => `symbols=${s}`).join("&");
  const res = await fetch(pricesUrl(`/tokens/by-symbol?${qs}`)!, { cache: "no-store" });
  if (!res.ok) throw new Error(`Prices API ${res.status}`);
  const json = (await res.json()) as {
    data: { symbol: string; prices: { currency: string; value: string }[] }[];
  };
  const out: Partial<Record<Symbol, number>> = {};
  for (const row of json.data ?? []) {
    const usd = row.prices?.find((p) => p.currency.toLowerCase() === "usd");
    if (usd && SYMBOLS.includes(row.symbol as Symbol)) out[row.symbol as Symbol] = Number(usd.value);
  }
  return out;
}

async function history(symbol: Symbol): Promise<number[]> {
  const end = new Date();
  const start = new Date(end.getTime() - 24 * 3600_000);
  const res = await fetch(pricesUrl("/tokens/historical")!, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ symbol, startTime: start.toISOString(), endTime: end.toISOString(), interval: "1h" }),
    cache: "no-store",
  });
  if (!res.ok) return [];
  const json = (await res.json()) as { data?: { value: string }[] };
  return (json.data ?? []).map((p) => Number(p.value)).filter(Number.isFinite);
}

export async function GET() {
  if (!pricesUrl("")) {
    return NextResponse.json<PricesResponse>({ configured: false, prices: {}, updatedAt: null });
  }
  if (cache && Date.now() - cache.at < TTL_MS) return NextResponse.json(cache.data);

  try {
    const [now, ...series] = await Promise.all([current(), ...SYMBOLS.map(history)]);
    const prices: PricesResponse["prices"] = {};
    SYMBOLS.forEach((symbol, i) => {
      const price = now[symbol];
      if (price === undefined) return;
      const spark = [...series[i], price];
      const first = series[i][0];
      prices[symbol] = { price, spark, change24h: first ? ((price - first) / first) * 100 : null };
    });
    const data: PricesResponse = { configured: true, prices, updatedAt: new Date().toISOString() };
    cache = { at: Date.now(), data };
    return NextResponse.json(data);
  } catch (e) {
    // Serve the last good answer if Alchemy hiccups.
    if (cache) return NextResponse.json(cache.data);
    return NextResponse.json({ error: e instanceof Error ? e.message : "Prices unavailable" }, { status: 502 });
  }
}
