import { INITIAL_MISSION, INITIAL_ZONES } from '../constants.ts';
import { appState } from '../state.ts';
import { showToast } from '../utils/toast.ts';

export function renderSettingsView(container: HTMLElement) {
  const state = appState.getState();

  container.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 16px; padding: 14px 16px; max-width: 900px; margin: 0 auto; width: 100%;">
      <!-- Header -->
      <div class="glass-panel" style="padding: 16px 20px; border-left: 4px solid #8493A8;">
        <h2 class="font-heading" style="margin: 0; font-size: 20px; font-weight: 700; color: #F5F8FF;">
          SYSTEM SETTINGS & FLIGHT ARCHITECT CREDENTIALS
        </h2>
        <div style="font-size: 12px; color: var(--text-muted); margin-top: 2px;">
          Configure local workstation preferences, CAD snapping, safety compliance standards, and catalog archives.
        </div>
      </div>

      <!-- Settings Cards -->
      <div style="display: flex; flex-direction: column; gap: 16px;">
        <!-- Card 1: User Profile -->
        <div class="glass-panel" style="padding: 20px;">
          <div style="font-size: 13px; font-weight: 700; color: #20DDF5; text-transform: uppercase; border-bottom: 1px solid rgba(40,123,255,0.25); padding-bottom: 8px; margin-bottom: 14px;">
            1. FLIGHT ARCHITECT CREDENTIALS
          </div>

          <div style="display: flex; align-items: center; gap: 16px; margin-bottom: 16px;">
            <div style="width: 52px; height: 52px; border-radius: 50%; background: linear-gradient(135deg, #287BFF, #8055FF); display: flex; align-items: center; justify-content: center; font-size: 20px; font-weight: bold; color: #fff; box-shadow: 0 0 16px rgba(40,123,255,0.4);">
              AC
            </div>
            <div>
              <div style="font-size: 16px; font-weight: 700; color: #F5F8FF;">${state.user.name}</div>
              <div style="font-size: 12px; color: #20DDF5;">${state.user.role} (${state.user.callsign})</div>
              <div style="font-size: 11px; color: var(--text-muted);">${state.user.agency}</div>
            </div>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
            <div>
              <label style="font-size: 11px; color: var(--text-muted); display: block; margin-bottom: 3px;">Full Name</label>
              <input type="text" id="set-name" value="${state.user.name}" style="width: 100%; background: #070B16; border: 1px solid rgba(40,123,255,0.4); border-radius: 6px; padding: 6px 10px; color: #fff; font-size: 12px;" />
            </div>
            <div>
              <label style="font-size: 11px; color: var(--text-muted); display: block; margin-bottom: 3px;">Call-sign</label>
              <input type="text" id="set-callsign" value="${state.user.callsign}" style="width: 100%; background: #070B16; border: 1px solid rgba(40,123,255,0.4); border-radius: 6px; padding: 6px 10px; color: #fff; font-size: 12px;" />
            </div>
          </div>
        </div>

        <!-- Card 2: 2D Editor Preferences -->
        <div class="glass-panel" style="padding: 20px;">
          <div style="font-size: 13px; font-weight: 700; color: #20DDF5; text-transform: uppercase; border-bottom: 1px solid rgba(40,123,255,0.25); padding-bottom: 8px; margin-bottom: 14px;">
            2. CAD & GEOMETRY WORKSPACE SETTINGS
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px;">
            <div>
              <label style="font-size: 11px; color: var(--text-muted); display: block; margin-bottom: 4px;">Grid Snapping Resolution</label>
              <select id="set-grid-snap" style="width: 100%; background: #070B16; border: 1px solid rgba(40,123,255,0.4); border-radius: 6px; padding: 6px 10px; color: #fff; font-size: 12px;">
                <option value="0.25" ${state.gridSnap === 0.25 ? 'selected' : ''}>0.25 Meters (Precision)</option>
                <option value="0.5" ${state.gridSnap === 0.5 ? 'selected' : ''}>0.50 Meters (Standard)</option>
                <option value="1.0" ${state.gridSnap === 1.0 ? 'selected' : ''}>1.00 Meters (Coarse)</option>
                <option value="0" ${state.gridSnap === 0 ? 'selected' : ''}>Disabled (Free Placement)</option>
              </select>
            </div>

            <div>
              <label style="font-size: 11px; color: var(--text-muted); display: block; margin-bottom: 4px;">Habitability Standard Baseline</label>
              <select style="width: 100%; background: #070B16; border: 1px solid rgba(40,123,255,0.4); border-radius: 6px; padding: 6px 10px; color: #fff; font-size: 12px;">
                <option selected>NASA-STD-3001 Rev B (Human-System Standard)</option>
                <option>ESA Human Spaceflight Habitability Guidelines</option>
                <option>ISO 14624 Spacecraft Safety Criteria</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Card 3: Danger Zone / Reset -->
        <div class="glass-panel" style="padding: 20px; border-color: rgba(255,70,95,0.3);">
          <div style="font-size: 13px; font-weight: 700; color: var(--critical-red); text-transform: uppercase; border-bottom: 1px solid rgba(255,70,95,0.25); padding-bottom: 8px; margin-bottom: 14px;">
            3. WORKSPACE RESET & ARCHIVE
          </div>

          <p style="font-size: 12px; color: var(--text-muted); margin: 0 0 12px 0;">
            Revert current workspace deck plan back to the Ares V baseline layout with 12 canonical modules.
          </p>

          <button id="set-btn-reset-default" class="btn-secondary" style="color: var(--critical-red); border-color: rgba(255,70,95,0.4);">
            ⚠ Reset to Ares V Baseline Layout
          </button>
        </div>
      </div>
    </div>
  `;

  container.querySelector('#set-grid-snap')?.addEventListener('change', (e) => {
    const val = parseFloat((e.target as HTMLSelectElement).value);
    appState.setGridSnap(val);
  });

  container.querySelector('#set-btn-reset-default')?.addEventListener('click', () => {
    appState.updateMission(INITIAL_MISSION);
    appState.setZones(JSON.parse(JSON.stringify(INITIAL_ZONES)));
    showToast('Workspace restored to baseline configuration.', 'info');
    appState.setTab('editor2d');
  });
}
