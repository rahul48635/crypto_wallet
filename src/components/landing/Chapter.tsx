"use client";

import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { motion } from "framer-motion";

/**
 * One chapter of the landing story: a numbered eyebrow, a headline, a short paragraph,
 * a few proof points, and an illustration that shows the idea working.
 */
export function Chapter({
  id,
  index,
  icon: Icon,
  eyebrow,
  title,
  children,
  points,
  illustration,
  flip = false,
}: {
  id?: string;
  index: string;
  icon: LucideIcon;
  eyebrow: string;
  title: ReactNode;
  children: ReactNode;
  points?: { icon: LucideIcon; text: string }[];
  illustration: ReactNode;
  flip?: boolean;
}) {
  return (
    <section id={id} className="mx-auto max-w-6xl scroll-mt-24 px-5 py-20 md:py-28">
      <div className={`grid items-center gap-12 md:grid-cols-2 md:gap-16 ${flip ? "md:[&>*:first-child]:order-2" : ""}`}>
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-5"
        >
          <span className="eyebrow">
            <span className="font-mono text-brass-400">{index}</span>
            <span className="h-px w-6 bg-white/15" />
            <Icon className="h-3.5 w-3.5" />
            {eyebrow}
          </span>
          <h2 className="font-serif text-4xl leading-[1.05] tracking-tight text-zinc-100 md:text-5xl">{title}</h2>
          <p className="max-w-md text-[15px] leading-relaxed text-zinc-400">{children}</p>
          {points && (
            <ul className="space-y-2.5 pt-2">
              {points.map(({ icon: P, text }) => (
                <li key={text} className="flex items-start gap-3 text-sm text-zinc-400">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-white/10 bg-white/[0.03]">
                    <P className="h-3.5 w-3.5 text-zinc-300" />
                  </span>
                  {text}
                </li>
              ))}
            </ul>
          )}
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 32, scale: 0.98 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
          className="relative"
        >
          <div className="bg-grid mask-fade pointer-events-none absolute -inset-10" aria-hidden />
          <div className="relative">{illustration}</div>
        </motion.div>
      </div>
    </section>
  );
}
