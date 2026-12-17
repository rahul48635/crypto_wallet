"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useSession } from "next-auth/react";
import { ArrowRight, BookOpen, Home, Menu, UserRound, Wallet, X } from "lucide-react";
import { Logo } from "@/components/brand/Logo";

const links = [
  { name: "Overview", path: "/", icon: Home },
  { name: "Wallet", path: "/wallet", icon: Wallet },
  { name: "Journal", path: "/blogs", icon: BookOpen },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const { status } = useSession();
  const account = status === "authenticated" ? { href: "/account", label: "Account" } : { href: "/signin", label: "Sign in" };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isActive = (path: string) => (path === "/" ? pathname === "/" : pathname.startsWith(path));

  return (
    <header
      className={`sticky top-0 z-40 w-full border-b transition-colors duration-300 ${
        scrolled ? "border-white/[0.06] bg-ink-950/80 backdrop-blur-xl" : "border-transparent bg-transparent"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Link href="/" aria-label="AssGuard Wallet home">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map(({ name, path, icon: Icon }) => (
            <Link
              key={path}
              href={path}
              className={`relative flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm transition-colors ${
                isActive(path) ? "text-zinc-100" : "text-zinc-500 hover:text-zinc-200"
              }`}
            >
              {isActive(path) && (
                <motion.span
                  layoutId="nav-pill"
                  className="absolute inset-0 -z-10 rounded-lg bg-white/[0.06]"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                />
              )}
              <Icon className="h-3.5 w-3.5" />
              {name}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {status !== "loading" && (
            <Link href={account.href} className="btn-ghost py-2">
              <UserRound className="h-3.5 w-3.5" /> {account.label}
            </Link>
          )}
          <Link href="/wallet" className="btn-primary py-2">
            Open wallet <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <button
          onClick={() => setOpen((o) => !o)}
          className="rounded-lg p-2 text-zinc-300 hover:bg-white/5 md:hidden"
          aria-label="Toggle menu"
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-white/[0.06] bg-ink-950/95 backdrop-blur-xl md:hidden"
          >
            <div className="space-y-1 px-5 py-3">
              {links.map(({ name, path, icon: Icon }) => (
                <Link
                  key={path}
                  href={path}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${
                    isActive(path) ? "bg-white/[0.06] text-zinc-100" : "text-zinc-400"
                  }`}
                >
                  <Icon className="h-4 w-4" /> {name}
                </Link>
              ))}
              {status !== "loading" && (
                <Link
                  href={account.href}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${
                    isActive(account.href) ? "bg-white/[0.06] text-zinc-100" : "text-zinc-400"
                  }`}
                >
                  <UserRound className="h-4 w-4" /> {account.label}
                </Link>
              )}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
