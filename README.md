# AssGuard Wallet

A self-custody browser wallet for **Solana, Ethereum and Bitcoin** from a single seed phrase. Quiet dark design, live chain data from [Alchemy](https://www.alchemy.com/), and keys that never leave the browser.

## Features

- **One seed phrase, three chains.** Generate a new BIP39 phrase or import an existing one. Accounts are derived with the paths other wallets use:
  | Chain | Path | Compatible with |
  | --- | --- | --- |
  | Solana | `m/44'/501'/{i}'/0'` | Phantom, Solflare |
  | Ethereum | `m/44'/60'/0'/0/{i}` | MetaMask |
  | Bitcoin | `m/84'/{0 or 1}'/0'/0/{i}` (native SegWit) | Most modern BTC wallets |
- **Available balance.** Live balance for each account, refreshed every 20 seconds.
- **Send.** Address and amount checks, a MAX button that leaves enough for the fee, a check of the exact transfer against the network before you review it, and the real on-chain outcome (confirmed or failed) with an explorer link.
- **Receive.** QR code, copy button, and test-coin faucet links (plus a one-tap Solana devnet airdrop).
- **Spending balance.** What you can actually spend after the network fee, what's held back for fees, and what you've sent in the last 30 days.
- **Activity.** Real transaction history per account: Alchemy's Transfers API for Ethereum (ETH and ERC-20), Alchemy's Solana RPC for Solana, mempool.space for Bitcoin.
- **Tokens.** ERC-20 balances for the Ethereum account from Alchemy's Token API.
- **Live prices.** SOL, ETH and BTC in USD with a 24-hour sparkline from Alchemy's Prices API, on the landing page and as a dollar value next to mainnet balances.
- **Multiple accounts** per chain.

## Alchemy setup

1. Create a free account at [dashboard.alchemy.com](https://dashboard.alchemy.com/) and create an app. Enable **Ethereum** and **Solana** for it (both mainnet and the test networks you use).
2. Copy the app's API key into `.env.local`:

   ```bash
   ALCHEMY_API_KEY=your_key_here
   ```

3. Restart `npm run dev`.

The key is read on the server only (no `NEXT_PUBLIC_` prefix), so it never ships to the browser. The wallet calls this app's own `/api/rpc/eth`, `/api/rpc/sol` and `/api/prices` routes, which add the key and forward to Alchemy. The RPC relay only allows the methods the wallet uses, so it can't be used as a free node on your quota. When deploying (Vercel or similar), add `ALCHEMY_API_KEY` to the project's environment variables.

Without a key the wallet still works: balances and sends fall back to public nodes, while prices, Ethereum activity and token balances show a short note instead.

## Accounts and database

Accounts are optional: the wallet itself still works without signing in. They are built with [Auth.js](https://authjs.dev/) (NextAuth v5), [Prisma](https://www.prisma.io/) and [Neon](https://neon.tech/) serverless Postgres.

**Ways to sign in** (`/signin`):

- **Email and password.** Passwords are hashed with bcrypt (cost 12) and never stored or logged in plain text.
- **Any browser wallet.** The wallet signs a one-time message (EIP-4361 layout); no transaction, no gas. Each wallet app is one button (MetaMask, Phantom, ...). Clicking it connects every network that wallet holds and links all its addresses (EVM and Solana) to the same account. The addresses differ per network even from one seed phrase, because Ethereum and Solana use different curves and derivation paths. Wallets are found through every standard browsers use:
  - [EIP-6963](https://eips.ethereum.org/EIPS/eip-6963) for Ethereum wallets (MetaMask, Rabby, Coinbase Wallet, Brave Wallet, OKX, Trust, ...), so several extensions can be installed side by side.
  - [Wallet Standard](https://github.com/wallet-standard/wallet-standard) for Solana wallets (Phantom, Solflare, Backpack, ...).
  - The legacy `window.ethereum` / `window.phantom.solana` globals for older extensions.
  - On browsers without extensions (Safari, iOS, Android), links that reopen the page in the MetaMask, Coinbase Wallet, Phantom or Solflare app.
- **GitHub / Google**, once their keys are set in `.env.local`.

`/account` shows the account and lets you link or remove wallets.

**What is stored, and how:**

| Data | Stored as |
| --- | --- |
| Password | bcrypt hash |
| OAuth access, refresh and ID tokens | AES-256-GCM ciphertext (`AUTH_ENCRYPTION_KEY`) |
| Wallet sign-in nonce | SHA-256 hash, single use, expires after 5 minutes |
| Email verification tokens | SHA-256 hash (Auth.js) |
| Session | Encrypted JWT cookie (`AUTH_SECRET`), nothing in the database |
| Seed phrase and private keys | **Never stored or sent.** They stay in the browser's memory. |

### Setup

1. Create a project at [console.neon.tech](https://console.neon.tech/). From **Connect**, copy the pooled connection string into `DATABASE_URL` and the direct one into `DIRECT_URL` in `.env.local`.
2. Generate the two secrets and add them to `.env.local`:

   ```bash
   echo "AUTH_SECRET=$(openssl rand -base64 32)" >> .env.local
   echo "AUTH_ENCRYPTION_KEY=$(openssl rand -base64 32)" >> .env.local
   ```

3. Create the tables: `npm run db:deploy` (or `npm run db:migrate` while changing the schema).
4. `npm run dev` and open http://localhost:3000/signin.

When deploying, add the same variables to the host's environment and run `npm run db:deploy` once.

## Networks

The app runs on **test networks by default** (Solana devnet, Ethereum Sepolia, Bitcoin testnet4), so no real money is involved. To use mainnet, copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_NETWORK=mainnet`.

You can also bypass the relay and point a chain straight at your own RPC or API with `NEXT_PUBLIC_SOL_RPC`, `NEXT_PUBLIC_ETH_RPC` and `NEXT_PUBLIC_BTC_API`.

## Security notes

- The seed phrase and private keys are kept **in memory only**. They are never written to localStorage or sent anywhere. Reloading the page starts a new wallet unless you import your phrase again.
- Only public data (transaction IDs, recipient, amount) is stored locally to build the spending history.
- Account passwords are bcrypt-hashed and OAuth tokens are encrypted at rest (see [Accounts and database](#accounts-and-database)). The seed phrase is never part of an account.
- This is a learning project and has not been audited. Don't hold significant funds in it.

## Development

```bash
npm install
npm run dev     # start the dev server on http://localhost:3000
npm run build   # type-check and build
npm start       # serve the production build
npm run lint
```

Tech: Next.js 16 (App Router), React 19, Auth.js v5, Prisma 7 on Neon, TypeScript, Tailwind, Framer Motion, React Three Fiber + drei, `@solana/web3.js`, `ethers`, `@scure/bip32` and `@scure/btc-signer`.

## Project layout

- `src/app/`: Next.js routes (`/`, `/wallet`, `/blogs`, `/blogs/[blogId]`), the root layout, and the API routes `api/rpc/[chain]` and `api/prices` that talk to Alchemy.
- `prisma/`: database schema and migrations. `src/auth.ts`: Auth.js setup. `src/lib/server/`: database client, password hashing, encryption and wallet signature checks. `src/lib/browser-wallets/`: the browser wallet adapters.
- `src/config/brand.ts`: the product name, in one place.
- `src/components/landing/`: the story chapters and illustrations on the home page.
- `src/views/`: the page components each route renders.
- `src/components/`, `src/hooks/`, `src/lib/`: wallet UI, hooks and chain logic.

The wallet page renders in the browser only, so the seed phrase and keys are never created on the server.
