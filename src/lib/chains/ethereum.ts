import { HDNodeWallet, JsonRpcProvider, Wallet, getBytes, hexlify, isAddress } from "ethers";
import { NETWORK } from "../../config/network";
import type { ChainAdapter } from "./types";

const provider = new JsonRpcProvider(NETWORK.ETH.rpc, NETWORK.ETH.chainId, {
  staticNetwork: true,
});

const TRANSFER_GAS = 21000n;

/** EIP-1559 fee fields, with a fallback for RPCs that only return gasPrice. */
async function feeFields() {
  const data = await provider.getFeeData();
  const maxFeePerGas = data.maxFeePerGas ?? data.gasPrice ?? 0n;
  const maxPriorityFeePerGas = data.maxPriorityFeePerGas ?? 0n;
  return { maxFeePerGas, maxPriorityFeePerGas };
}

export const ethereum: ChainAdapter = {
  id: "ETH",
  name: "Ethereum",
  symbol: "ETH",
  icon: "⟠",
  decimals: 18,
  gradient: "from-blue-500 to-indigo-600",
  color: "#6366f1",
  networkLabel: NETWORK.ETH.label,
  faucet: NETWORK.ETH.faucet,

  derive(seed, index) {
    // Same path the original Ethereum generator used (MetaMask compatible).
    const path = `m/44'/60'/0'/0/${index}`;
    const node = HDNodeWallet.fromSeed(seed).derivePath(path);
    return {
      chain: "ETH",
      index,
      path,
      address: node.address,
      secret: getBytes(node.privateKey),
    };
  },

  async getBalance(address) {
    return provider.getBalance(address);
  },

  async quote(_account, balance) {
    const { maxFeePerGas } = await feeFields();
    // Worst-case fee: the max fee is reserved, unused gas is refunded on-chain.
    const fee = maxFeePerGas * TRANSFER_GAS;
    return { fee, maxSendable: balance > fee ? balance - fee : 0n };
  },

  async send(account, to, amount) {
    const signer = new Wallet(hexlify(account.secret), provider);
    const { maxFeePerGas, maxPriorityFeePerGas } = await feeFields();
    // Pin the fee fields so a "Max" send matches the quote shown to the user.
    const tx = await signer.sendTransaction({
      to,
      value: amount,
      gasLimit: TRANSFER_GAS,
      maxFeePerGas,
      maxPriorityFeePerGas,
    });
    return { txid: tx.hash, fee: maxFeePerGas * TRANSFER_GAS };
  },

  isValidAddress: (address) => isAddress(address),
  explorerTx: NETWORK.ETH.explorerTx,
  explorerAddress: NETWORK.ETH.explorerAddress,
};
