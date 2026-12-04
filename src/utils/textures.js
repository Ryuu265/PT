import * as THREE from 'three';

/**
 * Generates an elongated wooden floorboard texture (#6e4626 with #4a2d17 plank lines).
 */
export function createWoodPlankTexture(baseColor = '#6e4626', lineColor = '#4a2d17') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 512, 512);

  const plankCount = 8;
  const plankHeight = 512 / plankCount;

  for (let i = 0; i < plankCount; i++) {
    const y = i * plankHeight;
    const shade = i % 3 === 0 ? 8 : i % 2 === 0 ? -8 : 3;
    ctx.fillStyle = `rgba(${shade > 0 ? 255 : 0}, ${shade > 0 ? 190 : 0}, ${shade > 0 ? 120 : 0}, ${Math.abs(shade) / 255})`;
    ctx.fillRect(0, y, 512, plankHeight);

    for (let g = 0; g < 16; g++) {
      const gy = y + Math.random() * plankHeight;
      ctx.strokeStyle = 'rgba(42, 22, 8, 0.1)';
      ctx.lineWidth = 1 + Math.random() * 1.4;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(170, gy + (Math.random() - 0.5) * 3, 340, gy + (Math.random() - 0.5) * 3, 512, gy);
      ctx.stroke();
    }

    ctx.fillStyle = lineColor;
    ctx.fillRect(0, y, 512, 3);

    const jointX = ((i * 173 + 90) % 440) + 36;
    ctx.fillRect(jointX, y, 2.5, plankHeight);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Generates a rich wood grain texture.
 */
export function createWoodGrainTexture(baseColor = '#3e2614') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 55; i++) {
    const x = Math.random() * 256;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(20, 8, 2, 0.14)' : 'rgba(255, 190, 120, 0.05)';
    ctx.lineWidth = 1 + Math.random() * 1.8;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + (Math.random() - 0.5) * 8, 85, x + (Math.random() - 0.5) * 8, 170, x, 256);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Generates a woven tatami mat texture.
 */
export function createTatamiTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#d4cc78';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(90, 85, 30, 0.12)' : 'rgba(255, 250, 210, 0.08)';
    ctx.fillRect(0, y, 256, 1.5);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Generates the whiteboard background with colorful horizontal marker bars.
 */
export function createWhiteboardBaseTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 512, 384);

  // Subtle colorful marker bars behind the photo cards (like reference screenshot)
  const bars = [
    { x: 48, y: 120, w: 380, h: 14, color: '#ffd966' },
    { x: 76, y: 185, w: 280, h: 14, color: '#45e0b8' },
    { x: 42, y: 245, w: 360, h: 14, color: '#9bf0fa' },
    { x: 90, y: 300, w: 240, h: 14, color: '#ffff00' },
  ];

  bars.forEach((b) => {
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 5);
    ctx.fill();
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/**
 * Generates a soft radial warm glow texture for floating plant halos.
 */
export function createGlowTexture(color = '#ff9642') {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const gradient = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  gradient.addColorStop(0, '#ffe6ba');
  gradient.addColorStop(0.35, color);
  gradient.addColorStop(1, 'rgba(255, 150, 66, 0)');

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function wrapText(ctx, text, maxWidth) {
  const paragraphs = String(text || '').split('\n');
  const lines = [];
  paragraphs.forEach((para) => {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      return;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const test = `${current} ${words[i]}`;
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  });
  return lines;
}

/**
 * Creates a crisp 512x716 book page CanvasTexture (anisotropy 8) for left or right page.
 */
export function createBookPageTexture({ side, title, text, roomTitle, pageNumber }) {
  const W = 512;
  const H = 716;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Cream paper background (#f0e4c8)
  ctx.fillStyle = '#f0e4c8';
  ctx.fillRect(0, 0, W, H);

  // Subtle inner spine shading
  const grad =
    side === 'left'
      ? ctx.createLinearGradient(W - 42, 0, W, 0)
      : ctx.createLinearGradient(0, 0, 42, 0);
  if (side === 'left') {
    grad.addColorStop(0, 'rgba(36, 16, 8, 0)');
    grad.addColorStop(1, 'rgba(36, 16, 8, 0.12)');
  } else {
    grad.addColorStop(0, 'rgba(36, 16, 8, 0.12)');
    grad.addColorStop(1, 'rgba(36, 16, 8, 0)');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle paper border
  ctx.strokeStyle = 'rgba(130, 82, 42, 0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, W - 40, H - 40);

  ctx.fillStyle = '#241008';

  if (side === 'left') {
    // Left page: big serif title (~68px), decorative line, room name
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 64px Georgia, "Times New Roman", serif';
    const titleLines = wrapText(ctx, title, W - 96);
    const lineHeight = 74;
    const totalTitleH = titleLines.length * lineHeight;
    const startY = H * 0.44 - totalTitleH / 2 + lineHeight / 2;

    titleLines.forEach((line, idx) => {
      ctx.fillText(line, W / 2, startY + idx * lineHeight);
    });

    // Decorative horizontal line
    const lineY = startY + titleLines.length * lineHeight + 10;
    ctx.strokeStyle = '#a86432';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 70, lineY);
    ctx.lineTo(W / 2 + 70, lineY);
    ctx.stroke();

    // Room name subtitle
    ctx.fillStyle = '#6b3e1e';
    ctx.font = 'italic 30px Georgia, "Times New Roman", serif';
    ctx.fillText(roomTitle || 'Ruang Tim', W / 2, lineY + 46);
  } else {
    // Right page: body text (~40px)
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = '38px Georgia, "Times New Roman", serif';
    const bodyLines = wrapText(ctx, text, W - 104);
    const lineHeight = 54;
    let y = 84;
    bodyLines.forEach((line) => {
      if (y < H - 100) {
        ctx.fillText(line, 52, y);
        y += lineHeight;
      }
    });
  }

  // Small page number at bottom
  ctx.fillStyle = '#6b4528';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.font = '24px Georgia, "Times New Roman", serif';
  ctx.fillText(String(pageNumber), W / 2, H - 36);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
