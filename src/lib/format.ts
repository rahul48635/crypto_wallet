import { formatUnits, parseUnits } from "ethers";

/** Base units → human string, trimmed to `maxDecimals`. */
export function formatAmount(value: bigint, decimals: number, maxDecimals = 6): string {
  const [whole, fraction = ""] = formatUnits(value, decimals).split(".");
  const trimmed = fraction.slice(0, maxDecimals).replace(/0+$/, "");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return trimmed ? `${grouped}.${trimmed}` : grouped;
}

/** Human string → base units. Returns null for anything that isn't a valid positive amount. */
export function parseAmount(input: string, decimals: number): bigint | null {
  let clean = input.trim();
  // Commas only as thousands separators ("1,250.5"). "0,5" must not quietly become 5.
  if (/^[1-9]\d{0,2}(,\d{3})+(\.\d*)?$/.test(clean)) clean = clean.replace(/,/g, "");
  if (!/^\d*\.?\d+$|^\d+\.$/.test(clean)) return null;
  const [, fraction = ""] = clean.split(".");
  if (fraction.length > decimals) return null;
  try {
    const value = parseUnits(clean, decimals);
    return value > 0n ? value : null;
  } catch {
    return null;
  }
}

/** Exact decimal string (no grouping) for filling an input field. */
export const toInputString = (value: bigint, decimals: number) =>
  formatUnits(value, decimals).replace(/\.0$/, "");

export const shortAddress = (address: string, size = 6) =>
  address.length <= size * 2 + 3 ? address : `${address.slice(0, size)}…${address.slice(-size)}`;
