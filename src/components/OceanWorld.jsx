import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { DOOR_CENTER_X, ROOM_DEPTH } from './Room';
import { createGlowTexture } from '../utils/textures';

/* -------------------- 1. SKY DOME -------------------- */
function SkyDome() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uHorizon: { value: new THREE.Color('#12203a') },
          uZenith: { value: new THREE.Color('#030516') },
        },
        vertexShader: `
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform vec3 uHorizon;
          uniform vec3 uZenith;
          varying vec3 vWorldPos;
          void main() {
            float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
            float t = pow(h, 0.55);
            vec3 col = mix(uHorizon, uZenith, t);
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    []
  );

  return (
    <mesh material={material}>
      <sphereGeometry args={[105, 40, 24]} />
    </mesh>
  );
}

/* -------------------- 2. STARS + SHOOTING STAR -------------------- */
function StarField({ reducedMotion }) {
  const count = 750;
  const shootingRef = useRef();
  const shootState = useRef({
    active: false,
    timer: 5 + Math.random() * 6,
    elapsed: 0,
    duration: 0.9,
    start: new THREE.Vector3(),
    end: new THREE.Vector3(),
  });

  const { geometry, material } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const colors = new Float32Array(count * 3);

    const palette = [
      new THREE.Color('#ffffff'),
      new THREE.Color('#dceaff'),
      new THREE.Color('#ffe8c4'),
      new THREE.Color('#ffd39e'),
    ];

    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      // Upper hemisphere only (above horizon)
      const cosPhi = 0.04 + Math.random() * 0.96;
      const sinPhi = Math.sqrt(1 - cosPhi * cosPhi);
      const r = 90;

      positions[i * 3] = r * sinPhi * Math.cos(theta);
      positions[i * 3 + 1] = r * cosPhi;
      positions[i * 3 + 2] = r * sinPhi * Math.sin(theta);

      // Mostly small, a few bright larger stars
      sizes[i] = Math.random() > 0.9 ? 2.8 + Math.random() * 1.8 : 1.0 + Math.random() * 1.3;
      phases[i] = Math.random() * Math.PI * 2;

      const c = palette[Math.floor(Math.random() * palette.length)];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geom.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geom.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      },
      vertexShader: `
        attribute float aSize;
        attribute float aPhase;
        attribute vec3 aColor;
        uniform float uTime;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vColor = aColor;
          vAlpha = 0.55 + 0.45 * sin(uTime * 1.4 + aPhase);
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * uPixelRatio * (220.0 / -mvPos.z);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float glow = smoothstep(0.5, 0.05, d);
          gl_FragColor = vec4(vColor, glow * vAlpha);
        }
      `,
    });

    return { geometry: geom, material: mat };
  }, []);

  const shootGeom = useMemo(() => {
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    return geom;
  }, []);

  useFrame((_, delta) => {
    if (!reducedMotion) {
      material.uniforms.uTime.value += delta;
    }

    if (reducedMotion || !shootingRef.current) return;
    const s = shootState.current;
    if (!s.active) {
      s.timer -= delta;
      if (s.timer <= 0) {
        const theta = Math.random() * Math.PI * 2;
        const r = 82;
        const y0 = 28 + Math.random() * 35;
        s.start.set(Math.cos(theta) * r, y0, Math.sin(theta) * r);
        s.end.set(
          Math.cos(theta + 0.25) * r,
          y0 - (12 + Math.random() * 10),
          Math.sin(theta + 0.25) * r
        );
        s.elapsed = 0;
        s.active = true;
        shootingRef.current.visible = true;
      }
    } else {
      s.elapsed += delta;
      const t = s.elapsed / s.duration;
      if (t >= 1) {
        s.active = false;
        s.timer = 7 + Math.random() * 9; // 7-16 seconds
        shootingRef.current.visible = false;
      } else {
        const head = s.start.clone().lerp(s.end, t);
        const tail = s.start.clone().lerp(s.end, Math.max(0, t - 0.22));
        const pos = shootGeom.attributes.position;
        pos.setXYZ(0, tail.x, tail.y, tail.z);
        pos.setXYZ(1, head.x, head.y, head.z);
        pos.needsUpdate = true;
        shootingRef.current.material.opacity = Math.sin(t * Math.PI) * 0.85;
      }
    }
  });

  return (
    <group>
      <points geometry={geometry} material={material} />
      <line ref={shootingRef} geometry={shootGeom} visible={false}>
        <lineBasicMaterial color="#fff3d6" transparent opacity={0} />
      </line>
    </group>
  );
}

/* -------------------- 3. CALM OCEAN -------------------- */
function Ocean({ reducedMotion }) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        fog: false,
        uniforms: {
          uTime: { value: 0 },
          uDeepColor: { value: new THREE.Color('#071326') },
          uWaveColor: { value: new THREE.Color('#0e2240') },
          uHorizonColor: { value: new THREE.Color('#12203a') },
          uWarmGlow: { value: new THREE.Color('#ff9d42') },
        },
        vertexShader: `
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform vec3 uDeepColor;
          uniform vec3 uWaveColor;
          uniform vec3 uHorizonColor;
          uniform vec3 uWarmGlow;
          varying vec3 vWorldPos;

          float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
          }

          void main() {
            vec2 p = vWorldPos.xz;
            float dist = length(p);

            // Gentle slow waves
            float w1 = sin(p.x * 0.35 + uTime * 0.55) * cos(p.y * 0.32 - uTime * 0.42);
            float w2 = sin((p.x + p.y) * 0.22 - uTime * 0.35);
            float wave = (w1 + w2) * 0.5;
            vec3 col = mix(uDeepColor, uWaveColor, smoothstep(-0.6, 0.8, wave));

            // Subtle starlight glints on water
            vec2 cell = floor(p * 1.4);
            float h = hash(cell);
            float glint = smoothstep(0.985, 1.0, h) * (0.5 + 0.5 * sin(uTime * 2.2 + h * 40.0));
            col += vec3(0.65, 0.8, 1.0) * glint * 0.35 * (1.0 - smoothstep(20.0, 80.0, dist));

            // Warm reflection from the library room around the island
            float warmMask = exp(-max(0.0, dist - 5.5) * 0.12) * 0.28;
            col += uWarmGlow * warmMask;

            // Seamless blend into horizon color (#12203a)
            float horizonFade = smoothstep(45.0, 96.0, dist);
            col = mix(col, uHorizonColor, horizonFade);

            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    []
  );

  useFrame((_, delta) => {
    if (!reducedMotion) {
      material.uniforms.uTime.value += delta;
    }
  });

  return (
    <mesh position={[0, -0.78, 0]} rotation={[-Math.PI / 2, 0, 0]} material={material}>
      <circleGeometry args={[102, 96]} />
    </mesh>
  );
}

