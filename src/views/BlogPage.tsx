"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, BookOpen, CalendarDays, UserRound } from "lucide-react";
import { blogs } from "@/constants";

export default function BlogPage() {
  return (
    <main className="mx-auto max-w-6xl px-5 pb-10 pt-12">
      <header className="mb-12 max-w-2xl">
        <span className="eyebrow">
          <BookOpen className="h-3.5 w-3.5" /> Journal
        </span>
        <h1 className="mt-4 font-serif text-5xl tracking-tight text-zinc-50">
          Notes on <span className="italic text-brass-300">keeping crypto safe.</span>
        </h1>
        <p className="mt-4 text-zinc-400">Plain-language guides to wallets, keys and the habits that protect them.</p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {blogs.map((blog, i) => (
          <motion.div
            key={blog.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08, ease: [0.16, 1, 0.3, 1], duration: 0.5 }}
          >
            <Link
              href={`/blogs/${blog.id}`}
              className="panel group flex h-full flex-col p-6 transition-colors hover:border-white/15 hover:bg-ink-800"
            >
              <span className="font-mono text-xs text-brass-400">{String(i + 1).padStart(2, "0")}</span>
              <h2 className="mt-3 text-lg font-medium leading-snug text-zinc-100">{blog.title}</h2>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-zinc-500">{blog.excerpt}</p>
              <div className="mt-6 flex items-center justify-between text-xs text-zinc-500">
                <span className="flex items-center gap-1.5">
                  <UserRound className="h-3.5 w-3.5" /> {blog.author}
                </span>
                <ArrowUpRight className="h-4 w-4 text-zinc-600 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-zinc-300" />
              </div>
              <span className="mt-2 flex items-center gap-1.5 text-xs text-zinc-600">
                <CalendarDays className="h-3.5 w-3.5" /> {blog.date}
              </span>
            </Link>
          </motion.div>
        ))}
      </div>
    </main>
  );
}
