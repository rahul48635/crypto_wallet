import { NextResponse, type NextRequest } from "next/server";
import { nonceRequestSchema } from "@/lib/auth/schemas";
import { createChallenge } from "@/lib/server/wallet-proof";

/** Step 1 of wallet sign-in: returns the exact message the wallet should sign. */
export async function POST(req: NextRequest) {
  const parsed = nonceRequestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  const origin = process.env.AUTH_URL ? new URL(process.env.AUTH_URL).origin : req.nextUrl.origin;
  const challenge = await createChallenge(parsed.data.chain, parsed.data.address, origin, parsed.data.chainId);
  if (!challenge) return NextResponse.json({ error: "That address isn't valid for this chain." }, { status: 400 });

  return NextResponse.json(challenge, { headers: { "Cache-Control": "no-store" } });
}
