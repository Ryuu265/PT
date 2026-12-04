import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { DOOR_CENTER_X, ROOM_HEIGHT } from './Room';

const HANGING_LANTERNS = [
  { position: [-1.8, 8.6, -1.6], scale: 0.95, phase: 0.2 },
  { position: [1.5, 7.2, -1.5], scale: 0.9, phase: 1.4 },
  { position: [-2.0, 5.4, 1.5], scale: 0.85, phase: 2.6 },
  { position: [1.8, 5.0, 1.8], scale: 0.92, phase: 3.8 },
  // One lantern hanging right above the door
  { position: [DOOR_CENTER_X, 3.35, -3.55], scale: 0.72, phase: 4.5 },
];

function LanternBody({ scale = 1, glowColor }) {
  return (
    <group scale={scale}>
      <mesh position={[0, 0.34, 0]}>
        <cylinderGeometry args={[0.16, 0.19, 0.06, 16]} />
        <meshStandardMaterial color="#261409" roughness={0.8} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[0.24, 0.24, 0.62, 18]} />
        <meshStandardMaterial
          color="#fff0d4"
          emissive={glowColor}
          emissiveIntensity={1.1}
          roughness={0.85}
        />
      </mesh>
      {[-0.18, 0, 0.18].map((ry, idx) => (
        <mesh key={idx} position={[0, ry, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.242, 0.008, 6, 20]} />
          <meshStandardMaterial color="#593218" roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[0, -0.34, 0]}>
        <cylinderGeometry args={[0.19, 0.15, 0.06, 16]} />
        <meshStandardMaterial color="#261409" roughness={0.8} />
      </mesh>
      <pointLight color={glowColor} intensity={0.9} distance={9} decay={1.6} />
    </group>
  );
}

function HangingLantern({ position, scale, phase, glowColor, reducedMotion }) {
  const ref = useRef();
  const cordLength = Math.max(0.4, ROOM_HEIGHT - position[1]);

  useFrame(({ clock }) => {
    if (reducedMotion || !ref.current) return;
    const t = clock.getElapsedTime();
    ref.current.rotation.z = Math.sin(t * 0.7 + phase) * 0.03;
    ref.current.rotation.x = Math.cos(t * 0.55 + phase) * 0.02;
  });

  return (
    <group position={position}>
      <mesh position={[0, cordLength / 2, 0]}>
        <cylinderGeometry args={[0.01, 0.01, cordLength, 6]} />
        <meshBasicMaterial color="#2b190e" />
      </mesh>
      <group ref={ref}>
        <LanternBody scale={scale} glowColor={glowColor} />
      </group>
    </group>
  );
}

export default function Lanterns({ glowColor = '#ffa850', reducedMotion = false }) {
  return (
    <group>
      {HANGING_LANTERNS.map((item, idx) => (
        <HangingLantern
          key={idx}
          position={item.position}
          scale={item.scale}
          phase={item.phase}
          glowColor={glowColor}
          reducedMotion={reducedMotion}
        />
      ))}

      {/* Floor lantern standing on the tatami platform */}
      <group position={[3.1, 0.56, 3.0]}>
        <LanternBody scale={0.78} glowColor={glowColor} />
      </group>
    </group>
  );
}
