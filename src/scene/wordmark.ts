import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { FontLoader, type FontData } from 'three/addons/loaders/FontLoader.js';
import fontData from '../assets/fonts/space-grotesk-bold-subset.typeface.json';

const WORDMARK = 'aixify.de';
const CAMERA_FOV = 30;
const INTRO_DURATION = 1.7;
const PARTICLE_COUNT = 420;

export interface WordmarkSceneHandle {
  dispose: () => void;
}

export function initWordmarkScene(container: HTMLElement): WordmarkSceneHandle {
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = reducedMotionQuery.matches;

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.domElement.className = 'scene-canvas';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.1, 120);

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const roomEnvironment = new RoomEnvironment();
  const environment = pmremGenerator.fromScene(roomEnvironment, 0.04).texture;
  scene.environment = environment;
  disposeObject(roomEnvironment);
  pmremGenerator.dispose();

  const font = new FontLoader().parse(fontData as unknown as FontData);
  const geometry = new TextGeometry(WORDMARK, {
    font,
    size: 1,
    depth: 0.34,
    curveSegments: 10,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.008,
    bevelSegments: 1,
  });

  geometry.computeBoundingBox();
  const rawBounds = geometry.boundingBox;

  if (!rawBounds) {
    throw new Error('Unable to compute wordmark bounds');
  }

  const rawCenter = rawBounds.getCenter(new THREE.Vector3());
  const dotPosition = findDotPosition(font.data, WORDMARK, rawCenter);
  geometry.center();
  geometry.computeBoundingBox();

  if (!geometry.boundingBox) {
    throw new Error('Unable to compute centered wordmark bounds');
  }

  const wordSize = geometry.boundingBox.getSize(new THREE.Vector3());

  const frontMaterial = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#dfe7ff'),
    metalness: 1,
    roughness: 0.17,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.45,
    iridescence: 0.38,
    iridescenceIOR: 1.32,
    iridescenceThicknessMinimum: 140,
    iridescenceThicknessMaximum: 420,
  });

  const edgeMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#2e3a55'),
    metalness: 0.2,
    roughness: 0.82,
    envMapIntensity: 0.45,
  });

  const wordmark = new THREE.Mesh(geometry, [frontMaterial, edgeMaterial]);
  const wordGroup = new THREE.Group();
  wordGroup.add(wordmark);

  const glowTexture = createGlowTexture();
  const glowMaterial = new THREE.SpriteMaterial({
    map: glowTexture,
    color: 0xffffff,
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending,
    depthTest: false,
    depthWrite: false,
  });
  const glowSprite = new THREE.Sprite(glowMaterial);
  glowSprite.position.copy(dotPosition);
  glowSprite.scale.setScalar(0.62);
  glowSprite.renderOrder = 4;
  wordGroup.add(glowSprite);
  scene.add(wordGroup);

  const particleGeometry = new THREE.BufferGeometry();
  const particlePositions = new Float32Array(PARTICLE_COUNT * 3);
  const particleColors = new Float32Array(PARTICLE_COUNT * 3);
  const particlePalette = [
    new THREE.Color('#ffffff'),
    new THREE.Color('#68e6ff'),
    new THREE.Color('#8f7bff'),
  ];

  for (let index = 0; index < PARTICLE_COUNT; index += 1) {
    const offset = index * 3;
    particlePositions[offset] = (Math.random() - 0.5) * 15;
    particlePositions[offset + 1] = (Math.random() - 0.5) * 7;
    particlePositions[offset + 2] = -4 + Math.random() * 6.4;

    const paletteEntry =
      particlePalette[Math.floor(Math.random() * particlePalette.length)] ??
      particlePalette[0];

    paletteEntry.toArray(particleColors, offset);
  }

  particleGeometry.setAttribute(
    'position',
    new THREE.BufferAttribute(particlePositions, 3),
  );
  particleGeometry.setAttribute(
    'color',
    new THREE.BufferAttribute(particleColors, 3),
  );

  const particleMaterial = new THREE.PointsMaterial({
    size: 0.036,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.62,
    vertexColors: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const particles = new THREE.Points(particleGeometry, particleMaterial);
  scene.add(particles);

  const keyLight = new THREE.DirectionalLight(0xdbe7ff, 2.2);
  keyLight.position.set(-4, 5, 7);
  scene.add(keyLight);

  const cyanLight = new THREE.PointLight(0x40e0ff, 26, 20, 2);
  cyanLight.position.set(-3.6, 1.45, 2.5);
  scene.add(cyanLight);

  const violetLight = new THREE.PointLight(0x8a6cff, 30, 20, 2);
  violetLight.position.set(3.5, -1.25, 2.35);
  scene.add(violetLight);

  const sweepLight = new THREE.PointLight(0xffffff, 9, 14, 2);
  sweepLight.position.set(0, 0.95, 2.9);
  scene.add(sweepLight);

  const pointer = new THREE.Vector2();
  const pointerTarget = new THREE.Vector2();

  const onPointerMove = (event: PointerEvent): void => {
    const width = window.innerWidth || 1;
    const height = window.innerHeight || 1;
    pointerTarget.set(
      (event.clientX / width) * 2 - 1,
      (event.clientY / height) * 2 - 1,
    );
  };

  const onPointerLeave = (): void => {
    pointerTarget.set(0, 0);
  };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  document.documentElement.addEventListener('pointerleave', onPointerLeave, {
    passive: true,
  });

  let elapsed = 0;
  let lastTimestamp = 0;
  let animationFrameId = 0;

  function renderFrame(time: number): void {
    const introProgress = reducedMotion
      ? 1
      : easeOutCubic(Math.min(time / INTRO_DURATION, 1));

    if (reducedMotion) {
      pointer.set(0, 0);
    } else {
      pointer.lerp(pointerTarget, 0.06);
    }

    const introOffset = 1 - introProgress;

    wordGroup.position.y =
      introOffset * -0.32 + Math.sin(time * 0.33) * 0.025;
    wordGroup.rotation.x =
      introOffset * 0.32 +
      pointer.y * 0.075 +
      Math.sin(time * 0.24) * 0.012;
    wordGroup.rotation.y =
      introOffset * -0.42 +
      pointer.x * 0.16 +
      Math.sin(time * 0.19) * 0.018;
    wordGroup.scale.setScalar(0.93 + introProgress * 0.07);

    frontMaterial.envMapIntensity = 1.2 + introProgress * 0.4;

    keyLight.position.set(-4 + pointer.x * 0.8, 5 - pointer.y * 0.5, 7);
    cyanLight.position.set(
      -3.6 + Math.sin(time * 0.36) * 2.8,
      1.45 + Math.cos(time * 0.27) * 0.7,
      2.5,
    );
    violetLight.position.set(
      3.5 + Math.sin(time * 0.29 + 2.1) * 2.5,
      -1.25 + Math.cos(time * 0.23 + 1.2) * 0.75,
      2.35,
    );
    sweepLight.position.set(
      Math.sin(time * 0.45) * 3.6,
      0.95 + Math.sin(time * 0.31) * 0.55,
      2.9,
    );

    const pulse = 1 + Math.sin(time * 1.25) * 0.08;
    glowSprite.scale.setScalar(0.66 * pulse * (0.75 + introProgress * 0.25));
    glowMaterial.opacity = 0.74 + Math.sin(time * 1.25) * 0.1;

    particles.rotation.y = time * 0.012 + pointer.x * 0.05;
    particles.rotation.x = pointer.y * 0.03;
    particles.position.y = Math.sin(time * 0.13) * 0.12;

    renderer.render(scene, camera);
  }

  function tick(now: number): void {
    if (lastTimestamp === 0) {
      lastTimestamp = now;
    }

    const delta = Math.min((now - lastTimestamp) / 1000, 0.05);
    lastTimestamp = now;
    elapsed += delta;
    renderFrame(elapsed);
    animationFrameId = requestAnimationFrame(tick);
  }

  function start(): void {
    if (reducedMotion || animationFrameId !== 0) {
      return;
    }

    lastTimestamp = 0;
    animationFrameId = requestAnimationFrame(tick);
  }

  function stop(): void {
    if (animationFrameId !== 0) {
      cancelAnimationFrame(animationFrameId);
    }

    animationFrameId = 0;
    lastTimestamp = 0;
  }

  function resize(): void {
    const width = container.clientWidth;
    const height = container.clientHeight;

    if (width === 0 || height === 0) {
      return;
    }

    const aspect = width / height;
    const wordmarkWidthRatio = 0.6;
    const visibleHeight = Math.max(
      wordSize.x / wordmarkWidthRatio / aspect,
      wordSize.y * 2.1,
    );
    const cameraDistance =
      visibleHeight / 2 / Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV / 2));

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    camera.aspect = aspect;
    camera.position.set(0, 0, cameraDistance);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();

    if (reducedMotion) {
      renderFrame(0);
    }
  }

  const onVisibilityChange = (): void => {
    if (document.hidden) {
      stop();
    } else {
      start();
    }
  };

  const onReducedMotionChange = (event: MediaQueryListEvent): void => {
    reducedMotion = event.matches;

    if (reducedMotion) {
      stop();
      elapsed = 0;
      pointerTarget.set(0, 0);
      renderFrame(0);
    } else {
      start();
    }
  };

  document.addEventListener('visibilitychange', onVisibilityChange);
  reducedMotionQuery.addEventListener('change', onReducedMotionChange);

  const resizeObserver = new ResizeObserver(() => {
    resize();
  });
  resizeObserver.observe(container);

  resize();
  renderFrame(0);
  start();

  return {
    dispose: (): void => {
      stop();
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      reducedMotionQuery.removeEventListener('change', onReducedMotionChange);

      geometry.dispose();
      frontMaterial.dispose();
      edgeMaterial.dispose();
      glowTexture.dispose();
      glowMaterial.dispose();
      particleGeometry.dispose();
      particleMaterial.dispose();
      environment.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

function easeOutCubic(value: number): number {
  return 1 - Math.pow(1 - value, 3);
}

function findDotPosition(
  data: FontData,
  text: string,
  center: THREE.Vector3,
): THREE.Vector3 {
  const dotIndex = text.indexOf('.');
  const dotGlyph = data.glyphs['.'];

  if (dotIndex === -1 || !dotGlyph) {
    return new THREE.Vector3(0, 0, 0.26);
  }

  const scale = 1 / data.resolution;
  let offsetX = 0;

  for (let index = 0; index < dotIndex; index += 1) {
    const glyph = data.glyphs[text[index] ?? ''];
    if (glyph) {
      offsetX += glyph.ha * scale;
    }
  }

  const bounds = readGlyphBounds(dotGlyph.o ?? '');
  const rawX = offsetX + ((bounds.minX + bounds.maxX) / 2) * scale;
  const rawY = ((bounds.minY + bounds.maxY) / 2) * scale;

  return new THREE.Vector3(rawX - center.x, rawY - center.y, 0.26);
}

function readGlyphBounds(outline: string): {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
} {
  const tokens = outline.trim().split(/\s+/);
  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  let cursor = 0;

  const includePoint = (x: number, y: number): void => {
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  };

  while (cursor < tokens.length) {
    const command = tokens[cursor];
    cursor += 1;

    if (command === 'm' || command === 'l') {
      includePoint(Number(tokens[cursor]), Number(tokens[cursor + 1]));
      cursor += 2;
    } else if (command === 'q') {
      includePoint(Number(tokens[cursor]), Number(tokens[cursor + 1]));
      includePoint(Number(tokens[cursor + 2]), Number(tokens[cursor + 3]));
      cursor += 4;
    } else if (command === 'b') {
      includePoint(Number(tokens[cursor]), Number(tokens[cursor + 1]));
      includePoint(Number(tokens[cursor + 2]), Number(tokens[cursor + 3]));
      includePoint(Number(tokens[cursor + 4]), Number(tokens[cursor + 5]));
      cursor += 6;
    }
  }

  return { minX, maxX, minY, maxY };
}

function createGlowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;

  const context = canvas.getContext('2d');

  if (!context) {
    throw new Error('Unable to create glow texture context');
  }

  const gradient = context.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2,
  );
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gradient.addColorStop(0.16, 'rgba(150, 244, 255, 0.95)');
  gradient.addColorStop(0.46, 'rgba(49, 169, 255, 0.32)');
  gradient.addColorStop(1, 'rgba(49, 169, 255, 0)');

  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function disposeObject(object: THREE.Object3D): void {
  object.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.geometry.dispose();
      const materials = Array.isArray(child.material)
        ? child.material
        : [child.material];

      for (const material of materials) {
        material.dispose();
      }
    }
  });
}
