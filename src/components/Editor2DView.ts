import { ZONE_TEMPLATES, TEMPLATE_CATEGORIES } from '../constants.ts';
import { appState } from '../state.ts';
import { HabitatZone, ZoneType } from '../types.ts';
import { showToast } from '../utils/toast.ts';

// Module-level UI filter state preserved across renders
let activeCategoryFilter = 'all';
let activeSearchQuery = '';

export function renderEditor2DView(container: HTMLElement) {
  const state = appState.getState();
  const { mission, zones, selectedZoneId, validationSummary, layoutScore } = state;

  const selectedZone = zones.find((z) => z.id === selectedZoneId);

  // Canvas scaling: 1 meter = 42 pixels at zoom 1.0
  const zoom = 1.0;
  const pixelsPerMeter = 42 * zoom;
  const canvasWidthMeters = mission.length;
  const canvasHeightMeters = mission.width;
  const canvasPixelWidth = Math.round(canvasWidthMeters * pixelsPerMeter);
  const canvasPixelHeight = Math.round(canvasHeightMeters * pixelsPerMeter);

  const allTemplates = Object.entries(ZONE_TEMPLATES);

  // Filter templates based on active category and search
  const filteredTemplates = allTemplates.filter(([key, template]) => {
    const matchesCategory =
      activeCategoryFilter === 'all' ||
      template.category === activeCategoryFilter ||
      (activeCategoryFilter === 'science' && (template.type === 'research_lab' || template.type === 'hydroponics')) ||
      (activeCategoryFilter === 'crew' && (template.category === 'crew' || template.type === 'crew_quarters' || template.type === 'sleeping')) ||
      (activeCategoryFilter === 'utility' && (template.category === 'utility' || template.type === 'reactor_core' || template.type === 'life_support'));

    const query = activeSearchQuery.trim().toLowerCase();
    const matchesSearch =
      !query ||
      template.name.toLowerCase().includes(query) ||
      key.toLowerCase().includes(query) ||
      template.category.toLowerCase().includes(query) ||
      (template.notes && template.notes.toLowerCase().includes(query));

    return matchesCategory && matchesSearch;
  });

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

      <!-- Main Workspace: Left Template Library + Center Canvas + Right Inspector -->
      <div style="display: flex; gap: 14px; flex: 1; min-height: 640px; flex-wrap: wrap;">
        
        <!-- Left: Pre-Configured Zone Template Library -->
        <div class="glass-panel" style="width: 280px; padding: 14px; display: flex; flex-direction: column; gap: 10px; flex-shrink: 0; max-height: 820px; overflow-y: auto;">
          <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(40,123,255,0.25); padding-bottom: 8px;">
            <div style="font-size: 12px; font-weight: 700; color: #20DDF5; text-transform: uppercase; letter-spacing: 0.5px; display: flex; align-items: center; gap: 6px;">
              <span>MODULE TEMPLATES</span>
            </div>
            <span id="template-count-badge" style="font-size: 10px; padding: 2px 7px; background: rgba(32,221,245,0.12); border: 1px solid rgba(32,221,245,0.3); border-radius: 10px; color: #20DDF5; font-family: monospace;">
              ${filteredTemplates.length} / ${allTemplates.length}
            </span>
          </div>

          <!-- Drag and Drop Guidance Pill -->
          <div style="font-size: 10.5px; color: #20DDF5; background: rgba(32,221,245,0.08); border: 1px dashed rgba(32,221,245,0.35); border-radius: 6px; padding: 6px 10px; display: flex; align-items: center; gap: 6px; line-height: 1.3;">
            <span style="font-size: 13px; font-weight: bold;">⠿</span>
            <span>Drag any module directly onto the canvas, or click <strong>+</strong> to add.</span>
          </div>

          <!-- Search Filter Input -->
          <div style="position: relative;">
            <input 
              type="text" 
              id="template-search-input" 
              value="${activeSearchQuery}"
              placeholder="Search (e.g. Hydro, Reactor, Crew)..." 
              style="width: 100%; padding: 6px 10px 6px 28px; background: rgba(7, 11, 22, 0.85); border: 1px solid rgba(40, 123, 255, 0.35); border-radius: 6px; font-size: 11px; color: #fff; outline: none; transition: border-color 0.2s;"
            />
            <span style="position: absolute; left: 8px; top: 6px; font-size: 11px; color: var(--text-muted); pointer-events: none;">🔍</span>
            ${
              activeSearchQuery
                ? `<button id="btn-clear-search" style="position: absolute; right: 6px; top: 4px; background: none; border: none; color: var(--text-muted); cursor: pointer; font-size: 12px;">✕</button>`
                : ''
            }
          </div>

          <!-- Category Filter Pills -->
          <div style="display: flex; gap: 4px; flex-wrap: wrap; margin-bottom: 2px;" id="template-category-pills">
            ${TEMPLATE_CATEGORIES.map(
              (cat) => `
              <button 
                class="template-category-pill ${activeCategoryFilter === cat.id ? 'active' : ''}" 
                data-category="${cat.id}"
                style="
                  font-size: 10px; 
                  padding: 3px 7px; 
                  border-radius: 12px; 
                  background: rgba(15, 27, 51, 0.65); 
                  border: 1px solid rgba(40, 123, 255, 0.25); 
                  color: ${activeCategoryFilter === cat.id ? '#ffffff' : 'var(--text-muted)'};
                "
              >
                ${cat.label}
              </button>
            `
            ).join('')}
          </div>

          <!-- Templates Cards List -->
          <div style="display: flex; flex-direction: column; gap: 8px;" id="zone-palette-list">
            ${
              filteredTemplates.length > 0
                ? filteredTemplates
                    .map(([key, template]) => `
                <div 
                  class="palette-zone-item" 
                  data-type="${key}"
                  draggable="true"
                  title="Drag and drop onto canvas: ${template.name}"
                  style="
                    display: flex; 
                    align-items: stretch; 
                    gap: 8px; 
                    padding: 8px 10px; 
                    background: rgba(15, 27, 51, 0.7); 
                    border: 1px solid rgba(132, 147, 168, 0.2); 
                    border-left: 4px solid ${template.color}; 
                    border-radius: 6px; 
                    cursor: grab;
                    position: relative;
                  "
                >
                  <!-- Drag Grip -->
                  <div style="display: flex; align-items: center; justify-content: center; color: rgba(245,248,255,0.4); font-size: 13px; flex-shrink: 0;" title="Drag handle">
                    ⠿
                  </div>

                  <!-- Template Info -->
                  <div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px;">
                    <div style="display: flex; align-items: center; justify-content: space-between; gap: 4px;">
                      <span style="font-size: 12px; font-weight: 700; color: #F5F8FF; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                        ${template.name}
                      </span>
                      <span style="font-size: 9px; padding: 1px 4px; border-radius: 3px; background: ${template.color}22; color: ${template.color}; border: 1px solid ${template.color}40; text-transform: uppercase; font-weight: bold; flex-shrink: 0;">
                        ${template.category}
                      </span>
                    </div>

                    <!-- Metrics -->
                    <div style="font-size: 10px; color: var(--text-muted); display: flex; align-items: center; gap: 6px; font-family: monospace;">
                      <span>${template.width}×${template.length}m</span>
                      <span>•</span>
                      <span style="color: ${template.noiseEmission > 65 ? '#FFAA42' : 'inherit'};">${template.noiseEmission}dB</span>
                      <span>•</span>
                      <span>Cap: ${template.occupancy}</span>
                    </div>

                    <!-- Quick Engineering Note snippet -->
                    ${
                      template.notes
                        ? `
                      <div style="font-size: 9.5px; color: rgba(245,248,255,0.55); line-height: 1.25; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${template.notes}">
                        ${template.notes}
                      </div>
                    `
                        : ''
                    }
                  </div>

                  <!-- Quick Add Button -->
                  <button 
                    class="palette-add-btn" 
                    data-type="${key}"
                    title="Click to add onto deck plan"
                    style="
                      background: rgba(32, 221, 245, 0.12); 
                      border: 1px solid rgba(32, 221, 245, 0.35); 
                      color: #20DDF5; 
                      border-radius: 4px; 
                      width: 24px; 
                      height: 24px; 
                      display: flex; 
                      align-items: center; 
                      justify-content: center; 
                      cursor: pointer; 
                      font-size: 14px; 
                      font-weight: bold;
                      align-self: center;
                      flex-shrink: 0;
                      transition: background 0.15s;
                    "
                  >
                    +
                  </button>
                </div>
              `)
                    .join('')
                : `
              <div style="text-align: center; padding: 28px 10px; color: var(--text-muted); font-size: 11px;">
                No habitat modules match "<em>${activeSearchQuery}</em>".
                <div style="margin-top: 8px;">
                  <button id="btn-reset-filters" class="btn-secondary" style="font-size: 10px; padding: 3px 8px;">Reset Filters</button>
                </div>
              </div>
            `
            }
          </div>
        </div>

        <!-- Center: Interactive Deck Plan Canvas & Dropzone -->
        <div class="glass-panel" style="flex: 1; padding: 16px; display: flex; flex-direction: column; align-items: center; justify-content: flex-start; overflow: auto; min-width: 480px; position: relative;">
          <!-- Ruler & Scale Info -->
          <div style="width: 100%; display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; font-size: 11px; color: var(--text-muted); font-family: monospace;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <span>PRESSURE HULL BOUNDARY: ${mission.length}m × ${mission.width}m (${mission.geometry.toUpperCase()})</span>
              <span style="color: #20DDF5; background: rgba(32,221,245,0.1); padding: 1px 6px; border-radius: 3px;">DRAG & DROP ACTIVE</span>
            </div>
            <div>SCALE: 1m = ${Math.round(pixelsPerMeter)}px</div>
          </div>

          <!-- The Canvas Container (Drop Target) -->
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
              transition: border-color 0.2s ease, box-shadow 0.2s ease;
            "
            class="canvas-grid-pattern"
          >
            <!-- Drop Ghost Overlay (visible during drag) -->
            <div 
              id="editor-canvas-drag-ghost" 
              style="
                display: none; 
                position: absolute; 
                border: 2px dashed #20DDF5; 
                background: rgba(32, 221, 245, 0.15); 
                border-radius: 6px; 
                pointer-events: none; 
                z-index: 50;
                box-shadow: 0 0 20px rgba(32, 221, 245, 0.35);
              "
            >
              <div id="drag-ghost-label" style="position: absolute; top: 4px; left: 6px; font-size: 10px; font-weight: 700; color: #20DDF5; font-family: monospace;">
                DROP MODULE
              </div>
            </div>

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
        <div class="glass-panel" style="width: 300px; padding: 14px; display: flex; flex-direction: column; gap: 14px; flex-shrink: 0; max-height: 820px; overflow-y: auto;">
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

  // Helper to add a zone from a template key with position
  const placeTemplateOnCanvas = (typeKey: ZoneType, targetX?: number, targetY?: number) => {
    const template = ZONE_TEMPLATES[typeKey];
    if (!template) return;

    let posX = targetX !== undefined ? targetX : 1.0;
    let posY = targetY !== undefined ? targetY : 1.0;

    // Apply grid snap
    const snap = appState.getState().gridSnap;
    if (snap > 0) {
      posX = Math.round(posX / snap) * snap;
      posY = Math.round(posY / snap) * snap;
    }

    // Clamp inside pressure hull
    posX = Math.max(0, Math.min(mission.length - template.width, posX));
    posY = Math.max(0, Math.min(mission.width - template.length, posY));
    posX = Math.round(posX * 10) / 10;
    posY = Math.round(posY * 10) / 10;

    const newZone: HabitatZone = {
      ...template,
      id: `zone_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      x: posX,
      y: posY,
    };

    appState.addZone(newZone);
    appState.selectZone(newZone.id);
    showToast(`Deployed ${template.name} at (${posX.toFixed(1)}m, ${posY.toFixed(1)}m)`, 'success');
  };

  // 1. Template Library: Search & Category Filter Listeners
  const searchInput = container.querySelector('#template-search-input') as HTMLInputElement;
  searchInput?.addEventListener('input', () => {
    activeSearchQuery = searchInput.value;
    renderEditor2DView(container);
    // Refocus search input and keep cursor position
    const newSearch = container.querySelector('#template-search-input') as HTMLInputElement;
    if (newSearch) {
      newSearch.focus();
      newSearch.setSelectionRange(newSearch.value.length, newSearch.value.length);
    }
  });

  container.querySelector('#btn-clear-search')?.addEventListener('click', () => {
    activeSearchQuery = '';
    renderEditor2DView(container);
  });

  const categoryPills = container.querySelectorAll('.template-category-pill');
  categoryPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      const cat = pill.getAttribute('data-category') || 'all';
      activeCategoryFilter = cat;
      renderEditor2DView(container);
    });
  });

  container.querySelector('#btn-reset-filters')?.addEventListener('click', () => {
    activeCategoryFilter = 'all';
    activeSearchQuery = '';
    renderEditor2DView(container);
  });

  // 2. Drag-and-Drop from Template Library onto Canvas
  const canvasContainer = container.querySelector('#editor-canvas-container') as HTMLElement;
  const dragGhost = container.querySelector('#editor-canvas-drag-ghost') as HTMLElement;
  const dragGhostLabel = container.querySelector('#drag-ghost-label') as HTMLElement;

  const paletteItems = container.querySelectorAll<HTMLElement>('.palette-zone-item');
  paletteItems.forEach((item) => {
    // A. Drag Start on Template Card
    item.addEventListener('dragstart', (e: Event) => {
      const dragEvent = e as DragEvent;
      const type = item.getAttribute('data-type') as ZoneType;
      if (!type) return;

      item.classList.add('dragging');
      if (dragEvent.dataTransfer) {
        dragEvent.dataTransfer.setData('text/plain', type);
        dragEvent.dataTransfer.setData('application/x-habitat-template', type);
        dragEvent.dataTransfer.effectAllowed = 'copy';
      }
    });

    item.addEventListener('dragend', () => {
      item.classList.remove('dragging');
      canvasContainer?.classList.remove('drop-target-active');
      if (dragGhost) dragGhost.style.display = 'none';
    });

    // B. Alternative Click on + button or card to add
    const addBtn = item.querySelector('.palette-add-btn');
    addBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      const type = item.getAttribute('data-type') as ZoneType;
      // Stagger slightly away from (1, 1) if occupied
      const existingAtOrigin = state.zones.some((z) => Math.abs(z.x - 1.0) < 0.5 && Math.abs(z.y - 1.0) < 0.5);
      const targetX = existingAtOrigin ? 2.5 : 1.0;
      const targetY = existingAtOrigin ? 2.5 : 1.0;
      placeTemplateOnCanvas(type, targetX, targetY);
    });

    item.addEventListener('click', (e) => {
      // If clicking inside add button, already handled
      if ((e.target as HTMLElement).closest('.palette-add-btn')) return;
      const type = item.getAttribute('data-type') as ZoneType;
      const existingAtOrigin = state.zones.some((z) => Math.abs(z.x - 1.0) < 0.5 && Math.abs(z.y - 1.0) < 0.5);
      const targetX = existingAtOrigin ? 2.5 : 1.0;
      const targetY = existingAtOrigin ? 2.5 : 1.0;
      placeTemplateOnCanvas(type, targetX, targetY);
    });
  });

  // 3. Canvas Container Drop Target Listeners
  if (canvasContainer) {
    canvasContainer.addEventListener('dragenter', (e: DragEvent) => {
      e.preventDefault();
      canvasContainer.classList.add('drop-target-active');
    });

    canvasContainer.addEventListener('dragover', (e: DragEvent) => {
      e.preventDefault();
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = 'copy';
      }
      canvasContainer.classList.add('drop-target-active');

      // Update interactive drag ghost position
      if (dragGhost) {
        const rect = canvasContainer.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        // Try to read type or default to 2.4m x 2.2m ghost
        const ghostWidthPx = 2.4 * pixelsPerMeter;
        const ghostHeightPx = 2.2 * pixelsPerMeter;

        let ghostX = mouseX - ghostWidthPx / 2;
        let ghostY = mouseY - ghostHeightPx / 2;

        const snap = appState.getState().gridSnap;
        if (snap > 0) {
          const snapPx = snap * pixelsPerMeter;
          ghostX = Math.round(ghostX / snapPx) * snapPx;
          ghostY = Math.round(ghostY / snapPx) * snapPx;
        }

        ghostX = Math.max(0, Math.min(canvasPixelWidth - ghostWidthPx, ghostX));
        ghostY = Math.max(0, Math.min(canvasPixelHeight - ghostHeightPx, ghostY));

        dragGhost.style.display = 'block';
        dragGhost.style.left = `${ghostX}px`;
        dragGhost.style.top = `${ghostY}px`;
        dragGhost.style.width = `${ghostWidthPx}px`;
        dragGhost.style.height = `${ghostHeightPx}px`;

        const metersX = (ghostX / pixelsPerMeter).toFixed(1);
        const metersY = (ghostY / pixelsPerMeter).toFixed(1);
        if (dragGhostLabel) {
          dragGhostLabel.textContent = `(${metersX}m, ${metersY}m)`;
        }
      }
    });

    canvasContainer.addEventListener('dragleave', (e: DragEvent) => {
      // Only remove if leaving canvas container itself
      if (!canvasContainer.contains(e.relatedTarget as Node)) {
        canvasContainer.classList.remove('drop-target-active');
        if (dragGhost) dragGhost.style.display = 'none';
      }
    });

    canvasContainer.addEventListener('drop', (e: DragEvent) => {
      e.preventDefault();
      canvasContainer.classList.remove('drop-target-active');
      if (dragGhost) dragGhost.style.display = 'none';

      const type = (e.dataTransfer?.getData('application/x-habitat-template') ||
        e.dataTransfer?.getData('text/plain')) as ZoneType;

      if (!type || !ZONE_TEMPLATES[type]) {
        return;
      }

      const template = ZONE_TEMPLATES[type];
      const rect = canvasContainer.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      // Drop centered on mouse pointer
      const targetMetersX = mouseX / pixelsPerMeter - template.width / 2;
      const targetMetersY = mouseY / pixelsPerMeter - template.length / 2;

      placeTemplateOnCanvas(type, targetMetersX, targetMetersY);
    });
  }

  // 4. Existing Select zone & Canvas Move Dragging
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

  // 5. Resize Handle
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

  // 6. Click canvas background to deselect
  canvasContainer?.addEventListener('mousedown', (e) => {
    if (e.target === canvasContainer) {
      appState.selectZone(null);
    }
  });

  // 7. Inspector fields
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

  // 8. Header Actions & Overlays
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
