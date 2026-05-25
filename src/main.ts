import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import './style.css';

const scene = new THREE.Scene();

new RGBELoader().load(`${import.meta.env.BASE_URL}sky.hdr`, (texture) => {
  texture.mapping = THREE.EquirectangularReflectionMapping;
  scene.background = texture;
  scene.environment = texture;
});

const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  1000,
);
camera.position.set(0, 0, 4);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0x0a0a12);
document.body.appendChild(renderer.domElement);

const bubbleMaterial = new THREE.MeshPhysicalMaterial({
  color: 0xffffff,
  roughness: 0,
  metalness: 0,
  transmission: 1.0,
  thickness: 0.05,
  ior: 1.33,
  iridescence: 1.0,
  iridescenceIOR: 1.3,
  iridescenceThicknessRange: [200, 800],
  transparent: true,
  side: THREE.DoubleSide,
  depthWrite: false,
});

scene.add(new THREE.AmbientLight(0xffffff, 0.35));
const keyLight = new THREE.DirectionalLight(0xffffff, 1.0);
keyLight.position.set(3, 4, 5);
scene.add(keyLight);
const rimLight = new THREE.DirectionalLight(0x88aaff, 0.6);
rimLight.position.set(-4, -2, -3);
scene.add(rimLight);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enablePan = false;
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.enableZoom = false;
controls.autoRotate = false;
controls.minDistance = 1.5;
controls.maxDistance = 15;
controls.mouseButtons = { LEFT: -1, MIDDLE: -1, RIGHT: -1 } as never;
controls.touches = { ONE: -1, TWO: THREE.TOUCH.DOLLY_ROTATE } as never;

const wheelSpherical = new THREE.Spherical();
const wheelOffset = new THREE.Vector3();

renderer.domElement.addEventListener('wheel', (e) => {
  e.preventDefault();
  wheelOffset.copy(camera.position).sub(controls.target);
  wheelSpherical.setFromVector3(wheelOffset);

  if (e.ctrlKey) {
    wheelSpherical.radius *= Math.exp(e.deltaY * 0.01);
    wheelSpherical.radius = Math.max(
      controls.minDistance,
      Math.min(controls.maxDistance, wheelSpherical.radius),
    );
  } else {
    wheelSpherical.theta += e.deltaX * 0.005;
    wheelSpherical.phi -= e.deltaY * 0.005;
    wheelSpherical.phi = Math.max(0.01, Math.min(Math.PI - 0.01, wheelSpherical.phi));
  }

  wheelOffset.setFromSpherical(wheelSpherical);
  camera.position.copy(controls.target).add(wheelOffset);
  camera.lookAt(controls.target);
}, { passive: false });

const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const MIN_RADIUS = 0.02;
const MAX_RADIUS = 2.5;
const GROWTH_RATE = 0.6;
const MIN_DRIFT = 0.05;
const MAX_DRIFT = 0.25;
const MIN_LIFESPAN = 4;
const MAX_LIFESPAN = 10;
const SPAWN_DISTANCE = 25;

const audioCtx = new AudioContext();

const BASE = import.meta.env.BASE_URL;
const INFLATE_SAMPLES = [
  { src: `${BASE}alex_jauk-balloon-inflates-276325.mp3`,       loopStart: 0.968, loopEnd: 1.276 },
  { src: `${BASE}floraphonic-balloon-inflate-1-184052.mp3`,    loopStart: 0.529, loopEnd: 0.802 },
  { src: `${BASE}floraphonic-balloon-inflate-2-184053.mp3`,    loopStart: 1.109, loopEnd: 1.509 },
  { src: `${BASE}floraphonic-balloon-inflate-3-184054.mp3`,    loopStart: 0.817, loopEnd: 1.556 },
  { src: `${BASE}floraphonic-balloon-inflate-4-184055.mp3`,    loopStart: 2.706, loopEnd: 3.106 },
  { src: `${BASE}freesound_community-balloon-inflation-85039.mp3`, loopStart: 2.090, loopEnd: 2.559 },
];

type InflateSample = {
  loopBuffer: AudioBuffer;
  originalBuffer: AudioBuffer;
  loopEnd: number;
};
const inflateSamples: InflateSample[] = [];

function makeSeamlessLoopBuffer(
  original: AudioBuffer,
  loopStartSec: number,
  loopEndSec: number,
  crossfadeMs = 50,
): AudioBuffer {
  const sr = original.sampleRate;
  const startIdx = Math.floor(loopStartSec * sr);
  const endIdx = Math.floor(loopEndSec * sr);
  const length = endIdx - startIdx;
  const xfade = Math.min(Math.floor((crossfadeMs / 1000) * sr), Math.floor(length / 4));

  const loop = audioCtx.createBuffer(original.numberOfChannels, length, sr);

  for (let ch = 0; ch < original.numberOfChannels; ch++) {
    const src = original.getChannelData(ch);
    const dst = loop.getChannelData(ch);

    for (let i = 0; i < length; i++) dst[i] = src[startIdx + i];

    for (let i = 0; i < xfade; i++) {
      const t = i / (xfade - 1);
      const gEnd = Math.cos((t * Math.PI) / 2);
      const gStart = Math.sin((t * Math.PI) / 2);
      const endIdxInDst = length - xfade + i;
      dst[endIdxInDst] = gEnd * src[startIdx + endIdxInDst] + gStart * src[startIdx + i];
    }
  }
  return loop;
}

