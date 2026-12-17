import NextAuth, { type NextAuthConfig } from "next-auth";
import type { Provider } from "next-auth/providers";
import Credentials from "next-auth/providers/credentials";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { db } from "@/lib/server/db";
import { verifyPassword } from "@/lib/server/password";
import { consumeChallenge } from "@/lib/server/wallet-proof";
import { signInSchema, walletProofSchema } from "@/lib/auth/schemas";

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
    credentials: { nonce: {}, signature: {} },
    async authorize(raw) {
      const parsed = walletProofSchema.safeParse(raw);
      if (!parsed.success) return null;
      const proof = await consumeChallenge(parsed.data.nonce, parsed.data.signature);
      if (!proof) return null;

      const prisma = db();
      const existing = await prisma.walletAddress.findUnique({
        where: { chain_address: proof },
        include: { user: true },
      });
      if (existing) {
        await prisma.walletAddress.update({ where: { id: existing.id }, data: { lastUsed: new Date() } });
        const u = existing.user;
        return { id: u.id, name: u.name, email: u.email, image: u.image };
      }
      // First sign-in with this wallet: create an account that owns it.
      const short = `${proof.address.slice(0, 6)}…${proof.address.slice(-4)}`;
      const user = await prisma.user.create({ data: { name: short, wallets: { create: proof } } });
      return { id: user.id, name: user.name, email: user.email, image: user.image };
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
