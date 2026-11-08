import { ZONE_TEMPLATES } from '../constants';
import { appState } from '../state';
import { HabitatZone, ZoneType } from '../types';

export function renderEditor2DView(container: HTMLElement) {
  const state = appState.getState();
  const { mission, zones, selectedZoneId, validationSummary, layoutScore } = state;

  const selectedZone = zones.find((z) => z.id === selectedZoneId);

  // Canvas scaling: 1 meter = 45 pixels at zoom 1.0
  const zoom = 1.0;
  const pixelsPerMeter = 42 * zoom;
  const canvasWidthMeters = mission.length;
  const canvasHeightMeters = mission.width;
  const canvasPixelWidth = Math.round(canvasWidthMeters * pixelsPerMeter);
  const canvasPixelHeight = Math.round(canvasHeightMeters * pixelsPerMeter);

  container.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 14px; padding: 14px 16px; flex: 1; max-width: 100%;">
      <!-- Top Control Header -->
      <div class="glass-panel" style="padding: 10px 16px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px;">
        <div style="display: flex; align-items: center; gap: 12px;">
          <h2 class="font-heading" style="margin: 0; font-size: 18px; font-weight: 700; color: #F5F8FF; display: flex; align-items: center; gap: 8px;">
            <span>2D HABITAT ARCHITECTURE EDITOR</span>
            <span style="font-size: 11px; font-weight: normal; color: var(--text-muted); font-family: monospace;">(${mission.length}m × ${mission.width}m ${mission.geometry.toUpperCase()})</span>
          </h2>

          <div style="display: flex; align-items: center; gap: 6px; margin-left: 8px;">
            <button id="editor-btn-undo" class="btn-secondary" style="padding: 4px 10px; font-size: 11px;" title="Undo (Ctrl+Z)">↶ Undo</button>
            <button id="editor-btn-redo" class="btn-secondary" style="padding: 4px 10px; font-size: 11px;" title="Redo (Ctrl+Y)">↷ Redo</button>
          </div>
        </div>

        <!-- Overlays & Quick Actions -->
        <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
          <!-- Grid Snap Pill -->
          <label style="display: flex; align-items: center; gap: 6px; font-size: 12px; cursor: pointer; color: var(--text-muted); background: rgba(15,27,51,0.8); padding: 4px 10px; border-radius: 6px; border: 1px solid rgba(40,123,255,0.2);">
            <input type="checkbox" id="toggle-grid-snap" ${state.gridSnap > 0 ? 'checked' : ''} style="cursor: pointer;" />
            <span>Grid Snap (${state.gridSnap}m)</span>
          </label>

          <!-- Evacuation Overlay Pill -->
          <label style="display: flex; align-items: center; gap: 6px; font-size: 12px; cursor: pointer; color: var(--text-muted); background: rgba(15,27,51,0.8); padding: 4px 10px; border-radius: 6px; border: 1px solid rgba(40,123,255,0.2);">
            <input type="checkbox" id="toggle-evac-overlay" ${state.showEvacuationOverlay ? 'checked' : ''} style="cursor: pointer;" />
            <span style="color: #35D69A;">Emergency Routes</span>
          </label>

          <!-- Noise Heatmap Pill -->
          <label style="display: flex; align-items: center; gap: 6px; font-size: 12px; cursor: pointer; color: var(--text-muted); background: rgba(15,27,51,0.8); padding: 4px 10px; border-radius: 6px; border: 1px solid rgba(40,123,255,0.2);">
            <input type="checkbox" id="toggle-noise-overlay" ${state.showNoiseOverlay ? 'checked' : ''} style="cursor: pointer;" />
            <span style="color: #FFAA42;">Noise Acoustics</span>
          </label>

          <button id="editor-btn-switch-3d" class="btn-aerospace" style="padding: 5px 12px; font-size: 11px;">
            <span>🌐 Switch to 3D Simulator</span>
          </button>
        </div>
      </div>

      <!-- Main Workspace: Left Palette + Canvas + Right Inspector -->
      <div style="display: flex; gap: 14px; flex: 1; min-height: 620px; flex-wrap: wrap;">
        <!-- Left: Zone Component Palette -->
        <div class="glass-panel" style="width: 240px; padding: 12px; display: flex; flex-direction: column; gap: 10px; flex-shrink: 0; max-height: 800px; overflow-y: auto;">
          <div style="font-size: 12px; font-weight: 700; color: #20DDF5; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid rgba(40,123,255,0.25); padding-bottom: 6px;">
            HABITAT MODULES (12)
          </div>
          <div style="font-size: 11px; color: var(--text-muted); line-height: 1.3;">
            Click any zone to add into the pressure vessel deck:
          </div>

          <div style="display: flex; flex-direction: column; gap: 6px;" id="zone-palette-list">
            ${Object.entries(ZONE_TEMPLATES)
              .map(([key, template]) => `
              <div 
                class="palette-zone-item" 
                data-type="${key}"
                style="
                  display: flex; 
                  align-items: center; 
                  gap: 8px; 
                  padding: 8px 10px; 
                  background: rgba(15, 27, 51, 0.7); 
                  border: 1px solid rgba(132, 147, 168, 0.2); 
                  border-left: 4px solid ${template.color}; 
                  border-radius: 6px; 
                  cursor: pointer; 
                  transition: all 0.15s ease;
                "
              >
                <div style="width: 10px; height: 10px; border-radius: 50%; background: ${template.color}; flex-shrink: 0;"></div>
                <div style="flex: 1; min-width: 0;">
                  <div style="font-size: 12px; font-weight: 600; color: #F5F8FF; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                    ${template.name}
                  </div>
                  <div style="font-size: 10px; color: var(--text-muted); display: flex; gap: 6px;">
                    <span>${template.width}×${template.length}m</span>
                    <span>•</span>
                    <span>${template.noiseEmission}dB</span>
                  </div>
                </div>
                <div style="font-size: 14px; color: var(--cyan); font-weight: bold;">+</div>
              </div>
            `)
              .join('')}
          </div>
        </div>

        <!-- Center: Interactive Deck Plan Canvas -->
        <div class="glass-panel" style="flex: 1; padding: 16px; display: flex; flex-direction: column; align-items: center; justify-content: flex-start; overflow: auto; min-width: 480px; position: relative;">
          <!-- Ruler & Scale Info -->
          <div style="width: 100%; display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; font-size: 11px; color: var(--text-muted); font-family: monospace;">
            <div>PRESSURE HULL BOUNDARY: ${mission.length}m × ${mission.width}m (${mission.geometry.toUpperCase()})</div>
            <div>SCALE: 1m = ${Math.round(pixelsPerMeter)}px</div>
          </div>

          <!-- The Canvas Container -->
          <div 
            id="editor-canvas-container"
            style="
              position: relative;
              width: ${canvasPixelWidth}px;
              height: ${canvasPixelHeight}px;
              background: #091224;
              border: 2px solid rgba(40, 123, 255, 0.6);
              border-radius: ${mission.geometry === 'cylindrical' ? '28px' : '10px'};
              box-shadow: 0 0 30px rgba(7, 11, 22, 0.9), inset 0 0 40px rgba(0, 0, 0, 0.7);
              overflow: hidden;
              user-select: none;
            "
            class="canvas-grid-pattern"
          >
            <!-- SVG Overlay for Emergency Evacuation Routes and Noise Gradient -->
            <svg 
              id="editor-canvas-svg"
              style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; z-index: 10;"
            >
              <defs>
                <marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="#35D69A" />
                </marker>
              </defs>

              <!-- Evacuation Route Arrows -->
              ${
                state.showEvacuationOverlay
                  ? validationSummary.emergencyRoutes
                      .map((route) => {
                        if (!route.pathWaypoints || route.pathWaypoints.length < 2) return '';
                        const pts = route.pathWaypoints
                          .map((pt) => `${pt.x * pixelsPerMeter},${pt.y * pixelsPerMeter}`)
                          .join(' ');
                        return `
                          <polyline 
                            points="${pts}" 
                            fill="none" 
                            stroke="${route.isReachable ? 'rgba(53, 214, 154, 0.8)' : 'rgba(255, 70, 95, 0.8)'}" 
                            stroke-width="2.5" 
                            stroke-dasharray="6,4" 
                            marker-end="url(#arrow)"
                          />
                        `;
                      })
                      .join('')
                  : ''
              }

              <!-- Noise Hazard Rings -->
              ${
                state.showNoiseOverlay
                  ? zones
                      .filter((z) => z.noiseEmission >= 65)
                      .map((z) => {
                        const cx = (z.x + z.width / 2) * pixelsPerMeter;
                        const cy = (z.y + z.length / 2) * pixelsPerMeter;
                        const r1 = 1.5 * pixelsPerMeter;
                        const r2 = 3.0 * pixelsPerMeter;
                        return `
                          <circle cx="${cx}" cy="${cy}" r="${r1}" fill="rgba(255, 170, 66, 0.08)" stroke="rgba(255, 170, 66, 0.4)" stroke-width="1.5" stroke-dasharray="4,4" />
                          <circle cx="${cx}" cy="${cy}" r="${r2}" fill="none" stroke="rgba(255, 170, 66, 0.2)" stroke-width="1" stroke-dasharray="3,3" />
                        `;
                      })
                      .join('')
                  : ''
              }
            </svg>

            <!-- Rendered Zones -->
            ${zones
              .map((zone) => {
                const isSelected = zone.id === selectedZoneId;
                const left = zone.x * pixelsPerMeter;
                const top = zone.y * pixelsPerMeter;
                const width = zone.width * pixelsPerMeter;
                const height = zone.length * pixelsPerMeter;

                // Check if this zone has conflicts
                const zoneConflicts = validationSummary.conflicts.filter(
                  (c) => c.zoneAId === zone.id || c.zoneBId === zone.id
                );
                const hasCriticalConflict = zoneConflicts.some((c) => c.severity === 'critical');
                const hasWarningConflict = zoneConflicts.some((c) => c.severity === 'warning');

                return `
                  <div 
                    class="canvas-zone-box ${isSelected ? 'selected' : ''}" 
                    data-zone-id="${zone.id}"
                    style="
                      position: absolute;
                      left: ${left}px;
                      top: ${top}px;
                      width: ${width}px;
                      height: ${height}px;
                      background: ${zone.color}22;
                      border: 2px solid ${zone.color};
                      border-radius: 6px;
                      display: flex;
                      flex-direction: column;
                      justify-content: space-between;
                      padding: 6px;
                      box-sizing: border-box;
                      backdrop-filter: blur(4px);
                      z-index: ${isSelected ? 30 : 15};
                    "
                  >
                    <!-- Zone Header -->
                    <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 4px;">
                      <div style="font-size: 11px; font-weight: 700; color: #F5F8FF; line-height: 1.1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                        ${zone.name}
                      </div>

                      <!-- Conflict Warning Badge -->
                      ${
                        hasCriticalConflict
                          ? `<span title="${zoneConflicts[0]?.message}" style="display: inline-block; padding: 1px 5px; border-radius: 4px; background: #FF465F; color: #fff; font-size: 9px; font-weight: bold; flex-shrink: 0; box-shadow: 0 0 8px rgba(255,70,95,0.8);">!</span>`
                          : hasWarningConflict
                          ? `<span title="${zoneConflicts[0]?.message}" style="display: inline-block; padding: 1px 5px; border-radius: 4px; background: #FFAA42; color: #000; font-size: 9px; font-weight: bold; flex-shrink: 0;">!</span>`
                          : ''
                      }
                    </div>

                    <!-- Zone Dimensions & dB -->
                    <div style="display: flex; justify-content: space-between; align-items: flex-end; font-size: 9px; color: rgba(245, 248, 255, 0.7); font-family: monospace;">
                      <span>${zone.width.toFixed(1)}m × ${zone.length.toFixed(1)}m</span>
                      <span style="color: ${zone.noiseEmission > 65 ? '#FFAA42' : 'inherit'}; font-weight: bold;">${zone.noiseEmission}dB</span>
                    </div>

                    <!-- Resize Handle (bottom-right) when selected -->
                    ${
                      isSelected
                        ? `
                      <div 
                        class="zone-resize-handle" 
                        data-zone-id="${zone.id}"
                        style="
                          position: absolute;
                          right: -4px;
                          bottom: -4px;
                          width: 12px;
                          height: 12px;
                          background: #20DDF5;
                          border: 1px solid #ffffff;
                          border-radius: 2px;
                          cursor: nwse-resize;
                          z-index: 40;
                        "
                      ></div>
                    `
                        : ''
                    }
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>

        <!-- Right: Selection Inspector & Validation Diagnostics -->
        <div class="glass-panel" style="width: 300px; padding: 14px; display: flex; flex-direction: column; gap: 14px; flex-shrink: 0; max-height: 800px; overflow-y: auto;">
          ${
            selectedZone
              ? `
            <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(40,123,255,0.25); padding-bottom: 8px;">
              <div style="font-size: 13px; font-weight: 700; color: #20DDF5; text-transform: uppercase;">ZONE INSPECTOR</div>
              <div style="display: flex; gap: 4px;">
                <button id="btn-duplicate-zone" class="btn-secondary" style="padding: 3px 8px; font-size: 11px;" title="Duplicate">⎘</button>
                <button id="btn-delete-zone" class="btn-secondary" style="padding: 3px 8px; font-size: 11px; color: var(--critical-red);" title="Delete">🗑</button>
              </div>
            </div>

            <!-- Edit Zone Form -->
            <div style="display: flex; flex-direction: column; gap: 10px;">
              <div>
                <label style="font-size: 11px; color: var(--text-muted); display: block; margin-bottom: 3px;">Zone Name</label>
                <input 
                  type="text" 
                  id="inspect-zone-name" 
                  value="${selectedZone.name}" 
                  style="width: 100%; background: #070B16; border: 1px solid rgba(40,123,255,0.4); border-radius: 6px; padding: 6px 10px; color: #fff; font-size: 12px;"
                />
              </div>

              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
                <div>
                  <label style="font-size: 11px; color: var(--text-muted); display: block; margin-bottom: 3px;">Width (m)</label>
                  <input 
                    type="number" 
                    id="inspect-zone-width" 
                    step="0.1" 
                    min="1.0" 
                    max="10.0" 
                    value="${selectedZone.width}" 
                    style="width: 100%; background: #070B16; border: 1px solid rgba(40,123,255,0.4); border-radius: 6px; padding: 6px 8px; color: #fff; font-size: 12px; font-family: monospace;"
                  />
                </div>
                <div>
                  <label style="font-size: 11px; color: var(--text-muted); display: block; margin-bottom: 3px;">Length (m)</label>
                  <input 
                    type="number" 
                    id="inspect-zone-length" 
                    step="0.1" 
                    min="1.0" 
                    max="10.0" 
                    value="${selectedZone.length}" 
                    style="width: 100%; background: #070B16; border: 1px solid rgba(40,123,255,0.4); border-radius: 6px; padding: 6px 8px; color: #fff; font-size: 12px; font-family: monospace;"
                  />
                </div>
              </div>

              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
                <div>
                  <label style="font-size: 11px; color: var(--text-muted); display: block; margin-bottom: 3px;">Pos X (m)</label>
                  <input 
                    type="number" 
                    id="inspect-zone-x" 
                    step="0.1" 
                    value="${selectedZone.x.toFixed(1)}" 
                    style="width: 100%; background: #070B16; border: 1px solid rgba(40,123,255,0.4); border-radius: 6px; padding: 6px 8px; color: #fff; font-size: 12px; font-family: monospace;"
                  />
                </div>
                <div>
                  <label style="font-size: 11px; color: var(--text-muted); display: block; margin-bottom: 3px;">Pos Y (m)</label>
                  <input 
                    type="number" 
                    id="inspect-zone-y" 
                    step="0.1" 
                    value="${selectedZone.y.toFixed(1)}" 
                    style="width: 100%; background: #070B16; border: 1px solid rgba(40,123,255,0.4); border-radius: 6px; padding: 6px 8px; color: #fff; font-size: 12px; font-family: monospace;"
                  />
                </div>
              </div>

              <div>
                <div style="display: flex; justify-content: space-between; font-size: 11px; margin-bottom: 3px;">
                  <span style="color: var(--text-muted);">Noise Emission</span>
                  <span id="inspect-noise-val" style="color: #FFAA42; font-family: monospace; font-weight: bold;">${selectedZone.noiseEmission} dB</span>
                </div>
                <input 
                  type="range" 
                  id="inspect-zone-noise" 
                  min="20" 
                  max="85" 
                  value="${selectedZone.noiseEmission}" 
                  style="width: 100%; accent-color: #FFAA42; cursor: pointer;"
                />
              </div>

              <div>
                <label style="font-size: 11px; color: var(--text-muted); display: block; margin-bottom: 3px;">Privacy Requirement</label>
                <select id="inspect-zone-privacy" style="width: 100%; background: #070B16; border: 1px solid rgba(40,123,255,0.4); border-radius: 6px; padding: 6px 8px; color: #fff; font-size: 12px;">
                  <option value="private" ${selectedZone.privacyLevel === 'private' ? 'selected' : ''}>Private (Sleep / Hygiene / Medical)</option>
                  <option value="semi-private" ${selectedZone.privacyLevel === 'semi-private' ? 'selected' : ''}>Semi-Private (Lab / Galley)</option>
                  <option value="public" ${selectedZone.privacyLevel === 'public' ? 'selected' : ''}>Public (Wardroom / Maintenance / Airlock)</option>
                </select>
              </div>

              <div style="padding: 10px; background: rgba(15,27,51,0.8); border: 1px solid rgba(40,123,255,0.2); border-radius: 6px; font-size: 11px; color: var(--text-muted); line-height: 1.4;">
                <div style="color: #20DDF5; font-weight: bold; margin-bottom: 2px;">Calculated Volume:</div>
                ${(selectedZone.width * selectedZone.length * selectedZone.height).toFixed(1)} m³ (${(selectedZone.width * selectedZone.length).toFixed(1)} m² floor area)
              </div>
            </div>
          `
              : `
            <div style="text-align: center; padding: 30px 10px; color: var(--text-muted); font-size: 12px;">
              <div style="font-size: 28px; margin-bottom: 8px;">◫</div>
              Select any compartment on the deck canvas to inspect dimensions, acoustic limits, and properties.
            </div>
          `
          }

          <!-- Live Score & Warnings Mini-Card -->
          <div style="margin-top: auto; padding: 12px; background: rgba(7,11,22,0.9); border: 1px solid rgba(40,123,255,0.3); border-radius: 8px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
              <span style="font-size: 11px; font-weight: bold; color: var(--text-muted);">FLIGHT READINESS</span>
              <span style="font-size: 16px; font-weight: 800; color: ${layoutScore.totalScore >= 80 ? 'var(--success-green)' : layoutScore.totalScore >= 60 ? 'var(--warning-orange)' : 'var(--critical-red)'}; font-family: monospace;">
                ${layoutScore.totalScore}/100
              </span>
            </div>

            <div style="font-size: 11px; color: var(--text-muted);">
              ${validationSummary.criticalConflictsCount > 0 ? `<span style="color: var(--critical-red); font-weight: bold;">⚠ ${validationSummary.criticalConflictsCount} Critical Conflict(s)</span>` : `<span style="color: var(--success-green);">✓ Zero critical collisions</span>`}
            </div>

            <button id="editor-btn-view-validation" class="btn-aerospace" style="width: 100%; justify-content: center; margin-top: 8px; padding: 6px 10px; font-size: 11px;">
              View Full Validation Report →
            </button>
          </div>
        </div>
      </div>
    </div>
  `;

  // --- Attach Interactive Event Handlers ---

  // 1. Zone Palette click to add
  const paletteItems = container.querySelectorAll('.palette-zone-item');
  paletteItems.forEach((item) => {
    item.addEventListener('click', () => {
      const type = item.getAttribute('data-type') as ZoneType;
      const template = ZONE_TEMPLATES[type];
      if (template) {
        // Place in available coordinate
        const newZone: HabitatZone = {
          ...template,
          id: `zone_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          x: 1.0,
          y: 1.0,
        };
        appState.addZone(newZone);
      }
    });
  });

  // 2. Select zone & Drag handling
  const canvasContainer = container.querySelector('#editor-canvas-container') as HTMLElement;
  const zoneBoxes = container.querySelectorAll('.canvas-zone-box');

  zoneBoxes.forEach((box) => {
    box.addEventListener('mousedown', (e: Event) => {
      const mouseEvent = e as MouseEvent;
      // If clicking resize handle, do not drag
      if ((mouseEvent.target as HTMLElement).classList.contains('zone-resize-handle')) {
        return;
      }
      mouseEvent.stopPropagation();
      const zoneId = box.getAttribute('data-zone-id');
      if (zoneId) {
        appState.selectZone(zoneId);

        const currentZone = appState.getState().zones.find((z) => z.id === zoneId);
        if (!currentZone) return;

        const startMouseX = mouseEvent.clientX;
        const startMouseY = mouseEvent.clientY;
        const startZoneX = currentZone.x;
        const startZoneY = currentZone.y;
        const snap = appState.getState().gridSnap;

        const onMouseMove = (moveEvent: MouseEvent) => {
          const deltaX = (moveEvent.clientX - startMouseX) / pixelsPerMeter;
          const deltaY = (moveEvent.clientY - startMouseY) / pixelsPerMeter;

          let newX = startZoneX + deltaX;
          let newY = startZoneY + deltaY;

          if (snap > 0) {
            newX = Math.round(newX / snap) * snap;
            newY = Math.round(newY / snap) * snap;
          }

          // Bound inside canvas
          newX = Math.max(0, Math.min(mission.length - currentZone.width, newX));
          newY = Math.max(0, Math.min(mission.width - currentZone.length, newY));

          appState.updateZone(zoneId, { x: Math.round(newX * 10) / 10, y: Math.round(newY * 10) / 10 });
        };

        const onMouseUp = () => {
          window.removeEventListener('mousemove', onMouseMove);
          window.removeEventListener('mouseup', onMouseUp);
        };

        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mouseup', onMouseUp);
      }
    });
  });

  // 3. Resize Handle
  const resizeHandles = container.querySelectorAll('.zone-resize-handle');
  resizeHandles.forEach((handle) => {
    handle.addEventListener('mousedown', (e: Event) => {
      const mouseEvent = e as MouseEvent;
      mouseEvent.stopPropagation();
      const zoneId = handle.getAttribute('data-zone-id');
      if (!zoneId) return;

      const currentZone = appState.getState().zones.find((z) => z.id === zoneId);
      if (!currentZone) return;

      const startMouseX = mouseEvent.clientX;
      const startMouseY = mouseEvent.clientY;
      const startW = currentZone.width;
      const startL = currentZone.length;
      const snap = appState.getState().gridSnap;

      const onMouseMove = (moveEvent: MouseEvent) => {
        const deltaW = (moveEvent.clientX - startMouseX) / pixelsPerMeter;
        const deltaL = (moveEvent.clientY - startMouseY) / pixelsPerMeter;

        let newW = Math.max(1.0, startW + deltaW);
        let newL = Math.max(1.0, startL + deltaL);

        if (snap > 0) {
          newW = Math.round(newW / snap) * snap;
          newL = Math.round(newL / snap) * snap;
        }

        appState.updateZone(zoneId, { width: Math.round(newW * 10) / 10, length: Math.round(newL * 10) / 10 });
      };

      const onMouseUp = () => {
        window.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('mouseup', onMouseUp);
      };

      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);
    });
  });

  // 4. Click canvas background to deselect
  canvasContainer?.addEventListener('mousedown', (e) => {
    if (e.target === canvasContainer) {
      appState.selectZone(null);
    }
  });

  // 5. Inspector fields
  if (selectedZone) {
    const nameInput = container.querySelector('#inspect-zone-name') as HTMLInputElement;
    nameInput?.addEventListener('input', () => {
      appState.updateZone(selectedZone.id, { name: nameInput.value });
    });

    const wInput = container.querySelector('#inspect-zone-width') as HTMLInputElement;
    wInput?.addEventListener('change', () => {
      appState.updateZone(selectedZone.id, { width: parseFloat(wInput.value) || selectedZone.width });
    });

    const lInput = container.querySelector('#inspect-zone-length') as HTMLInputElement;
    lInput?.addEventListener('change', () => {
      appState.updateZone(selectedZone.id, { length: parseFloat(lInput.value) || selectedZone.length });
    });

    const xInput = container.querySelector('#inspect-zone-x') as HTMLInputElement;
    xInput?.addEventListener('change', () => {
      appState.updateZone(selectedZone.id, { x: parseFloat(xInput.value) || selectedZone.x });
    });

    const yInput = container.querySelector('#inspect-zone-y') as HTMLInputElement;
    yInput?.addEventListener('change', () => {
      appState.updateZone(selectedZone.id, { y: parseFloat(yInput.value) || selectedZone.y });
    });

    const noiseInput = container.querySelector('#inspect-zone-noise') as HTMLInputElement;
    const noiseVal = container.querySelector('#inspect-noise-val');
    noiseInput?.addEventListener('input', () => {
      const val = parseInt(noiseInput.value);
      if (noiseVal) noiseVal.textContent = `${val} dB`;
      appState.updateZone(selectedZone.id, { noiseEmission: val });
    });

    const privacySelect = container.querySelector('#inspect-zone-privacy') as HTMLSelectElement;
    privacySelect?.addEventListener('change', () => {
      appState.updateZone(selectedZone.id, { privacyLevel: privacySelect.value as any });
    });

    const delBtn = container.querySelector('#btn-delete-zone');
    delBtn?.addEventListener('click', () => {
      appState.deleteZone(selectedZone.id);
    });

    const dupBtn = container.querySelector('#btn-duplicate-zone');
    dupBtn?.addEventListener('click', () => {
      appState.duplicateZone(selectedZone.id);
    });
  }

  // 6. Header Actions & Overlays
  container.querySelector('#editor-btn-undo')?.addEventListener('click', () => appState.undo());
  container.querySelector('#editor-btn-redo')?.addEventListener('click', () => appState.redo());

  const gridToggle = container.querySelector('#toggle-grid-snap') as HTMLInputElement;
  gridToggle?.addEventListener('change', () => {
    appState.setGridSnap(gridToggle.checked ? 0.5 : 0);
  });

  const evacToggle = container.querySelector('#toggle-evac-overlay') as HTMLInputElement;
  evacToggle?.addEventListener('change', () => {
    appState.setOverlayToggle('showEvacuationOverlay', evacToggle.checked);
  });

  const noiseToggle = container.querySelector('#toggle-noise-overlay') as HTMLInputElement;
  noiseToggle?.addEventListener('change', () => {
    appState.setOverlayToggle('showNoiseOverlay', noiseToggle.checked);
  });

  container.querySelector('#editor-btn-switch-3d')?.addEventListener('click', () => {
    appState.setTab('simulator3d');
  });

  container.querySelector('#editor-btn-view-validation')?.addEventListener('click', () => {
    appState.setTab('validation');
  });
}
