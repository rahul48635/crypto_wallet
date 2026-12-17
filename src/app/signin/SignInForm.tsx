"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Loader2 } from "lucide-react";
import WalletButtons from "@/components/auth/WalletButtons";
import { register, type RegisterState } from "./actions";

const WALLET_ERRORS: Record<string, string> = {
  wallet_conflict: "These addresses are on two different accounts. Sign in with one, then link the other from your account page.",
  bad_signature: "The wallet's signature didn't match the request. Try again; the server log has the details.",
  nonce_expired: "The sign-in request expired. Try again.",
  nonce_unknown: "The sign-in request wasn't found. Try again.",
  bad_request: "The sign-in request was malformed. Try again.",
  server_error: "Server error while signing in. Check the server log (have you run npm run db:deploy?).",
};

export default function SignInForm({ oauth, callbackUrl }: { oauth: { id: string; name: string }[]; callbackUrl: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "register">("signin");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [regState, regAction, regPending] = useActionState<RegisterState, FormData>(register, {});

  async function onSignIn(form: FormData) {
    setPending(true);
    setError(null);
    const res = await signIn("credentials", {
      email: form.get("email"),
      password: form.get("password"),
      redirect: false,
    });
    setPending(false);
    if (res?.error) setError("Wrong email or password.");
    else {
      router.push(callbackUrl);
      router.refresh();
    }
  }

  async function onWallet(claim: { walletName: string; proofs: { nonce: string; signature: string; signedMessage?: string }[] }) {
    const payload = { walletName: claim.walletName, proofs: claim.proofs.map(({ nonce, signature, signedMessage }) => ({ nonce, signature, signedMessage })) };
    const res = await signIn("wallet", { claim: JSON.stringify(payload), redirect: false });
    if (res?.error) throw new Error(WALLET_ERRORS[res.code ?? ""] ?? `Wallet sign-in failed (${res.code ?? res.error}). Try again.`);
    router.push(callbackUrl);
    router.refresh();
  }

  const fe = regState.fieldErrors ?? {};

  return (
    <div className="panel w-full max-w-md space-y-6 p-6 sm:p-8">
      <div className="flex rounded-xl bg-white/[0.03] p-1 text-sm">
        {(["signin", "register"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`flex-1 rounded-lg py-2 ${mode === m ? "bg-white/[0.08] text-zinc-100" : "text-zinc-500"}`}
          >
            {m === "signin" ? "Sign in" : "Create account"}
          </button>
        ))}
      </div>

      {mode === "signin" ? (
        <form action={onSignIn} className="space-y-3">
          <input name="email" type="email" required autoComplete="email" placeholder="Email" className="field" />
          <input name="password" type="password" required autoComplete="current-password" placeholder="Password" className="field" />
          {error && <p className="text-xs text-red-400">{error}</p>}
          <button className="btn-primary w-full" disabled={pending}>
            {pending && <Loader2 className="h-4 w-4 animate-spin" />} Sign in
          </button>
        </form>
      ) : (
        <form action={regAction} className="space-y-3">
          <input name="name" autoComplete="name" placeholder="Name (optional)" className="field" />
          <input name="email" type="email" required autoComplete="email" placeholder="Email" className="field" />
          {fe.email && <p className="text-xs text-red-400">{fe.email[0]}</p>}
          <input
            name="password"
            type="password"
            required
            minLength={10}
            autoComplete="new-password"
            placeholder="Password (10+ characters)"
            className="field"
          />
          {fe.password && <p className="text-xs text-red-400">{fe.password[0]}</p>}
          {regState.error && <p className="text-xs text-red-400">{regState.error}</p>}
          <button className="btn-primary w-full" disabled={regPending}>
            {regPending && <Loader2 className="h-4 w-4 animate-spin" />} Create account
          </button>
          <p className="text-[11px] leading-relaxed text-zinc-500">
            Your password is stored only as a bcrypt hash. Your seed phrase is never sent to our servers.
          </p>
        </form>
      )}

      <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.18em] text-zinc-600">
        <span className="h-px flex-1 bg-white/[0.07]" /> or <span className="h-px flex-1 bg-white/[0.07]" />
      </div>

      <WalletButtons onProof={onWallet} label="Sign in with" />

      {oauth.length > 0 && (
        <div className="space-y-2">
          {oauth.map((p) => (
            <button key={p.id} type="button" className="btn-ghost w-full" onClick={() => signIn(p.id, { redirectTo: callbackUrl })}>
              Continue with {p.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
