"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Coins,
  Eye,
  FlaskConical,
  GitBranch,
  HardDrive,
  KeyRound,
  Layers,
  Radio,
  RefreshCcw,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import { BRAND } from "@/config/brand";
import { Chapter } from "@/components/landing/Chapter";
import { LivePrices } from "@/components/landing/LivePrices";
import {
  ActivityIllustration,
  DerivationIllustration,
  KeysIllustration,
  ReviewIllustration,
  SeedIllustration,
  SpendIllustration,
} from "@/components/landing/Illustrations";

const ease = [0.16, 1, 0.3, 1] as const;

const pillars = [
  { icon: KeyRound, title: "Self-custody", text: "Keys are made and kept in your browser." },
  { icon: Layers, title: "Three chains", text: "Solana, Ethereum and Bitcoin from one phrase." },
  { icon: Radio, title: "Live data", text: "Balances, prices and history from Alchemy." },
  { icon: FlaskConical, title: "Safe to try", text: "Runs on test networks until you switch." },
];

export default function HomePage() {
  return (
    <main className="relative overflow-hidden">
      {/* Hero */}
      <section className="relative">
        <div
          className="pointer-events-none absolute inset-x-0 -top-40 h-[640px] bg-[radial-gradient(ellipse_at_top,rgba(210,177,115,0.13),transparent_60%)]"
          aria-hidden
        />
        <div className="bg-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_20%,transparent_65%)]" aria-hidden />

        <div className="relative mx-auto max-w-6xl px-5 pb-16 pt-16 md:pt-24">
          <motion.div
            initial="hidden"
            animate="show"
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.09 } } }}
            className="mx-auto max-w-3xl text-center"
          >
            <motion.div
              variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { ease, duration: 0.6 } } }}
              className="mx-auto mb-7 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs text-zinc-400"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-brass-400" />
              Self-custody for Solana, Ethereum and Bitcoin
            </motion.div>
            <motion.h1
              variants={{ hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { ease, duration: 0.7 } } }}
              className="font-serif text-5xl leading-[0.98] tracking-tight text-zinc-50 sm:text-6xl md:text-7xl"
            >
              Three chains. One phrase.
              <br />
              <span className="italic text-brass-300">Kept by you.</span>
            </motion.h1>
            <motion.p
              variants={{ hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { ease, duration: 0.7 } } }}
              className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-zinc-400 md:text-lg"
            >
              {BRAND.full} creates your keys in the browser and never sends them anywhere. Balances, prices and history come
              straight from the chain.
            </motion.p>
            <motion.div
              variants={{ hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { ease, duration: 0.7 } } }}
              className="mt-9 flex flex-col justify-center gap-3 sm:flex-row"
            >
              <Link href="/wallet" className="btn-primary px-5 py-3">
                <Wallet className="h-4 w-4" /> Open your wallet
              </Link>
              <a href="#story" className="btn-ghost px-5 py-3">
                How it works <ArrowRight className="h-4 w-4" />
              </a>
            </motion.div>
          </motion.div>

          {/* Product preview: the live market panel next to a calm wallet card. */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ease, duration: 0.9, delay: 0.35 }}
            className="relative mx-auto mt-16 max-w-4xl"
          >
            <div className="absolute -inset-px rounded-[22px] bg-gradient-to-b from-white/10 to-transparent" aria-hidden />
            <div className="relative grid gap-4 rounded-[22px] border border-white/[0.06] bg-ink-900/90 p-4 backdrop-blur md:grid-cols-[1fr_1.15fr]">
              <PreviewWallet />
              <LivePrices compact />
            </div>
          </motion.div>
        </div>
      </section>

      {/* Pillars */}
      <section className="mx-auto max-w-6xl px-5">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/[0.06] bg-white/[0.06] md:grid-cols-4">
          {pillars.map(({ icon: Icon, title, text }, i) => (
            <motion.div
              key={title}
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className="bg-ink-950 p-5"
            >
              <Icon className="mb-3 h-4 w-4 text-brass-400" />
              <p className="text-sm font-medium text-zinc-200">{title}</p>
              <p className="mt-1 text-xs leading-relaxed text-zinc-500">{text}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* The story, chapter by chapter */}
      <div id="story" className="scroll-mt-16">
        <Chapter
          index="01"
          icon={Sparkles}
          eyebrow="Begin"
          title={
            <>
              It starts with <span className="italic text-brass-300">twelve words.</span>
            </>
          }
          points={[
            { icon: Eye, text: "Hidden until you choose to reveal it." },
            { icon: RefreshCcw, text: "Import a phrase you already have, or start fresh." },
          ]}
          illustration={<SeedIllustration />}
        >
          Your wallet is a recovery phrase generated on this device. Whoever holds those words holds the funds, so we show
          them once, blurred, and let you decide when to look.
        </Chapter>

        <Chapter
          index="02"
          icon={GitBranch}
          eyebrow="Unfold"
          flip
          title={
            <>
              One phrase becomes <span className="italic text-brass-300">three accounts.</span>
            </>
          }
          points={[
            { icon: Coins, text: "Standard derivation paths, so Phantom, MetaMask and other wallets see the same addresses." },
            { icon: Layers, text: "Add more accounts per chain whenever you need them." },
          ]}
          illustration={<DerivationIllustration />}
        >
          The same words open a Solana, an Ethereum and a native SegWit Bitcoin account. Nothing to sync, nothing to sign up
          for.
        </Chapter>

        <Chapter
          id="security"
          index="03"
          icon={ShieldCheck}
          eyebrow="Protect"
          title={
            <>
              Keys never <span className="italic text-brass-300">leave the room.</span>
            </>
          }
          points={[
            { icon: HardDrive, text: "Held in memory only. Reloading clears them unless you import again." },
            { icon: ScanLine, text: "The server relays signed transactions, never secrets." },
          ]}
          illustration={<KeysIllustration />}
        >
          Signing happens in your browser. What reaches the network is a finished, signed transaction, the same thing anyone
          could see on a block explorer a moment later.
        </Chapter>

        <Chapter
          id="live"
          index="04"
          icon={Activity}
          eyebrow="Observe"
          flip
          title={
            <>
              Live from the chain, <span className="italic text-brass-300">not a guess.</span>
            </>
          }
          points={[
            { icon: Radio, text: "Prices and 24h moves from Alchemy's Prices API." },
            { icon: Coins, text: "ERC-20 tokens and transfer history from Alchemy's Ethereum APIs." },
          ]}
          illustration={
            <div className="space-y-4">
              <LivePrices />
              <ActivityIllustration />
            </div>
          }
        >
          Balances, token holdings and recent activity are read from Alchemy&apos;s nodes each time you look, and your
          balance on mainnet is shown in dollars alongside the coin.
        </Chapter>

        <Chapter
          index="05"
          icon={Wallet}
          eyebrow="Plan"
          title={
            <>
              Know what you can <span className="italic text-brass-300">actually spend.</span>
            </>
          }
          illustration={<SpendIllustration />}
        >
          Every transfer pays a network fee. {BRAND.name} works out the fee before you start and shows the real spendable
          amount, so &ldquo;Max&rdquo; never fails.
        </Chapter>

        <Chapter
          index="06"
          icon={ArrowUpRight}
          eyebrow="Send"
          flip
          title={
            <>
              A second look <span className="italic text-brass-300">before it&apos;s final.</span>
            </>
          }
          illustration={<ReviewIllustration />}
        >
          Addresses are checked as you type, and every transfer stops at a review screen with the amount, the fee and the
          network spelled out.
        </Chapter>
      </div>

      {/* Closing */}
      <section className="mx-auto max-w-6xl px-5 pt-10">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ ease, duration: 0.7 }}
          className="relative overflow-hidden rounded-3xl border border-white/[0.07] bg-ink-900 px-6 py-16 text-center"
        >
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_bottom,rgba(210,177,115,0.12),transparent_60%)]" aria-hidden />
          <div className="relative">
            <h2 className="font-serif text-4xl tracking-tight text-zinc-100 md:text-5xl">
              Your wallet is <span className="italic text-brass-300">one click away.</span>
            </h2>
            <p className="mx-auto mt-4 max-w-md text-sm text-zinc-400">
              No account, no email. Open it, write down your phrase, and you&apos;re set.
            </p>
            <Link href="/wallet" className="btn-primary mt-8 px-6 py-3">
              Open {BRAND.full} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </motion.div>
      </section>
    </main>
  );
}

function PreviewWallet() {
  return (
    <div className="panel flex flex-col justify-between gap-6 p-5">
      <div className="flex items-center justify-between">
        <span className="eyebrow">Account 1</span>
        <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-zinc-400">Devnet</span>
      </div>
      <div>
        <p className="text-xs text-zinc-500">Balance</p>
        <p className="mt-1 font-mono text-3xl tabular-nums text-zinc-50">
          2.5000 <span className="text-lg text-zinc-500">SOL</span>
        </p>
        <p className="mt-1 font-mono text-xs text-zinc-500">7xKX…9fQm</p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <span className="btn-primary cursor-default py-2">
          <ArrowUpRight className="h-4 w-4" /> Send
        </span>
        <span className="btn-ghost cursor-default py-2">
          <ArrowRight className="h-4 w-4 rotate-90" /> Receive
        </span>
      </div>
    </div>
  );
}
