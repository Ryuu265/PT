import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { DOOR_CENTER_X, DOOR_HEIGHT, DOOR_WIDTH, ROOM_DEPTH } from './Room';

/**
 * Lacquer red door (#c8472f) with identical inside & outside design:
 * two raised panels (#a8381f), gold center stripe & frame (#d9a24a), brass handles on both sides.
 * Swings inward (+Z) based on `openProgress` (0 = closed, 1 = open).
 */
export default function Door({ openProgressRef, theme }) {
  const leafRef = useRef();
  const currentAngleRef = useRef(0);

  useFrame((_, delta) => {
    if (!leafRef.current) return;
    const target = (openProgressRef?.current || 0) * (Math.PI * 0.56);
    currentAngleRef.current = THREE.MathUtils.lerp(
      currentAngleRef.current,
      target,
      Math.min(1, delta * 6.5)
    );
    // Pivot on left jamb (-X edge of door), swings inward (+Z)
    leafRef.current.rotation.y = -currentAngleRef.current;
  });

  const frameThick = 0.09;
  const doorThick = 0.07;
  const leafW = DOOR_WIDTH - 0.06;
  const leafH = DOOR_HEIGHT - 0.04;

  return (
    <group position={[DOOR_CENTER_X, 0, -ROOM_DEPTH / 2]}>
      {/* Gold Outer Door Frame (visible on both inside and outside) */}
      {/* Left Jamb */}
      <mesh position={[-DOOR_WIDTH / 2, DOOR_HEIGHT / 2, 0]} castShadow>
        <boxGeometry args={[frameThick, DOOR_HEIGHT, 0.16]} />
        <meshStandardMaterial color={theme.doorGold} metalness={0.55} roughness={0.35} />
      </mesh>
      {/* Right Jamb */}
      <mesh position={[DOOR_WIDTH / 2, DOOR_HEIGHT / 2, 0]} castShadow>
        <boxGeometry args={[frameThick, DOOR_HEIGHT, 0.16]} />
        <meshStandardMaterial color={theme.doorGold} metalness={0.55} roughness={0.35} />
      </mesh>
      {/* Top Lintel */}
      <mesh position={[0, DOOR_HEIGHT, 0]} castShadow>
        <boxGeometry args={[DOOR_WIDTH + frameThick, frameThick, 0.16]} />
        <meshStandardMaterial color={theme.doorGold} metalness={0.55} roughness={0.35} />
      </mesh>

      {/* Hinged Door Leaf (pivots at left jamb) */}
      <group ref={leafRef} position={[-leafW / 2, 0, 0]}>
        <group position={[leafW / 2, leafH / 2, 0]}>
          {/* Main Lacquer Red Door Body */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[leafW, leafH, doorThick]} />
            <meshStandardMaterial color={theme.doorRed} roughness={0.48} />
          </mesh>

          {/* Identical Raised Panels & Gold Center Stripe on BOTH sides (+Z inside & -Z outside) */}
          {[1, -1].map((side) => (
            <group key={side} position={[0, 0, side * (doorThick / 2 + 0.008)]}>
              {/* Upper raised panel */}
              <mesh position={[0, 0.56, 0]}>
                <boxGeometry args={[leafW * 0.68, leafH * 0.34, 0.016]} />
                <meshStandardMaterial color={theme.doorPanel} roughness={0.52} />
              </mesh>
              {/* Lower raised panel */}
              <mesh position={[0, -0.56, 0]}>
                <boxGeometry args={[leafW * 0.68, leafH * 0.34, 0.016]} />
                <meshStandardMaterial color={theme.doorPanel} roughness={0.52} />
              </mesh>
              {/* Horizontal gold stripe in the middle */}
              <mesh position={[0, 0, 0.004]}>
                <boxGeometry args={[leafW * 0.88, 0.045, 0.014]} />
                <meshStandardMaterial color={theme.doorGold} metalness={0.65} roughness={0.3} />
              </mesh>
              {/* Brass door handle */}
              <group position={[leafW * 0.38, -0.05, 0.03]}>
                <mesh>
                  <boxGeometry args={[0.045, 0.16, 0.015]} />
                  <meshStandardMaterial color={theme.doorGold} metalness={0.8} roughness={0.22} />
                </mesh>
                <mesh position={[-0.04, 0, 0.025]}>
                  <boxGeometry args={[0.11, 0.026, 0.025]} />
                  <meshStandardMaterial color={theme.doorGold} metalness={0.85} roughness={0.2} />
                </mesh>
              </group>
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}
