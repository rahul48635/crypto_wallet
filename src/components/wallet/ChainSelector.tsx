import { motion } from "framer-motion";
import { CHAIN_ORDER, CHAINS, type ChainId } from "../../lib/chains";

export function ChainSelector({ value, onChange }: { value: ChainId; onChange: (id: ChainId) => void }) {
  return (
    <div
      role="tablist"
      aria-label="Choose a cryptocurrency"
      className="relative inline-flex p-1 rounded-2xl bg-white/70 dark:bg-gray-800/70 backdrop-blur border border-gray-200 dark:border-gray-700 shadow-sm"
    >
      {CHAIN_ORDER.map((id) => {
        const chain = CHAINS[id];
        const active = id === value;
        return (
          <button
            key={id}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(id)}
            className={`relative z-0 px-4 py-2 rounded-xl font-semibold text-sm flex items-center gap-2 transition-colors ${
              active ? "text-white" : "text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
            }`}
          >
            {active && (
              <motion.span
                layoutId="chain-pill"
                className={`absolute inset-0 -z-10 rounded-xl bg-gradient-to-r ${chain.gradient} shadow-lg`}
                transition={{ type: "spring", stiffness: 400, damping: 32 }}
              />
            )}
            <motion.span
              className="text-lg leading-none"
              animate={active ? { rotate: [0, -15, 15, 0], scale: [1, 1.2, 1] } : { rotate: 0, scale: 1 }}
              transition={{ duration: 0.5 }}
            >
              {chain.icon}
            </motion.span>
            {chain.symbol}
          </button>
        );
      })}
    </div>
  );
}
