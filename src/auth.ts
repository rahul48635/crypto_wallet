import NextAuth, { CredentialsSignin, type NextAuthConfig } from "next-auth";
import type { Provider } from "next-auth/providers";
import Credentials from "next-auth/providers/credentials";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { db } from "@/lib/server/db";
import { verifyPassword } from "@/lib/server/password";
import { claimWallets } from "@/lib/server/wallet-claim";
import { signInSchema, walletClaimSchema } from "@/lib/auth/schemas";

/** Wallet sign-in failure with a reason the client can show (`res.code` from signIn). */
class WalletSignInError extends CredentialsSignin {
  constructor(code: string) {
    super();
    this.code = code;
  }
}

const providers: Provider[] = [
  Credentials({
    id: "credentials",
    name: "Email and password",
    credentials: { email: { label: "Email", type: "email" }, password: { label: "Password", type: "password" } },
    async authorize(raw) {
      const parsed = signInSchema.safeParse(raw);
      if (!parsed.success) return null;
      const user = await db().user.findUnique({ where: { email: parsed.data.email } });
      const ok = await verifyPassword(parsed.data.password, user?.passwordHash);
      if (!ok || !user) return null;
      return { id: user.id, name: user.name, email: user.email, image: user.image };
    },
  }),
  Credentials({
    id: "wallet",
    name: "Browser wallet",
    // `claim` is JSON: { walletName, proofs: [{ nonce, signature }, ...] }, one proof per chain the wallet holds.
    credentials: { claim: {} },
    async authorize(raw) {
      let json: unknown = null;
      try {
        json = JSON.parse(String((raw as { claim?: unknown })?.claim ?? ""));
      } catch {}
      const parsed = walletClaimSchema.safeParse(json);
      if (!parsed.success) {
        console.warn("[wallet-auth] malformed sign-in request:", parsed.error.issues.map((i) => i.path.join(".") + " " + i.message).join("; "));
        throw new WalletSignInError("bad_request");
      }

      try {
        const result = await claimWallets(parsed.data.proofs, parsed.data.walletName);
        if (!result.ok) throw new WalletSignInError(result.code === "conflict" ? "wallet_conflict" : result.code);
        const u = await db().user.findUniqueOrThrow({ where: { id: result.userId } });
        return { id: u.id, name: u.name, email: u.email, image: u.image };
      } catch (e) {
        if (e instanceof WalletSignInError) throw e;
        // Database or config problem: log the real error, tell the client it's on our side.
        console.error("[wallet-auth] sign-in failed with a server error:", e);
        throw new WalletSignInError("server_error");
      }
    },
  }),
];

// OAuth sign-in is switched on by setting the provider's keys; nothing to change in code.
export const oauthProviders: { id: string; name: string }[] = [];
if (process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET) {
  providers.push(GitHub);
  oauthProviders.push({ id: "github", name: "GitHub" });
}
if (process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET) {
  providers.push(Google);
  oauthProviders.push({ id: "google", name: "Google" });
}

export const authConfig = {
  // Credentials and wallet sign-in need JWT sessions. The cookie is signed and encrypted with AUTH_SECRET.
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  pages: { signIn: "/signin" },
  providers,
  callbacks: {
    session({ session, token }) {
      if (token.sub && session.user) session.user.id = token.sub;
      return session;
    },
  },
} satisfies NextAuthConfig;

// Lazy config: the database client (and its adapter) is only created when a request needs it,
// so `next build` works without DATABASE_URL. The adapter stores users and OAuth accounts in Neon;
// OAuth tokens are encrypted by db() on the way in.
export const { handlers, auth, signIn, signOut } = NextAuth(() => ({
  ...authConfig,
  adapter: PrismaAdapter(db() as unknown as Parameters<typeof PrismaAdapter>[0]),
}));
