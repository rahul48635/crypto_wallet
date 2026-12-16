import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Sparkles } from "@react-three/drei";
import * as THREE from "three";

/** Chain marks drawn as shapes (font glyphs for ⟠ and ◎ don't look like the real logos). */
function drawSymbol(ctx: CanvasRenderingContext2D, symbol: string, size: number) {
  const c = size / 2;
  if (symbol === "⟠") {
    // Ethereum: upper and lower diamond halves.
    const w = size * 0.2;
    const top = c - size * 0.3;
    const mid = c + size * 0.04;
    const bottom = c + size * 0.31;
    ctx.beginPath();
    ctx.moveTo(c, top);
    ctx.lineTo(c + w, mid);
    ctx.lineTo(c, mid + size * 0.09);
    ctx.lineTo(c - w, mid);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.moveTo(c - w, mid + size * 0.04);
    ctx.lineTo(c, mid + size * 0.13);
    ctx.lineTo(c + w, mid + size * 0.04);
    ctx.lineTo(c, bottom);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    return;
  }
  if (symbol === "◎") {
    // Solana: three slanted bars.
    const w = size * 0.42;
    const h = size * 0.075;
    const slant = size * 0.07;
    [-1, 0, 1].forEach((row) => {
      const y = c + row * size * 0.13 - h / 2;
      const dir = row === 0 ? -1 : 1;
      ctx.beginPath();
      ctx.moveTo(c - w / 2 + (dir > 0 ? slant : 0), y);
      ctx.lineTo(c + w / 2 + (dir > 0 ? 0 : -slant), y);
      ctx.lineTo(c + w / 2 - (dir > 0 ? slant : 0), y + h);
      ctx.lineTo(c - w / 2 + (dir > 0 ? 0 : slant), y + h);
      ctx.closePath();
      ctx.fill();
    });
    return;
  }
  ctx.font = `bold ${size * 0.48}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(symbol, c, c * 1.04);
}

/** Draws the coin face (gradient disc + ring + symbol) onto a canvas texture. No network fonts needed. */
function useFaceTexture(color: string, symbol: string) {
  const texture = useMemo(() => {
    const size = 512;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    const c = size / 2;

    const base = new THREE.Color(color);
    const light = base.clone().lerp(new THREE.Color("#ffffff"), 0.35).getStyle();
    const dark = base.clone().lerp(new THREE.Color("#000000"), 0.35).getStyle();

    const fill = ctx.createRadialGradient(c * 0.7, c * 0.6, size * 0.05, c, c, c);
    fill.addColorStop(0, light);
    fill.addColorStop(1, dark);
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = size * 0.025;
    ctx.beginPath();
    ctx.arc(c, c, c * 0.82, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    // Cylinder cap UVs are turned a quarter-turn and mirrored relative to the camera; pre-transform the art.
    ctx.translate(c, c);
    ctx.rotate(Math.PI / 2);
    ctx.translate(-c, -c);
    ctx.translate(size, 0);
    ctx.scale(-1, 1);
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(0,0,0,0.35)";
    ctx.shadowBlur = size * 0.03;
    drawSymbol(ctx, symbol, size);
    ctx.restore();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, [color, symbol]);

  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

interface CoinProps {
  color: string;
  symbol: string;
  /** Base spin speed in radians/second. */
  speed?: number;
  /** Changing this value triggers a fast celebratory spin (e.g. on chain switch). */
  burstKey?: string;
  still?: boolean;
  scale?: number;
  position?: [number, number, number];
}

function Coin({ color, symbol, speed = 0.6, burstKey, still, scale = 1, position }: CoinProps) {
  const group = useRef<THREE.Group>(null);
  const edge = useRef<THREE.MeshStandardMaterial>(null);
  const burst = useRef(0);
  const target = useMemo(() => new THREE.Color(color), [color]);
  const face = useFaceTexture(color, symbol);

  useEffect(() => {
    burst.current = still ? 0 : 14;
  }, [burstKey, still]);

  useFrame((_, delta) => {
    if (!group.current) return;
    if (!still) {
      group.current.rotation.y += delta * (speed + burst.current);
      burst.current = Math.max(0, burst.current - delta * 9);
    }
    edge.current?.color.lerp(target, Math.min(1, delta * 4));
  });

  return (
    <group ref={group} scale={scale} position={position}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[1, 1, 0.16, 96]} />
        {/* Cylinder material slots: 0 = edge, 1 = top cap (faces +z after rotation), 2 = bottom cap. */}
        <meshStandardMaterial ref={edge} attach="material-0" color={color} metalness={0.55} roughness={0.3} />
        <meshStandardMaterial attach="material-1" map={face} metalness={0.25} roughness={0.35} />
        <meshStandardMaterial attach="material-2" map={face} metalness={0.25} roughness={0.35} />
      </mesh>
      <mesh>
        <torusGeometry args={[1, 0.05, 16, 96]} />
        <meshStandardMaterial color="#ffffff" metalness={0.8} roughness={0.25} />
      </mesh>
    </group>
  );
}

/** Tilts its children toward the pointer for a subtle parallax effect. */
function PointerTilt({ children, strength = 0.35 }: { children: React.ReactNode; strength?: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state, delta) => {
    if (!ref.current) return;
    const k = Math.min(1, delta * 3);
    ref.current.rotation.x += (-state.pointer.y * strength - ref.current.rotation.x) * k;
    ref.current.rotation.z += (state.pointer.x * strength * 0.3 - ref.current.rotation.z) * k;
  });
  return <group ref={ref}>{children}</group>;
}

function Lights({ color }: { color: string }) {
  return (
    <>
      <ambientLight intensity={1.1} />
      <directionalLight position={[3, 4, 5]} intensity={2.2} />
      <pointLight position={[-3, -2, 3]} intensity={18} color={color} />
    </>
  );
}

/** Single spinning coin for the selected chain (wallet page). */
export function WalletCoinScene({
  color,
  symbol,
  reducedMotion = false,
}: {
  color: string;
  symbol: string;
  reducedMotion?: boolean;
}) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0, 4.2], fov: 40 }}
      frameloop={reducedMotion ? "demand" : "always"}
      gl={{ antialias: true, alpha: true }}
      aria-hidden
    >
      <Lights color={color} />
      <PointerTilt>
        <Float speed={reducedMotion ? 0 : 2} rotationIntensity={0.25} floatIntensity={0.8}>
          <Coin color={color} symbol={symbol} burstKey={symbol} still={reducedMotion} scale={1.15} />
        </Float>
      </PointerTilt>
      {!reducedMotion && <Sparkles count={40} scale={[5, 3.5, 2]} size={2.5} speed={0.4} color={color} />}
    </Canvas>
  );
}

const HERO_COINS = [
  { symbol: "◎", color: "#a855f7", position: [-1.7, 0.6, 0] as [number, number, number], speed: 0.7 },
  { symbol: "⟠", color: "#6366f1", position: [1.6, 0.9, -0.6] as [number, number, number], speed: -0.5 },
  { symbol: "₿", color: "#f59e0b", position: [0.1, -0.9, 0.4] as [number, number, number], speed: 0.55 },
];

/** Three floating coins (SOL, ETH, BTC) for the home page hero. */
export function HeroCoinsScene({ reducedMotion = false }: { reducedMotion?: boolean }) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0, 6], fov: 45 }}
      frameloop={reducedMotion ? "demand" : "always"}
      gl={{ antialias: true, alpha: true }}
      aria-hidden
    >
      <Lights color="#8b5cf6" />
      <PointerTilt strength={0.25}>
        {HERO_COINS.map((coin, i) => (
          <Float key={coin.symbol} speed={reducedMotion ? 0 : 1.5 + i * 0.4} floatIntensity={1.2} rotationIntensity={0.4}>
            <Coin
              color={coin.color}
              symbol={coin.symbol}
              speed={coin.speed}
              position={coin.position}
              still={reducedMotion}
              scale={0.85}
            />
          </Float>
        ))}
      </PointerTilt>
      {!reducedMotion && <Sparkles count={60} scale={[8, 5, 3]} size={2} speed={0.3} color="#a78bfa" />}
    </Canvas>
  );
}
