import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { HabitatZone, MissionConfig } from '../types.ts';
import { StructuralStressReport } from '../services/structuralStressEngine.ts';

export class Habitat3DViewer {
  container: HTMLElement;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls;
  animationFrameId: number = 0;

  // 3D scene elements
  earthMesh?: THREE.Mesh;
  cloudsMesh?: THREE.Mesh;
  stationGroup: THREE.Group;
  hullGroup: THREE.Group;
  zonesGroup: THREE.Group;
  labelsGroup: THREE.Group;
  solarWingsGroup: THREE.Group;
  astronautMesh?: THREE.Group;
  scoutCraftGroup?: THREE.Group;
  particlesMesh?: THREE.Points;

  // State
  mission: MissionConfig;
  zones: HabitatZone[];
  selectedZoneId: string | null = null;
  cutawayMode: boolean = true;
  stressHeatmapMode: boolean = false;
  stressReport?: StructuralStressReport;
  onZoneSelect?: (zoneId: string) => void;

  raycaster = new THREE.Raycaster();
  pointer = new THREE.Vector2();
  hoveredMesh: THREE.Mesh | null = null;
  clock = new THREE.Clock();

  constructor(
    container: HTMLElement,
    mission: MissionConfig,
    zones: HabitatZone[],
    onZoneSelect?: (zoneId: string) => void
  ) {
    this.container = container;
    this.mission = mission;
    this.zones = zones;
    this.onZoneSelect = onZoneSelect;

    // 1. Scene & Camera
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x050914);
    this.scene.fog = new THREE.FogExp2(0x050914, 0.0025);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 2500);
    this.camera.position.set(18, 14, 22);

    // 2. Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.25;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    // 3. Controls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.maxDistance = 140;
    this.controls.minDistance = 3;
    this.controls.target.set(mission.length / 2, 0, mission.width / 2);

    // 4. Groups
    this.stationGroup = new THREE.Group();
    this.hullGroup = new THREE.Group();
    this.zonesGroup = new THREE.Group();
    this.labelsGroup = new THREE.Group();
    this.solarWingsGroup = new THREE.Group();

    this.stationGroup.add(this.hullGroup);
    this.stationGroup.add(this.zonesGroup);
    this.stationGroup.add(this.labelsGroup);
    this.stationGroup.add(this.solarWingsGroup);
    this.scene.add(this.stationGroup);

    // 5. Build Environment & Lights
    this.initLights();
    this.initEnvironment();
    this.buildStationHull();
    this.syncZones(zones);
    this.buildAstronautFigure();
    this.buildScoutCraft();

    // 6. Interaction listeners
    this.onPointerMove = this.onPointerMove.bind(this);
    this.onClick = this.onClick.bind(this);
    this.onResize = this.onResize.bind(this);

    this.renderer.domElement.addEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.addEventListener('click', this.onClick);
    window.addEventListener('resize', this.onResize);

    // 7. Start Loop
    this.animate = this.animate.bind(this);
    this.animate();
  }

  private initLights() {
    // Key sunlight
    const sunLight = new THREE.DirectionalLight(0xfff7ea, 3.4);
    sunLight.position.set(45, 55, 35);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.bias = -0.0004;
    this.scene.add(sunLight);

    // Earth blue reflected fill light
    const earthLight = new THREE.DirectionalLight(0x287bff, 1.8);
    earthLight.position.set(-35, -45, -25);
    this.scene.add(earthLight);

    // Soft cosmic cyan/midnight hemisphere light
    const hemiLight = new THREE.HemisphereLight(0x20ddf5, 0x050914, 1.6);
    this.scene.add(hemiLight);
  }

  private initEnvironment() {
    // 1. Starfield
    const starCount = 2400;
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);

    for (let i = 0; i < starCount; i++) {
      const radius = 320 + Math.random() * 450;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      starPos[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      starPos[i * 3 + 2] = radius * Math.cos(phi);

      const tint = Math.random();
      if (tint > 0.75) {
        // Cyan / Blue star
        starColors[i * 3] = 0.5;
        starColors[i * 3 + 1] = 0.85;
        starColors[i * 3 + 2] = 1.0;
      } else if (tint > 0.55) {
        // Warm golden star
        starColors[i * 3] = 1.0;
        starColors[i * 3 + 1] = 0.88;
        starColors[i * 3 + 2] = 0.65;
      } else {
        // Pure White star
        starColors[i * 3] = 0.95;
        starColors[i * 3 + 1] = 0.98;
        starColors[i * 3 + 2] = 1.0;
      }
    }

    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));

    const starMat = new THREE.PointsMaterial({
      size: 1.9,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
    });
    const starField = new THREE.Points(starGeo, starMat);
    this.scene.add(starField);

    // 2. Drifting Space Dust Particles (Near habitat)
    const dustCount = 400;
    const dustGeo = new THREE.BufferGeometry();
    const dustPos = new Float32Array(dustCount * 3);
    for (let d = 0; d < dustCount; d++) {
      dustPos[d * 3] = (Math.random() - 0.5) * 50;
      dustPos[d * 3 + 1] = (Math.random() - 0.5) * 30;
      dustPos[d * 3 + 2] = (Math.random() - 0.5) * 50;
    }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      size: 0.8,
      color: 0x20ddf5,
      transparent: true,
      opacity: 0.45,
    });
    this.particlesMesh = new THREE.Points(dustGeo, dustMat);
    this.scene.add(this.particlesMesh);

    // 3. Large Earth Globe
    const earthRadius = 220;
    const earthGeo = new THREE.SphereGeometry(earthRadius, 64, 48);

    const earthCanvas = document.createElement('canvas');
    earthCanvas.width = 1024;
    earthCanvas.height = 512;
    const ctx = earthCanvas.getContext('2d')!;
    // Deep ocean gradient
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#0a2552');
    grad.addColorStop(0.5, '#0e3e7e');
    grad.addColorStop(1, '#081c3e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);

    // Continents
    ctx.fillStyle = '#1e6844';
    for (let c = 0; c < 14; c++) {
      ctx.beginPath();
      const cx = (c * 88) % 1024;
      const cy = 110 + ((c * 42) % 300);
      ctx.arc(cx, cy, 65 + (c % 5) * 16, 0, Math.PI * 2);
      ctx.fill();
    }
    // Atmospheric swirls
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    for (let cl = 0; cl < 28; cl++) {
      ctx.beginPath();
      ctx.arc((cl * 50) % 1024, 70 + (cl * 32) % 380, 45 + (cl % 4) * 22, 0, Math.PI * 2);
      ctx.fill();
    }

    const earthTex = new THREE.CanvasTexture(earthCanvas);
    earthTex.colorSpace = THREE.SRGBColorSpace;

    const earthMat = new THREE.MeshStandardMaterial({
      map: earthTex,
      roughness: 0.8,
      metalness: 0.12,
    });
    this.earthMesh = new THREE.Mesh(earthGeo, earthMat);
    this.earthMesh.position.set(0, -360, -210);
    this.earthMesh.rotation.z = 0.22;
    this.scene.add(this.earthMesh);
  }

  private buildStationHull() {
    this.hullGroup.clear();
    this.solarWingsGroup.clear();

    const { length, width, height, geometry } = this.mission;
    const radius = width / 2;

    // Outer hull shell material (Metallic titanium with cutaway opacity)
    const hullMat = new THREE.MeshPhysicalMaterial({
      color: 0x94a3b8,
      metalness: 0.88,
      roughness: 0.22,
      transparent: true,
      opacity: this.cutawayMode ? 0.22 : 0.88,
      wireframe: false,
      depthWrite: !this.cutawayMode,
    });

    // Dark structural ribs & truss material
    const ribMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.92,
      roughness: 0.3,
    });

    // Solar array material (Photovoltaic blue with cyan emissive trim)
    const solarMat = new THREE.MeshStandardMaterial({
      color: 0x094bb5,
      metalness: 0.85,
      roughness: 0.18,
      emissive: 0x072d73,
      emissiveIntensity: 0.6,
    });

    if (geometry === 'cylindrical') {
      // Cylinder module oriented along X axis
      const cylGeo = new THREE.CylinderGeometry(radius, radius, length, 36, 1, true, 0, this.cutawayMode ? Math.PI * 1.3 : Math.PI * 2);
      const cylMesh = new THREE.Mesh(cylGeo, hullMat);
      cylMesh.rotation.z = Math.PI / 2;
      cylMesh.position.set(length / 2, height / 2, width / 2);
      this.hullGroup.add(cylMesh);

      // End cap rings & docking hubs
      for (const endX of [0, length]) {
        const ringGeo = new THREE.TorusGeometry(radius, 0.14, 16, 36);
        const ringMesh = new THREE.Mesh(ringGeo, ribMat);
        ringMesh.rotation.y = Math.PI / 2;
        ringMesh.position.set(endX, height / 2, width / 2);
        this.hullGroup.add(ringMesh);

        // Docking port adapter
        const dockGeo = new THREE.CylinderGeometry(radius * 0.45, radius * 0.45, 0.9, 28);
        const dockMesh = new THREE.Mesh(dockGeo, ribMat);
        dockMesh.rotation.z = Math.PI / 2;
        dockMesh.position.set(endX === 0 ? -0.45 : length + 0.45, height / 2, width / 2);
        this.hullGroup.add(dockMesh);
      }

      // Reinforcing circumferential ribs
      const ribCount = Math.floor(length / 2.5);
      for (let i = 1; i <= ribCount; i++) {
        const xPos = (length / (ribCount + 1)) * i;
        const ribGeo = new THREE.TorusGeometry(radius + 0.06, 0.09, 12, 36);
        const rib = new THREE.Mesh(ribGeo, ribMat);
        rib.rotation.y = Math.PI / 2;
        rib.position.set(xPos, height / 2, width / 2);
        this.hullGroup.add(rib);
      }

      // Cupola Observation Dome on top of habitat
      const cupolaGeo = new THREE.SphereGeometry(radius * 0.35, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2);
      const cupolaMat = new THREE.MeshPhysicalMaterial({
        color: 0x20ddf5,
        transmission: 0.9,
        opacity: 0.7,
        transparent: true,
        roughness: 0.1,
        metalness: 0.2,
      });
      const cupola = new THREE.Mesh(cupolaGeo, cupolaMat);
      cupola.position.set(length / 2, height / 2 + radius, width / 2);
      this.hullGroup.add(cupola);

      // Hydroponic Greenhouse module bay with green ambient glow
      const greenGeo = new THREE.CylinderGeometry(radius * 0.85, radius * 0.85, 2.0, 24);
      const greenMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.4,
        transparent: true,
        opacity: 0.35,
      });
      const greenhouse = new THREE.Mesh(greenGeo, greenMat);
      greenhouse.rotation.z = Math.PI / 2;
      greenhouse.position.set(length * 0.3, height / 2, width / 2);
      this.hullGroup.add(greenhouse);
    } else {
      // Rectangular or Inflatable geometry
      const boxGeo = new THREE.BoxGeometry(length, height, width);
      const boxMesh = new THREE.Mesh(boxGeo, hullMat);
      boxMesh.position.set(length / 2, height / 2, width / 2);
      this.hullGroup.add(boxMesh);

      // Frame edges
      const edgeGeo = new THREE.EdgesGeometry(boxGeo);
      const edgeLine = new THREE.LineSegments(
        edgeGeo,
        new THREE.LineBasicMaterial({ color: 0x38bdf8, linewidth: 2 })
      );
      edgeLine.position.set(length / 2, height / 2, width / 2);
      this.hullGroup.add(edgeLine);
    }

    // Floor deck grid
    const deckGeo = new THREE.PlaneGeometry(length, width);
    const deckCanvas = document.createElement('canvas');
    deckCanvas.width = 512;
    deckCanvas.height = 512;
    const dctx = deckCanvas.getContext('2d')!;
    dctx.fillStyle = '#091224';
    dctx.fillRect(0, 0, 512, 512);
    dctx.strokeStyle = '#1e293b';
    dctx.lineWidth = 4;
    for (let g = 0; g <= 512; g += 64) {
      dctx.beginPath();
      dctx.moveTo(g, 0);
      dctx.lineTo(g, 512);
      dctx.stroke();
      dctx.beginPath();
      dctx.moveTo(0, g);
      dctx.lineTo(512, g);
      dctx.stroke();
    }
    const deckTex = new THREE.CanvasTexture(deckCanvas);
    deckTex.wrapS = THREE.RepeatWrapping;
    deckTex.wrapT = THREE.RepeatWrapping;
    deckTex.repeat.set(length / 2, width / 2);

    const deckMat = new THREE.MeshStandardMaterial({
      map: deckTex,
      metalness: 0.82,
      roughness: 0.28,
    });
    const deckMesh = new THREE.Mesh(deckGeo, deckMat);
    deckMesh.rotation.x = -Math.PI / 2;
    deckMesh.position.set(length / 2, 0.01, width / 2);
    deckMesh.receiveShadow = true;
    this.hullGroup.add(deckMesh);

    // Solar Wings (Mounted on rotating solar wings group)
    const solarWingWidth = 6.8;
    const solarWingHeight = 2.0;
    const solarGeo = new THREE.BoxGeometry(0.08, solarWingHeight, solarWingWidth);

    const wingNorth = new THREE.Mesh(solarGeo, solarMat);
    wingNorth.position.set(0, 0, radius + solarWingWidth / 2 + 1.2);
    this.solarWingsGroup.add(wingNorth);

    const wingSouth = new THREE.Mesh(solarGeo, solarMat);
    wingSouth.position.set(0, 0, -radius - solarWingWidth / 2 - 1.2);
    this.solarWingsGroup.add(wingSouth);

    // Cross truss connecting wings
    const trussGeo = new THREE.CylinderGeometry(0.1, 0.1, radius * 2 + solarWingWidth * 2 + 2.4, 12);
    const truss = new THREE.Mesh(trussGeo, ribMat);
    truss.rotation.x = Math.PI / 2;
    this.solarWingsGroup.add(truss);

    this.solarWingsGroup.position.set(length / 2, height / 2 + radius + 0.4, width / 2);

    // Radiator cooling panels
    const radMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.15 });
    const radGeo = new THREE.BoxGeometry(0.04, 1.4, 2.8);
    const radMesh = new THREE.Mesh(radGeo, radMat);
    radMesh.position.set(length * 0.22, height / 2 + radius + 1.0, width / 2);
    this.hullGroup.add(radMesh);
  }

  public syncZones(zones: HabitatZone[]) {
    this.zones = zones;
    this.zonesGroup.clear();
    this.labelsGroup.clear();

    for (const z of zones) {
      // 3D room compartment
      const w = Math.max(0.4, z.width);
      const l = Math.max(0.4, z.length);
      const h = Math.max(0.4, z.height);

      const zoneGeo = new THREE.BoxGeometry(w - 0.08, h - 0.08, l - 0.08);

      const isSelected = z.id === this.selectedZoneId;

      // Determine material color: standard category color or dynamic stress heatmap
      let baseColor = new THREE.Color(z.color);
      let labelExtraText = '';

      if (this.stressHeatmapMode && this.stressReport) {
        const stressDetail = this.stressReport.zoneStresses.find((s) => s.zoneId === z.id);
        if (stressDetail) {
          if (stressDetail.isCritical) {
            baseColor = new THREE.Color(0xff465f); // Critical crimson
          } else if (stressDetail.localStressMpa > 35) {
            baseColor = new THREE.Color(0xffaa42); // Elevated amber
          } else {
            baseColor = new THREE.Color(0x35d69a); // Safe emerald
          }
          labelExtraText = ` • ${stressDetail.localStressMpa} MPa`;
        }
      }

      const isCriticalStress = this.stressHeatmapMode && baseColor.getHexString() === 'ff465f';

      const zoneMat = new THREE.MeshPhysicalMaterial({
        color: baseColor,
        metalness: 0.35,
        roughness: 0.35,
        transparent: true,
        opacity: isSelected ? 0.96 : this.stressHeatmapMode ? 0.88 : 0.78,
        emissive: isSelected ? baseColor : isCriticalStress ? new THREE.Color(0xff465f) : 0x000000,
        emissiveIntensity: isSelected ? 0.45 : isCriticalStress ? 0.5 : 0.0,
      });

      const zoneMesh = new THREE.Mesh(zoneGeo, zoneMat);
      zoneMesh.position.set(z.x + w / 2, h / 2, z.y + l / 2);
      zoneMesh.castShadow = true;
      zoneMesh.receiveShadow = true;
      zoneMesh.userData = { zoneId: z.id, zone: z };

      // Room border highlight
      const edgeGeo = new THREE.EdgesGeometry(zoneGeo);
      const edgeMat = new THREE.LineBasicMaterial({
        color: isSelected ? 0xffffff : isCriticalStress ? 0xff465f : baseColor.clone().offsetHSL(0, 0, 0.25),
        linewidth: isSelected || isCriticalStress ? 3 : 1,
      });
      const edgeMesh = new THREE.LineSegments(edgeGeo, edgeMat);
      zoneMesh.add(edgeMesh);

      // Distinctive 3D Internal Architecture Props
      if (z.type === 'reactor_core') {
        const coreGeo = new THREE.CylinderGeometry(Math.min(w, l) * 0.25, Math.min(w, l) * 0.25, h * 0.82, 24);
        const coreMat = new THREE.MeshStandardMaterial({
          color: 0xa855f7,
          emissive: 0x9333ea,
          emissiveIntensity: 0.9,
          roughness: 0.2,
          metalness: 0.8,
        });
        const coreMesh = new THREE.Mesh(coreGeo, coreMat);
        zoneMesh.add(coreMesh);

        // Magnetic confinement rings
        for (let r = -0.3; r <= 0.3; r += 0.3) {
          const ringGeo = new THREE.TorusGeometry(Math.min(w, l) * 0.32, 0.04, 12, 24);
          const ringMat = new THREE.MeshBasicMaterial({ color: 0x20ddf5 });
          const ringMesh = new THREE.Mesh(ringGeo, ringMat);
          ringMesh.rotation.x = Math.PI / 2;
          ringMesh.position.y = r * h;
          zoneMesh.add(ringMesh);
        }
      } else if (z.type === 'hydroponics') {
        // Dual illuminated aeroponic growth racks
        const rackGeo = new THREE.BoxGeometry(w * 0.25, h * 0.75, l * 0.7);
        const rackMat = new THREE.MeshStandardMaterial({
          color: 0x22c55e,
          emissive: 0x15803d,
          emissiveIntensity: 0.65,
          roughness: 0.4,
        });
        const leftRack = new THREE.Mesh(rackGeo, rackMat);
        leftRack.position.set(-w * 0.28, 0, 0);
        const rightRack = new THREE.Mesh(rackGeo, rackMat);
        rightRack.position.set(w * 0.28, 0, 0);
        zoneMesh.add(leftRack, rightRack);
      } else if (z.type === 'command_bridge') {
        // Curved flight control console
        const consoleGeo = new THREE.CylinderGeometry(w * 0.35, w * 0.35, 0.45, 20, 1, false, 0, Math.PI);
        const consoleMat = new THREE.MeshStandardMaterial({
          color: 0x06b6d4,
          emissive: 0x0891b2,
          emissiveIntensity: 0.7,
          roughness: 0.25,
          metalness: 0.85,
        });
        const consoleMesh = new THREE.Mesh(consoleGeo, consoleMat);
        consoleMesh.rotation.y = Math.PI / 2;
        consoleMesh.position.set(0, -h * 0.2, 0);
        zoneMesh.add(consoleMesh);
      } else if (z.type === 'crew_quarters' || z.type === 'sleeping') {
        // Sleep berth bunk
        const berthGeo = new THREE.BoxGeometry(w * 0.5, 0.3, l * 0.75);
        const berthMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          roughness: 0.6,
          metalness: 0.1,
        });
        const berthMesh = new THREE.Mesh(berthGeo, berthMat);
        berthMesh.position.set(0, -h * 0.3, 0);
        zoneMesh.add(berthMesh);
      }

      this.zonesGroup.add(zoneMesh);

      // Floating 3D Label Sprite
      const labelText = `${z.name}${labelExtraText}`;
      const labelColor = isCriticalStress ? '#FF465F' : z.color;
      const labelSprite = this.createZoneLabelSprite(labelText, labelColor, isSelected);
      labelSprite.position.set(z.x + w / 2, h + 0.38, z.y + l / 2);
      this.labelsGroup.add(labelSprite);
    }
  }

  public setStressHeatmapMode(enabled: boolean, report?: StructuralStressReport) {
    this.stressHeatmapMode = enabled;
    if (report) this.stressReport = report;
    this.syncZones(this.zones);
  }

  private createZoneLabelSprite(text: string, color: string, isSelected: boolean): THREE.Sprite {
    const canvas = document.createElement('canvas');
    canvas.width = 384;
    canvas.height = 96;
    const ctx = canvas.getContext('2d')!;

    // Pill background
    ctx.fillStyle = isSelected ? 'rgba(32, 221, 245, 0.92)' : 'rgba(9, 22, 43, 0.88)';
    ctx.strokeStyle = isSelected ? '#ffffff' : color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(8, 8, 368, 80, 24);
    ctx.fill();
    ctx.stroke();

    // Text
    ctx.fillStyle = isSelected ? '#050914' : '#f5f8ff';
    ctx.font = 'bold 28px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text.length > 20 ? text.substring(0, 18) + '…' : text, 192, 48);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const spriteMat = new THREE.SpriteMaterial({ map: texture, transparent: true });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.scale.set(1.9, 0.48, 1);
    return sprite;
  }

  private buildAstronautFigure() {
    // 3-part procedural astronaut figure for scale (1.8m height)
    this.astronautMesh = new THREE.Group();
    this.astronautMesh.name = 'Astronaut Scale Reference';

    const suitMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.1 });
    const visorMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.05, metalness: 0.95 });
    const packMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5, metalness: 0.5 });

    // Torso
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.7, 12), suitMat);
    torso.position.y = 1.05;
    this.astronautMesh.add(torso);

    // Helmet with gold visor
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), suitMat);
    helmet.position.y = 1.6;
    this.astronautMesh.add(helmet);

    const visor = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12, 0, Math.PI, 0, Math.PI / 2), visorMat);
    visor.rotation.x = Math.PI / 2;
    visor.position.set(0, 1.6, 0.08);
    this.astronautMesh.add(visor);

    // Life support PLSS backpack
    const plss = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.55, 0.18), packMat);
    plss.position.set(0, 1.15, -0.22);
    this.astronautMesh.add(plss);

    // Legs
    const legGeo = new THREE.CylinderGeometry(0.09, 0.08, 0.7, 8);
    const leftLeg = new THREE.Mesh(legGeo, suitMat);
    leftLeg.position.set(-0.13, 0.35, 0);
    this.astronautMesh.add(leftLeg);

    const rightLeg = new THREE.Mesh(legGeo, suitMat);
    rightLeg.position.set(0.13, 0.35, 0);
    this.astronautMesh.add(rightLeg);

    // Position astronaut on deck
    this.astronautMesh.position.set(1.5, 0, this.mission.width / 2);
    this.scene.add(this.astronautMesh);
  }

  private buildScoutCraft() {
    // Small animated visiting spacecraft (e.g. Orion/Dragon style capsule)
    this.scoutCraftGroup = new THREE.Group();

    const craftMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.85, roughness: 0.2 });
    const coneGeo = new THREE.ConeGeometry(0.8, 1.4, 20);
    const cone = new THREE.Mesh(coneGeo, craftMat);
    cone.rotation.x = -Math.PI / 2;
    this.scoutCraftGroup.add(cone);

    const serviceGeo = new THREE.CylinderGeometry(0.8, 0.8, 0.8, 20);
    const serviceMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.9, roughness: 0.3 });
    const service = new THREE.Mesh(serviceGeo, serviceMat);
    service.rotation.x = Math.PI / 2;
    service.position.z = -1.1;
    this.scoutCraftGroup.add(service);

    this.scoutCraftGroup.position.set(this.mission.length + 10, 8, -6);
    this.scene.add(this.scoutCraftGroup);
  }

  public setCutaway(enabled: boolean) {
    this.cutawayMode = enabled;
    this.buildStationHull();
  }

  public selectZone(zoneId: string | null) {
    this.selectedZoneId = zoneId;
    this.syncZones(this.zones);
  }

  public setCameraPreset(preset: 'orbital' | 'top' | 'interior' | 'side') {
    const { length, width, height } = this.mission;
    const cx = length / 2;
    const cz = width / 2;

    if (preset === 'top') {
      this.camera.position.set(cx, 22, cz + 0.01);
      this.controls.target.set(cx, 0, cz);
    } else if (preset === 'interior') {
      this.camera.position.set(cx - 3, 1.6, cz);
      this.controls.target.set(cx + 3, 1.6, cz);
    } else if (preset === 'side') {
      this.camera.position.set(cx, height / 2, width + 14);
      this.controls.target.set(cx, height / 2, cz);
    } else {
      // Orbital perspective
      this.camera.position.set(length + 9, height + 10, width + 12);
      this.controls.target.set(cx, height / 2, cz);
    }
  }

  private onPointerMove(event: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera);
    const intersects = this.raycaster.intersectObjects(this.zonesGroup.children, false);

    if (intersects.length > 0) {
      const mesh = intersects[0].object as THREE.Mesh;
      if (this.hoveredMesh !== mesh) {
        this.hoveredMesh = mesh;
        this.renderer.domElement.style.cursor = 'pointer';
      }
    } else {
      if (this.hoveredMesh) {
        this.hoveredMesh = null;
        this.renderer.domElement.style.cursor = 'default';
      }
    }
  }

  private onClick(event: MouseEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera);
    const intersects = this.raycaster.intersectObjects(this.zonesGroup.children, false);

    if (intersects.length > 0) {
      const mesh = intersects[0].object as THREE.Mesh;
      const zoneId = mesh.userData?.zoneId;
      if (zoneId) {
        this.selectZone(zoneId);
        this.onZoneSelect?.(zoneId);
      }
    }
  }

  private onResize() {
    if (!this.container) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private animate() {
    this.animationFrameId = requestAnimationFrame(this.animate);
    this.controls.update();

    const elapsedTime = this.clock.getElapsedTime();

    // Rotate Earth slowly
    if (this.earthMesh) {
      this.earthMesh.rotation.y += 0.0003;
    }

    // Counter-rotate solar panels to track sun
    if (this.solarWingsGroup) {
      this.solarWingsGroup.rotation.x = Math.sin(elapsedTime * 0.15) * 0.25;
    }

    // Orbiting scout craft
    if (this.scoutCraftGroup) {
      const orbitAngle = elapsedTime * 0.35;
      const orbitRadius = 14;
      this.scoutCraftGroup.position.x = this.mission.length / 2 + Math.cos(orbitAngle) * orbitRadius;
      this.scoutCraftGroup.position.z = this.mission.width / 2 + Math.sin(orbitAngle) * orbitRadius;
      this.scoutCraftGroup.position.y = 8 + Math.sin(orbitAngle * 2) * 1.5;
      this.scoutCraftGroup.rotation.y = -orbitAngle - Math.PI / 2;
    }

    // Drifting space particles
    if (this.particlesMesh) {
      this.particlesMesh.rotation.y += 0.0005;
    }

    this.renderer.render(this.scene, this.camera);
  }

  public dispose() {
    cancelAnimationFrame(this.animationFrameId);
    window.removeEventListener('resize', this.onResize);
    this.renderer.domElement.removeEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.removeEventListener('click', this.onClick);
    this.controls.dispose();
    this.renderer.dispose();
  }
}
