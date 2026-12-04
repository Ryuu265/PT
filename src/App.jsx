import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useProgress } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';

import Room from './components/Room';
import Bookshelf from './components/Bookshelf';
import LibraryLadder from './components/LibraryLadder';
import Door from './components/Door';
import ReadingDesk from './components/ReadingDesk';
import Chair from './components/Chair';
import Book from './components/Book';
import Whiteboard from './components/Whiteboard';
import Lanterns from './components/Lantern';
import FloatingPlants from './components/FloatingPlant';
import Bubbles from './components/Bubble';
import CameraRig from './components/CameraRig';

import companyData from './company.json';
import teamData from './team.json';
import config from './config.json';
import './App.css';

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

function LoadingOverlay({ sceneReady }) {
  const { active, progress } = useProgress();
  if (sceneReady && !active) return null;

  return (
    <div className="loading-overlay" aria-live="polite">
      <div className="loading-spinner" />
      <p className="loading-text">
        Memuat {config.roomTitle}... {Math.round(progress)}%
      </p>
    </div>
  );
}

function BackgroundStars({ reducedMotion }) {
  const pointsRef = useRef();
  const count = 140;

  const { positions, colors } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const palette = [
      new THREE.Color('#fff4e0'),
      new THREE.Color('#ffdca8'),
      new THREE.Color('#ffbe78'),
    ];

    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 28 + Math.random() * 22;

      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = 2 + Math.abs(r * Math.cos(phi)) * 0.85;
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const c = palette[i % palette.length];
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    return { positions: pos, colors: col };
  }, []);

  useFrame(({ clock }) => {
    if (reducedMotion || !pointsRef.current) return;
    pointsRef.current.rotation.y = clock.getElapsedTime() * 0.01;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
        <bufferAttribute attach="attributes-color" count={count} array={colors} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        size={0.16}
        vertexColors
        transparent
        opacity={0.68}
        sizeAttenuation
        depthWrite={false}
        fog={false}
      />
    </points>
  );
}

