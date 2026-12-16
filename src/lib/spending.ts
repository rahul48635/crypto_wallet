import { NETWORK_MODE } from "../config/network";
import type { ChainId } from "./chains";

/** A send made from this wallet. Only public data is stored: no keys, no seed. */
export interface SpendRecord {
  chain: ChainId;
  txid: string;
  to: string;
  amount: string; // base units, as string because bigint isn't JSON-serialisable
  fee: string;
  time: number;
}

const MAX_RECORDS = 50;
const key = (chain: ChainId, address: string) => `spending:${NETWORK_MODE}:${chain}:${address}`;

export function loadSpending(chain: ChainId, address: string): SpendRecord[] {
  try {
    const raw = localStorage.getItem(key(chain, address));
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as SpendRecord[]) : [];
  } catch {
    return [];
  }
}

export function recordSpend(address: string, record: SpendRecord): SpendRecord[] {
  const next = [record, ...loadSpending(record.chain, address)].slice(0, MAX_RECORDS);
  try {
    localStorage.setItem(key(record.chain, address), JSON.stringify(next));
  } catch {
    // Storage full or unavailable (private mode): history just won't persist.
  }
  return next;
}

/** Total spent (amount + fee) within the last `days` days. */
export function spentWithin(records: SpendRecord[], days: number): bigint {
  const since = Date.now() - days * 24 * 60 * 60 * 1000;
  return records
    .filter((r) => r.time >= since)
    .reduce((sum, r) => sum + BigInt(r.amount) + BigInt(r.fee), 0n);
}
