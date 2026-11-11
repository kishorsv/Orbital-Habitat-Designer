import * as THREE from 'three';
import * as xb from 'xrblocks';
import { renderNavbar } from './components/Navbar.ts';
import { renderLandingView } from './components/LandingView.ts';
import { renderDashboardView } from './components/DashboardView.ts';
import { renderMissionConfigView } from './components/MissionConfigView.ts';
import { renderEditor2DView } from './components/Editor2DView.ts';
import { renderSimulator3DView } from './components/Simulator3DView.ts';
import { renderValidationCenterView } from './components/ValidationCenterView.ts';
import { renderAiOptimizerView } from './components/AiOptimizerView.ts';
import { renderComparisonView } from './components/ComparisonView.ts';
import { renderReportsView } from './components/ReportsView.ts';
import { renderSettingsView } from './components/SettingsView.ts';
import { appState, AppViewTab } from './state.ts';

/**
 * XR Blocks Script: Immersive 3D Space Station Scene for WebXR & Android XR
 */
class OrbitalStationXRScript extends xb.Script {
  stationMesh?: THREE.Group;

  init() {
    this.add(new THREE.HemisphereLight(0xffffff, 0x334466, 3));
    const sun = new THREE.DirectionalLight(0xffeedd, 3);
    sun.position.set(10, 20, 15);
    this.add(sun);

    this.stationMesh = new THREE.Group();

    // Central cylindrical habitat module
    const habGeo = new THREE.CylinderGeometry(0.5, 0.5, 2.2, 32);
    const habMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.85,
      roughness: 0.25,
    });
    const hab = new THREE.Mesh(habGeo, habMat);
    hab.rotation.z = Math.PI / 2;
    this.stationMesh.add(hab);

    // Endcap docking hubs
    const hubGeo = new THREE.SphereGeometry(0.35, 16, 16);
    const hubMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.9, roughness: 0.3 });
    const hub1 = new THREE.Mesh(hubGeo, hubMat);
    hub1.position.x = -1.2;
    this.stationMesh.add(hub1);

    const hub2 = new THREE.Mesh(hubGeo, hubMat);
    hub2.position.x = 1.2;
    this.stationMesh.add(hub2);

    // Solar panels
    const solarGeo = new THREE.BoxGeometry(0.04, 0.7, 1.8);
    const solarMat = new THREE.MeshStandardMaterial({
      color: 0x094bb5,
      metalness: 0.8,
      roughness: 0.2,
      emissive: 0x041d4a,
      emissiveIntensity: 0.5,
    });
    const solarWing = new THREE.Mesh(solarGeo, solarMat);
    solarWing.position.set(0, 0.9, 0);
    this.stationMesh.add(solarWing);

    // Position in front of the XR user
    this.stationMesh.position.set(0, xb.user.height - 0.2, -1.8);
    this.add(this.stationMesh);
  }

  update() {
    super.update();
    if (this.stationMesh) {
      this.stationMesh.rotation.y += 0.005;
      this.stationMesh.rotation.x += 0.002;
    }
  }

  onSelectEnd() {
    if (this.stationMesh) {
      this.stationMesh.rotation.y += 0.5;
    }
  }
}

/**
 * Main Web UI Orchestrator
 */
function initApp() {
  const root = document.getElementById('root');
  if (!root) return;

  root.innerHTML = `
    <div id="app-navbar"></div>
    <main id="app-main-content" style="flex: 1; display: flex; flex-direction: column; width: 100%;"></main>
    <footer style="padding: 16px; text-align: center; font-size: 11px; color: var(--text-muted); border-top: 1px solid rgba(40,123,255,0.15); margin-top: auto;">
      ORBITAL HABITAT DESIGNER • SW-4 HABITAT LAYOUT CREATOR • NASA-STD-3001 COMPLIANCE • POWERED BY THREE.JS & GEMINI
    </footer>
  `;

  const navHost = document.getElementById('app-navbar')!;
  const mainHost = document.getElementById('app-main-content')!;

  const renderCurrentView = () => {
    // Clean up any 3D animation frames from previous view
    if ((mainHost as any)._cleanup3D) {
      try {
        (mainHost as any)._cleanup3D();
      } catch (e) {
        console.error(e);
      }
      (mainHost as any)._cleanup3D = null;
    }

    renderNavbar(navHost);

    const tab = appState.getState().currentTab;

    switch (tab) {
      case 'landing':
        renderLandingView(mainHost);
        break;
      case 'dashboard':
        renderDashboardView(mainHost);
        break;
      case 'config':
        renderMissionConfigView(mainHost);
        break;
      case 'editor2d':
        renderEditor2DView(mainHost);
        break;
      case 'simulator3d':
        renderSimulator3DView(mainHost);
        break;
      case 'validation':
        renderValidationCenterView(mainHost);
        break;
      case 'optimizer':
        renderAiOptimizerView(mainHost);
        break;
      case 'comparison':
        renderComparisonView(mainHost);
        break;
      case 'reports':
        renderReportsView(mainHost);
        break;
      case 'settings':
        renderSettingsView(mainHost);
        break;
      default:
        renderDashboardView(mainHost);
    }
  };

  // Initial render
  renderCurrentView();

  // Re-render when state changes
  appState.subscribe(() => {
    renderCurrentView();
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initApp();

  // Graceful WebXR / AR Feature Detection & Simulator Fallback
  try {
    const options = new xb.Options();
    options.setAppTitle('Orbital Habitat Designer');
    options.setAppDescription('AI-powered space habitat planning and 3D simulation platform.');
    if (options.simulator && options.simulator.instructions) {
      options.simulator.instructions.enabled = false;
    }

    // Always provide full desktop simulated environment for non-XR devices
    options.xrButton.showEnterSimulatorButton = true;
    options.simulator.defaultMode = xb.SimulatorMode.CONTROLLER;

    if (typeof navigator !== 'undefined' && 'xr' in navigator && navigator.xr) {
      navigator.xr
        .isSessionSupported('immersive-ar')
        .then((supported) => {
          if (supported) {
            console.log('🌌 WebXR: Immersive AR hardware detected and supported.');
          } else {
            console.log('🌌 WebXR: Immersive AR not supported on this display; desktop 3D orbital simulator active.');
          }
        })
        .catch(() => {
          console.log('🌌 WebXR: Desktop 3D orbital simulator active.');
        });
    } else {
      console.log('🌌 WebXR: AR hardware not available; desktop 3D orbital simulator active.');
    }

    xb.add(new OrbitalStationXRScript());
    xb.init(options).catch((err) => {
      console.warn('WebXR session capability note:', err);
    });
  } catch (err) {
    console.warn('XR Blocks initialization note:', err);
  }
});
