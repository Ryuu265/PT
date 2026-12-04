import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { DOOR_CENTER_X, ROOM_DEPTH } from './Room';
import { DESK_POS, DESK_TOP_Y } from './ReadingDesk';
import { WHITEBOARD_POS } from './Whiteboard';

const DEFAULT_ORBIT_POS = new THREE.Vector3(12.5, 11.5, -13.5);
const DEFAULT_ORBIT_TARGET = new THREE.Vector3(0, 4.8, 0);

const DOOR_OUTSIDE = new THREE.Vector3(DOOR_CENTER_X, 1.45, -ROOM_DEPTH / 2 - 2.1);
const DOOR_FRAME_POS = new THREE.Vector3(DOOR_CENTER_X, 1.45, -ROOM_DEPTH / 2);
const DOOR_INSIDE = new THREE.Vector3(DOOR_CENTER_X, 1.45, -ROOM_DEPTH / 2 + 1.8);

const BOOK_CAM_POS = new THREE.Vector3(DESK_POS[0], DESK_TOP_Y + 1.42, DESK_POS[2] + 0.64);
const BOOK_LOOK_AT = new THREE.Vector3(DESK_POS[0], DESK_TOP_Y + 0.02, DESK_POS[2] - 0.03);

const WHITEBOARD_CAM_POS = new THREE.Vector3(
  WHITEBOARD_POS[0] + 2.85,
  WHITEBOARD_POS[1],
  WHITEBOARD_POS[2]
);
const WHITEBOARD_LOOK_AT = new THREE.Vector3(
  WHITEBOARD_POS[0],
  WHITEBOARD_POS[1],
  WHITEBOARD_POS[2]
);

