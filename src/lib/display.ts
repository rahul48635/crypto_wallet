// Display helpers with no chain-library imports, safe for the landing page.

const usdFmt = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
const usdSmall = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 4 });

/** $97,250.40, with more decimals for sub-dollar values. */
export const formatUsd = (value: number) => (Math.abs(value) < 1 && value !== 0 ? usdSmall : usdFmt).format(value);

export const formatPct = (value: number) => `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;

export const relativeTime = (time: number) => {
  const mins = Math.round((Date.now() - time) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} d ago`;
  return new Date(time).toLocaleDateString();
};
