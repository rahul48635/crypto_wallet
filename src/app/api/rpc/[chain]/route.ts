import { NextResponse } from "next/server";
import { hasAlchemy, rpcUpstream, SOL_PUBLIC_RPC, type RpcChain } from "@/lib/server/alchemy";

/**
 * JSON-RPC relay for the wallet: POST /api/rpc/eth or /api/rpc/sol.
 *
 * It forwards to Alchemy when ALCHEMY_API_KEY is set, and to public nodes otherwise.
 * Only the methods the wallet uses are allowed, so the endpoint can't be used as a
 * general-purpose node on your Alchemy quota.
 */
const ALLOWED: Record<RpcChain, Set<string>> = {
  eth: new Set([
    "eth_chainId",
    "net_version",
    "eth_blockNumber",
    "eth_getBalance",
    "eth_getTransactionCount",
    "eth_getBlockByNumber",
    "eth_gasPrice",
    "eth_maxPriorityFeePerGas",
    "eth_feeHistory",
    "eth_estimateGas",
    "eth_call",
    "eth_getCode",
    "eth_sendRawTransaction",
    "eth_getTransactionByHash",
    "eth_getTransactionReceipt",
    "alchemy_getAssetTransfers",
    "alchemy_getTokenBalances",
    "alchemy_getTokenMetadata",
  ]),
  sol: new Set([
    "getBalance",
    "getLatestBlockhash",
    "getFeeForMessage",
    "sendTransaction",
    "requestAirdrop",
    "getSignatureStatuses",
    "getSignaturesForAddress",
    "getTransaction",
    "getAccountInfo",
    "getBlockHeight",
    "getSlot",
    "getEpochInfo",
    "getVersion",
    "getGenesisHash",
    "getMinimumBalanceForRentExemption",
  ]),
};

type RpcCall = { jsonrpc?: string; id?: unknown; method?: unknown; params?: unknown };

const rpcError = (id: unknown, code: number, message: string) => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });

export async function POST(req: Request, { params }: { params: Promise<{ chain: string }> }) {
  const { chain } = await params;
  if (chain !== "eth" && chain !== "sol") {
    return NextResponse.json({ error: "Unknown chain" }, { status: 404 });
  }

  let body: RpcCall | RpcCall[];
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(rpcError(null, -32700, "Parse error"), { status: 400 });
  }

  const calls = Array.isArray(body) ? body : [body];
  if (calls.length === 0 || calls.length > 20) {
    return NextResponse.json(rpcError(null, -32600, "Send between 1 and 20 calls"), { status: 400 });
  }
  // JSON-RPC errors go back with HTTP 200 and the same shape as the request (one object or
  // an array), so wallet libraries surface the message instead of a bare HTTP status.
  const reject = (code: number, message: string) =>
    NextResponse.json(Array.isArray(body) ? calls.map((c) => rpcError(c?.id, code, message)) : rpcError(calls[0]?.id, code, message));
  for (const call of calls) {
    const method = typeof call?.method === "string" ? call.method : "";
    if (!ALLOWED[chain].has(method)) return reject(-32601, `Method not allowed: ${method || "(none)"}`);
    if (method.startsWith("alchemy_") && !hasAlchemy) return reject(-32601, "This needs ALCHEMY_API_KEY on the server");
  }

  // Test-SOL airdrops are served by Solana's own devnet RPC, so they always go there.
  const isAirdrop = chain === "sol" && calls.every((c) => c.method === "requestAirdrop");
  const upstream = isAirdrop ? SOL_PUBLIC_RPC : rpcUpstream(chain);

  try {
    const res = await fetch(upstream, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const text = await res.text();
    return new NextResponse(text, {
      status: res.status,
      headers: { "content-type": res.headers.get("content-type") ?? "application/json" },
    });
  } catch {
    return NextResponse.json(rpcError(calls[0]?.id, -32000, "Upstream node unreachable"), { status: 502 });
  }
}
