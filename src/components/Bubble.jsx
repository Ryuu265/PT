import { useMemo, useRef, useState } from 'react';
import { Html, Line } from '@react-three/drei';
import * as THREE from 'three';
import { ROOM_DEPTH, ROOM_HEIGHT, ROOM_WIDTH } from './Room';

function seededRandom(seed) {
  const x = Math.sin(seed * 91.345 + 17.13) * 43758.5453;
  return x - Math.floor(x);
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function getNearestWallPoint(bx, by, bz) {
  const halfW = ROOM_WIDTH / 2;
  const halfD = ROOM_DEPTH / 2;
  const wy = clamp(by, 1.2, ROOM_HEIGHT - 1.2);

  if (Math.abs(bx) > Math.abs(bz)) {
    return new THREE.Vector3(Math.sign(bx) * halfW, wy, clamp(bz, -halfD + 0.4, halfD - 0.4));
  }
  return new THREE.Vector3(clamp(bx, -halfW + 0.4, halfW - 0.4), wy, Math.sign(bz) * halfD);
}

function BookIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 6.25C10.5 5.3 8.2 4.8 5 5c-1.1.07-2 .96-2 2.06v9.88c0 1.07.9 1.94 1.97 1.9 2.9-.12 5.05.33 6.53 1.25.31.19.69.19 1 0 1.48-.92 3.63-1.37 6.53-1.25 1.07.04 1.97-.83 1.97-1.9V7.06c0-1.1-.9-1.99-2-2.06-3.2-.2-5.5.3-7 1.25Zm-1 11.4c-1.5-.68-3.45-.97-6-.88V7.06c2.4-.14 4.35.22 6 1.15v9.44Zm2 0V8.21c1.65-.93 3.6-1.29 6-1.15v9.71c-2.55-.09-4.5.2-6 .88Z" />
    </svg>
  );
}

function PeopleIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm7-1a2.75 2.75 0 1 0 0-5.5 2.75 2.75 0 0 0 0 5.5Zm-7 2.5c-3.3 0-6 1.7-6 3.8V18h12v-1.7c0-2.1-2.7-3.8-6-3.8Zm7 .5c-.62 0-1.22.07-1.78.2 1.1.85 1.78 1.97 1.78 3.2V18h5v-1.4c0-1.9-2.2-3.6-5-3.6Z" />
    </svg>
  );
}

function SingleBubble({ item, index, total, theme, visible, onSelect }) {
  const [hovered, setHovered] = useState(false);
  const pointerStartRef = useRef({ x: 0, y: 0 });

  const isTeam = item.type === 'team';

  const { bubblePos, curvePoints, scaleFactor, twinkleDelay } = useMemo(() => {
    const r1 = seededRandom(index * 13 + 7);
    const r2 = seededRandom(index * 29 + 19);
    const r3 = seededRandom(index * 47 + 31);
    const r4 = seededRandom(index * 61 + 43);

    // Non-symmetric angular distribution, avoiding overlap
    const baseAngle = (index / total) * Math.PI * 2 + 0.35;
    const angle = baseAngle + (r1 - 0.5) * 0.42;
    const radius = isTeam ? 8.3 : 7.8 + r2 * 2.6;
    const height = isTeam ? 3.0 : 2.3 + r3 * 6.8;

    const bx = Math.cos(angle) * radius;
    const bz = Math.sin(angle) * radius;
    const start = new THREE.Vector3(bx, height, bz);
    const end = getNearestWallPoint(bx, height, bz);

    // Midpoint with downward sag + unique lateral curve per bubble
    const mid = start.clone().lerp(end, 0.5);
    mid.y -= 0.75 + r4 * 0.9;
    const perpX = -(end.z - start.z);
    const perpZ = end.x - start.x;
    const perpLen = Math.hypot(perpX, perpZ) || 1;
    const lateral = (r1 - 0.5) * 1.8;
    mid.x += (perpX / perpLen) * lateral;
    mid.z += (perpZ / perpLen) * lateral;

    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    return {
      bubblePos: [bx, height, bz],
      curvePoints: curve.getPoints(24),
      scaleFactor: isTeam ? 1.18 : 0.88 + r2 * 0.24,
      twinkleDelay: `${(r3 * 3.5).toFixed(2)}s`,
    };
  }, [index, total, isTeam]);

  if (!visible) return null;

  return (
    <group>
      {/* Curved Dashed Connector Line */}
      <Line
        points={curvePoints}
        color={hovered ? theme.bubbleLineHover : theme.bubbleLine}
        lineWidth={hovered ? 2.5 : 1.5}
        dashed
        dashSize={0.28}
        gapSize={0.18}
        transparent
        opacity={hovered ? 1 : 0.78}
      />

      {/* Wall Anchor Dot */}
      <mesh position={curvePoints[curvePoints.length - 1]}>
        <sphereGeometry args={[hovered ? 0.08 : 0.055, 8, 8]} />
        <meshBasicMaterial color={hovered ? theme.bubbleLineHover : theme.bubbleLine} />
      </mesh>

      <Html position={bubblePos} center distanceFactor={18} zIndexRange={[20, 0]}>
        <button
          type="button"
          className={`scene-bubble ${isTeam ? 'is-team' : ''} ${hovered ? 'is-hovered' : ''}`}
          style={{ '--bubble-scale': scaleFactor, '--twinkle-delay': twinkleDelay }}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onPointerDown={(e) => {
            pointerStartRef.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerUp={(e) => {
            const dist = Math.hypot(
              e.clientX - pointerStartRef.current.x,
              e.clientY - pointerStartRef.current.y
            );
            if (dist < 6) {
              onSelect(item);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelect(item);
            }
          }}
        >
          <span
            className="scene-bubble-circle"
            style={{
              backgroundColor: item.color,
              boxShadow: `0 0 18px 3px ${item.color}, 0 6px 18px rgba(0, 0, 0, 0.55)`,
            }}
          >
            {isTeam ? <PeopleIcon /> : <BookIcon />}
          </span>
          <span className="scene-bubble-title">{item.title}</span>
          <span className="scene-bubble-sub">{item.subtitle}</span>
        </button>
      </Html>
    </group>
  );
}

export default function Bubbles({ companyEntries, roomTitle, theme, visible, onSelectBubble }) {
  const items = useMemo(() => {
    const palette = theme.companyBubblePalette || ['#2a8f8c', '#d49b27', '#6f5cc4', '#2f8c58'];
    const companyItems = companyEntries.map((entry, idx) => ({
      type: 'book',
      spreadIndex: idx,
      title: entry.title,
      subtitle: 'Buka buku',
      color: palette[idx % palette.length],
    }));

    const teamItem = {
      type: 'team',
      title: roomTitle,
      subtitle: 'Ketemu tim',
      color: theme.teamBubbleColor || '#d9534f',
    };

    return [...companyItems, teamItem];
  }, [companyEntries, roomTitle, theme]);

  return (
    <group>
      {items.map((item, idx) => (
        <SingleBubble
          key={`${item.type}-${item.title}-${idx}`}
          item={item}
          index={idx}
          total={items.length}
          theme={theme}
          visible={visible}
          onSelect={onSelectBubble}
        />
      ))}
    </group>
  );
}
