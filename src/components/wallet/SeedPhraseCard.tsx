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
      className="panel space-y-4 p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-medium text-zinc-100">
          Seed phrase
          <span className="inline-flex items-center rounded-full border border-amber-300/20 bg-amber-300/[0.05] px-2 py-0.5 text-[11px] font-normal text-amber-200/80">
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
              className="rounded-lg border border-white/[0.06] bg-ink-900 px-2.5 py-2 font-mono text-xs text-zinc-300"
            >
              <span className="mr-1.5 select-none text-zinc-600">{i + 1}.</span>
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
              className="absolute inset-0 flex items-center justify-center text-xs text-zinc-300"
            >
              <span className="rounded-full border border-white/10 bg-ink-800/95 px-3 py-1.5">Hidden for security · tap to reveal</span>
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      <p className="flex items-start gap-1.5 text-xs text-zinc-500">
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
                className="field font-mono"
              />
              {importError && (
                <motion.p
                  initial={{ x: -6 }}
                  animate={{ x: [6, -6, 4, 0] }}
                  className="text-xs text-rose-300"
                >
                  That isn&apos;t a valid seed phrase. Check the words and their order.
                </motion.p>
              )}
              <button
                onClick={submitImport}
                disabled={!phrase.trim()}
                className="btn-primary"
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
      className={`${primary ? "btn-primary" : "btn-ghost"} px-3 py-1.5 text-xs`}
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </motion.button>
  );
}
