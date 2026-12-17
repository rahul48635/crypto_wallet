"use client";

import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  Cpu,
  EyeOff,
  Fuel,
  Globe,
  KeyRound,
  Lock,
  MonitorSmartphone,
  PenLine,
  ServerOff,
} from "lucide-react";
import { CoinBadge } from "@/components/ui/CoinBadge";

// Example words for the illustration only. They are not a valid seed phrase.
const WORDS = ["harbor", "velvet", "ember", "quiet", "lantern", "orbit", "maple", "cinder", "atlas", "willow", "signal", "north"];

/** 01: twelve words appear, then blur, the way the real seed card hides them. */
export function SeedIllustration() {
  return (
    <div className="panel p-5">
      <div className="mb-4 flex items-center justify-between">
        <span className="flex items-center gap-2 text-sm font-medium text-zinc-200">
          <KeyRound className="h-4 w-4 text-brass-400" /> Recovery phrase
        </span>
        <span className="flex items-center gap-1 rounded-full border border-amber-400/20 bg-amber-400/5 px-2 py-0.5 text-[11px] text-amber-200/80">
          <EyeOff className="h-3 w-3" /> Hidden by default
        </span>
      </div>
      <ol className="grid grid-cols-3 gap-2">
        {WORDS.map((w, i) => (
          <motion.li
            key={w}
            initial={{ opacity: 0, y: 6, filter: "blur(0px)" }}
            whileInView={{ opacity: 1, y: 0, filter: i > 3 ? "blur(5px)" : "blur(0px)" }}
            viewport={{ once: true }}
            transition={{ delay: 0.15 + i * 0.06, duration: 0.4 }}
            className="rounded-lg border border-white/[0.06] bg-ink-900 px-2.5 py-2 font-mono text-xs text-zinc-300"
          >
            <span className="mr-1.5 text-zinc-600">{String(i + 1).padStart(2, "0")}</span>
            {w}
          </motion.li>
        ))}
      </ol>
      <p className="mt-4 flex items-center gap-2 text-xs text-zinc-500">
        <PenLine className="h-3.5 w-3.5" /> Write it on paper. It is the only backup.
      </p>
    </div>
  );
}

const BRANCHES = [
  { symbol: "SOL" as const, path: "m/44'/501'/0'/0'", addr: "7xKX…9fQm" },
  { symbol: "ETH" as const, path: "m/44'/60'/0'/0/0", addr: "0x3f2a…c41E" },
  { symbol: "BTC" as const, path: "m/84'/0'/0'/0/0", addr: "bc1q…8w3d" },
];

