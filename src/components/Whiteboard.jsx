import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createWhiteboardBaseTexture } from '../utils/textures';
import { ROOM_WIDTH } from './Room';

export const WHITEBOARD_POS = [-ROOM_WIDTH / 2 + 0.06, 2.7, 1.95];

const CARD_PALETTE = ['#6f5cc4', '#d49b27', '#2a8f8c', '#d9534f', '#b54273', '#2f8c58'];

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/);
  if (!parts[0]) return '?';
  return parts[0][0].toUpperCase();
}

function createPhotoCardTexture(member, bgColor, loadedImg = null) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 300;
  const ctx = canvas.getContext('2d');

  // Polaroid cream/white card
  ctx.fillStyle = '#fcfaf4';
  ctx.fillRect(0, 0, 256, 300);

  // Subtle card border
  ctx.strokeStyle = 'rgba(80, 60, 40, 0.18)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 296);

  const pad = 18;
  const boxSize = 256 - pad * 2;

  if (loadedImg) {
    // Draw cropped square photo
    const minSide = Math.min(loadedImg.width, loadedImg.height);
    const sx = (loadedImg.width - minSide) / 2;
    const sy = (loadedImg.height - minSide) / 2;
    ctx.drawImage(loadedImg, sx, sy, minSide, minSide, pad, pad, boxSize, boxSize);
  } else {
    // Colored initial square
    ctx.fillStyle = bgColor;
    ctx.fillRect(pad, pad, boxSize, boxSize);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 116px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(getInitials(member.name), 128, pad + boxSize / 2 + 4);
  }

  // Name below photo
  ctx.fillStyle = '#2c1c12';
  ctx.font = 'bold 26px Inter, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(member.name, 128, 268);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function PhotoCard({ member, index, total, onSelectMember }) {
  const bgColor = member.color || CARD_PALETTE[index % CARD_PALETTE.length];
  const [texture, setTexture] = useState(() => createPhotoCardTexture(member, bgColor));
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const baseTex = createPhotoCardTexture(member, bgColor);
    setTexture(baseTex);

    if (member.photo && member.photo.trim()) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (!cancelled) {
          setTexture(createPhotoCardTexture(member, bgColor, img));
        }
      };
      img.src = member.photo;
    }

    return () => {
      cancelled = true;
    };
  }, [member, bgColor]);

  // Arrange up to 4 cards per row nicely inside the 3.1 x 2.25 board
  const cols = total <= 3 ? total : Math.min(4, Math.ceil(total / 2));
  const row = Math.floor(index / cols);
  const col = index % cols;
  const rows = Math.ceil(total / cols);

  const spacingX = total <= 3 ? 0.85 : 0.72;
  const spacingY = 0.86;
  const x = (col - (cols - 1) / 2) * spacingX;
  const y = ((rows - 1) / 2 - row) * spacingY + 0.05;
  const tilt = ((index % 3) - 1) * 0.045;
  const hasUrl = Boolean(member.url && member.url.trim());

  return (
    <mesh
      position={[x, y, 0.055]}
      rotation={[0, 0, tilt]}
      scale={hovered ? 1.07 : 1}
      onClick={(e) => {
        if (!hasUrl) return;
        e.stopPropagation();
        onSelectMember(member);
      }}
      onPointerOver={(e) => {
        if (hasUrl) {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      <planeGeometry args={[0.62, 0.72]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}

function TeamPhotos({ team, onSelectMember }) {
  return (
    <group>
      {team.map((member, idx) => (
        <PhotoCard
          key={`${member.name}-${idx}`}
          member={member}
          index={idx}
          total={team.length}
          onSelectMember={onSelectMember}
        />
      ))}
    </group>
  );
}

export default function Whiteboard({ team, onSelectMember }) {
  const groupRef = useRef();
  const baseTex = useMemo(() => createWhiteboardBaseTexture(), []);

  // Hide whiteboard when camera is behind the left wall
  useFrame(({ camera }) => {
    if (groupRef.current) {
      groupRef.current.visible = camera.position.x > -ROOM_WIDTH / 2 + 0.15;
    }
  });

  return (
    <group ref={groupRef} position={WHITEBOARD_POS} rotation={[0, Math.PI / 2, 0]}>
      {/* Warm Yellow-Gold Frame */}
      <mesh castShadow>
        <boxGeometry args={[3.3, 2.4, 0.07]} />
        <meshStandardMaterial color="#f5e68c" roughness={0.6} />
      </mesh>
      {/* White Board Surface */}
      <mesh position={[0, 0, 0.04]}>
        <planeGeometry args={[3.08, 2.18]} />
        <meshBasicMaterial map={baseTex} toneMapped={false} />
      </mesh>
      {/* Team Photo Cards */}
      <TeamPhotos team={team} onSelectMember={onSelectMember} />
    </group>
  );
}
