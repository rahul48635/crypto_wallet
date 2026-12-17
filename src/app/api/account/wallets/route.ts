import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/server/db";
import { walletClaimSchema } from "@/lib/auth/schemas";
import { claimWallets } from "@/lib/server/wallet-claim";

/** Links a browser wallet, with every chain address it proved, to the signed-in account. */
export async function POST(req: NextRequest) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  const parsed = walletClaimSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  let result;
  try {
    result = await claimWallets(parsed.data.proofs, parsed.data.walletName, userId);
  } catch (e) {
    console.error("[wallet-auth] linking failed with a server error:", e);
    return NextResponse.json({ error: "Server error while saving the wallet. Check the server log." }, { status: 500 });
  }
  if (!result.ok) {
    return result.code === "conflict"
      ? NextResponse.json({ error: "One of these addresses already belongs to another account." }, { status: 409 })
      : NextResponse.json({ error: `The signature didn't check out (${result.detail ?? result.code}). Try again.` }, { status: 400 });
  }
  return NextResponse.json({ wallets: result.wallets });
}

/** Removes one address (?id=) or every address of one wallet app (?wallet=MetaMask). */
export async function DELETE(req: NextRequest) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const id = req.nextUrl.searchParams.get("id");
  const wallet = req.nextUrl.searchParams.get("wallet");
  if (!id && !wallet) return NextResponse.json({ error: "Missing id or wallet." }, { status: 400 });
  const { count } = await db().walletAddress.deleteMany({
    where: id ? { id, userId } : { walletName: wallet, userId },
  });
  return NextResponse.json({ removed: count });
}
