import type { BrowserWallet } from "./types";

/** EIP-1193 provider, the interface every Ethereum wallet exposes. */
export interface Eip1193Provider {
  request(args: { method: string; params?: unknown[] | object }): Promise<unknown>;
  isMetaMask?: boolean;
  isCoinbaseWallet?: boolean;
  isBraveWallet?: boolean;
  isRabby?: boolean;
}

interface Eip6963ProviderInfo {
  uuid: string;
  name: string;
  icon: string;
  rdns: string;
}

interface Eip6963AnnounceEvent extends Event {
  detail: { info: Eip6963ProviderInfo; provider: Eip1193Provider };
}

function utf8ToHex(text: string): string {
  return "0x" + Array.from(new TextEncoder().encode(text), (b) => b.toString(16).padStart(2, "0")).join("");
}

function fromProvider(provider: Eip1193Provider, meta: Omit<BrowserWallet, "chain" | "connect" | "signMessage">): BrowserWallet {
  return {
    ...meta,
    chain: "ethereum",
    async connect() {
      const accounts = (await provider.request({ method: "eth_requestAccounts" })) as string[];
      if (!accounts?.[0]) throw new Error("The wallet didn't share an account.");
      return accounts[0];
    },
    async getChainId() {
      try {
        const hex = (await provider.request({ method: "eth_chainId" })) as string;
        const id = BigInt(hex);
        return id > BigInt(0) ? id.toString() : undefined;
      } catch {
        return undefined;
      }
    },
    async signMessage(address, message) {
      // personal_sign takes [message, address]; message as hex so every wallet treats it as UTF-8 text.
      const signature = await provider.request({ method: "personal_sign", params: [utf8ToHex(message), address] });
      if (typeof signature !== "string") throw new Error("The wallet returned no signature.");
      return { signature };
    },
  };
}

function legacyName(p: Eip1193Provider): string {
  if (p.isRabby) return "Rabby";
  if (p.isBraveWallet) return "Brave Wallet";
  if (p.isCoinbaseWallet) return "Coinbase Wallet";
  if (p.isMetaMask) return "MetaMask";
  return "Browser wallet";
}

/**
 * Discovers Ethereum wallets. EIP-6963 lets several extensions coexist without fighting over
 * window.ethereum; window.ethereum is only used when no wallet announced itself that way.
 */
export function watchEvmWallets(onChange: (wallets: BrowserWallet[]) => void): () => void {
  const announced = new Map<string, BrowserWallet>();

  const emit = () => {
    const list = [...announced.values()];
    const legacy = (window as unknown as { ethereum?: Eip1193Provider }).ethereum;
    if (list.length === 0 && legacy) {
      list.push(fromProvider(legacy, { id: "injected:ethereum", name: legacyName(legacy), source: "injected" }));
    }
    onChange(list);
  };

  const onAnnounce = (e: Event) => {
    const { info, provider } = (e as Eip6963AnnounceEvent).detail ?? {};
    if (!info?.rdns || !provider) return;
    announced.set(info.rdns, fromProvider(provider, { id: info.rdns, name: info.name, icon: info.icon, source: "eip6963" }));
    emit();
  };

  window.addEventListener("eip6963:announceProvider", onAnnounce);
  window.dispatchEvent(new Event("eip6963:requestProvider"));
  // Some extensions inject window.ethereum a moment after load.
  const late = window.setTimeout(emit, 600);
  emit();

  return () => {
    window.removeEventListener("eip6963:announceProvider", onAnnounce);
    window.clearTimeout(late);
  };
}