export default function App() {
  const reducedMotion = usePrefersReducedMotion();
  const [sceneReady, setSceneReady] = useState(false);
  const [userInteracted, setUserInteracted] = useState(false);

  // 'orbit' | 'entering' | 'book' | 'team' | 'exiting'
  const [mode, setMode] = useState('orbit');
  const [transitionTarget, setTransitionTarget] = useState(null);
  const [spreadIndex, setSpreadIndex] = useState(0);

  const doorOpenRef = useRef(0);
  const bookOpenRef = useRef(0);

  const handleSelectBubble = useCallback(
    (item) => {
      if (mode !== 'orbit' || transitionTarget) return;
      setUserInteracted(true);
      if (item.type === 'book') {
        setSpreadIndex(item.spreadIndex ?? 0);
        setMode('entering');
        setTransitionTarget({ kind: 'enter', destination: 'book', ts: Date.now() });
      } else {
        setMode('entering');
        setTransitionTarget({ kind: 'enter', destination: 'team', ts: Date.now() });
      }
    },
    [mode, transitionTarget]
  );

  const handleExit = useCallback(() => {
    if ((mode !== 'book' && mode !== 'team') || transitionTarget) return;
    setMode('exiting');
    setTransitionTarget({ kind: 'exit', ts: Date.now() });
  }, [mode, transitionTarget]);

  const handleTransitionComplete = useCallback((kind) => {
    setTransitionTarget(null);
    if (kind === 'enter-book') setMode('book');
    else if (kind === 'enter-team') setMode('team');
    else setMode('orbit');
  }, []);

  const handlePrevPage = useCallback(() => {
    setSpreadIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const handleNextPage = useCallback(() => {
    setSpreadIndex((prev) => Math.min(companyData.length - 1, prev + 1));
  }, []);

  const handleOpenPortfolio = useCallback((member) => {
    if (member?.url && member.url.trim()) {
      window.open(member.url, '_blank', 'noopener,noreferrer');
    }
  }, []);

  // Keyboard shortcuts: Esc to exit, Left/Right arrows to flip book pages
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleExit();
      } else if (mode === 'book') {
        if (e.key === 'ArrowLeft') handlePrevPage();
        if (e.key === 'ArrowRight') handleNextPage();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, handleExit, handlePrevPage, handleNextPage]);

  const hintText = useMemo(() => {
    if (mode === 'book') {
      return 'Klik halaman atau tombol panah untuk membalik buku. Tombol "Keluar" atau Esc untuk kembali.';
    }
    if (mode === 'team') {
      return 'Klik foto di papan tulis atau nama di bawah untuk membuka portofolio. Tombol "Keluar" atau Esc untuk kembali.';
    }
    return 'Geser untuk memutar. Klik bubble untuk masuk lewat pintu.';
  }, [mode]);

  const { theme } = config;
  const isInside = mode === 'book' || mode === 'team';

  return (
    <div
      className="app-container"
      style={{
        background: `radial-gradient(circle at center, ${theme.bgCenter} 0%, ${theme.bgEdge} 82%)`,
      }}
    >
      {/* Top Header & Hint */}
      <header className="room-header">
        <h1>{config.roomTitle}</h1>
        <p>{hintText}</p>
      </header>

      {/* Top-Left Exit Button when inside */}
      {isInside && (
        <button type="button" className="exit-button" onClick={handleExit}>
          ← Keluar
        </button>
      )}

      {/* Book Mode Bottom Page Controls */}
      {mode === 'book' && (
        <div className="book-bar" role="navigation" aria-label="Navigasi halaman buku">
          <button
            type="button"
            onClick={handlePrevPage}
            disabled={spreadIndex === 0}
            aria-label="Halaman sebelumnya"
          >
            ◀
          </button>
          <span className="book-page-indicator">
            {spreadIndex + 1} / {companyData.length}
          </span>
          <button
            type="button"
            onClick={handleNextPage}
            disabled={spreadIndex >= companyData.length - 1}
            aria-label="Halaman berikutnya"
          >
            ▶
          </button>
        </div>
      )}

      {/* Team Whiteboard Mode Bottom Member Chips */}
      {mode === 'team' && (
        <div className="team-chips-bar">
          <div className="team-chips-title">{config.roomTitle}</div>
          <div className="team-chips-list">
            {teamData.map((member, idx) => {
              const hasUrl = Boolean(member.url && member.url.trim());
              return (
                <button
                  key={`${member.name}-${idx}`}
                  type="button"
                  className={`team-chip ${hasUrl ? 'is-clickable' : ''}`}
                  onClick={() => handleOpenPortfolio(member)}
                  disabled={!hasUrl}
                  title={hasUrl ? `Buka portofolio ${member.name}` : member.name}
                >
                  {member.name} · {member.role}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <LoadingOverlay sceneReady={sceneReady} />

      <Canvas
        shadows="soft"
        dpr={[1, 2]}
        camera={{ position: [12.5, 11.5, -13.5], fov: 42, near: 0.2, far: 110 }}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.NoToneMapping,
        }}
        onCreated={() => setSceneReady(true)}
      >
        <Suspense fallback={null}>
          <fog attach="fog" args={[theme.bgEdge, 24, 52]} />
          <BackgroundStars reducedMotion={reducedMotion} />

          {/* Exact Warm Night Lighting */}
          <ambientLight color="#ffd9a8" intensity={0.55} />
          <directionalLight
            position={[9, 16, 10]}
            color="#ffe0b8"
            intensity={0.35}
            castShadow
            shadow-mapSize={[1024, 1024]}
            shadow-camera-near={2}
            shadow-camera-far={38}
            shadow-camera-left={-9}
            shadow-camera-right={9}
            shadow-camera-top={13}
            shadow-camera-bottom={-5}
            shadow-bias={-0.0005}
          />

          <Room theme={theme} />
          <Door openProgressRef={doorOpenRef} theme={theme} />
          <Bookshelf woodColor={theme.woodFrame} />
          <LibraryLadder />
          <ReadingDesk theme={theme} />
          <Chair theme={theme} />
          <Book
            entries={companyData}
            roomTitle={config.roomTitle}
            spreadIndex={spreadIndex}
            bookOpenRef={bookOpenRef}
            isBookMode={mode === 'book'}
            onPrevPage={handlePrevPage}
            onNextPage={handleNextPage}
            reducedMotion={reducedMotion}
          />
          <Whiteboard team={teamData} onSelectMember={handleOpenPortfolio} />
          <Lanterns glowColor={theme.lanternGlow} reducedMotion={reducedMotion} />
          <FloatingPlants theme={theme} reducedMotion={reducedMotion} />

          <Bubbles
            companyEntries={companyData}
            roomTitle={config.roomTitle}
            theme={theme}
            visible={mode === 'orbit'}
            onSelectBubble={handleSelectBubble}
          />

          <CameraRig
            mode={mode}
            transitionTarget={transitionTarget}
            doorOpenRef={doorOpenRef}
            bookOpenRef={bookOpenRef}
            reducedMotion={reducedMotion}
            userInteracted={userInteracted}
            onUserInteract={() => setUserInteracted(true)}
            onTransitionComplete={handleTransitionComplete}
          />

          <EffectComposer multisampling={0}>
            <Bloom
              intensity={0.28}
              luminanceThreshold={0.86}
              luminanceSmoothing={0.35}
              mipmapBlur
            />
            <Vignette eskil={false} offset={0.22} darkness={0.48} />
          </EffectComposer>
        </Suspense>
      </Canvas>
    </div>
  );
}
