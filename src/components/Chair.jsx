import { useMemo } from 'react';
import { createWoodGrainTexture } from '../utils/textures';

/**
 * Sheesham wooden chair (#84402a & #9a5232) with high backrest,
 * vertical spindles, 4 legs, and low crossbars.
 * Placed slightly angled and pulled out in front of the reading desk.
 */
export default function Chair({ theme }) {
  const woodTex = useMemo(
    () => createWoodGrainTexture(theme.chairWoodDark || '#84402a'),
    [theme.chairWoodDark]
  );

  const seatW = 0.54;
  const seatD = 0.5;
  const seatY = 0.46;
  const backH = 0.66;
  const spindles = [-0.15, -0.05, 0.05, 0.15];

  return (
    <group position={[-0.46, 0, 1.06]} rotation={[0, -0.2, 0]}>
      {/* Seat */}
      <mesh position={[0, seatY, 0]} castShadow receiveShadow>
        <boxGeometry args={[seatW, 0.055, seatD]} />
        <meshStandardMaterial map={woodTex} color={theme.chairWoodLight} roughness={0.58} />
      </mesh>

      {/* 4 Wooden Legs */}
      {[
        [-seatW / 2 + 0.04, seatY / 2, -seatD / 2 + 0.04],
        [seatW / 2 - 0.04, seatY / 2, -seatD / 2 + 0.04],
        [-seatW / 2 + 0.04, seatY / 2, seatD / 2 - 0.04],
        [seatW / 2 - 0.04, seatY / 2, seatD / 2 - 0.04],
      ].map((pos, i) => (
        <mesh key={i} position={pos} castShadow receiveShadow>
          <boxGeometry args={[0.052, seatY, 0.052]} />
          <meshStandardMaterial map={woodTex} color={theme.chairWoodDark} roughness={0.62} />
        </mesh>
      ))}

      {/* Low Crossbars / Stretchers */}
      <mesh position={[0, 0.14, seatD / 2 - 0.04]} castShadow>
        <boxGeometry args={[seatW - 0.08, 0.032, 0.032]} />
        <meshStandardMaterial color={theme.chairWoodDark} roughness={0.65} />
      </mesh>
      <mesh position={[0, 0.14, -seatD / 2 + 0.04]} castShadow>
        <boxGeometry args={[seatW - 0.08, 0.032, 0.032]} />
        <meshStandardMaterial color={theme.chairWoodDark} roughness={0.65} />
      </mesh>
      <mesh position={[-seatW / 2 + 0.04, 0.14, 0]} castShadow>
        <boxGeometry args={[0.032, 0.032, seatD - 0.08]} />
        <meshStandardMaterial color={theme.chairWoodDark} roughness={0.65} />
      </mesh>
      <mesh position={[seatW / 2 - 0.04, 0.14, 0]} castShadow>
        <boxGeometry args={[0.032, 0.032, seatD - 0.08]} />
        <meshStandardMaterial color={theme.chairWoodDark} roughness={0.65} />
      </mesh>

      {/* High Backrest Frame (on +Z side facing the desk) */}
      <group position={[0, seatY + backH / 2, seatD / 2 - 0.04]}>
        {/* Left & Right Backrest Stiles */}
        <mesh position={[-seatW / 2 + 0.04, 0, 0]} castShadow>
          <boxGeometry args={[0.052, backH, 0.052]} />
          <meshStandardMaterial map={woodTex} color={theme.chairWoodDark} roughness={0.62} />
        </mesh>
        <mesh position={[seatW / 2 - 0.04, 0, 0]} castShadow>
          <boxGeometry args={[0.052, backH, 0.052]} />
          <meshStandardMaterial map={woodTex} color={theme.chairWoodDark} roughness={0.62} />
        </mesh>
        {/* Top Crest Rail */}
        <mesh position={[0, backH / 2 - 0.04, 0]} castShadow>
          <boxGeometry args={[seatW, 0.085, 0.056]} />
          <meshStandardMaterial map={woodTex} color={theme.chairWoodLight} roughness={0.58} />
        </mesh>
        {/* Lower Backrest Rail */}
        <mesh position={[0, -backH / 2 + 0.1, 0]} castShadow>
          <boxGeometry args={[seatW - 0.08, 0.045, 0.042]} />
          <meshStandardMaterial color={theme.chairWoodDark} roughness={0.64} />
        </mesh>
        {/* Vertical Spindles (jeruji vertikal) */}
        {spindles.map((sx, idx) => (
          <mesh key={idx} position={[sx, 0.02, 0]} castShadow>
            <boxGeometry args={[0.028, backH - 0.18, 0.028]} />
            <meshStandardMaterial color={theme.chairWoodLight} roughness={0.6} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
