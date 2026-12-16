# Spell Chain: Crypto Wallet

A browser wallet for **Solana, Ethereum and Bitcoin** from a single seed phrase, with an animated UI built with Framer Motion and React Three Fiber.

## Features

- **One seed phrase, three chains.** Generate a new BIP39 phrase or import an existing one. Accounts are derived with the paths other wallets use:
  | Chain | Path | Compatible with |
  | --- | --- | --- |
  | Solana | `m/44'/501'/{i}'/0'` | Phantom, Solflare |
  | Ethereum | `m/44'/60'/0'/0/{i}` | MetaMask |
  | Bitcoin | `m/84'/{0 or 1}'/0'/0/{i}` (native SegWit) | Most modern BTC wallets |
- **Available balance.** Live balance for each account, refreshed every 20 seconds.
- **Send.** Address and amount checks, a MAX button that leaves enough for the fee, a review step and an explorer link once it's sent.
- **Receive.** QR code, copy button, and test-coin faucet links (plus a one-tap Solana devnet airdrop).
- **Spending balance.** What you can actually spend after the network fee, what's held back for fees, what you've sent in the last 30 days, and a list of recent sends.
- **Multiple accounts** per chain.

## Networks

The app runs on **test networks by default** (Solana devnet, Ethereum Sepolia, Bitcoin testnet4), so no real money is involved. To use mainnet, copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_NETWORK=mainnet`.

You can also point each chain at your own RPC or API with `NEXT_PUBLIC_SOL_RPC`, `NEXT_PUBLIC_ETH_RPC` and `NEXT_PUBLIC_BTC_API`. The public mainnet Solana RPC has strict rate limits, so a provider such as Helius or QuickNode is recommended for mainnet.

## Security notes

- The seed phrase and private keys are kept **in memory only**. They are never written to localStorage or sent anywhere. Reloading the page starts a new wallet unless you import your phrase again.
- Only public data (transaction IDs, recipient, amount) is stored locally to build the spending history.
- This is a learning project and has not been audited. Don't hold significant funds in it.

## Development

```bash
npm install
npm run dev     # start the dev server on http://localhost:3000
npm run build   # type-check and build
npm start       # serve the production build
npm run lint
```

Tech: Next.js 16 (App Router), React 19, TypeScript, Tailwind, Framer Motion, React Three Fiber + drei, `@solana/web3.js`, `ethers`, `@scure/bip32` and `@scure/btc-signer`.

## Project layout

- `src/app/`: Next.js routes (`/`, `/wallet`, `/blogs`, `/blogs/[blogId]`) and the root layout with the navbar, footer and seed phrase provider.
- `src/views/`: the page components each route renders.
- `src/components/`, `src/hooks/`, `src/lib/`: wallet UI, hooks and chain logic.

The wallet page renders in the browser only, so the seed phrase and keys are never created on the server.
