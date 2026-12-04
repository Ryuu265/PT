import { useMemo } from 'react';
import { createWoodGrainTexture } from '../utils/textures';

export const DESK_POS = [-0.55, 0, 0.25];
export const DESK_TOP_Y = 0.8;

export default function ReadingDesk({ theme }) {
  const woodTex = useMemo(
    () => createWoodGrainTexture(theme.chairWoodDark || '#84402a'),
    [theme.chairWoodDark]
  );

  const width = 1.75;
  const depth = 1.05;
  const topThick = 0.07;
  const legH = DESK_TOP_Y - topThick;

  return (
    <group position={DESK_POS}>
      {/* Desk Top */}
      <mesh position={[0, DESK_TOP_Y - topThick / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, topThick, depth]} />
        <meshStandardMaterial map={woodTex} color={theme.chairWoodLight} roughness={0.6} />
      </mesh>

      {/* Apron frame under desk top */}
      <mesh position={[0, DESK_TOP_Y - topThick - 0.05, 0]} castShadow>
        <boxGeometry args={[width - 0.16, 0.1, depth - 0.16]} />
        <meshStandardMaterial color={theme.chairWoodDark} roughness={0.68} />
      </mesh>

      {/* 4 Sturdy Legs */}
      {[
        [-width / 2 + 0.1, legH / 2, -depth / 2 + 0.1],
        [width / 2 - 0.1, legH / 2, -depth / 2 + 0.1],
        [-width / 2 + 0.1, legH / 2, depth / 2 - 0.1],
        [width / 2 - 0.1, legH / 2, depth / 2 - 0.1],
      ].map((pos, idx) => (
        <mesh key={idx} position={pos} castShadow receiveShadow>
          <boxGeometry args={[0.08, legH, 0.08]} />
          <meshStandardMaterial map={woodTex} color={theme.chairWoodDark} roughness={0.65} />
        </mesh>
      ))}
    </group>
  );
}
