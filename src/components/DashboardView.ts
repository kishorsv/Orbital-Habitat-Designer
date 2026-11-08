import { appState } from '../state';

export function renderDashboardView(container: HTMLElement) {
  const state = appState.getState();
  const { mission, zones, validationSummary, layoutScore } = state;

  container.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 16px; padding: 14px 16px; max-width: 1400px; margin: 0 auto; width: 100%;">
      
      <!-- Top Mission Control Header -->
      <div class="glass-panel" style="padding: 14px 20px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 14px; border-left: 4px solid var(--cyan);">
        <div>
          <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <span style="font-size: 18px;">🛰</span>
              <h1 class="font-heading" style="margin: 0; font-size: 22px; font-weight: 800; color: #F5F8FF; letter-spacing: -0.3px;">
                ${mission.name}
              </h1>
            </div>
            <span class="badge-status badge-online">TELEMETRY NOMINAL</span>
            <span style="font-size: 11px; padding: 2px 8px; border-radius: 4px; background: rgba(40,123,255,0.2); border: 1px solid rgba(40,123,255,0.5); color: #20DDF5; font-family: monospace;">
              SIMULATED AEROSPACE TELEMETRY
            </span>
          </div>

          <div style="font-size: 12px; color: var(--text-muted); margin-top: 6px; display: flex; align-items: center; gap: 12px; flex-wrap: wrap;">
            <span>CREW COMPLEMENT: <strong style="color: #fff;">${mission.crewSize} Astronauts</strong></span>
            <span>•</span>
            <span>FLIGHT DURATION: <strong style="color: #fff;">${mission.durationDays} Days</strong></span>
            <span>•</span>
            <span>HULL GEOMETRY: <strong style="color: #fff;">${mission.geometry.toUpperCase()} (${mission.length}m × ${mission.width}m)</strong></span>
            <span>•</span>
            <span>PRESSURIZED VOLUME: <strong style="color: #20DDF5;">${validationSummary.volume.totalInternalVolume} m³</strong></span>
          </div>
        </div>

        <!-- Quick Launch Actions -->
        <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
          <button id="dash-btn-open-editor" class="btn-aerospace">
            <span>◫ 2D Habitat Editor</span>
          </button>
          <button id="dash-btn-open-sim" class="btn-secondary">
            <span>🌐 3D Simulator</span>
          </button>
          <button id="dash-btn-open-optimizer" class="btn-secondary">
            <span>✨ AI Optimizer</span>
          </button>
        </div>
      </div>

      <!-- Main Mission Control Grid: Left Operations Screen, Center Telemetry, Right Subsystems -->
      <div style="display: grid; grid-template-columns: 1.4fr 1fr; gap: 16px; align-items: start;">
        
        <!-- Left: Live Visual Orbit & Satellite Telemetry Console -->
        <div class="glass-panel" style="padding: 18px; display: flex; flex-direction: column; gap: 14px;">
          <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(40,123,255,0.25); padding-bottom: 8px; flex-wrap: wrap; gap: 8px;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <span style="font-size: 14px;">📡</span>
              <span style="font-size: 13px; font-weight: 700; color: #20DDF5; text-transform: uppercase;">
                ORBITAL FLIGHT OPERATIONS & TELEMETRY
              </span>
            </div>
            
            <!-- Console View Tabs -->
            <div style="display: flex; gap: 6px;">
              <button id="console-view-orbittrack" class="btn-secondary" style="padding: 4px 10px; font-size: 10px; font-family: monospace; border-color: #20DDF5; color: #20DDF5;">
                ORBITTRACK
              </button>
              <button id="console-view-twin" class="btn-secondary" style="padding: 4px 10px; font-size: 10px; font-family: monospace;">
                DIGITAL TWIN
              </button>
              <button id="console-view-bridge" class="btn-secondary" style="padding: 4px 10px; font-size: 10px; font-family: monospace;">
                HOLO BRIDGE
              </button>
            </div>
          </div>

          <!-- Embedded Console Display with Live Image Reference -->
          <div style="position: relative; border-radius: 10px; overflow: hidden; border: 1px solid rgba(40,123,255,0.35); box-shadow: 0 4px 20px rgba(0,0,0,0.5);">
            <img 
              id="active-console-img"
              src="/assets/spaces/orbittrack_console.png" 
              alt="OrbitTrack Satellite Operations Console" 
              style="width: 100%; height: auto; max-height: 440px; object-fit: cover; display: block; transition: opacity 0.3s ease;"
              onerror="this.onerror=null;this.src='/public/assets/aistudio/image_fee115c7.png';"
            />
            <div style="position: absolute; bottom: 0; left: 0; right: 0; background: linear-gradient(180deg, transparent 0%, rgba(5,9,20,0.92) 100%); padding: 12px 16px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; font-size: 11px;">
              <span style="color: #20DDF5; font-family: monospace; font-size: 11px;">GROUND TRACK: Lat 12.634° N, Lon 45.218° E (Hartebeesthoek Station)</span>
              <span class="badge-status badge-online" style="font-size: 10px; white-space: nowrap;">S-BAND DOWNLINK LOCKED</span>
            </div>
          </div>

          <!-- Mission Status Progress Bar -->
          <div style="padding: 12px 16px; background: rgba(13,29,56,0.85); border: 1px solid rgba(40,123,255,0.25); border-radius: 8px;">
            <div style="font-size: 11px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; margin-bottom: 8px;">
              MISSION FLIGHT SEQUENCE
            </div>
            <div style="display: flex; align-items: center; justify-content: space-between; font-size: 11px;">
              <div style="display: flex; align-items: center; gap: 6px;">
                <span style="width: 8px; height: 8px; border-radius: 50%; background: var(--success-green);"></span>
                <span style="color: #fff; font-weight: 600;">1. Acquisition</span>
                <span style="color: var(--text-muted); font-size: 10px;">(08:12)</span>
              </div>
              <span style="color: rgba(132,147,168,0.4);">──</span>
              <div style="display: flex; align-items: center; gap: 6px;">
                <span style="width: 8px; height: 8px; border-radius: 50%; background: var(--success-green);"></span>
                <span style="color: #fff; font-weight: 600;">2. Tracking</span>
                <span style="color: var(--text-muted); font-size: 10px;">(08:15)</span>
              </div>
              <span style="color: rgba(132,147,168,0.4);">──</span>
              <div style="display: flex; align-items: center; gap: 6px;">
                <span style="width: 8px; height: 8px; border-radius: 50%; background: #20DDF5;"></span>
                <span style="color: #20DDF5; font-weight: 700;">3. Habitat Active</span>
                <span style="color: #20DDF5; font-size: 10px;">(In Orbit)</span>
              </div>
              <span style="color: rgba(132,147,168,0.4);">──</span>
              <div style="display: flex; align-items: center; gap: 6px;">
                <span style="width: 8px; height: 8px; border-radius: 50%; background: rgba(132,147,168,0.4);"></span>
                <span style="color: var(--text-muted);">4. Downlink</span>
                <span style="color: var(--text-muted); font-size: 10px;">(08:32)</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Right: Subsystems, Flight Score & Volumetrics -->
        <div style="display: flex; flex-direction: column; gap: 16px;">
          
          <!-- Card: Flight Readiness Score -->
          <div class="glass-panel" style="padding: 18px;">
            <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(40,123,255,0.25); padding-bottom: 8px; margin-bottom: 14px;">
              <div style="font-size: 13px; font-weight: 700; color: #20DDF5; text-transform: uppercase;">
                NASA-STD-3001 FLIGHT SCORE
              </div>
              <span style="font-size: 11px; color: var(--text-muted); font-family: monospace;">READINESS INDEX</span>
            </div>

            <div style="display: flex; align-items: center; justify-content: center; gap: 20px;">
              <!-- Score Gauge -->
              <div style="position: relative; width: 100px; height: 100px; display: flex; align-items: center; justify-content: center;">
                <svg width="100" height="100" class="score-circle-svg">
                  <circle cx="50" cy="50" r="42" stroke="rgba(13,29,56,0.9)" stroke-width="9" fill="none" />
                  <circle 
                    cx="50" 
                    cy="50" 
                    r="42" 
                    stroke="${layoutScore.totalScore >= 80 ? 'var(--success-green)' : layoutScore.totalScore >= 60 ? 'var(--warning-orange)' : 'var(--critical-red)'}" 
                    stroke-width="9" 
                    stroke-linecap="round"
                    stroke-dasharray="264" 
                    stroke-dashoffset="${264 - (264 * layoutScore.totalScore) / 100}" 
                    fill="none" 
                    class="score-circle-bar"
                  />
                </svg>
                <div style="position: absolute; text-align: center;">
                  <div style="font-size: 26px; font-weight: 800; color: #fff; font-family: 'JetBrains Mono', monospace; line-height: 1;">
                    ${layoutScore.totalScore}
                  </div>
                  <div style="font-size: 9px; color: var(--text-muted); font-weight: 600; text-transform: uppercase; margin-top: 2px;">
                    / 100
                  </div>
                </div>
              </div>

              <!-- Sub-scores -->
              <div style="display: flex; flex-direction: column; gap: 6px; font-size: 11px; flex: 1;">
                <div style="display: flex; justify-content: space-between;">
                  <span style="color: var(--text-muted);">Emergency Egress:</span>
                  <strong style="color: #F5F8FF;">${layoutScore.breakdown.emergencyAccessibility.score}%</strong>
                </div>
                <div style="display: flex; justify-content: space-between;">
                  <span style="color: var(--text-muted);">Zone Compatibility:</span>
                  <strong style="color: #F5F8FF;">${layoutScore.breakdown.zoneCompatibility.score}%</strong>
                </div>
                <div style="display: flex; justify-content: space-between;">
                  <span style="color: var(--text-muted);">Volume Efficiency:</span>
                  <strong style="color: #F5F8FF;">${layoutScore.breakdown.volumeEfficiency.score}%</strong>
                </div>
                <div style="display: flex; justify-content: space-between;">
                  <span style="color: var(--text-muted);">Noise Management:</span>
                  <strong style="color: #F5F8FF;">${layoutScore.breakdown.noiseManagement.score}%</strong>
                </div>
              </div>
            </div>

            <div style="margin-top: 14px; padding: 10px; border-radius: 8px; background: rgba(5,9,20,0.85); border: 1px solid rgba(40,123,255,0.25); font-size: 11px;">
              <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                <span style="color: var(--text-muted);">Critical Safety Conflicts:</span>
                <strong style="color: ${validationSummary.criticalConflictsCount > 0 ? 'var(--critical-red)' : 'var(--success-green)'};">
                  ${validationSummary.criticalConflictsCount}
                </strong>
              </div>
              <div style="display: flex; justify-content: space-between;">
                <span style="color: var(--text-muted);">Acoustic Disruption:</span>
                <strong style="color: ${validationSummary.noiseAnalysis.filter((n) => n.isExceeded).length > 0 ? 'var(--warning-orange)' : 'var(--success-green)'};">
                  ${validationSummary.noiseAnalysis.filter((n) => n.isExceeded).length} Zones
                </strong>
              </div>
            </div>
          </div>

          <!-- Card: Subsystem Telemetry Feeds -->
          <div class="glass-panel" style="padding: 18px;">
            <div style="font-size: 13px; font-weight: 700; color: #20DDF5; text-transform: uppercase; border-bottom: 1px solid rgba(40,123,255,0.25); padding-bottom: 8px; margin-bottom: 10px;">
              HABITAT TELEMETRY & ATTITUDE (ECI)
            </div>

            <div style="display: flex; flex-direction: column; gap: 7px; font-size: 11px; font-family: monospace;">
              <div style="display: flex; justify-content: space-between; border-bottom: 1px solid rgba(132,147,168,0.1); padding-bottom: 3px;">
                <span style="color: var(--text-muted);">Mean Altitude:</span>
                <span style="color: #F5F8FF;">542.6 km</span>
              </div>
              <div style="display: flex; justify-content: space-between; border-bottom: 1px solid rgba(132,147,168,0.1); padding-bottom: 3px;">
                <span style="color: var(--text-muted);">Orbital Velocity:</span>
                <span style="color: #F5F8FF;">7.61 km/s</span>
              </div>
              <div style="display: flex; justify-content: space-between; border-bottom: 1px solid rgba(132,147,168,0.1); padding-bottom: 3px;">
                <span style="color: var(--text-muted);">Inclination / Period:</span>
                <span style="color: #F5F8FF;">98.7° / 94.7 min</span>
              </div>
              <div style="display: flex; justify-content: space-between; border-bottom: 1px solid rgba(132,147,168,0.1); padding-bottom: 3px;">
                <span style="color: var(--text-muted);">Attitude (Roll, Pitch, Yaw):</span>
                <span style="color: #20DDF5;">0.12° / -0.08° / 0.03°</span>
              </div>
              <div style="display: flex; justify-content: space-between; border-bottom: 1px solid rgba(132,147,168,0.1); padding-bottom: 3px;">
                <span style="color: var(--text-muted);">Solar Array / Battery:</span>
                <span style="color: var(--success-green);">98% / 86% (28.4V)</span>
              </div>
              <div style="display: flex; justify-content: space-between; padding-bottom: 3px;">
                <span style="color: var(--text-muted);">Atmosphere (Cabin / CO2):</span>
                <span style="color: #20DDF5;">101.3 kPa | 0.28% CO2</span>
              </div>
            </div>

            <div style="display: flex; gap: 8px; margin-top: 12px;">
              <button id="dash-btn-view-reports" class="btn-secondary" style="flex: 1; font-size: 11px; justify-content: center;">
                📄 Aerospace Report
              </button>
              <button id="dash-btn-view-comparison" class="btn-secondary" style="flex: 1; font-size: 11px; justify-content: center;">
                ⚖ Compare Layouts
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Compartment Overview Manifest Table -->
      <div class="glass-panel" style="padding: 18px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; flex-wrap: wrap; gap: 8px;">
          <div>
            <div style="font-size: 14px; font-weight: 700; color: #F5F8FF; text-transform: uppercase;">
              CURRENT HABITAT COMPARTMENT MANIFEST (${zones.length} INSTALLED)
            </div>
            <div style="font-size: 11px; color: var(--text-muted);">
              Pressure hull layout status, volumetric calculations, and acoustic ratings
            </div>
          </div>
          <button id="dash-btn-edit-zones" class="btn-aerospace" style="padding: 5px 14px; font-size: 11px;">
            Modify Deck in 2D Editor →
          </button>
        </div>

        <div style="overflow-x: auto;">
          <table style="width: 100%; border-collapse: collapse; font-size: 12px; text-align: left;">
            <thead>
              <tr style="border-bottom: 1px solid rgba(40,123,255,0.3); color: var(--text-muted); font-size: 11px; text-transform: uppercase;">
                <th style="padding: 8px 10px;">Zone Name</th>
                <th style="padding: 8px 10px;">Class</th>
                <th style="padding: 8px 10px;">Dimensions</th>
                <th style="padding: 8px 10px;">Area / Vol</th>
                <th style="padding: 8px 10px;">Acoustic</th>
                <th style="padding: 8px 10px;">Privacy</th>
                <th style="padding: 8px 10px;">Egress Route</th>
              </tr>
            </thead>
            <tbody>
              ${zones
                .map((z) => {
                  const route = validationSummary.emergencyRoutes.find((r) => r.zoneId === z.id);
                  return `
                  <tr style="border-bottom: 1px solid rgba(132,147,168,0.1);">
                    <td style="padding: 8px 10px; font-weight: 600; color: #F5F8FF; display: flex; align-items: center; gap: 6px;">
                      <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: ${z.color};"></span>
                      ${z.name}
                    </td>
                    <td style="padding: 8px 10px; color: var(--text-muted); text-transform: uppercase; font-size: 10px;">${z.category}</td>
                    <td style="padding: 8px 10px; font-family: monospace;">${z.width}m × ${z.length}m</td>
                    <td style="padding: 8px 10px; font-family: monospace; color: #20DDF5;">${(z.width * z.length).toFixed(1)} m²</td>
                    <td style="padding: 8px 10px; font-family: monospace; color: ${z.noiseEmission > 65 ? '#FFAA42' : 'inherit'};">
                      ${z.noiseEmission} dB
                    </td>
                    <td style="padding: 8px 10px; text-transform: capitalize; color: var(--text-muted);">${z.privacyLevel}</td>
                    <td style="padding: 8px 10px;">
                      <span style="font-size: 10px; padding: 2px 6px; border-radius: 4px; background: ${route?.isReachable ? 'rgba(53,214,154,0.15)' : 'rgba(255,70,95,0.15)'}; color: ${route?.isReachable ? 'var(--success-green)' : 'var(--critical-red)'}; font-family: monospace;">
                        ${route?.isReachable ? `${route.pathDistance}m clear` : 'TRAPPED'}
                      </span>
                    </td>
                  </tr>
                `;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Cloud SQL & Supabase Project Catalog & Mission History -->
      <div class="glass-panel" style="padding: 18px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; flex-wrap: wrap; gap: 8px;">
          <div>
            <div style="font-size: 14px; font-weight: 700; color: #F5F8FF; text-transform: uppercase; display: flex; align-items: center; gap: 8px;">
              <span>💾</span>
              <span>DATABASE PERSISTED HABITATS (${state.savedDesigns.length} DESIGNS AVAILABLE)</span>
              <span class="badge-status badge-online" style="font-size: 9px;">DATABASE ONLINE</span>
            </div>
            <div style="font-size: 11px; color: var(--text-muted);">
              Relational PostgreSQL & Supabase tables storing multi-deck configurations, zone coordinates, and safety scoring records
            </div>
          </div>
          <button id="dash-btn-save-current" class="btn-aerospace" style="padding: 5px 14px; font-size: 11px;">
            + Save Active Design to Database
          </button>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 12px;">
          ${state.savedDesigns
            .map(
              (des) => `
            <div style="background: rgba(13,29,56,0.7); border: 1px solid rgba(40,123,255,0.3); border-radius: 8px; padding: 12px; display: flex; flex-direction: column; justify-content: space-between; gap: 10px;">
              <div>
                <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                  <div style="font-weight: 700; color: #F5F8FF; font-size: 13px;">${des.name}</div>
                  <span style="font-size: 10px; padding: 2px 6px; border-radius: 4px; background: rgba(32,221,245,0.15); color: #20DDF5; font-family: monospace;">
                    Score: ${des.score.totalScore}%
                  </span>
                </div>
                <div style="font-size: 11px; color: var(--text-muted); margin-top: 4px;">
                  ${des.description}
                </div>
                <div style="font-size: 10px; color: #64748b; margin-top: 6px; font-family: monospace;">
                  ${des.zones.length} Compartments • ${des.mission.geometry.toUpperCase()} • Rev v${des.version}
                </div>
              </div>

              <div style="display: flex; gap: 8px; border-top: 1px solid rgba(132,147,168,0.15); padding-top: 8px;">
                <button class="btn-aerospace btn-load-design" data-id="${des.id}" style="flex: 1; padding: 4px 8px; font-size: 10px; justify-content: center;">
                  Open Design
                </button>
                <button class="btn-secondary btn-dup-design" data-id="${des.id}" style="padding: 4px 8px; font-size: 10px;" title="Duplicate in Cloud SQL">
                  Copy
                </button>
                <button class="btn-secondary btn-del-design" data-id="${des.id}" style="padding: 4px 8px; font-size: 10px; color: var(--critical-red);" title="Delete Record">
                  ✕
                </button>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    </div>
  `;

  // Attach button events
  const consoleImg = container.querySelector('#active-console-img') as HTMLImageElement | null;
  const btnTrack = container.querySelector('#console-view-orbittrack') as HTMLButtonElement | null;
  const btnTwin = container.querySelector('#console-view-twin') as HTMLButtonElement | null;
  const btnBridge = container.querySelector('#console-view-bridge') as HTMLButtonElement | null;

  const setConsole = (src: string, activeBtn: HTMLButtonElement | null) => {
    if (consoleImg) {
      consoleImg.style.opacity = '0.3';
      setTimeout(() => {
        consoleImg.src = src;
        consoleImg.style.opacity = '1';
      }, 150);
    }
    [btnTrack, btnTwin, btnBridge].forEach((b) => {
      if (b) {
        b.style.borderColor = 'rgba(132,147,168,0.3)';
        b.style.color = 'var(--text-muted)';
      }
    });
    if (activeBtn) {
      activeBtn.style.borderColor = '#20DDF5';
      activeBtn.style.color = '#20DDF5';
    }
  };

  btnTrack?.addEventListener('click', () => setConsole('/assets/spaces/orbittrack_console.png', btnTrack));
  btnTwin?.addEventListener('click', () => setConsole('/assets/spaces/digital_twin_maintenance.jpg', btnTwin));
  btnBridge?.addEventListener('click', () => setConsole('/assets/spaces/command_holographic_bridge.jpg', btnBridge));

  container.querySelector('#dash-btn-open-editor')?.addEventListener('click', () => appState.setTab('editor2d'));
  container.querySelector('#dash-btn-open-sim')?.addEventListener('click', () => appState.setTab('simulator3d'));
  container.querySelector('#dash-btn-open-optimizer')?.addEventListener('click', () => appState.setTab('optimizer'));
  container.querySelector('#dash-btn-edit-zones')?.addEventListener('click', () => appState.setTab('editor2d'));
  container.querySelector('#dash-btn-view-reports')?.addEventListener('click', () => appState.setTab('reports'));
  container.querySelector('#dash-btn-view-comparison')?.addEventListener('click', () => appState.setTab('comparison'));

  container.querySelector('#dash-btn-save-current')?.addEventListener('click', async () => {
    await appState.saveCurrentDesign();
  });

  container.querySelectorAll('.btn-load-design').forEach((b) => {
    b.addEventListener('click', () => {
      const id = b.getAttribute('data-id');
      if (id) {
        appState.loadSavedDesign(id);
        appState.setTab('simulator3d');
      }
    });
  });

  container.querySelectorAll('.btn-dup-design').forEach((b) => {
    b.addEventListener('click', async () => {
      const id = b.getAttribute('data-id');
      if (id) {
        await appState.duplicateSavedDesign(id);
      }
    });
  });

  container.querySelectorAll('.btn-del-design').forEach((b) => {
    b.addEventListener('click', async () => {
      const id = b.getAttribute('data-id');
      if (id) {
        await appState.deleteSavedDesign(id);
      }
    });
  });
}

