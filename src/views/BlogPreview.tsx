"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, CalendarDays, UserRound } from "lucide-react";
import { blogs } from "@/constants";

/** Renders **bold** spans inside a paragraph without pulling in a markdown library. */
function Inline({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
        part.startsWith("**") ? (
          <strong key={i} className="font-medium text-zinc-100">
            {part.slice(2, -2)}
          </strong>
        ) : (
          part
        ),
      )}
    </>
  );
}

export default function BlogPreview() {
  const { blogId } = useParams<{ blogId: string }>();
  const blog = blogs.find((b) => b.id === Number(blogId));

  if (!blog) {
    return (
      <main className="mx-auto max-w-2xl px-5 py-24 text-center">
        <p className="text-zinc-400">That post doesn&apos;t exist.</p>
        <Link href="/blogs" className="btn-ghost mt-6">
          <ArrowLeft className="h-4 w-4" /> Back to the journal
        </Link>
      </main>
    );
  }

  const paragraphs = blog.content.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

  return (
    <motion.main
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="mx-auto max-w-2xl px-5 pb-10 pt-12"
    >
      <Link href="/blogs" className="inline-flex items-center gap-2 text-sm text-zinc-500 hover:text-zinc-200">
        <ArrowLeft className="h-4 w-4" /> Journal
      </Link>
      <h1 className="mt-8 font-serif text-4xl leading-tight tracking-tight text-zinc-50 md:text-5xl">{blog.title}</h1>
      <div className="mt-5 flex flex-wrap gap-4 border-b border-white/[0.06] pb-8 text-xs text-zinc-500">
        <span className="flex items-center gap-1.5">
          <UserRound className="h-3.5 w-3.5" /> {blog.author}
        </span>
        <span className="flex items-center gap-1.5">
          <CalendarDays className="h-3.5 w-3.5" /> {blog.date}
        </span>
      </div>
      <article className="mt-8 space-y-5 text-[15px] leading-[1.8] text-zinc-400">
        {paragraphs.map((p, i) => (
          <p key={i}>
            <Inline text={p} />
          </p>
        ))}
      </article>
    </motion.main>
  );
}
