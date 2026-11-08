import * as THREE from 'three';

export interface SpaceParticlesController {
  dispose: () => void;
  resize: () => void;
}

/**
 * Creates a glowing circular particle sprite procedurally on a canvas texture.
 * Eliminates square particle rendering and avoids external asset dependencies.
 */
function createGlowSpriteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gradient.addColorStop(0.18, 'rgba(32, 221, 245, 0.9)');
    gradient.addColorStop(0.45, 'rgba(40, 123, 255, 0.4)');
    gradient.addColorStop(0.75, 'rgba(128, 85, 255, 0.12)');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Creates a softer, diffused dust particle sprite.
 */
function createDustSpriteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(245, 248, 255, 0.95)');
    gradient.addColorStop(0.25, 'rgba(196, 210, 230, 0.55)');
    gradient.addColorStop(0.6, 'rgba(32, 221, 245, 0.2)');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Initializes a Three.js canvas in the landing page background that renders
 * thousands of animated, slow-moving dust and star particles with a subtle glow,
 * enhancing the deep space ambiance.
 */
export function initLandingSpaceParticles(container: HTMLElement): SpaceParticlesController {
  // 1. Scene & Camera Setup
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x050914, 0.0012);

  const width = window.innerWidth;
  const height = window.innerHeight;

  const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1500);
  camera.position.set(0, 0, 400);

  // 2. WebGL Renderer
  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: false, // Performance optimized for thousands of particles
    powerPreference: 'low-power',
  });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.domElement.style.position = 'absolute';
  renderer.domElement.style.top = '0';
  renderer.domElement.style.left = '0';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.pointerEvents = 'none';

  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  // 3. Textures
  const starTexture = createGlowSpriteTexture();
  const dustTexture = createDustSpriteTexture();

  // 4. Primary Distant Glowing Starfield (3,200 stars)
  const starCount = 3200;
  const starPositions = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  const starSizes = new Float32Array(starCount);

  // Space palette colors
  const colorOptions = [
    new THREE.Color(0xf5f8ff), // Brilliant star white
    new THREE.Color(0x20ddf5), // Cosmic cyan
    new THREE.Color(0x287bff), // Electric blue
    new THREE.Color(0x8055ff), // Deep space violet
    new THREE.Color(0xffeedd), // Warm stellar gold
  ];

  for (let i = 0; i < starCount; i++) {
    const i3 = i * 3;
    // Spread in a large 3D cylinder/cube volume
    starPositions[i3] = (Math.random() - 0.5) * 1400;
    starPositions[i3 + 1] = (Math.random() - 0.5) * 900;
    starPositions[i3 + 2] = (Math.random() - 0.5) * 800;

    // Pick random palette color
    const pickedColor = colorOptions[Math.floor(Math.random() * colorOptions.length)];
    starColors[i3] = pickedColor.r;
    starColors[i3 + 1] = pickedColor.g;
    starColors[i3 + 2] = pickedColor.b;

    // Varied star sizes
    starSizes[i] = Math.random() * 3.5 + 1.2;
  }

  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starGeometry.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
  starGeometry.setAttribute('size', new THREE.BufferAttribute(starSizes, 1));

  const starMaterial = new THREE.PointsMaterial({
    size: 4.5,
    map: starTexture,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  });

  const starPoints = new THREE.Points(starGeometry, starMaterial);
  scene.add(starPoints);

  // 5. Floating Cosmic Dust & Micro-Particles (1,400 particles closer to camera)
  const dustCount = 1400;
  const dustPositions = new Float32Array(dustCount * 3);
  const dustVelocities = new Float32Array(dustCount * 3);

  for (let i = 0; i < dustCount; i++) {
    const i3 = i * 3;
    dustPositions[i3] = (Math.random() - 0.5) * 800;
    dustPositions[i3 + 1] = (Math.random() - 0.5) * 600;
    dustPositions[i3 + 2] = (Math.random() - 0.5) * 500 + 100;

    // Very slow drift velocity
    dustVelocities[i3] = (Math.random() - 0.5) * 0.08;
    dustVelocities[i3 + 1] = (Math.random() - 0.5) * 0.06;
    dustVelocities[i3 + 2] = Math.random() * 0.12 + 0.04; // Slow forward drift
  }

  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));

  const dustMaterial = new THREE.PointsMaterial({
    size: 6.0,
    map: dustTexture,
    color: 0x20ddf5,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  });

  const dustPoints = new THREE.Points(dustGeometry, dustMaterial);
  scene.add(dustPoints);

  // 6. Interactive Mouse Parallax
  let mouseX = 0;
  let mouseY = 0;
  let targetCameraX = 0;
  let targetCameraY = 0;

  const onMouseMove = (event: MouseEvent) => {
    // Normalized to [-1, 1]
    mouseX = (event.clientX / window.innerWidth) * 2 - 1;
    mouseY = -(event.clientY / window.innerHeight) * 2 + 1;
    targetCameraX = mouseX * 45;
    targetCameraY = mouseY * 30;
  };

  window.addEventListener('mousemove', onMouseMove, { passive: true });

  // 7. Window Resize Handler
  const onResize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };

  window.addEventListener('resize', onResize);

  // 8. Animation Loop
  let animationFrameId = 0;
  const clock = new THREE.Clock();

  // Check prefers-reduced-motion
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const animate = () => {
    animationFrameId = requestAnimationFrame(animate);

    const delta = Math.min(clock.getDelta(), 0.1);
    const elapsedTime = clock.getElapsedTime();

    if (!prefersReducedMotion) {
      // 1. Slow, majestic rotation of distant stars
      starPoints.rotation.y = elapsedTime * 0.012;
      starPoints.rotation.x = Math.sin(elapsedTime * 0.008) * 0.03;

      // 2. Animate cosmic dust drifting in 3D
      const posAttr = dustGeometry.attributes.position as THREE.BufferAttribute;
      const positions = posAttr.array as Float32Array;

      for (let i = 0; i < dustCount; i++) {
        const i3 = i * 3;
        positions[i3] += dustVelocities[i3];
        positions[i3 + 1] += dustVelocities[i3 + 1];
        positions[i3 + 2] += dustVelocities[i3 + 2];

        // Loop dust particles back if they pass the camera
        if (positions[i3 + 2] > 420) {
          positions[i3 + 2] = -250;
          positions[i3] = (Math.random() - 0.5) * 800;
          positions[i3 + 1] = (Math.random() - 0.5) * 600;
        }
      }
      posAttr.needsUpdate = true;

      // 3. Smooth camera parallax interpolation
      camera.position.x += (targetCameraX - camera.position.x) * 0.035;
      camera.position.y += (targetCameraY - camera.position.y) * 0.035;
      camera.lookAt(0, 0, 0);

      // 4. Subtle sinusoidal pulse on dust glow
      dustMaterial.opacity = 0.4 + Math.sin(elapsedTime * 0.8) * 0.08;
    }

    renderer.render(scene, camera);
  };

  animate();

  // 9. Disposal and Cleanup
  const dispose = () => {
    cancelAnimationFrame(animationFrameId);
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('resize', onResize);

    starGeometry.dispose();
    starMaterial.dispose();
    starTexture.dispose();

    dustGeometry.dispose();
    dustMaterial.dispose();
    dustTexture.dispose();

    renderer.dispose();
    if (renderer.domElement.parentElement) {
      renderer.domElement.parentElement.removeChild(renderer.domElement);
    }
  };

  return {
    dispose,
    resize: onResize,
  };
}
