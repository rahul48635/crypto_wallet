import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-5 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03]">
        <Compass className="h-5 w-5 text-brass-300" />
      </span>
      <p className="mt-6 font-mono text-xs text-zinc-500">404</p>
      <h1 className="mt-2 font-serif text-4xl tracking-tight text-zinc-50">Nothing to guard here.</h1>
      <p className="mt-3 text-sm text-zinc-500">The page you&apos;re after doesn&apos;t exist or has moved.</p>
      <Link href="/" className="btn-primary mt-8">
        <ArrowLeft className="h-4 w-4" /> Back home
      </Link>
    </main>
  );
}
