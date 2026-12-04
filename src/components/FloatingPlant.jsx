import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createGlowTexture } from '../utils/textures';
import { ROOM_HEIGHT } from './Room';

// ONLY 4 floating plants, placed away from the whiteboard and reading-desk camera paths
const PLANT_CONFIGS = [
  { pos: [2.7, 5.4, 2.5], scale: 1.05, phase: 0.0, speed: 0.72 },
  { pos: [1.6, 8.0, 1.9], scale: 0.9, phase: 1.4, speed: 0.62 },
  { pos: [2.8, 3.3, 0.1], scale: 0.95, phase: 2.7, speed: 0.76 },
  { pos: [-2.2, 8.2, -2.3], scale: 1.1, phase: 4.1, speed: 0.66 },
];

const LEAF_ANGLES = [0, 1.05, 2.1, 3.15, 4.2, 5.25];

function SinglePlant({ pos, scale, phase, speed, glowTex, theme, reducedMotion }) {
  const groupRef = useRef();

  useFrame(({ clock }) => {
    if (reducedMotion || !groupRef.current) return;
    const t = clock.getElapsedTime();
    groupRef.current.position.y = pos[1] + Math.sin(t * speed + phase) * 0.22;
    groupRef.current.rotation.y = t * 0.22 + phase;
  });

  return (
    <group ref={groupRef} position={pos} scale={scale}>
      <mesh position={[0, -0.26, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.25, 1.25]} />
        <meshBasicMaterial
          map={glowTex}
          transparent
          opacity={0.75}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
        />
      </mesh>

      <mesh position={[0, -0.02, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.14, 0.3, 14]} />
        <meshStandardMaterial color={theme.potTerracotta} roughness={0.72} />
      </mesh>
      <mesh position={[0, 0.12, 0]} castShadow>
        <cylinderGeometry args={[0.22, 0.21, 0.05, 14]} />
        <meshStandardMaterial color={theme.potTerracotta} roughness={0.68} />
      </mesh>
      <mesh position={[0, 0.125, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.19, 12]} />
        <meshStandardMaterial color="#2c1b10" roughness={0.95} />
      </mesh>

      <mesh position={[0, 0.34, 0]} castShadow>
        <coneGeometry args={[0.09, 0.38, 7]} />
        <meshStandardMaterial color={theme.leafLight} roughness={0.58} />
      </mesh>
      {LEAF_ANGLES.map((angle, i) => (
        <group key={i} rotation={[0, angle, 0]}>
          <mesh
            position={[0.14, 0.26 + (i % 2) * 0.05, 0]}
            rotation={[0, 0, -0.55 - (i % 2) * 0.15]}
            castShadow
          >
            <boxGeometry args={[0.09, 0.32, 0.025]} />
            <meshStandardMaterial
              color={i % 2 === 0 ? theme.leafLight : theme.leafDark}
              roughness={0.58}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function FloatingDust({ reducedMotion }) {
  const count = 80;
  const pointsRef = useRef();

  const { positions, speeds, phases } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const spd = new Float32Array(count);
    const phs = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 7.0;
      pos[i * 3 + 1] = 0.25 + Math.random() * (ROOM_HEIGHT - 0.6);
      pos[i * 3 + 2] = (Math.random() - 0.5) * 7.0;
      spd[i] = 0.16 + Math.random() * 0.22;
      phs[i] = Math.random() * Math.PI * 2;
    }
    return { positions: pos, speeds: spd, phases: phs };
  }, []);

  useFrame(({ clock }, delta) => {
    if (reducedMotion || !pointsRef.current) return;
    const attr = pointsRef.current.geometry.attributes.position;
    const t = clock.getElapsedTime();
    for (let i = 0; i < count; i++) {
      let y = attr.getY(i) + speeds[i] * delta;
      if (y > ROOM_HEIGHT - 0.2) y = 0.25;
      const x = attr.getX(i) + Math.sin(t * 0.5 + phases[i]) * 0.002;
      attr.setXY(i, x, y);
    }
    attr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        color="#ffd48c"
        size={0.07}
        transparent
        opacity={0.7}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

export default function FloatingPlants({ theme, reducedMotion = false }) {
  const glowTex = useMemo(() => createGlowTexture(theme.plantGlow), [theme.plantGlow]);

  return (
    <group>
      {PLANT_CONFIGS.map((p, idx) => (
        <SinglePlant
          key={idx}
          pos={p.pos}
          scale={p.scale}
          phase={p.phase}
          speed={p.speed}
          glowTex={glowTex}
          theme={theme}
          reducedMotion={reducedMotion}
        />
      ))}
      <FloatingDust reducedMotion={reducedMotion} />
    </group>
  );
}