/* -------------------- 4. DRIFTING SEA LANTERNS -------------------- */
const SEA_LANTERNS = Array.from({ length: 9 }).map((_, i) => ({
  radius: 11 + (i * 2.6) + (i % 3) * 1.1,
  angle0: (i / 9) * Math.PI * 2 + 0.4,
  speed: (0.018 + (i % 3) * 0.006) * (i % 2 === 0 ? 1 : -1),
  bobPhase: i * 1.15,
}));

function FloatingSeaLanterns({ glowTex, reducedMotion }) {
  const refs = useRef([]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    SEA_LANTERNS.forEach((cfg, idx) => {
      const g = refs.current[idx];
      if (!g) return;
      const angle = reducedMotion ? cfg.angle0 : cfg.angle0 + t * cfg.speed;
      const bob = reducedMotion ? 0 : Math.sin(t * 1.1 + cfg.bobPhase) * 0.05;
      g.position.set(Math.cos(angle) * cfg.radius, -0.68 + bob, Math.sin(angle) * cfg.radius);
    });
  });

  return (
    <group>
      {SEA_LANTERNS.map((cfg, idx) => (
        <group
          key={idx}
          ref={(el) => (refs.current[idx] = el)}
          position={[Math.cos(cfg.angle0) * cfg.radius, -0.68, Math.sin(cfg.angle0) * cfg.radius]}
        >
          {/* Wooden base float */}
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[0.38, 0.05, 0.38]} />
            <meshBasicMaterial color="#4a2d17" />
          </mesh>
          {/* Emissive paper lantern */}
          <mesh position={[0, 0.18, 0]}>
            <cylinderGeometry args={[0.14, 0.14, 0.3, 12]} />
            <meshBasicMaterial color="#ffcf87" />
          </mesh>
          {/* Additive warm glow on water */}
          <mesh position={[0, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[2.1, 2.1]} />
            <meshBasicMaterial
              map={glowTex}
              transparent
              opacity={0.55}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* -------------------- 5. LAYERED ISLAND & WOOD STEP -------------------- */
const ROCKS = [
  { pos: [6.8, -0.65, 3.2], scale: [0.9, 0.55, 0.8], rot: [0.2, 0.4, 0.1] },
  { pos: [-7.1, -0.65, 2.4], scale: [1.1, 0.65, 0.9], rot: [0.1, 1.2, 0.3] },
  { pos: [-6.4, -0.68, -4.6], scale: [0.85, 0.5, 0.75], rot: [0.4, 0.8, 0.2] },
  { pos: [6.5, -0.66, -4.8], scale: [1.0, 0.6, 0.85], rot: [0.2, 2.1, 0.1] },
  { pos: [0.5, -0.68, 7.2], scale: [0.95, 0.5, 0.7], rot: [0.3, 0.5, 0.4] },
];

function Island({ reducedMotion }) {
  const foamRef = useRef();

  useFrame(({ clock }) => {
    if (reducedMotion || !foamRef.current) return;
    const t = clock.getElapsedTime();
    const s = 1 + Math.sin(t * 1.4) * 0.025;
    foamRef.current.scale.set(s, s * 0.92, 1);
    foamRef.current.material.opacity = 0.28 + Math.sin(t * 1.4) * 0.1;
  });

  return (
    <group>
      {/* Top grass meadow (#3d5a34) - flat top at y = -0.36, room sits on [-0.36..0] */}
      <mesh position={[0, -0.34, 0]} scale={[1.08, 1, 0.98]} receiveShadow>
        <cylinderGeometry args={[6.9, 7.4, 0.34, 36]} />
        <meshStandardMaterial color="#3d5a34" roughness={0.95} />
      </mesh>

      {/* Middle brown earth (#6b5236) widening downward */}
      <mesh position={[0, -0.56, 0]} scale={[1.08, 1, 0.98]} receiveShadow>
        <cylinderGeometry args={[7.35, 8.2, 0.26, 36]} />
        <meshStandardMaterial color="#6b5236" roughness={0.95} />
      </mesh>

      {/* Base sand (#9a8458) entering the sea */}
      <mesh position={[0, -0.74, 0]} scale={[1.08, 1, 0.98]} receiveShadow>
        <cylinderGeometry args={[8.1, 9.1, 0.22, 36]} />
        <meshStandardMaterial color="#9a8458" roughness={0.95} />
      </mesh>

      {/* Low-poly dark gray rocks */}
      {ROCKS.map((r, i) => (
        <mesh key={i} position={r.pos} scale={r.scale} rotation={r.rot}>
          <icosahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color="#363c45" roughness={0.9} flatShading />
        </mesh>
      ))}

      {/* Thin pale-blue pulsing shoreline foam ring */}
      <mesh ref={foamRef} position={[0, -0.755, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 0.92, 1]}>
        <ringGeometry args={[8.85, 9.25, 64]} />
        <meshBasicMaterial color="#b8dcff" transparent opacity={0.32} depthWrite={false} />
      </mesh>

      {/* Low wooden step in front of the door leading down to grass */}
      <mesh position={[DOOR_CENTER_X, -0.17, -ROOM_DEPTH / 2 - 0.36]} receiveShadow castShadow>
        <boxGeometry args={[1.45, 0.16, 0.56]} />
        <meshStandardMaterial color="#5b3a22" roughness={0.85} />
      </mesh>
    </group>
  );
}

/* -------------------- 6. DISTANT LIGHTHOUSE SILHOUETTE -------------------- */
function Lighthouse({ glowTex, reducedMotion }) {
  const beamGroupRef = useRef();
  const spriteRef = useRef();
  const pos = useMemo(() => new THREE.Vector3(-46, -0.78, -46), []);
  const lanternWorld = useMemo(() => new THREE.Vector3(-46, 13.5, -46), []);
  const tmpCamDir = useMemo(() => new THREE.Vector3(), []);
  const tmpBeamDir = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ camera, clock }, delta) => {
    if (!beamGroupRef.current) return;
    if (!reducedMotion) {
      // One full rotation in ~17 seconds
      beamGroupRef.current.rotation.y += ((Math.PI * 2) / 17) * delta;
    }

    if (spriteRef.current) {
      tmpCamDir.copy(camera.position).sub(lanternWorld).normalize();
      const angle = beamGroupRef.current.rotation.y;
      tmpBeamDir.set(Math.cos(angle), 0, -Math.sin(angle)).normalize();
      // 2 opposite beams -> abs(dot) peaks whenever either beam points at camera
      const align = Math.abs(tmpBeamDir.dot(tmpCamDir));
      const pulse = 0.35 + Math.pow(align, 3) * 1.45;
      const s = 3.8 + Math.pow(align, 3) * 6.5;
      spriteRef.current.scale.set(s, s, 1);
      spriteRef.current.material.opacity = Math.min(1, pulse * (0.85 + 0.15 * Math.sin(clock.getElapsedTime() * 2)));
    }
  });

  const silhouetteColor = '#060b17';
  const beamLength = 62;

  const beamMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        fog: false,
        uniforms: {
          uColor: { value: new THREE.Color('#ffe3a8') },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          varying vec2 vUv;
          void main() {
            // vUv.y = 1 at apex (lantern), 0 at outer end
            float fade = pow(clamp(vUv.y, 0.0, 1.0), 1.9);
            gl_FragColor = vec4(uColor, fade * 0.14);
          }
        `,
      }),
    []
  );

  return (
    <group position={pos}>
      {/* Small rocky reef */}
      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[3.4, 5.2, 1.4, 10]} />
        <meshBasicMaterial color={silhouetteColor} />
      </mesh>

      {/* Multi-tiered tapered tower (unlit solid silhouette #060b17) */}
      <mesh position={[0, 3.6, 0]}>
        <cylinderGeometry args={[1.65, 2.25, 5.2, 14]} />
        <meshBasicMaterial color={silhouetteColor} />
      </mesh>
      <mesh position={[0, 8.6, 0]}>
        <cylinderGeometry args={[1.18, 1.65, 5.0, 14]} />
        <meshBasicMaterial color={silhouetteColor} />
      </mesh>

      {/* Gallery deck */}
      <mesh position={[0, 11.4, 0]}>
        <cylinderGeometry args={[1.7, 1.5, 0.5, 14]} />
        <meshBasicMaterial color={silhouetteColor} />
      </mesh>

      {/* Glowing warm lantern room (#ffe0a0) */}
      <mesh position={[0, 12.6, 0]}>
        <cylinderGeometry args={[0.92, 0.92, 1.7, 12]} />
        <meshBasicMaterial color="#ffe0a0" />
      </mesh>

      {/* Conical roof */}
      <mesh position={[0, 14.2, 0]}>
        <coneGeometry args={[1.45, 1.7, 14]} />
        <meshBasicMaterial color={silhouetteColor} />
      </mesh>

      {/* Rotating double additive light beams */}
      <group ref={beamGroupRef} position={[0, 12.6, 0]}>
        {[0, Math.PI].map((rotY, i) => (
          <group key={i} rotation={[0, rotY, 0]}>
            {/* Cone pointing along +X, fading softly toward outer tip */}
            <mesh position={[beamLength / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={beamMat}>
              <coneGeometry args={[5.5, beamLength, 20, 1, true]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Reactive glow sprite at lantern peak */}
      <sprite ref={spriteRef} position={[0, 12.6, 0]} scale={[5, 5, 1]}>
        <spriteMaterial
          map={glowTex}
          color="#ffe0a0"
          transparent
          opacity={0.7}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          fog={false}
        />
      </sprite>
    </group>
  );
}

/* -------------------- COMBINED OCEAN WORLD -------------------- */
export default function OceanWorld({ reducedMotion }) {
  const glowTex = useMemo(() => createGlowTexture('#ffb454'), []);

  return (
    <group>
      <SkyDome />
      <StarField reducedMotion={reducedMotion} />
      <Ocean reducedMotion={reducedMotion} />
      <Island reducedMotion={reducedMotion} />
      <FloatingSeaLanterns glowTex={glowTex} reducedMotion={reducedMotion} />
      <Lighthouse glowTex={glowTex} reducedMotion={reducedMotion} />
    </group>
  );
}
