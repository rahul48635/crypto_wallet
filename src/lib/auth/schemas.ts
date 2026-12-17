import { z } from "zod";

export const WALLET_CHAINS = ["ethereum", "solana"] as const;
export type WalletChain = (typeof WALLET_CHAINS)[number];

export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address.").max(254);

// bcrypt only reads the first 72 bytes, so longer passwords are refused rather than silently cut.
export const passwordSchema = z
  .string()
  .min(10, "Use at least 10 characters.")
  .refine((p) => new TextEncoder().encode(p).length <= 72, "Use at most 72 bytes (about 72 characters).");

export const signInSchema = z.object({ email: emailSchema, password: z.string().min(1).max(200) });

export const registerSchema = z.object({
  name: z.string().trim().max(80).optional(),
  email: emailSchema,
  password: passwordSchema,
});

export const nonceRequestSchema = z.object({
  chain: z.enum(WALLET_CHAINS),
  address: z.string().trim().min(26).max(64),
  /** Ethereum only: the EIP-155 chain id the wallet is on right now, in decimal. */
  chainId: z.string().regex(/^[1-9][0-9]{0,15}$/).optional(),
});

export const walletProofSchema = z.object({
  nonce: z.string().min(20).max(100),
  signature: z.string().min(40).max(400),
  /** Solana: base64 of the bytes the wallet says it signed, for diagnostics. */
  signedMessage: z.string().max(4000).optional(),
});

/** One wallet app proving every chain address it holds (e.g. MetaMask: EVM + Solana) in a single step. */
export const walletClaimSchema = z.object({
  walletName: z.string().trim().min(1).max(60).optional(),
  proofs: z.array(walletProofSchema).min(1).max(4),
});
export type WalletClaim = z.infer<typeof walletClaimSchema>;