INFLATE_SAMPLES.forEach(({ src, loopStart, loopEnd }) => {
  fetch(src)
    .then((r) => r.arrayBuffer())
    .then((ab) => audioCtx.decodeAudioData(ab))
    .then((originalBuffer) => {
      const loopBuffer = makeSeamlessLoopBuffer(originalBuffer, loopStart, loopEnd);
      inflateSamples.push({ loopBuffer, originalBuffer, loopEnd });
    });
});

const popAudio = new Audio(`${BASE}creatorshome-sharp-pop-328170.mp3`);
popAudio.preload = 'auto';

function playRandomInflate() {
  if (inflateSamples.length === 0) return;
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const sample = inflateSamples[Math.floor(Math.random() * inflateSamples.length)];
  const source = audioCtx.createBufferSource();
  source.buffer = sample.originalBuffer;
  const gain = audioCtx.createGain();
  gain.gain.value = 0.4;
  source.connect(gain).connect(audioCtx.destination);
  source.start();
}

const music = new Audio(`${BASE}music.mp3`);
music.loop = true;
music.volume = 0.18;
music.preload = 'auto';

function startMusic() {
  music.play().then(() => {
    window.removeEventListener('pointerdown', startMusic);
    window.removeEventListener('keydown', startMusic);
  }).catch((err) => {
    console.warn('[music] play() failed:', err);
  });
}
startMusic();
window.addEventListener('pointerdown', startMusic);
window.addEventListener('keydown', startMusic);

function playPop(size: number) {
  const t = THREE.MathUtils.clamp(
    (size - MIN_RADIUS) / (MAX_RADIUS - MIN_RADIUS),
    0,
    1,
  );
  const clone = popAudio.cloneNode(true) as HTMLAudioElement;
  clone.playbackRate = THREE.MathUtils.lerp(1.8, 0.35, t);
  clone.volume = THREE.MathUtils.lerp(0.25, 1.0, t);
  clone.play().catch(() => {});
}

let growing: { mesh: THREE.Mesh; startTime: number } | null = null;
let lastSpawnPos: { x: number; y: number } | null = null;
const drifters = new Set<THREE.Mesh>();

function abortGrowing() {
  if (!growing) return;
  drifters.delete(growing.mesh);
  scene.remove(growing.mesh);
  growing.mesh.geometry.dispose();
  growing = null;
}

function spawnBubbleAt(clientX: number, clientY: number) {
  const rect = renderer.domElement.getBoundingClientRect();
  ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(ndc, camera);
  const distance = camera.position.distanceTo(controls.target);
  const position = raycaster.ray.at(distance, new THREE.Vector3());

  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(1, 32, 32),
    bubbleMaterial,
  );
  mesh.position.copy(position);
  mesh.scale.setScalar(MIN_RADIUS);
  mesh.userData.driftSpeed = MIN_DRIFT + Math.random() * (MAX_DRIFT - MIN_DRIFT);
  mesh.userData.spawnTime = performance.now() / 1000;
  mesh.userData.lifespan = MIN_LIFESPAN + Math.random() * (MAX_LIFESPAN - MIN_LIFESPAN);
  scene.add(mesh);
  drifters.add(mesh);

  growing = { mesh, startTime: performance.now() };
}

renderer.domElement.addEventListener('pointerdown', (e) => {
  playRandomInflate();
  spawnBubbleAt(e.clientX, e.clientY);
  lastSpawnPos = { x: e.clientX, y: e.clientY };
});

window.addEventListener('pointermove', (e) => {
  if (!lastSpawnPos) return;
  const moved = Math.hypot(e.clientX - lastSpawnPos.x, e.clientY - lastSpawnPos.y);
  if (moved > SPAWN_DISTANCE) {
    spawnBubbleAt(e.clientX, e.clientY);
    lastSpawnPos = { x: e.clientX, y: e.clientY };
  }
});

window.addEventListener('pointerup', () => {
  growing = null;
  lastSpawnPos = null;
});

window.addEventListener('pointercancel', () => {
  abortGrowing();
  lastSpawnPos = null;
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = clock.getDelta();

  if (growing) {
    const elapsed = (performance.now() - growing.startTime) / 1000;
    const radius = Math.min(MIN_RADIUS + elapsed * GROWTH_RATE, MAX_RADIUS);
    growing.mesh.scale.setScalar(radius);
  }

  const now = performance.now() / 1000;
  for (const mesh of drifters) {
    mesh.position.y += (mesh.userData.driftSpeed as number) * dt;
    const age = now - (mesh.userData.spawnTime as number);
    if (age > (mesh.userData.lifespan as number)) {
      if (growing?.mesh === mesh) growing = null;
      drifters.delete(mesh);
      scene.remove(mesh);
      playPop(mesh.scale.x);
      mesh.geometry.dispose();
    }
  }

  controls.update();
  renderer.render(scene, camera);
}
animate();
