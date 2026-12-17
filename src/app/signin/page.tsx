import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth, oauthProviders } from "@/auth";
import { BRAND } from "@/config/brand";
import SignInForm from "./SignInForm";

export const metadata: Metadata = { title: "Sign in" };

function safeCallback(raw: string | string[] | undefined): string {
  const v = Array.isArray(raw) ? raw[0] : raw;
  // Only same-site paths, so the sign-in page can't be used as an open redirect.
  return v && v.startsWith("/") && !v.startsWith("//") ? v : "/account";
}

export default async function SignInPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const callbackUrl = safeCallback(params.callbackUrl);
  const session = await auth();
  if (session?.user) redirect(callbackUrl);

  return (
    <main className="mx-auto flex max-w-6xl flex-col items-center gap-8 px-5 py-16">
      <div className="text-center">
        <p className="eyebrow">Account</p>
        <h1 className="mt-3 font-serif text-4xl text-zinc-100">Sign in to {BRAND.name}</h1>
        <p className="mt-2 text-sm text-zinc-500">Use email and password, or sign a message with any wallet in your browser.</p>
      </div>
      <SignInForm oauth={oauthProviders} callbackUrl={callbackUrl} />
    </main>
  );
}
