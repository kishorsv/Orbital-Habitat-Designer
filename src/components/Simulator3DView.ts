import { Habitat3DViewer } from '../scene/habitat3d.ts';
import { appState } from '../state.ts';
import { StructuralIntegrityGauge } from './StructuralIntegrityGauge.ts';
import { applyWebXRFallbackUI, checkWebXRAvailability } from '../utils/webxrFallback.ts';

export function renderSimulator3DView(container: HTMLElement) {
  const state = appState.getState();
  const { mission, zones, selectedZoneId } = state;

  container.innerHTML = `
    <div id="sim-viewport-wrapper" style="position: relative; width: 100%; height: calc(100vh - 120px); min-height: 600px; display: flex; flex-direction: column; overflow: hidden;">
      <!-- Top HUD Floating Dock -->
      <div 
        class="glass-panel" 
        style="
          position: absolute; 
          top: 14px; 
          left: 50%; 
          transform: translateX(-50%); 
          z-index: 20; 
          padding: 8px 16px; 
          display: flex; 
          align-items: center; 
          gap: 12px; 
          border-radius: 30px;
          box-shadow: 0 4px 24px rgba(0,0,0,0.6);
        "
      >
        <span style="font-size: 11px; font-weight: 700; color: #20DDF5; text-transform: uppercase; font-family: monospace;">
          3D SIMULATOR VIEW:
        </span>

        <!-- Camera Presets -->
        <div style="display: flex; gap: 6px;">
          <button id="cam-preset-orbital" class="btn-secondary" style="padding: 4px 10px; font-size: 11px;">Orbital View</button>
          <button id="cam-preset-top" class="btn-secondary" style="padding: 4px 10px; font-size: 11px;">Top Deck</button>
          <button id="cam-preset-interior" class="btn-secondary" style="padding: 4px 10px; font-size: 11px;">Interior Walk</button>
          <button id="cam-preset-side" class="btn-secondary" style="padding: 4px 10px; font-size: 11px;">Side Profile</button>
        </div>

        <div style="width: 1px; height: 16px; background: rgba(132,147,168,0.3);"></div>

        <!-- Cutaway Toggle -->
        <button id="sim-btn-cutaway" class="btn-aerospace" style="padding: 4px 12px; font-size: 11px;">
          Cutaway Hull: ON
        </button>

        <!-- Stress Heatmap Toggle -->
        <button id="sim-btn-stress-heatmap" class="btn-secondary" style="padding: 4px 12px; font-size: 11px;">
          Stress Heatmap: OFF
        </button>

        <!-- AR Initiation Button (shown only when WebXR immersive-ar is supported) -->
        <button id="sim-btn-enter-ar" data-ar-initiate="true" class="btn-aerospace ar-hidden" style="display: none; padding: 4px 12px; font-size: 11px;">
          Enter AR
        </button>

        <!-- Non-intrusive Simulation Mode / WebXR Status Badge -->
        <div id="sim-webxr-badge" role="status" title="Interactive desktop 3D simulation active" style="display: flex; align-items: center; gap: 6px; font-size: 10px; color: rgba(255,255,255,0.82); background: rgba(15,23,42,0.72); padding: 4px 10px; border-radius: 9999px; border: 1px solid rgba(53,214,154,0.28);">
          <span style="width: 6px; height: 6px; border-radius: 50%; background: #35D69A; box-shadow: 0 0 6px #35D69A;"></span>
          <span id="sim-webxr-status">Simulation Mode</span>
        </div>

        <button id="sim-btn-back-2d" class="btn-secondary" style="padding: 4px 12px; font-size: 11px;">
          ← Return to 2D Editor
        </button>
      </div>

      <!-- 3D WebGL Canvas Container -->
      <div id="threejs-canvas-host" style="width: 100%; height: 100%; position: absolute; top: 0; left: 0;"></div>

      <!-- Bottom Floating Inspector Card -->
      <div 
        class="glass-panel" 
        style="
          position: absolute; 
          bottom: 20px; 
          left: 50%; 
          transform: translateX(-50%); 
          z-index: 20; 
          padding: 10px 18px; 
          display: flex; 
          align-items: center; 
          gap: 20px; 
          max-width: min(800px, 92vw);
        "
      >
        <div style="display: flex; align-items: center; gap: 8px;">
          <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: var(--success-green);"></span>
          <span style="font-size: 11px; font-weight: 600; color: #F5F8FF;">LIVE DECK SYNCHRONIZATION: ACTIVE</span>
        </div>

        <div style="font-size: 11px; color: var(--text-muted); font-family: monospace;">
          ${zones.length} Compartments | Pressure Hull: ${mission.length}m × ${mission.width}m
        </div>

        <div id="sim-selected-label" style="font-size: 11px; color: #20DDF5; font-weight: 600;">
          ${selectedZoneId ? `Selected: ${zones.find((z) => z.id === selectedZoneId)?.name}` : 'Click any room module to inspect'}
        </div>
      </div>
    </div>
  `;

  const canvasHost = container.querySelector('#threejs-canvas-host') as HTMLElement;
  const viewportWrapper = container.querySelector('#sim-viewport-wrapper') as HTMLElement;
  let cutaway = true;

  const viewer = new Habitat3DViewer(canvasHost, mission, zones, (zoneId) => {
    appState.selectZone(zoneId);
    const labelEl = container.querySelector('#sim-selected-label');
    if (labelEl) {
      const z = zones.find((item) => item.id === zoneId);
      labelEl.textContent = z ? `Selected: ${z.name}` : '';
    }
  });

  if (selectedZoneId) {
    viewer.selectZone(selectedZoneId);
  }

  // Gracefully detect WebXR immersive AR capability via shared fallback handler
  checkWebXRAvailability().then((capability) => {
    const arBtn = container.querySelector('#sim-btn-enter-ar') as HTMLButtonElement | null;
    const badgeEl = container.querySelector('#sim-webxr-badge') as HTMLElement | null;
    const statusText = container.querySelector('#sim-webxr-status');

    if (capability.supported) {
      if (arBtn) {
        arBtn.classList.remove('ar-hidden');
        arBtn.style.display = 'inline-flex';
        arBtn.onclick = () => {
          const nativeXrBtn = document.querySelector<HTMLButtonElement>('#XRButtonWrapper .XRButton');
          nativeXrBtn?.click();
        };
      }
      if (statusText) {
        statusText.textContent = 'WebXR AR Ready';
      }
      if (badgeEl) {
        badgeEl.title = capability.reason;
      }
    } else {
      if (arBtn) {
        arBtn.classList.add('ar-hidden');
        arBtn.style.display = 'none';
      }
      if (statusText) {
        statusText.textContent = 'Simulation Mode';
      }
      if (badgeEl) {
        badgeEl.title = `${capability.reason} Running interactive 3D desktop simulation.`;
      }
    }

    applyWebXRFallbackUI(capability);
  });

  // Real-Time Circular SVG Structural Integrity Gauge Component
  const stressHeatmapBtn = container.querySelector('#sim-btn-stress-heatmap') as HTMLElement;

  const gauge = new StructuralIntegrityGauge(viewportWrapper, mission, zones, {
    onToggleStressHeatmap: (enabled, report) => {
      viewer.setStressHeatmapMode(enabled, report);
      if (stressHeatmapBtn) {
        stressHeatmapBtn.className = enabled ? 'btn-aerospace' : 'btn-secondary';
        stressHeatmapBtn.textContent = `Stress Heatmap: ${enabled ? 'ON' : 'OFF'}`;
      }
    },
    onSelectZone: (zoneId) => {
      viewer.selectZone(zoneId);
    },
  });

  // Top HUD Stress Heatmap toggle button
  stressHeatmapBtn?.addEventListener('click', () => {
    const nextState = !viewer.stressHeatmapMode;
    viewer.setStressHeatmapMode(nextState, gauge.getReport());
    stressHeatmapBtn.className = nextState ? 'btn-aerospace' : 'btn-secondary';
    stressHeatmapBtn.textContent = `Stress Heatmap: ${nextState ? 'ON' : 'OFF'}`;

    // Synchronize button text inside gauge widget
    const gaugeBtn = container.querySelector('#gauge-btn-toggle-heatmap') as HTMLElement;
    if (gaugeBtn) {
      gaugeBtn.className = nextState ? 'btn-aerospace' : 'btn-secondary';
      gaugeBtn.innerHTML = `<span>${nextState ? '🔥 3D Stress Heatmap: ON' : '👁 View 3D Stress Heatmap'}</span>`;
    }
  });

  // Camera preset buttons
  container.querySelector('#cam-preset-orbital')?.addEventListener('click', () => viewer.setCameraPreset('orbital'));
  container.querySelector('#cam-preset-top')?.addEventListener('click', () => viewer.setCameraPreset('top'));
  container.querySelector('#cam-preset-interior')?.addEventListener('click', () => viewer.setCameraPreset('interior'));
  container.querySelector('#cam-preset-side')?.addEventListener('click', () => viewer.setCameraPreset('side'));

  // Cutaway button
  const cutawayBtn = container.querySelector('#sim-btn-cutaway') as HTMLElement;
  cutawayBtn?.addEventListener('click', () => {
    cutaway = !cutaway;
    viewer.setCutaway(cutaway);
    cutawayBtn.textContent = `Cutaway Hull: ${cutaway ? 'ON' : 'OFF'}`;
  });

  // Back to 2D
  container.querySelector('#sim-btn-back-2d')?.addEventListener('click', () => {
    viewer.dispose();
    gauge.dispose();
    appState.setTab('editor2d');
  });

  // Subscribe to state updates while in 3D simulator
  const unsubscribeState = appState.subscribe(() => {
    const curState = appState.getState();
    if (curState.currentTab === 'simulator3d') {
      gauge.updateData(curState.mission, curState.zones);
      viewer.syncZones(curState.zones);
    }
  });

  // Store cleanup
  (container as any)._cleanup3D = () => {
    unsubscribeState();
    gauge.dispose();
    viewer.dispose();
  };
}
