import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { createWoodGrainTexture } from '../utils/textures';

const BOOK_PALETTE = [
  '#c0392b',
  '#e0a526',
  '#2b6cb0',
  '#2f9e57',
  '#f0e6c8',
  '#6b3fa0',
  '#e0703a',
  '#1f8a8a',
];

function seededRandom(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function ShelfUnit({ width, height = 10.5, depth = 0.62, levels = 8, seedOffset = 0, woodTex, woodColor }) {
  const meshRef = useRef();
  const shelfThickness = 0.07;
  const sideThickness = 0.1;
  const levelHeight = (height - shelfThickness * (levels + 1)) / levels;

  const books = useMemo(() => {
    const items = [];
    const innerWidth = width - sideThickness * 2;
    const startX = -innerWidth / 2 + 0.08;
    const endX = innerWidth / 2 - 0.08;
    let seed = 101 + seedOffset * 1000;

    for (let lvl = 0; lvl < levels; lvl++) {
      const shelfTopY = shelfThickness + lvl * (levelHeight + shelfThickness);
      let cursorX = startX;

      while (cursorX < endX - 0.16) {
        seed += 1;
        const r1 = seededRandom(seed);
        const r2 = seededRandom(seed + 17);
        const r3 = seededRandom(seed + 31);
        const r4 = seededRandom(seed + 53);

        if (r1 < 0.08) {
          cursorX += 0.16 + r2 * 0.22;
          continue;
        }

        const bw = 0.085 + r2 * 0.075;
        const bh = levelHeight * (0.6 + r3 * 0.32);
        const bd = depth * (0.62 + r4 * 0.22);

        if (cursorX + bw > endX) break;

        const colorHex = BOOK_PALETTE[Math.floor(seededRandom(seed + 71) * BOOK_PALETTE.length)];
        const tilt = r1 > 0.92 ? (r2 - 0.5) * 0.14 : 0;

        items.push({
          position: [cursorX + bw / 2, shelfTopY + bh / 2, (depth - bd) * 0.22 - 0.02],
          scale: [bw, bh, bd],
          rotationZ: tilt,
          color: new THREE.Color(colorHex),
        });

        cursorX += bw + 0.012;
      }
    }
    return items;
  }, [width, height, depth, levels, levelHeight, seedOffset]);

  useLayoutEffect(() => {
    if (!meshRef.current) return;
    const dummy = new THREE.Object3D();

    books.forEach((book, i) => {
      dummy.position.set(book.position[0], book.position[1], book.position[2]);
      dummy.rotation.set(0, 0, book.rotationZ);
      dummy.scale.set(book.scale[0], book.scale[1], book.scale[2]);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
      meshRef.current.setColorAt(i, book.color);
    });

    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
  }, [books]);

  const dividerCount = Math.max(1, Math.floor(width / 2.1));
  const dividers = useMemo(() => {
    const arr = [];
    const step = (width - sideThickness * 2) / (dividerCount + 1);
    for (let i = 1; i <= dividerCount; i++) {
      arr.push(-width / 2 + sideThickness + step * i);
    }
    return arr;
  }, [width, dividerCount]);

  return (
    <group>
      <mesh position={[0, height / 2, -depth / 2 + 0.03]} castShadow receiveShadow>
        <boxGeometry args={[width, height, 0.06]} />
        <meshStandardMaterial map={woodTex} color="#2c190c" roughness={0.85} />
      </mesh>
      <mesh position={[-width / 2 + sideThickness / 2, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[sideThickness, height, depth]} />
        <meshStandardMaterial map={woodTex} color={woodColor} roughness={0.78} />
      </mesh>
      <mesh position={[width / 2 - sideThickness / 2, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[sideThickness, height, depth]} />
        <meshStandardMaterial map={woodTex} color={woodColor} roughness={0.78} />
      </mesh>
      {dividers.map((x, idx) => (
        <mesh key={`div-${idx}`} position={[x, height / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.06, height, depth - 0.04]} />
          <meshStandardMaterial map={woodTex} color={woodColor} roughness={0.8} />
        </mesh>
      ))}
      {Array.from({ length: levels + 1 }).map((_, idx) => {
        const y = shelfThickness / 2 + idx * (levelHeight + shelfThickness);
        return (
          <mesh key={`shelf-${idx}`} position={[0, y, 0]} castShadow receiveShadow>
            <boxGeometry args={[width, shelfThickness, depth]} />
            <meshStandardMaterial map={woodTex} color={woodColor} roughness={0.76} />
          </mesh>
        );
      })}
      <mesh position={[0, height + 0.08, 0.03]} castShadow>
        <boxGeometry args={[width + 0.14, 0.16, depth + 0.08]} />
        <meshStandardMaterial map={woodTex} color="#301c0e" roughness={0.76} />
      </mesh>
      <instancedMesh ref={meshRef} args={[null, null, books.length]} castShadow receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.58} metalness={0.04} />
      </instancedMesh>
    </group>
  );
}

export default function Bookshelf({ woodColor = '#3e2614' }) {
  const woodTex = useMemo(() => createWoodGrainTexture(woodColor), [woodColor]);

  return (
    <group>
      {/* Back Wall 8-Tier Bookshelf (stops before Door at x=1.72) */}
      <group position={[-1.2, 0, -3.68]}>
        <ShelfUnit width={5.2} height={10.5} depth={0.62} levels={8} seedOffset={1} woodTex={woodTex} woodColor={woodColor} />
      </group>

      {/* Left Wall 8-Tier Bookshelf (stops before Whiteboard at z=0.4) */}
      <group position={[-3.68, 0, -1.7]} rotation={[0, Math.PI / 2, 0]}>
        <ShelfUnit width={3.3} height={10.5} depth={0.62} levels={8} seedOffset={2} woodTex={woodTex} woodColor={woodColor} />
      </group>

      {/* Warm PointLight in front of back bookshelf so colorful books stand out */}
      <pointLight position={[-1.2, 5.2, -1.85]} color="#ffd29a" intensity={0.95} distance={10} decay={1.5} />
    </group>
  );
}
