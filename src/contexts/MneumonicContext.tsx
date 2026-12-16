"use client";

import { createContext, useCallback, useContext, useState, ReactNode } from "react";
import { generateMnemonic, validateMnemonic } from "bip39";

type MnemonicContextType = {
  mnemonic: string;
  regenerateMnemonic: () => void;
  /** Replace the current phrase with an existing one. Returns false if it isn't a valid BIP39 phrase. */
  importMnemonic: (phrase: string) => boolean;
};

const MnemonicContext = createContext<MnemonicContextType | undefined>(undefined);

export const useMnemonic = () => {
  const context = useContext(MnemonicContext);
  if (!context) {
    throw new Error("useMnemonic must be used within a MnemonicProvider");
  }
  return context;
};

/**
 * The phrase lives in memory only. It is never written to storage, so a reload
 * starts a fresh wallet unless the user imports their phrase again.
 */
export const MnemonicProvider = ({ children }: { children: ReactNode }) => {
  // Only generate the phrase in the browser, so no secret is ever created during server rendering.
  const [mnemonic, setMnemonic] = useState<string>(() =>
    typeof window === "undefined" ? "" : generateMnemonic(),
  );

  const regenerateMnemonic = useCallback(() => setMnemonic(generateMnemonic()), []);

  const importMnemonic = useCallback((phrase: string) => {
    const normalized = phrase.trim().toLowerCase().split(/\s+/).join(" ");
    if (!validateMnemonic(normalized)) return false;
    setMnemonic(normalized);
    return true;
  }, []);

  return (
    <MnemonicContext.Provider value={{ mnemonic, regenerateMnemonic, importMnemonic }}>
      {children}
    </MnemonicContext.Provider>
  );
};
