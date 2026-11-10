import { MISSION_PRESETS } from '../constants.ts';
import { appState } from '../state.ts';
import { HabitatGeometryType, MissionType } from '../types.ts';

export function renderMissionConfigView(container: HTMLElement) {
  const state = appState.getState();
  const { mission, validationSummary } = state;

  container.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 16px; padding: 14px 16px; max-width: 1000px; margin: 0 auto; width: 100%;">
      <!-- Header -->
      <div class="glass-panel" style="padding: 16px 20px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
        <div>
          <h2 class="font-heading" style="margin: 0; font-size: 20px; font-weight: 700; color: #F5F8FF;">
            MISSION & PRESSURE HULL CONFIGURATION
          </h2>
          <div style="font-size: 12px; color: var(--text-muted); margin-top: 2px;">
            Define mission parameters, astronaut complement, hull geometry, and safety exit requirements.
          </div>
        </div>

        <!-- Presets quick-load -->
        <div style="display: flex; align-items: center; gap: 8px;">
          <span style="font-size: 11px; color: var(--text-muted);">Quick Presets:</span>
          <select id="config-preset-select" style="background: #070B16; border: 1px solid rgba(40,123,255,0.4); border-radius: 6px; padding: 6px 10px; color: #fff; font-size: 12px;">
            <option value="">-- Choose Canonical Profile --</option>
            ${MISSION_PRESETS.map((p) => `<option value="${p.id}" ${p.id === mission.id ? 'selected' : ''}>${p.name}</option>`).join('')}
          </select>
        </div>
      </div>

      <!-- Config Form & Live Calculations Grid -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 16px;">
        <!-- Left: Form inputs -->
        <div class="glass-panel" style="padding: 20px; display: flex; flex-direction: column; gap: 14px;">
          <div style="font-size: 13px; font-weight: 700; color: #20DDF5; text-transform: uppercase; border-bottom: 1px solid rgba(40,123,255,0.25); padding-bottom: 6px;">
            1. FLIGHT PROFILE PARAMETERS
          </div>

          <div>
            <label style="font-size: 11px; color: var(--text-muted); display: block; margin-bottom: 4px;">Mission Title</label>
            <input 
              type="text" 
              id="cfg-name" 
              value="${mission.name}" 
              style="width: 100%; background: #070B16; border: 1px solid rgba(40,123,255,0.4); border-radius: 6px; padding: 8px 12px; color: #fff; font-size: 13px;"
            />
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
            <div>
              <label style="font-size: 11px; color: var(--text-muted); display: block; margin-bottom: 4px;">Crew Complement</label>
              <input 
                type="number" 
                id="cfg-crew" 
                min="1" 
                max="24" 
                value="${mission.crewSize}" 
                style="width: 100%; background: #070B16; border: 1px solid rgba(40,123,255,0.4); border-radius: 6px; padding: 8px 12px; color: #fff; font-size: 13px; font-family: monospace;"
              />
            </div>
            <div>
              <label style="font-size: 11px; color: var(--text-muted); display: block; margin-bottom: 4px;">Mission Duration (Days)</label>
              <input 
                type="number" 
                id="cfg-duration" 
                min="7" 
                max="1200" 
                value="${mission.durationDays}" 
                style="width: 100%; background: #070B16; border: 1px solid rgba(40,123,255,0.4); border-radius: 6px; padding: 8px 12px; color: #fff; font-size: 13px; font-family: monospace;"
              />
            </div>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
            <div>
              <label style="font-size: 11px; color: var(--text-muted); display: block; margin-bottom: 4px;">Mission Class</label>
              <select id="cfg-mission-type" style="width: 100%; background: #070B16; border: 1px solid rgba(40,123,255,0.4); border-radius: 6px; padding: 8px 10px; color: #fff; font-size: 12px;">
                <option value="MARS_TRANSIT" ${mission.missionType === 'MARS_TRANSIT' ? 'selected' : ''}>Mars Transit (Deep Space)</option>
                <option value="LUNAR_GATEWAY" ${mission.missionType === 'LUNAR_GATEWAY' ? 'selected' : ''}>Lunar Gateway / Artemis</option>
                <option value="LEO_STATION" ${mission.missionType === 'LEO_STATION' ? 'selected' : ''}>LEO Commercial Science</option>
                <option value="DEEP_SPACE_OUTPOST" ${mission.missionType === 'DEEP_SPACE_OUTPOST' ? 'selected' : ''}>Deep Space Outpost</option>
              </select>
            </div>
            <div>
              <label style="font-size: 11px; color: var(--text-muted); display: block; margin-bottom: 4px;">Hull Geometry</label>
              <select id="cfg-geometry" style="width: 100%; background: #070B16; border: 1px solid rgba(40,123,255,0.4); border-radius: 6px; padding: 8px 10px; color: #fff; font-size: 12px;">
                <option value="cylindrical" ${mission.geometry === 'cylindrical' ? 'selected' : ''}>Cylindrical Pressure Vessel</option>
                <option value="rectangular" ${mission.geometry === 'rectangular' ? 'selected' : ''}>Rectangular Inflatable</option>
                <option value="circular" ${mission.geometry === 'circular' ? 'selected' : ''}>Centrifuge Circular Torus</option>
                <option value="polygon" ${mission.geometry === 'polygon' ? 'selected' : ''}>Modular Hexagonal</option>
              </select>
            </div>
          </div>

          <div style="font-size: 13px; font-weight: 700; color: #20DDF5; text-transform: uppercase; border-bottom: 1px solid rgba(40,123,255,0.25); padding-bottom: 6px; margin-top: 10px;">
            2. PRESSURE HULL PHYSICAL BOUNDS (METERS)
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px;">
            <div>
              <label style="font-size: 11px; color: var(--text-muted); display: block; margin-bottom: 4px;">Length (m)</label>
              <input 
                type="number" 
                id="cfg-length" 
                step="0.5" 
                min="4" 
                max="30" 
                value="${mission.length}" 
                style="width: 100%; background: #070B16; border: 1px solid rgba(40,123,255,0.4); border-radius: 6px; padding: 8px 10px; color: #fff; font-size: 13px; font-family: monospace;"
              />
            </div>
            <div>
              <label style="font-size: 11px; color: var(--text-muted); display: block; margin-bottom: 4px;">Width / Diam (m)</label>
              <input 
                type="number" 
                id="cfg-width" 
                step="0.5" 
                min="3" 
                max="25" 
                value="${mission.width}" 
                style="width: 100%; background: #070B16; border: 1px solid rgba(40,123,255,0.4); border-radius: 6px; padding: 8px 10px; color: #fff; font-size: 13px; font-family: monospace;"
              />
            </div>
            <div>
              <label style="font-size: 11px; color: var(--text-muted); display: block; margin-bottom: 4px;">Ceiling Height (m)</label>
              <input 
                type="number" 
                id="cfg-height" 
                step="0.1" 
                min="2.0" 
                max="4.5" 
                value="${mission.height}" 
                style="width: 100%; background: #070B16; border: 1px solid rgba(40,123,255,0.4); border-radius: 6px; padding: 8px 10px; color: #fff; font-size: 13px; font-family: monospace;"
              />
            </div>
          </div>

          <div>
            <label style="font-size: 11px; color: var(--text-muted); display: block; margin-bottom: 4px;">Mandatory Emergency Airlocks / Exits</label>
            <input 
              type="number" 
              id="cfg-exits" 
              min="1" 
              max="6" 
              value="${mission.emergencyExitsCount}" 
              style="width: 100%; background: #070B16; border: 1px solid rgba(40,123,255,0.4); border-radius: 6px; padding: 8px 12px; color: #fff; font-size: 13px; font-family: monospace;"
            />
          </div>

          <button id="cfg-btn-save" class="btn-aerospace" style="width: 100%; justify-content: center; padding: 10px; margin-top: 6px;">
            Save & Recalculate Habitat Parameters
          </button>
        </div>

        <!-- Right: Real-time Volumetric Calculations -->
        <div class="glass-panel" style="padding: 20px; display: flex; flex-direction: column; gap: 14px;">
          <div style="font-size: 13px; font-weight: 700; color: #20DDF5; text-transform: uppercase; border-bottom: 1px solid rgba(40,123,255,0.25); padding-bottom: 6px;">
            3. AUTOMATIC VOLUMETRIC ANALYSIS
          </div>

          <div style="display: flex; flex-direction: column; gap: 12px;">
            <div style="padding: 12px; background: rgba(15,27,51,0.8); border: 1px solid rgba(40,123,255,0.25); border-radius: 8px;">
              <div style="font-size: 11px; color: var(--text-muted);">TOTAL PRESSURIZED VOLUME</div>
              <div style="font-size: 26px; font-weight: 800; color: #20DDF5; font-family: monospace; margin: 4px 0;">
                ${validationSummary.volume.totalInternalVolume} m³
              </div>
              <div style="font-size: 11px; color: var(--text-muted);">
                Geometric envelope based on ${mission.geometry.toUpperCase()} hull equations.
              </div>
            </div>

            <div style="padding: 12px; background: rgba(15,27,51,0.8); border: 1px solid rgba(40,123,255,0.25); border-radius: 8px;">
              <div style="font-size: 11px; color: var(--text-muted);">TOTAL USABLE FLOOR AREA</div>
              <div style="font-size: 26px; font-weight: 800; color: #F5F8FF; font-family: monospace; margin: 4px 0;">
                ${validationSummary.volume.floorArea} m²
              </div>
              <div style="font-size: 11px; color: var(--text-muted);">
                Primary deck standing & translation surface.
              </div>
            </div>

            <div style="padding: 12px; background: rgba(15,27,51,0.8); border: 1px solid rgba(40,123,255,0.25); border-radius: 8px;">
              <div style="font-size: 11px; color: var(--text-muted);">VOLUME RATIO PER ASTRONAUT</div>
              <div style="font-size: 26px; font-weight: 800; color: ${validationSummary.volume.volumePerCrew >= mission.targetVolumePerCrew ? 'var(--success-green)' : 'var(--warning-orange)'}; font-family: monospace; margin: 4px 0;">
                ${validationSummary.volume.volumePerCrew} m³ / crew
              </div>
              <div style="font-size: 11px; color: ${validationSummary.volume.volumePerCrew >= mission.targetVolumePerCrew ? 'var(--success-green)' : 'var(--warning-orange)'};">
                ${validationSummary.volume.volumePerCrew >= mission.targetVolumePerCrew ? '✓ Exceeds NASA-STD-3001 baseline for deep space.' : '⚠ Sub-optimal volume ratio for long duration mission.'}
              </div>
            </div>
          </div>

          <div style="margin-top: auto; padding: 12px; background: rgba(7,11,22,0.9); border: 1px solid rgba(32,221,245,0.3); border-radius: 8px; font-size: 12px; line-height: 1.4;">
            <strong style="color: #20DDF5;">NASA-STD-3001 Human Habitation Criteria:</strong><br>
            • Short duration (up to 30d): minimum 25 m³ / astronaut.<br>
            • Long duration (90d - 180d): minimum 50 m³ / astronaut.<br>
            • Mars transit (500d+): minimum 60 m³ / astronaut with private acoustic sleep pods.
          </div>
        </div>
      </div>
    </div>
  `;

  // Attach event handlers
  container.querySelector('#config-preset-select')?.addEventListener('change', (e) => {
    const presetId = (e.target as HTMLSelectElement).value;
    if (presetId) {
      appState.loadPreset(presetId);
    }
  });

  container.querySelector('#cfg-btn-save')?.addEventListener('click', () => {
    const name = (container.querySelector('#cfg-name') as HTMLInputElement).value;
    const crewSize = parseInt((container.querySelector('#cfg-crew') as HTMLInputElement).value) || 4;
    const durationDays = parseInt((container.querySelector('#cfg-duration') as HTMLInputElement).value) || 180;
    const missionType = (container.querySelector('#cfg-mission-type') as HTMLSelectElement).value as MissionType;
    const geometry = (container.querySelector('#cfg-geometry') as HTMLSelectElement).value as HabitatGeometryType;
    const length = parseFloat((container.querySelector('#cfg-length') as HTMLInputElement).value) || 10;
    const width = parseFloat((container.querySelector('#cfg-width') as HTMLInputElement).value) || 6;
    const height = parseFloat((container.querySelector('#cfg-height') as HTMLInputElement).value) || 2.5;
    const emergencyExitsCount = parseInt((container.querySelector('#cfg-exits') as HTMLInputElement).value) || 2;

    appState.updateMission({
      name,
      crewSize,
      durationDays,
      missionType,
      geometry,
      length,
      width,
      height,
      emergencyExitsCount,
      targetVolumePerCrew: durationDays > 300 ? 60 : durationDays > 90 ? 45 : 30,
    });

    // Apply update and navigate to 2D editor without blocking window.alert
    appState.setTab('editor2d');
  });
}
