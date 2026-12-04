import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { DESK_POS, DESK_TOP_Y } from './ReadingDesk';
import { createBookPageTexture } from '../utils/textures';

const PAGE_W = 0.56; // ~25% larger than desk proportion for crisp readability
const PAGE_H = 0.78;
const COVER_W = PAGE_W + 0.04;
const COVER_H = PAGE_H + 0.04;
const COVER_THICK = 0.024;

function PageFlip({ flipState, textures, onFlipComplete }) {
  const pivotRef = useRef();
  const progressRef = useRef(0);

  useEffect(() => {
    progressRef.current = 0;
  }, [flipState]);

  useFrame((_, delta) => {
    if (!flipState || !pivotRef.current) return;
    progressRef.current = Math.min(1, progressRef.current + delta * 2.4);
    const t = progressRef.current;
    // Smooth ease-in-out
    const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

    // Forward (next): right (0) -> left (+PI)
    // Backward (prev): left (+PI) -> right (0)
    const angle = flipState.dir === 1 ? eased * Math.PI : (1 - eased) * Math.PI;
    pivotRef.current.rotation.z = angle;
    pivotRef.current.position.y = 0.026 + Math.sin(eased * Math.PI) * 0.04;

    if (t >= 1) {
      onFlipComplete();
    }
  });

  if (!flipState) return null;

  const frontTex =
    flipState.dir === 1
      ? textures[flipState.from].right
      : textures[flipState.to].right;
  const backTex =
    flipState.dir === 1
      ? textures[flipState.to].left
      : textures[flipState.from].left;

  return (
    <group ref={pivotRef} position={[0, 0.026, 0]}>
      {/* Top face of turning sheet (visible on right side) */}
      <mesh position={[PAGE_W / 2 + 0.005, 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[PAGE_W, PAGE_H]} />
        <meshBasicMaterial map={frontTex} toneMapped={false} />
      </mesh>
      {/* Underside face of turning sheet (visible when flipped onto left side, exact orientation) */}
      <mesh position={[PAGE_W / 2 + 0.005, -0.001, 0]} rotation={[-Math.PI / 2, Math.PI, 0]}>
        <planeGeometry args={[PAGE_W, PAGE_H]} />
        <meshBasicMaterial map={backTex} toneMapped={false} />
      </mesh>
    </group>
  );
}

export default function Book({
  entries,
  roomTitle,
  spreadIndex,
  bookOpenRef,
  isBookMode,
  onPrevPage,
  onNextPage,
  reducedMotion,
}) {
  const leftCoverRef = useRef();
  const lightRef = useRef();
  const currentOpenRef = useRef(0);

  const [displaySpread, setDisplaySpread] = useState(spreadIndex);
  const [flipState, setFlipState] = useState(null);
  const prevSpreadRef = useRef(spreadIndex);

  // Pre-generate crisp 512x716 textures for all company spreads
  const spreadTextures = useMemo(() => {
    return entries.map((entry, idx) => ({
      left: createBookPageTexture({
        side: 'left',
        title: entry.title,
        text: entry.text,
        roomTitle,
        pageNumber: idx * 2 + 1,
      }),
      right: createBookPageTexture({
        side: 'right',
        title: entry.title,
        text: entry.text,
        roomTitle,
        pageNumber: idx * 2 + 2,
      }),
    }));
  }, [entries, roomTitle]);

  useEffect(() => {
    const prev = prevSpreadRef.current;
    if (prev === spreadIndex) return;
    prevSpreadRef.current = spreadIndex;

    const isOpen = (bookOpenRef?.current || 0) > 0.5;
    if (!isOpen || reducedMotion) {
      setDisplaySpread(spreadIndex);
      setFlipState(null);
      return;
    }

    const dir = spreadIndex > prev ? 1 : -1;
    setDisplaySpread(spreadIndex);
    setFlipState({ from: prev, to: spreadIndex, dir });
  }, [spreadIndex, bookOpenRef, reducedMotion]);

  useFrame((_, delta) => {
    const targetOpen = bookOpenRef?.current || 0;
    currentOpenRef.current = THREE.MathUtils.lerp(
      currentOpenRef.current,
      targetOpen,
      Math.min(1, delta * 4.5)
    );
    const open = currentOpenRef.current;

    if (leftCoverRef.current) {
      // Closed = -Math.PI (folded on top of right cover), Open = 0 (lying flat on left)
      leftCoverRef.current.rotation.z = (1 - open) * -Math.PI;
      leftCoverRef.current.position.y = (1 - open) * 0.036;
    }
    if (lightRef.current) {
      lightRef.current.intensity = open * 0.55;
    }
  });

  const activeTex = spreadTextures[displaySpread] || spreadTextures[0];

  return (
    <group position={[DESK_POS[0], DESK_TOP_Y + 0.015, DESK_POS[2] - 0.03]}>
      {/* Right Cover (stationary base) */}
      <mesh position={[COVER_W / 2, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[COVER_W, COVER_THICK, COVER_H]} />
        <meshStandardMaterial color="#7a1c1c" roughness={0.62} />
      </mesh>

      {/* Right Page Block */}
      <mesh position={[PAGE_W / 2 + 0.005, 0.014, 0]}>
        <boxGeometry args={[PAGE_W, 0.012, PAGE_H]} />
        <meshStandardMaterial color="#e6d7b8" roughness={0.9} />
      </mesh>

      {/* Right Base Page (inside stationary right side) */}
      {activeTex && (
        <mesh
          position={[PAGE_W / 2 + 0.005, 0.022, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={(e) => {
            if (!isBookMode || spreadIndex >= entries.length - 1) return;
            e.stopPropagation();
            onNextPage();
          }}
          onPointerOver={(e) => {
            if (isBookMode && spreadIndex < entries.length - 1) {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
            }
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto';
          }}
        >
          <planeGeometry args={[PAGE_W, PAGE_H]} />
          <meshBasicMaterial map={activeTex.right} toneMapped={false} />
        </mesh>
      )}

      {/* Spine */}
      <mesh position={[0, 0.004, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.022, 0.022, COVER_H, 10]} />
        <meshStandardMaterial color="#5e1313" roughness={0.65} />
      </mesh>

      {/* Left Cover + Left Page (folded on top when closed, swings open when entering) */}
      <group ref={leftCoverRef} position={[0, 0.036, 0]} rotation={[0, 0, -Math.PI]}>
        <mesh position={[-COVER_W / 2, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[COVER_W, COVER_THICK, COVER_H]} />
          <meshStandardMaterial color="#7a1c1c" roughness={0.62} />
        </mesh>
        {/* Left Page Block */}
        <mesh position={[-PAGE_W / 2 - 0.005, 0.014, 0]}>
          <boxGeometry args={[PAGE_W, 0.012, PAGE_H]} />
          <meshStandardMaterial color="#e6d7b8" roughness={0.9} />
        </mesh>
        {/* Left Base Page (tucked inside cover when closed) */}
        {activeTex && (
          <mesh
            position={[-PAGE_W / 2 - 0.005, 0.022, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            onClick={(e) => {
              if (!isBookMode || spreadIndex <= 0) return;
              e.stopPropagation();
              onPrevPage();
            }}
            onPointerOver={(e) => {
              if (isBookMode && spreadIndex > 0) {
                e.stopPropagation();
                document.body.style.cursor = 'pointer';
              }
            }}
            onPointerOut={() => {
              document.body.style.cursor = 'auto';
            }}
          >
            <planeGeometry args={[PAGE_W, PAGE_H]} />
            <meshBasicMaterial map={activeTex.left} toneMapped={false} />
          </mesh>
        )}
      </group>

      {/* Animated Turning Page Sheet */}
      <PageFlip
        flipState={flipState}
        textures={spreadTextures}
        onFlipComplete={() => setFlipState(null)}
      />

      {/* Warm Light turning on when book is open */}
      <pointLight
        ref={lightRef}
        position={[0, 0.6, 0]}
        color="#ffdba8"
        intensity={0}
        distance={2.8}
      />
    </group>
  );
}
