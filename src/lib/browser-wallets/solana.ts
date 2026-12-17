import { getWallets } from "@wallet-standard/app";
import type { Wallet, WalletAccount } from "@wallet-standard/base";
import type { BrowserWallet } from "./types";

/** The two Wallet Standard features we need, typed locally to avoid pulling in the Solana adapter stack. */
interface StandardConnectFeature {
  "standard:connect": { connect(input?: { silent?: boolean }): Promise<{ accounts: readonly WalletAccount[] }> };
}
interface SolanaSignMessageFeature {
  "solana:signMessage": {
    signMessage(...inputs: { account: WalletAccount; message: Uint8Array }[]): Promise<{ signature: Uint8Array; signedMessage?: Uint8Array }[]>;
  };
}

/** Older Solana extensions that only inject a global (window.phantom.solana, window.solana). */
interface LegacySolanaProvider {
  isPhantom?: boolean;
  isSolflare?: boolean;
  connect(): Promise<{ publicKey: { toString(): string } }>;
  signMessage(message: Uint8Array, display?: "utf8" | "hex"): Promise<{ signature: Uint8Array }>;
}

/** Wallets return Uint8Array, but some hand back plain arrays or { data } objects. Accept them all. */
function toBytes(v: unknown): Uint8Array {
  if (v instanceof Uint8Array) return v;
  if (Array.isArray(v)) return Uint8Array.from(v);
  if (v && typeof v === "object" && "data" in v && Array.isArray((v as { data: unknown }).data)) return Uint8Array.from((v as { data: number[] }).data);
  if (v && typeof v === "object") return Uint8Array.from(Object.values(v as Record<string, number>));
  throw new Error("The wallet returned no signature.");
}

function toBase64(bytes: Uint8Array): string {
  let s = "";
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s);
}

function isSolanaWallet(w: Wallet): boolean {
  return w.chains.some((c) => c.startsWith("solana:")) && "standard:connect" in w.features && "solana:signMessage" in w.features;
}

function fromStandard(wallet: Wallet): BrowserWallet {
  const features = wallet.features as unknown as StandardConnectFeature & SolanaSignMessageFeature;
  return {
    id: `wallet-standard:${wallet.name}`,
    name: wallet.name,
    icon: wallet.icon,
    chain: "solana",
    source: "wallet-standard",
    async connect() {
      const { accounts } = await features["standard:connect"].connect();
      const account = accounts.find((a) => a.chains.some((c) => c.startsWith("solana:"))) ?? accounts[0];
      if (!account) throw new Error("The wallet didn't share an account.");
      return account.address;
    },
    async signMessage(address, message) {
      const account = wallet.accounts.find((a) => a.address === address);
      if (!account) throw new Error("That account isn't connected any more.");
      const [out] = await features["solana:signMessage"].signMessage({ account, message: new TextEncoder().encode(message) });
      if (!out) throw new Error("The wallet returned no signature.");
      return {
        signature: toBase64(toBytes(out.signature)),
        signedMessage: out.signedMessage ? toBase64(toBytes(out.signedMessage)) : undefined,
      };
    },
  };
}

function fromLegacy(provider: LegacySolanaProvider): BrowserWallet {
  return {
    id: "injected:solana",
    name: provider.isPhantom ? "Phantom" : provider.isSolflare ? "Solflare" : "Solana wallet",
    chain: "solana",
    source: "injected",
    async connect() {
      const { publicKey } = await provider.connect();
      return publicKey.toString();
    },
    async signMessage(_address, message) {
      const { signature } = await provider.signMessage(new TextEncoder().encode(message), "utf8");
      return { signature: toBase64(toBytes(signature)) };
    },
  };
}

/** Discovers Solana wallets through the Wallet Standard, falling back to legacy globals. */
export function watchSolanaWallets(onChange: (wallets: BrowserWallet[]) => void): () => void {
  const { get, on } = getWallets();

  const emit = () => {
    const list = get().filter(isSolanaWallet).map(fromStandard);
    if (list.length === 0) {
      const w = window as unknown as { phantom?: { solana?: LegacySolanaProvider }; solana?: LegacySolanaProvider };
      const legacy = w.phantom?.solana ?? w.solana;
      if (typeof legacy?.connect === "function" && typeof legacy.signMessage === "function") list.push(fromLegacy(legacy));
    }
    onChange(list);
  };

  const offRegister = on("register", emit);
  const offUnregister = on("unregister", emit);
  const late = window.setTimeout(emit, 600);
  emit();

  return () => {
    offRegister();
    offUnregister();
    window.clearTimeout(late);
  };
}
