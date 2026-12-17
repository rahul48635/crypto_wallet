import { motion } from "framer-motion";
import { CHAIN_ORDER, CHAINS, type ChainId } from "../../lib/chains";
import { CoinBadge } from "../ui/CoinBadge";

export function ChainSelector({ value, onChange }: { value: ChainId; onChange: (id: ChainId) => void }) {
  return (
    <div role="tablist" aria-label="Choose a chain" className="inline-flex rounded-xl border border-white/[0.07] bg-ink-900 p-1">
      {CHAIN_ORDER.map((id) => {
        const active = id === value;
        return (
          <button
            key={id}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(id)}
            className={`relative z-0 flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm transition-colors ${
              active ? "text-zinc-50" : "text-zinc-500 hover:text-zinc-200"
            }`}
          >
            {active && (
              <motion.span
                layoutId="chain-pill"
                className="absolute inset-0 -z-10 rounded-lg border border-white/10 bg-white/[0.06]"
                transition={{ type: "spring", stiffness: 400, damping: 34 }}
              />
            )}
            <CoinBadge symbol={id} size={20} />
            {CHAINS[id].symbol}
          </button>
        );
      })}
    </div>
  );
}
