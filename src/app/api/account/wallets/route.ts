import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/server/db";
import { walletProofSchema } from "@/lib/auth/schemas";
import { consumeChallenge } from "@/lib/server/wallet-proof";

/** Links a browser wallet to the signed-in account, after the wallet signs a challenge. */
export async function POST(req: NextRequest) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  const parsed = walletProofSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  const proof = await consumeChallenge(parsed.data.nonce, parsed.data.signature);
  if (!proof) return NextResponse.json({ error: "The signature didn't check out. Try again." }, { status: 400 });

  const prisma = db();
  const existing = await prisma.walletAddress.findUnique({ where: { chain_address: proof } });
  if (existing && existing.userId !== userId) {
    return NextResponse.json({ error: "That wallet already belongs to another account." }, { status: 409 });
  }
  const wallet = existing ?? (await prisma.walletAddress.create({ data: { ...proof, userId } }));
  return NextResponse.json({ id: wallet.id, chain: wallet.chain, address: wallet.address });
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id." }, { status: 400 });
  const { count } = await db().walletAddress.deleteMany({ where: { id, userId } });
  return NextResponse.json({ removed: count });
}
