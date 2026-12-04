import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  createWoodPlankTexture,
  createWoodGrainTexture,
  createTatamiTexture,
} from '../utils/textures';

export const ROOM_WIDTH = 8;
export const ROOM_DEPTH = 8;
export const ROOM_HEIGHT = 12;

export const DOOR_CENTER_X = 2.4;
export const DOOR_WIDTH = 1.36;
export const DOOR_HEIGHT = 2.65;

function ShojiWindow({ width = 2.6, height = 2.2, cols = 4, rows = 3, woodColor }) {
  const frameThickness = 0.08;
  const barThickness = 0.035;

  const vBars = useMemo(() => {
    const arr = [];
    for (let i = 1; i < cols; i++) arr.push(-width / 2 + (width / cols) * i);
    return arr;
  }, [width, cols]);

  const hBars = useMemo(() => {
    const arr = [];
    for (let j = 1; j < rows; j++) arr.push(-height / 2 + (height / rows) * j);
    return arr;
  }, [height, rows]);

  return (
    <group>
      <mesh position={[0, 0, 0.01]}>
        <planeGeometry args={[width - frameThickness, height - frameThickness]} />
        <meshStandardMaterial
          color="#ffe6bd"
          emissive="#ffa84d"
          emissiveIntensity={0.65}
          roughness={0.9}
        />
      </mesh>
      <mesh position={[0, height / 2 - frameThickness / 2, 0.03]}>
        <boxGeometry args={[width, frameThickness, 0.06]} />
        <meshStandardMaterial color={woodColor} roughness={0.78} />
      </mesh>
      <mesh position={[0, -height / 2 + frameThickness / 2, 0.03]}>
        <boxGeometry args={[width, frameThickness, 0.06]} />
        <meshStandardMaterial color={woodColor} roughness={0.78} />
      </mesh>
      <mesh position={[-width / 2 + frameThickness / 2, 0, 0.03]}>
        <boxGeometry args={[frameThickness, height, 0.06]} />
        <meshStandardMaterial color={woodColor} roughness={0.78} />
      </mesh>
      <mesh position={[width / 2 - frameThickness / 2, 0, 0.03]}>
        <boxGeometry args={[frameThickness, height, 0.06]} />
        <meshStandardMaterial color={woodColor} roughness={0.78} />
      </mesh>
      {vBars.map((x, idx) => (
        <mesh key={`v-${idx}`} position={[x, 0, 0.025]}>
          <boxGeometry args={[barThickness, height - frameThickness, 0.03]} />
          <meshStandardMaterial color={woodColor} roughness={0.78} />
        </mesh>
      ))}
      {hBars.map((y, idx) => (
        <mesh key={`h-${idx}`} position={[0, y, 0.025]}>
          <boxGeometry args={[width - frameThickness, barThickness, 0.03]} />
          <meshStandardMaterial color={woodColor} roughness={0.78} />
        </mesh>
      ))}
    </group>
  );
}