/** 02: one phrase fans out into three chain accounts. */
export function DerivationIllustration() {
  return (
    <div className="panel p-6">
      <div className="grid grid-cols-[auto_1fr] items-center gap-0">
        <div className="flex flex-col items-center gap-2">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-brass-400/30 bg-brass-400/[0.06]">
            <KeyRound className="h-6 w-6 text-brass-300" />
          </div>
          <span className="text-[11px] text-zinc-500">12 words</span>
        </div>
        <div className="relative space-y-3 pl-10">
          <svg className="absolute left-0 top-0 h-full w-10" viewBox="0 0 40 180" preserveAspectRatio="none" aria-hidden>
            {[30, 90, 150].map((y, i) => (
              <motion.path
                key={y}
                d={`M0,90 C20,90 20,${y} 40,${y}`}
                fill="none"
                stroke="rgba(210,177,115,0.45)"
                strokeWidth="1.2"
                vectorEffect="non-scaling-stroke"
                initial={{ pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.2 + i * 0.15, duration: 0.7 }}
              />
            ))}
          </svg>
          {BRANCHES.map((b, i) => (
            <motion.div
              key={b.symbol}
              initial={{ opacity: 0, x: 10 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.5 + i * 0.15 }}
              className="flex h-[52px] items-center gap-3 rounded-xl border border-white/[0.06] bg-ink-900 px-3"
            >
              <CoinBadge symbol={b.symbol} size={30} />
              <div className="min-w-0">
                <p className="font-mono text-xs text-zinc-300">{b.addr}</p>
                <p className="truncate font-mono text-[10px] text-zinc-600">{b.path}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** 03: the key stays inside the browser; only a signed transaction goes out. */
export function KeysIllustration() {
  return (
    <div className="panel p-6">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <div className="rounded-xl border border-white/[0.08] bg-ink-900 p-4">
          <p className="mb-3 flex items-center gap-2 text-xs text-zinc-400">
            <MonitorSmartphone className="h-3.5 w-3.5" /> Your browser
          </p>
          <div className="space-y-2">
            <Row icon={KeyRound} label="Private keys" tone="brass" />
            <Row icon={Cpu} label="Signing" tone="brass" />
          </div>
        </div>
        <div className="flex flex-col items-center gap-1">
          <motion.div
            className="h-px w-12 bg-gradient-to-r from-brass-400/60 to-zinc-500/40"
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.3 }}
            style={{ originX: 0 }}
          />
          <span className="text-[10px] text-zinc-500">signed tx</span>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-ink-900 p-4">
          <p className="mb-3 flex items-center gap-2 text-xs text-zinc-400">
            <Globe className="h-3.5 w-3.5" /> Network
          </p>
          <div className="space-y-2">
            <Row icon={ServerOff} label="No key storage" />
            <Row icon={Lock} label="No phrase upload" />
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ icon: Icon, label, tone }: { icon: typeof Lock; label: string; tone?: "brass" }) {
  return (
    <div className="flex items-center gap-2 rounded-lg bg-white/[0.03] px-2.5 py-1.5 text-xs text-zinc-300">
      <Icon className={`h-3.5 w-3.5 ${tone === "brass" ? "text-brass-400" : "text-zinc-500"}`} />
      {label}
    </div>
  );
}

/** 05: balance split into what you can spend and what stays for fees. */
export function SpendIllustration() {
  return (
    <div className="panel space-y-5 p-6">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs text-zinc-500">Balance</p>
          <p className="font-mono text-2xl tabular-nums text-zinc-100">0.042 ETH</p>
        </div>
        <CoinBadge symbol="ETH" />
      </div>
      <div>
        <div className="flex h-2.5 overflow-hidden rounded-full bg-white/[0.05]">
          <motion.div
            className="h-full bg-zinc-200"
            initial={{ width: 0 }}
            whileInView={{ width: "92%" }}
            viewport={{ once: true }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          />
          <motion.div
            className="h-full bg-amber-300/60"
            initial={{ width: 0 }}
            whileInView={{ width: "8%" }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.8 }}
          />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-lg border border-white/[0.06] bg-ink-900 p-3">
            <p className="flex items-center gap-1.5 text-zinc-500">
              <span className="h-1.5 w-1.5 rounded-full bg-zinc-200" /> Spendable now
            </p>
            <p className="mt-1 font-mono text-zinc-200">0.0386 ETH</p>
          </div>
          <div className="rounded-lg border border-white/[0.06] bg-ink-900 p-3">
            <p className="flex items-center gap-1.5 text-zinc-500">
              <Fuel className="h-3 w-3 text-amber-300/80" /> Kept for fees
            </p>
            <p className="mt-1 font-mono text-zinc-200">0.0034 ETH</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/** 06: the review step before anything is signed. */
export function ReviewIllustration() {
  const rows = [
    ["To", "0x9b1d…07aF"],
    ["Network", "Ethereum"],
    ["Amount", "0.0100 ETH"],
    ["Max fee", "0.0004 ETH"],
  ];
  return (
    <div className="panel p-6">
      <p className="mb-4 flex items-center gap-2 text-sm font-medium text-zinc-200">
        <ArrowUpRight className="h-4 w-4 text-zinc-400" /> Review transfer
      </p>
      <div className="space-y-2 rounded-xl border border-white/[0.06] bg-ink-900 p-4 text-sm">
        {rows.map(([k, v], i) => (
          <motion.div
            key={k}
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 + i * 0.1 }}
            className="flex justify-between"
          >
            <span className="text-zinc-500">{k}</span>
            <span className="font-mono text-zinc-200">{v}</span>
          </motion.div>
        ))}
      </div>
      <p className="mt-3 flex items-center gap-2 text-xs text-amber-200/70">
        <AlertTriangle className="h-3.5 w-3.5" /> Transfers on a blockchain can&apos;t be reversed.
      </p>
      <div className="mt-4 flex gap-2">
        <span className="btn-ghost flex-1 cursor-default">Edit</span>
        <motion.span
          className="btn-primary flex-[2] cursor-default"
          initial={{ opacity: 0.6 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.6 }}
        >
          <Check className="h-4 w-4" /> Confirm and send
        </motion.span>
      </div>
    </div>
  );
}

/** Activity rows for the "live" chapter illustration. */
export function ActivityIllustration() {
  const items = [
    { dir: "in", label: "Received", amt: "+0.25 SOL", when: "2 min ago", symbol: "SOL" as const },
    { dir: "out", label: "Sent", amt: "−0.0100 ETH", when: "1 h ago", symbol: "ETH" as const },
    { dir: "in", label: "Received", amt: "+12.50 USDC", when: "Yesterday", symbol: "ETH" as const },
  ];
  return (
    <div className="panel">
      <div className="border-b border-white/[0.06] px-5 py-3">
        <span className="eyebrow">Activity</span>
      </div>
      <ul className="divide-y divide-white/[0.05]">
        {items.map((it, i) => (
          <motion.li
            key={i}
            initial={{ opacity: 0, y: 6 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.15 * i }}
            className="flex items-center gap-3 px-5 py-3"
          >
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-full border ${
                it.dir === "in" ? "border-emerald-400/20 text-emerald-300" : "border-white/10 text-zinc-400"
              }`}
            >
              {it.dir === "in" ? <ArrowDownLeft className="h-3.5 w-3.5" /> : <ArrowUpRight className="h-3.5 w-3.5" />}
            </span>
            <div className="flex-1">
              <p className="text-sm text-zinc-200">{it.label}</p>
              <p className="text-xs text-zinc-500">{it.when}</p>
            </div>
            <span className={`font-mono text-sm ${it.dir === "in" ? "text-emerald-300" : "text-zinc-300"}`}>{it.amt}</span>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}
