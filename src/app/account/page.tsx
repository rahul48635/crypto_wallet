import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth, signOut } from "@/auth";
import { db } from "@/lib/server/db";
import LinkedWallets from "./LinkedWallets";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin?callbackUrl=/account");

  const user = await db().user.findUnique({
    where: { id: session.user.id },
    // Never select passwordHash or tokens for display.
    select: {
      name: true,
      email: true,
      createdAt: true,
      accounts: { select: { provider: true } },
      wallets: { select: { id: true, chain: true, address: true, walletName: true, lastUsed: true }, orderBy: { createdAt: "asc" } },
    },
  });
  if (!user) redirect("/signin");

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-5 py-16">
      <div>
        <p className="eyebrow">Account</p>
        <h1 className="mt-3 font-serif text-4xl text-zinc-100">{user.name ?? user.email ?? "Your account"}</h1>
        <p className="mt-2 text-sm text-zinc-500">
          {user.email ?? "Signed in with a wallet"} · member since {user.createdAt.toLocaleDateString("en-US", { month: "short", year: "numeric" })}
          {user.accounts.length > 0 && ` · linked: ${user.accounts.map((a) => a.provider).join(", ")}`}
        </p>
      </div>

      <LinkedWallets initial={user.wallets.map((w) => ({ ...w, lastUsed: w.lastUsed.toISOString() }))} />

      <p className="text-xs leading-relaxed text-zinc-500">
        Your wallet seed phrase is not part of your account. It stays in your browser and is never stored on our servers.
      </p>

      <form
        action={async () => {
          "use server";
          await signOut({ redirectTo: "/" });
        }}
      >
        <button className="btn-ghost">Sign out</button>
      </form>
    </main>
  );
}
