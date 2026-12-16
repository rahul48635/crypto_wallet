import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Check, Copy, Download, Eye, EyeOff, RefreshCw } from "lucide-react";
import { useMnemonic } from "../../contexts/MneumonicContext";
import { useCopy } from "./helpers";

export function SeedPhraseCard() {
  const { mnemonic, regenerateMnemonic, importMnemonic } = useMnemonic();
  const [show, setShow] = useState(false);
  const [importing, setImporting] = useState(false);
  const [phrase, setPhrase] = useState("");
  const [importError, setImportError] = useState(false);
  const { copied, copy } = useCopy();
  const words = mnemonic.split(" ");

  const submitImport = () => {
    if (importMnemonic(phrase)) {
      setPhrase("");
      setImporting(false);
      setImportError(false);
      setShow(false);
    } else {
      setImportError(true);
    }
  };

  const regenerate = () => {
    if (window.confirm("Create a new wallet? Write down the current seed phrase first or you'll lose access to it.")) {
      regenerateMnemonic();
      setShow(false);
    }
  };

  return (
    <motion.section
      layout
      className="bg-white dark:bg-gray-800 rounded-3xl shadow-lg border border-gray-200 dark:border-gray-700 p-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold flex items-center gap-2">
          Seed phrase
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200">
            <AlertTriangle className="w-3 h-3 mr-1" /> Sensitive
          </span>
        </h2>
        <div className="flex flex-wrap gap-2">
          <IconButton onClick={() => setShow((s) => !s)} icon={show ? EyeOff : Eye} label={show ? "Hide" : "Show"} />
          <IconButton onClick={() => copy(mnemonic)} icon={copied ? Check : Copy} label={copied ? "Copied" : "Copy"} />
          <IconButton onClick={() => setImporting((s) => !s)} icon={Download} label="Import" />
          <IconButton onClick={regenerate} icon={RefreshCw} label="New wallet" primary />
        </div>
      </div>

      <div className="relative">
        <motion.ol
          className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2"
          animate={{ filter: show ? "blur(0px)" : "blur(7px)" }}
          transition={{ duration: 0.35 }}
          aria-hidden={!show}
        >
          {words.map((word, i) => (
            <motion.li
              key={`${mnemonic}-${i}`}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.03 }}
              className="px-2 py-1.5 rounded-lg bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 font-mono text-sm"
            >
              <span className="text-gray-400 mr-1 select-none">{i + 1}.</span>
              {show ? word : "•••••"}
            </motion.li>
          ))}
        </motion.ol>
        <AnimatePresence>
          {!show && (
            <motion.button
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShow(true)}
              className="absolute inset-0 flex items-center justify-center text-sm font-medium text-gray-600 dark:text-gray-300"
            >
              <span className="px-3 py-1.5 rounded-full bg-white/90 dark:bg-gray-800/90 shadow">Hidden for security · tap to reveal</span>
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      <p className="text-xs text-gray-500 dark:text-gray-400 flex items-start gap-1">
        <AlertTriangle className="w-3 h-3 mt-0.5 shrink-0" />
        This phrase controls your SOL, ETH and BTC accounts. Never share it. It is kept only in memory, so reloading
        the page starts a new wallet unless you import your phrase again.
      </p>

      <AnimatePresence>
        {importing && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="space-y-2 pt-1">
              <textarea
                value={phrase}
                onChange={(e) => {
                  setPhrase(e.target.value);
                  setImportError(false);
                }}
                rows={3}
                spellCheck={false}
                autoComplete="off"
                placeholder="Enter your 12 or 24 word seed phrase"
                className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              {importError && (
                <motion.p
                  initial={{ x: -6 }}
                  animate={{ x: [6, -6, 4, 0] }}
                  className="text-sm text-red-600 dark:text-red-400"
                >
                  That isn&apos;t a valid seed phrase. Check the words and their order.
                </motion.p>
              )}
              <button
                onClick={submitImport}
                disabled={!phrase.trim()}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-40"
              >
                Import wallet
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}

function IconButton({
  onClick,
  icon: Icon,
  label,
  primary,
}: {
  onClick: () => void;
  icon: typeof Eye;
  label: string;
  primary?: boolean;
}) {
  return (
    <motion.button
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className={`flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
        primary
          ? "bg-blue-600 hover:bg-blue-700 text-white"
          : "bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600"
      }`}
    >
      <Icon className="w-4 h-4" />
      {label}
    </motion.button>
  );
}
