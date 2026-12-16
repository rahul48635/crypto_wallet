import { Component, lazy, ReactNode, Suspense } from "react";

// three.js is large, so the 3D scenes load in their own chunk after the page is interactive.
const WalletCoinScene = lazy(() =>
  import("./CoinScene").then((m) => ({ default: m.WalletCoinScene })),
);
const HeroCoinsScene = lazy(() => import("./CoinScene").then((m) => ({ default: m.HeroCoinsScene })));

/** If WebGL is unavailable the page keeps working; we just show the fallback. */
class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

const Glow = ({ color }: { color: string }) => (
  <div className="w-full h-full flex items-center justify-center" aria-hidden>
    <div className="w-32 h-32 rounded-full blur-2xl opacity-60" style={{ background: color }} />
  </div>
);

export function LazyWalletCoin(props: { color: string; symbol: string; reducedMotion?: boolean }) {
  const fallback = <Glow color={props.color} />;
  return (
    <SceneBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <WalletCoinScene {...props} />
      </Suspense>
    </SceneBoundary>
  );
}

export function LazyHeroCoins(props: { reducedMotion?: boolean }) {
  const fallback = <Glow color="#8b5cf6" />;
  return (
    <SceneBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <HeroCoinsScene {...props} />
      </Suspense>
    </SceneBoundary>
  );
}