export default function Room({ theme }) {
  const floorTex = useMemo(
    () => createWoodPlankTexture(theme.floor, theme.floorLine),
    [theme.floor, theme.floorLine]
  );
  const backWallTex = useMemo(() => createWoodGrainTexture(theme.wallBack), [theme.wallBack]);
  const sideWallTex = useMemo(
    () => createWoodGrainTexture(theme.wallRightFront),
    [theme.wallRightFront]
  );
  const leftWallTex = useMemo(() => createWoodGrainTexture(theme.wallLeft), [theme.wallLeft]);
  const tatamiTex = useMemo(() => createTatamiTexture(), []);

  const edgesGeom = useMemo(
    () => new THREE.EdgesGeometry(new THREE.BoxGeometry(ROOM_WIDTH, ROOM_HEIGHT, ROOM_DEPTH)),
    []
  );

  const rightWallItemsRef = useRef();
  const leftBeamRef = useRef();
  const backBeamRef = useRef();

  useFrame(({ camera }) => {
    if (rightWallItemsRef.current) {
      rightWallItemsRef.current.visible = camera.position.x < ROOM_WIDTH / 2 - 0.15;
    }
    if (leftBeamRef.current) {
      leftBeamRef.current.visible = camera.position.x > -ROOM_WIDTH / 2 + 0.15;
    }
    if (backBeamRef.current) {
      backBeamRef.current.visible = camera.position.z > -ROOM_DEPTH / 2 + 0.15;
    }
  });

  const halfW = ROOM_WIDTH / 2;
  const halfD = ROOM_DEPTH / 2;
  const halfH = ROOM_HEIGHT / 2;

  // Back wall cutout geometry around the door opening
  const doorLeftEdge = DOOR_CENTER_X - DOOR_WIDTH / 2;
  const doorRightEdge = DOOR_CENTER_X + DOOR_WIDTH / 2;
  const leftSegWidth = doorLeftEdge - -halfW;
  const rightSegWidth = halfW - doorRightEdge;
  const topSegHeight = ROOM_HEIGHT - DOOR_HEIGHT;

  return (
    <group>
      {/* Solid Floor Base */}
      <mesh position={[0, -0.18, 0]} receiveShadow>
        <boxGeometry args={[ROOM_WIDTH + 0.3, 0.36, ROOM_DEPTH + 0.3]} />
        <meshStandardMaterial color={theme.woodFrame} roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[ROOM_WIDTH, ROOM_DEPTH]} />
        <meshStandardMaterial map={floorTex} roughness={0.75} metalness={0.04} />
      </mesh>

      {/* Thin Dark Edge Outline */}
      <lineSegments geometry={edgesGeom} position={[0, halfH, 0]}>
        <lineBasicMaterial color="#1a0d06" transparent opacity={0.7} />
      </lineSegments>

      {/* Back Wall (-Z) with real door opening */}
      <group position={[0, 0, -halfD]}>
        <mesh position={[-halfW + leftSegWidth / 2, halfH, 0]} receiveShadow>
          <planeGeometry args={[leftSegWidth, ROOM_HEIGHT]} />
          <meshStandardMaterial map={backWallTex} roughness={0.86} side={THREE.FrontSide} />
        </mesh>
        <mesh position={[doorRightEdge + rightSegWidth / 2, halfH, 0]} receiveShadow>
          <planeGeometry args={[rightSegWidth, ROOM_HEIGHT]} />
          <meshStandardMaterial map={backWallTex} roughness={0.86} side={THREE.FrontSide} />
        </mesh>
        <mesh position={[DOOR_CENTER_X, DOOR_HEIGHT + topSegHeight / 2, 0]} receiveShadow>
          <planeGeometry args={[DOOR_WIDTH, topSegHeight]} />
          <meshStandardMaterial map={backWallTex} roughness={0.86} side={THREE.FrontSide} />
        </mesh>
      </group>

      {/* Front Wall (+Z) */}
      <mesh position={[0, halfH, halfD]} rotation={[0, Math.PI, 0]} receiveShadow>
        <planeGeometry args={[ROOM_WIDTH, ROOM_HEIGHT]} />
        <meshStandardMaterial map={sideWallTex} roughness={0.86} side={THREE.FrontSide} />
      </mesh>

      {/* Left Wall (-X) */}
      <mesh position={[-halfW, halfH, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[ROOM_DEPTH, ROOM_HEIGHT]} />
        <meshStandardMaterial map={leftWallTex} roughness={0.86} side={THREE.FrontSide} />
      </mesh>

      {/* Right Wall (+X) */}
      <mesh position={[halfW, halfH, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[ROOM_DEPTH, ROOM_HEIGHT]} />
        <meshStandardMaterial map={sideWallTex} roughness={0.86} side={THREE.FrontSide} />
      </mesh>

      {/* Inner Architectural Timber Beams */}
      <group ref={backBeamRef}>
        <mesh position={[0, 6.2, -halfD + 0.05]}>
          <boxGeometry args={[ROOM_WIDTH, 0.14, 0.1]} />
          <meshStandardMaterial color={theme.woodFrame} roughness={0.82} />
        </mesh>
      </group>
      <group ref={leftBeamRef}>
        <mesh position={[-halfW + 0.05, 6.2, 0]} rotation={[0, Math.PI / 2, 0]}>
          <boxGeometry args={[ROOM_DEPTH, 0.14, 0.1]} />
          <meshStandardMaterial color={theme.woodFrame} roughness={0.82} />
        </mesh>
      </group>

      {/* Right Wall Shoji Windows (Lower & Tall Upper) */}
      <group ref={rightWallItemsRef}>
        <mesh position={[halfW - 0.05, 6.2, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <boxGeometry args={[ROOM_DEPTH, 0.14, 0.1]} />
          <meshStandardMaterial color={theme.woodFrame} roughness={0.82} />
        </mesh>
        <group position={[halfW - 0.05, 2.35, 1.55]} rotation={[0, -Math.PI / 2, 0]}>
          <ShojiWindow width={2.8} height={2.1} cols={4} rows={3} woodColor={theme.woodFrame} />
        </group>
        <group position={[halfW - 0.05, 8.75, 0.5]} rotation={[0, -Math.PI / 2, 0]}>
          <ShojiWindow width={2.3} height={3.6} cols={3} rows={5} woodColor={theme.woodFrame} />
        </group>
      </group>

      {/* Raised Tatami Platform on Right Side */}
      <group position={[2.15, 0, 1.65]}>
        <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.1, 0.24, 3.9]} />
          <meshStandardMaterial color={theme.woodFrame} roughness={0.82} />
        </mesh>
        <mesh position={[0, 0.245, 0]} receiveShadow>
          <boxGeometry args={[2.88, 0.03, 3.68]} />
          <meshStandardMaterial map={tatamiTex} roughness={0.92} />
        </mesh>

        {/* 3 Saturated Green Cushions (#2f8a5a) */}
        {[
          { pos: [-0.72, 0.3, -1.0], rot: 0.1 },
          { pos: [0.75, 0.3, -0.92], rot: -0.14 },
          { pos: [-0.55, 0.3, 1.05], rot: 0.2 },
        ].map((c, idx) => (
          <mesh key={idx} position={c.pos} rotation={[0, c.rot, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.72, 0.09, 0.72]} />
            <meshStandardMaterial color={theme.cushionGreen} roughness={0.88} />
          </mesh>
        ))}

        {/* Low Wooden Table with Books */}
        <group position={[0.15, 0.26, 0.05]}>
          <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.15, 0.06, 0.85]} />
            <meshStandardMaterial color={theme.wallBack} roughness={0.68} />
          </mesh>
          {[
            [-0.45, 0.16, -0.32],
            [0.45, 0.16, -0.32],
            [-0.45, 0.16, 0.32],
            [0.45, 0.16, 0.32],
          ].map((lp, i) => (
            <mesh key={i} position={lp} castShadow>
              <boxGeometry args={[0.06, 0.32, 0.06]} />
              <meshStandardMaterial color={theme.woodFrame} roughness={0.78} />
            </mesh>
          ))}
          <mesh position={[-0.16, 0.375, 0.04]} rotation={[0, 0.15, 0]} castShadow>
            <boxGeometry args={[0.32, 0.045, 0.24]} />
            <meshStandardMaterial color="#c0392b" roughness={0.7} />
          </mesh>
          <mesh position={[-0.14, 0.415, 0.02]} rotation={[0, -0.1, 0]} castShadow>
            <boxGeometry args={[0.28, 0.035, 0.2]} />
            <meshStandardMaterial color="#2b6cb0" roughness={0.7} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