function easeInOut(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

export default function CameraRig({
  mode,
  transitionTarget,
  doorOpenRef,
  bookOpenRef,
  reducedMotion,
  userInteracted,
  onUserInteract,
  onTransitionComplete,
}) {
  const { camera } = useThree();
  const controlsRef = useRef();
  const camLightRef = useRef();
  const savedOrbitPosRef = useRef(DEFAULT_ORBIT_POS.clone());
  const savedOrbitTargetRef = useRef(DEFAULT_ORBIT_TARGET.clone());

  const animRef = useRef({
    active: false,
    posCurve: null,
    lookCurve: null,
    duration: 4,
    elapsed: 0,
    kind: null, // 'enter-book' | 'enter-team' | 'exit'
  });

  useEffect(() => {
    if (!transitionTarget) return;

    const currentPos = camera.position.clone();
    const currentLook = controlsRef.current
      ? controlsRef.current.target.clone()
      : DEFAULT_ORBIT_TARGET.clone();

    let posPoints;
    let lookPoints;
    let kind;

    if (transitionTarget.kind === 'enter') {
      // Save user's current orbit pose so exit returns smoothly
      savedOrbitPosRef.current.copy(currentPos);
      savedOrbitTargetRef.current.copy(currentLook);

      const destPos =
        transitionTarget.destination === 'book' ? BOOK_CAM_POS : WHITEBOARD_CAM_POS;
      const destLook =
        transitionTarget.destination === 'book' ? BOOK_LOOK_AT : WHITEBOARD_LOOK_AT;

      kind = transitionTarget.destination === 'book' ? 'enter-book' : 'enter-team';

      posPoints = [currentPos, DOOR_OUTSIDE, DOOR_INSIDE, destPos];
      lookPoints = [
        currentLook,
        new THREE.Vector3(DOOR_CENTER_X, 1.45, -ROOM_DEPTH / 2 + 0.5),
        destLook.clone().lerp(new THREE.Vector3(0, 1.8, 0), 0.35),
        destLook,
      ];
    } else {
      kind = 'exit';
      const returnPos = savedOrbitPosRef.current.clone();
      const returnLook = savedOrbitTargetRef.current.clone();

      posPoints = [currentPos, DOOR_INSIDE, DOOR_OUTSIDE, returnPos];
      lookPoints = [
        currentLook,
        new THREE.Vector3(DOOR_CENTER_X, 1.45, -ROOM_DEPTH / 2 - 0.5),
        returnLook.clone().lerp(DOOR_OUTSIDE, 0.25),
        returnLook,
      ];
    }

    const posCurve = new THREE.CatmullRomCurve3(posPoints, false, 'centripetal');
    const lookCurve = new THREE.CatmullRomCurve3(lookPoints, false, 'centripetal');
    const totalLen = posCurve.getLength();
    const duration = reducedMotion ? 0.05 : THREE.MathUtils.clamp(totalLen / 9.5, 2.2, 3.8);

    animRef.current = {
      active: true,
      posCurve,
      lookCurve,
      duration,
      elapsed: 0,
      kind,
    };
  }, [transitionTarget, camera, reducedMotion]);

  useFrame((_, delta) => {
    const anim = animRef.current;

    // Keep camera-attached light updated (dim outside, brighter inside)
    if (camLightRef.current) {
      camLightRef.current.position.copy(camera.position);
      const targetIntensity = mode === 'orbit' && !anim.active ? 0.16 : 0.72;
      camLightRef.current.intensity = THREE.MathUtils.lerp(
        camLightRef.current.intensity,
        targetIntensity,
        Math.min(1, delta * 4)
      );
    }

    if (!anim.active || !anim.posCurve || !anim.lookCurve) return;

    anim.elapsed += delta;
    const rawT = Math.min(1, anim.elapsed / anim.duration);
    const u = easeInOut(rawT);

    // Constant speed along curve via getPointAt(u)
    const nextPos = anim.posCurve.getPointAt(u);
    const nextLook = anim.lookCurve.getPointAt(u);

    camera.position.copy(nextPos);
    camera.lookAt(nextLook);
    if (controlsRef.current) {
      controlsRef.current.target.copy(nextLook);
    }

    // Trigger Door & Book based on actual camera position relative to doorway
    const distToDoor = nextPos.distanceTo(DOOR_FRAME_POS);
    if (anim.kind === 'enter-book' || anim.kind === 'enter-team') {
      // Open when approaching door from outside, keep open until camera is past doorway inside
      doorOpenRef.current = distToDoor < 6.5 && nextPos.z < -1.8 ? 1 : 0;
      if (anim.kind === 'enter-book') {
        bookOpenRef.current = nextPos.z > -1.8 ? 1 : 0;
      }
    } else if (anim.kind === 'exit') {
      // Open when approaching door from inside, keep open until camera exits outside
      doorOpenRef.current = distToDoor < 5.8 && nextPos.z > -6.0 ? 1 : 0;
      bookOpenRef.current = 0;
    }

    if (rawT >= 1) {
      anim.active = false;
      doorOpenRef.current = 0;
      onTransitionComplete(anim.kind);
    }
  });

  const isOrbitEnabled = mode === 'orbit' && !transitionTarget;

  return (
    <>
      <pointLight
        ref={camLightRef}
        color="#ffe4c4"
        intensity={0.16}
        distance={14}
        decay={1.4}
      />
      <OrbitControls
        ref={controlsRef}
        enabled={isOrbitEnabled}
        target={[DEFAULT_ORBIT_TARGET.x, DEFAULT_ORBIT_TARGET.y, DEFAULT_ORBIT_TARGET.z]}
        enablePan={false}
        enableDamping
        dampingFactor={0.07}
        minDistance={10}
        maxDistance={38}
        minPolarAngle={Math.PI * 0.14}
        maxPolarAngle={Math.PI * 0.485}
        autoRotate={isOrbitEnabled && !reducedMotion && !userInteracted}
        autoRotateSpeed={0.5}
        onStart={onUserInteract}
      />
    </>
  );
}
