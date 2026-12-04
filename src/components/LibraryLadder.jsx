import { useMemo } from 'react';
import { createWoodGrainTexture } from '../utils/textures';

export default function LibraryLadder() {
  const woodTex = useMemo(() => createWoodGrainTexture('#854c24'), []);

  // Brass rail mounted along the back bookshelf (x from -3.6 to +1.2)
  const railCenterX = -1.2;
  const railY = 8.3;
  const railZ = -3.32;
  const railWidth = 4.9;

  const ladderX = -0.35;
  const bottomZ = -2.02;
  const bottomY = 0.04;
  const topZ = railZ;
  const topY = railY;

  const dz = topZ - bottomZ;
  const dy = topY - bottomY;
  const ladderLength = Math.sqrt(dz * dz + dy * dy);
  const tiltAngle = Math.atan2(dz, dy);

  const ladderWidth = 0.6;
  const railThickness = 0.055;
  const railDepth = 0.08;
  const rungCount = 13;

  const rungs = useMemo(() => {
    const arr = [];
    for (let i = 1; i <= rungCount; i++) {
      arr.push((i / (rungCount + 1) - 0.5) * ladderLength);
    }
    return arr;
  }, [ladderLength, rungCount]);

  const brassBrackets = [-2.1, -0.7, 0.7, 2.1];

  return (
    <group>
      {/* Horizontal Brass Rail */}
      <group position={[railCenterX, railY, railZ]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.032, 0.032, railWidth, 16]} />
          <meshStandardMaterial color="#d9a24a" metalness={0.86} roughness={0.22} />
        </mesh>
        <mesh position={[-railWidth / 2, 0, 0]}>
          <sphereGeometry args={[0.045, 10, 10]} />
          <meshStandardMaterial color="#c49334" metalness={0.86} roughness={0.25} />
        </mesh>
        <mesh position={[railWidth / 2, 0, 0]}>
          <sphereGeometry args={[0.045, 10, 10]} />
          <meshStandardMaterial color="#c49334" metalness={0.86} roughness={0.25} />
        </mesh>
        {brassBrackets.map((bx, i) => (
          <group key={i} position={[bx, 0, -0.05]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.018, 0.018, 0.1, 8]} />
              <meshStandardMaterial color="#b8882e" metalness={0.84} roughness={0.28} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Tilted Classic Wooden Ladder */}
      <group
        position={[ladderX, (bottomY + topY) / 2, (bottomZ + topZ) / 2]}
        rotation={[tiltAngle, 0, 0]}
      >
        {[-ladderWidth / 2, ladderWidth / 2].map((sideX, idx) => (
          <group key={idx} position={[sideX, 0, 0]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[railThickness, ladderLength, railDepth]} />
              <meshStandardMaterial map={woodTex} color="#9c5c2e" roughness={0.65} />
            </mesh>
            <mesh position={[0, -ladderLength / 2 + 0.04, 0]}>
              <boxGeometry args={[railThickness + 0.015, 0.08, railDepth + 0.015]} />
              <meshStandardMaterial color="#b8882e" metalness={0.8} roughness={0.3} />
            </mesh>
            {/* Top Brass Hook & Roller */}
            <group position={[0, ladderLength / 2, 0]}>
              <mesh position={[0, -0.1, 0]}>
                <boxGeometry args={[railThickness + 0.018, 0.24, railDepth + 0.018]} />
                <meshStandardMaterial color="#d9a24a" metalness={0.86} roughness={0.22} />
              </mesh>
              <mesh position={[0, 0.06, -0.03]} rotation={[0.45, 0, 0]}>
                <boxGeometry args={[0.04, 0.14, 0.05]} />
                <meshStandardMaterial color="#d9a24a" metalness={0.86} roughness={0.22} />
              </mesh>
              <mesh position={[0, 0.08, -0.08]} rotation={[-0.7, 0, 0]}>
                <boxGeometry args={[0.04, 0.09, 0.035]} />
                <meshStandardMaterial color="#d9a24a" metalness={0.86} roughness={0.22} />
              </mesh>
              <mesh position={[0, 0.01, -0.01]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.042, 0.042, 0.03, 12]} />
                <meshStandardMaterial color="#e0b55a" metalness={0.88} roughness={0.18} />
              </mesh>
            </group>
          </group>
        ))}
        {rungs.map((ry, idx) => (
          <mesh key={idx} position={[0, ry, 0]} castShadow receiveShadow>
            <boxGeometry args={[ladderWidth - railThickness, 0.045, 0.062]} />
            <meshStandardMaterial map={woodTex} color="#a86534" roughness={0.62} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
