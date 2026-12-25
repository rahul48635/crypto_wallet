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
  /** Rejected on-chain: the fee was paid but the amount never left. */
  failed?: boolean;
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

function save(chain: ChainId, address: string, records: SpendRecord[]): SpendRecord[] {
  try {
    localStorage.setItem(key(chain, address), JSON.stringify(records));
  } catch {
    // Storage full or unavailable (private mode): history just won't persist.
  }
  return records;
}

export const recordSpend = (address: string, record: SpendRecord) =>
  save(record.chain, address, [record, ...loadSpending(record.chain, address)].slice(0, MAX_RECORDS));

export const markSpendFailed = (chain: ChainId, address: string, txid: string) =>
  save(
    chain,
    address,
    loadSpending(chain, address).map((r) => (r.txid === txid ? { ...r, failed: true } : r)),
  );

/** Total spent (amount + fee) within the last `days` days. */
export function spentWithin(records: SpendRecord[], days: number): bigint {
  const since = Date.now() - days * 24 * 60 * 60 * 1000;
  return records
    .filter((r) => r.time >= since)
    .reduce((sum, r) => sum + (r.failed ? 0n : BigInt(r.amount)) + BigInt(r.fee), 0n);
}
