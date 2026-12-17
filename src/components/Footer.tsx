import Link from "next/link";
import { BookOpen, Github, KeyRound, ShieldCheck, Wallet } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { BRAND } from "@/config/brand";

const columns = [
  {
    title: "Product",
    links: [
      { label: "Wallet", href: "/wallet", icon: Wallet },
      { label: "How keys are kept", href: "/#security", icon: KeyRound },
      { label: "Live data", href: "/#live", icon: ShieldCheck },
    ],
  },
  {
    title: "Learn",
    links: [
      { label: "Journal", href: "/blogs", icon: BookOpen },
      { label: "Source code", href: "https://github.com/rahul48635/crypto_wallet", icon: Github },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="mt-24 border-t border-white/[0.06]">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="space-y-4">
          <Logo />
          <p className="max-w-xs text-sm leading-relaxed text-zinc-500">{BRAND.tagline} Your keys stay in your browser.</p>
        </div>
        {columns.map((col) => (
          <div key={col.title}>
            <h3 className="eyebrow mb-4">{col.title}</h3>
            <ul className="space-y-2.5">
              {col.links.map(({ label, href, icon: Icon }) => (
                <li key={label}>
                  <Link href={href} className="inline-flex items-center gap-2 text-sm text-zinc-400 transition-colors hover:text-zinc-100">
                    <Icon className="h-3.5 w-3.5 text-zinc-600" /> {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/[0.04]">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-2 px-5 py-6 text-xs text-zinc-600 sm:flex-row">
          <span>© {new Date().getFullYear()} {BRAND.full}</span>
          <span>Market and chain data by Alchemy. Not financial advice.</span>
        </div>
      </div>
    </footer>
  );
}
