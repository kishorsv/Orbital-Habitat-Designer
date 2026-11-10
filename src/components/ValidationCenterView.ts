import { appState } from '../state.ts';

export function renderValidationCenterView(container: HTMLElement) {
  const state = appState.getState();
  const { mission, validationSummary, layoutScore } = state;
  const { volume, conflicts, noiseAnalysis, emergencyRoutes, missionSuitability } = validationSummary;

  container.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 16px; padding: 14px 16px; max-width: 1300px; margin: 0 auto; width: 100%;">
      <!-- Header -->
      <div class="glass-panel" style="padding: 16px 20px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; border-left: 4px solid #20DDF5;">
        <div>
          <h2 class="font-heading" style="margin: 0; font-size: 20px; font-weight: 700; color: #F5F8FF;">
            REAL-TIME FLIGHT VALIDATION & SAFETY AUDIT
          </h2>
          <div style="font-size: 12px; color: var(--text-muted); margin-top: 2px;">
            Rigorous multi-physics evaluation: Volumetrics, Acoustics, Egress Pathfinding, and NASA-STD-3001 Compliance.
          </div>
        </div>

        <div style="display: flex; align-items: center; gap: 10px;">
          <div style="text-align: right;">
            <div style="font-size: 24px; font-weight: 800; color: ${layoutScore.totalScore >= 80 ? 'var(--success-green)' : layoutScore.totalScore >= 60 ? 'var(--warning-orange)' : 'var(--critical-red)'}; font-family: monospace; line-height: 1;">
              ${layoutScore.totalScore}/100
            </div>
            <div style="font-size: 10px; color: var(--text-muted); font-weight: 600; text-transform: uppercase;">
              TOTAL FLIGHT SCORE
            </div>
          </div>
          <button id="val-btn-go-optimizer" class="btn-aerospace" style="padding: 8px 14px; font-size: 12px;">
            ✨ Run AI Optimizer
          </button>
        </div>
      </div>

      <!-- Critical Warnings Banner (if any) -->
      ${
        layoutScore.criticalFailures.length > 0
          ? `
        <div style="background: rgba(255, 70, 95, 0.15); border: 1px solid var(--critical-red); border-radius: 10px; padding: 14px 18px;">
          <div style="display: flex; align-items: center; gap: 8px; color: var(--critical-red); font-weight: 700; font-size: 14px; margin-bottom: 6px;">
            <span>⚠ CRITICAL SAFETY FAILURES (${layoutScore.criticalFailures.length})</span>
          </div>
          <ul style="margin: 0; padding-left: 20px; font-size: 13px; color: #F5F8FF; line-height: 1.5;">
            ${layoutScore.criticalFailures.map((f) => `<li>${f}</li>`).join('')}
          </ul>
        </div>
      `
          : `
        <div style="background: rgba(53, 214, 154, 0.15); border: 1px solid var(--success-green); border-radius: 10px; padding: 12px 18px; display: flex; align-items: center; gap: 10px;">
          <span style="font-size: 18px; color: var(--success-green);">✓</span>
          <span style="font-size: 13px; color: #F5F8FF; font-weight: 600;">Zero critical architectural failures detected. Primary safety constraints satisfied.</span>
        </div>
      `
      }

      <!-- Detailed Categories Grid -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(360px, 1fr)); gap: 16px;">
        <!-- Card 1: Volume & Area Validation -->
        <div class="glass-panel" style="padding: 18px;">
          <div style="font-size: 13px; font-weight: 700; color: #20DDF5; text-transform: uppercase; border-bottom: 1px solid rgba(40,123,255,0.25); padding-bottom: 8px; margin-bottom: 12px; display: flex; justify-content: space-between;">
            <span>A. VOLUME & AREA VALIDATION</span>
            <span style="font-family: monospace; color: #fff;">${layoutScore.breakdown.volumeEfficiency.score}%</span>
          </div>

          <div style="display: flex; flex-direction: column; gap: 8px; font-size: 12px;">
            <div style="display: flex; justify-content: space-between; border-bottom: 1px solid rgba(132,147,168,0.1); padding-bottom: 4px;">
              <span style="color: var(--text-muted);">Total Internal Hull Volume:</span>
              <strong style="color: #20DDF5; font-family: monospace;">${volume.totalInternalVolume} m³</strong>
            </div>
            <div style="display: flex; justify-content: space-between; border-bottom: 1px solid rgba(132,147,168,0.1); padding-bottom: 4px;">
              <span style="color: var(--text-muted);">Occupied Compartment Volume:</span>
              <strong style="color: #fff; font-family: monospace;">${volume.occupiedVolume} m³ (${volume.volumeEfficiencyPct}%)</strong>
            </div>
            <div style="display: flex; justify-content: space-between; border-bottom: 1px solid rgba(132,147,168,0.1); padding-bottom: 4px;">
              <span style="color: var(--text-muted);">Volume Ratio per Astronaut:</span>
              <strong style="color: ${volume.volumePerCrew >= mission.targetVolumePerCrew ? 'var(--success-green)' : 'var(--warning-orange)'}; font-family: monospace;">
                ${volume.volumePerCrew} m³ (Target: ${mission.targetVolumePerCrew} m³)
              </strong>
            </div>
            <div style="display: flex; justify-content: space-between; border-bottom: 1px solid rgba(132,147,168,0.1); padding-bottom: 4px;">
              <span style="color: var(--text-muted);">Total Deck Floor Area:</span>
              <strong style="color: #fff; font-family: monospace;">${volume.floorArea} m²</strong>
            </div>
            <div style="display: flex; justify-content: space-between; padding-bottom: 4px;">
              <span style="color: var(--text-muted);">Geometric Overlap Collision:</span>
              <strong style="color: ${volume.overlapArea > 0 ? 'var(--critical-red)' : 'var(--success-green)'}; font-family: monospace;">
                ${volume.overlapArea} m²
              </strong>
            </div>
          </div>
        </div>

        <!-- Card 2: Zone Conflicts & Compatibility -->
        <div class="glass-panel" style="padding: 18px;">
          <div style="font-size: 13px; font-weight: 700; color: #20DDF5; text-transform: uppercase; border-bottom: 1px solid rgba(40,123,255,0.25); padding-bottom: 8px; margin-bottom: 12px; display: flex; justify-content: space-between;">
            <span>B. ZONE CONFLICT DETECTION</span>
            <span style="font-family: monospace; color: #fff;">${layoutScore.breakdown.zoneCompatibility.score}%</span>
          </div>

          <div style="display: flex; flex-direction: column; gap: 8px; max-height: 240px; overflow-y: auto;">
            ${
              conflicts.length > 0
                ? conflicts
                    .map(
                      (c) => `
                <div style="padding: 8px 10px; background: rgba(15,27,51,0.8); border-left: 3px solid ${c.severity === 'critical' ? 'var(--critical-red)' : 'var(--warning-orange)'}; border-radius: 4px; font-size: 11px;">
                  <div style="display: flex; justify-content: space-between; margin-bottom: 2px;">
                    <strong style="color: ${c.severity === 'critical' ? 'var(--critical-red)' : 'var(--warning-orange)'}; text-transform: uppercase;">[${c.severity}] ${c.type}</strong>
                    <span style="color: var(--text-muted); font-family: monospace;">${c.distance}m</span>
                  </div>
                  <div style="color: #F5F8FF; margin-bottom: 4px;">${c.message}</div>
                  <div style="color: #20DDF5; font-size: 10px;">${c.recommendation}</div>
                </div>
              `
                    )
                    .join('')
                : `
              <div style="text-align: center; padding: 30px; color: var(--success-green); font-size: 13px;">
                ✓ Perfect zoning harmony. No incompatible adjacent compartments.
              </div>
            `
            }
          </div>
        </div>

        <!-- Card 3: Acoustic Noise Analysis -->
        <div class="glass-panel" style="padding: 18px;">
          <div style="font-size: 13px; font-weight: 700; color: #20DDF5; text-transform: uppercase; border-bottom: 1px solid rgba(40,123,255,0.25); padding-bottom: 8px; margin-bottom: 12px; display: flex; justify-content: space-between;">
            <span>C. ACOUSTIC NOISE PROPAGATION</span>
            <span style="font-family: monospace; color: #fff;">${layoutScore.breakdown.noiseManagement.score}%</span>
          </div>

          <div style="overflow-x: auto;">
            <table style="width: 100%; border-collapse: collapse; font-size: 11px; text-align: left;">
              <thead>
                <tr style="border-bottom: 1px solid rgba(40,123,255,0.2); color: var(--text-muted);">
                  <th style="padding: 6px 8px;">Compartment</th>
                  <th style="padding: 6px 8px;">Emits</th>
                  <th style="padding: 6px 8px;">Received</th>
                  <th style="padding: 6px 8px;">Limit</th>
                  <th style="padding: 6px 8px;">Status</th>
                </tr>
              </thead>
              <tbody>
                ${noiseAnalysis
                  .map(
                    (n) => `
                  <tr style="border-bottom: 1px solid rgba(132,147,168,0.1);">
                    <td style="padding: 6px 8px; font-weight: 600; color: #F5F8FF;">${n.zoneName}</td>
                    <td style="padding: 6px 8px; font-family: monospace;">${n.emittedDb} dB</td>
                    <td style="padding: 6px 8px; font-family: monospace; font-weight: bold; color: ${n.isExceeded ? 'var(--critical-red)' : 'var(--success-green)'};">
                      ${n.receivedDb} dB
                    </td>
                    <td style="padding: 6px 8px; font-family: monospace; color: var(--text-muted);">${n.thresholdDb} dB</td>
                    <td style="padding: 6px 8px;">
                      <span style="font-size: 9px; padding: 2px 5px; border-radius: 4px; background: ${n.isExceeded ? 'rgba(255,70,95,0.2)' : 'rgba(53,214,154,0.2)'}; color: ${n.isExceeded ? 'var(--critical-red)' : 'var(--success-green)'}; font-weight: bold;">
                        ${n.isExceeded ? 'EXCEEDED' : 'PASS'}
                      </span>
                    </td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Card 4: Emergency Exit Graph Pathfinding -->
        <div class="glass-panel" style="padding: 18px;">
          <div style="font-size: 13px; font-weight: 700; color: #20DDF5; text-transform: uppercase; border-bottom: 1px solid rgba(40,123,255,0.25); padding-bottom: 8px; margin-bottom: 12px; display: flex; justify-content: space-between;">
            <span>D. EMERGENCY EGRESS PATHFINDING</span>
            <span style="font-family: monospace; color: #fff;">${layoutScore.breakdown.emergencyAccessibility.score}%</span>
          </div>

          <div style="overflow-x: auto;">
            <table style="width: 100%; border-collapse: collapse; font-size: 11px; text-align: left;">
              <thead>
                <tr style="border-bottom: 1px solid rgba(40,123,255,0.2); color: var(--text-muted);">
                  <th style="padding: 6px 8px;">Compartment</th>
                  <th style="padding: 6px 8px;">Target Airlock</th>
                  <th style="padding: 6px 8px;">Distance</th>
                  <th style="padding: 6px 8px;">Status</th>
                </tr>
              </thead>
              <tbody>
                ${emergencyRoutes
                  .map(
                    (r) => `
                  <tr style="border-bottom: 1px solid rgba(132,147,168,0.1);">
                    <td style="padding: 6px 8px; font-weight: 600; color: #F5F8FF;">${r.zoneName}</td>
                    <td style="padding: 6px 8px; color: var(--text-muted);">${r.nearestExitName}</td>
                    <td style="padding: 6px 8px; font-family: monospace; color: ${r.pathDistance > 14 ? 'var(--warning-orange)' : 'var(--cyan)'};">
                      ${r.pathDistance}m
                    </td>
                    <td style="padding: 6px 8px;">
                      <span style="font-size: 9px; padding: 2px 5px; border-radius: 4px; background: ${r.isReachable ? 'rgba(53,214,154,0.2)' : 'rgba(255,70,95,0.2)'}; color: ${r.isReachable ? 'var(--success-green)' : 'var(--critical-red)'}; font-weight: bold;">
                        ${r.isReachable ? 'CONNECTED' : 'TRAPPED'}
                      </span>
                    </td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Card 5: Mission Suitability Checklist -->
        <div class="glass-panel" style="padding: 18px;">
          <div style="font-size: 13px; font-weight: 700; color: #20DDF5; text-transform: uppercase; border-bottom: 1px solid rgba(40,123,255,0.25); padding-bottom: 8px; margin-bottom: 12px; display: flex; justify-content: space-between;">
            <span>E. MISSION SUITABILITY AUDIT</span>
            <span style="font-family: monospace; color: #fff;">${missionSuitability.scorePct}%</span>
          </div>

          <div style="display: flex; flex-direction: column; gap: 8px; font-size: 12px;">
            <div style="display: flex; align-items: center; justify-content: space-between;">
              <span style="color: var(--text-muted);">Crew Sleep Berth Capacity:</span>
              <strong style="color: ${missionSuitability.crewCapacityMet ? 'var(--success-green)' : 'var(--critical-red)'};">
                ${missionSuitability.crewCapacityMet ? '✓ Satisfied' : '✗ Insufficient Berths'}
              </strong>
            </div>
            <div style="display: flex; align-items: center; justify-content: space-between;">
              <span style="color: var(--text-muted);">Consumables Storage (for ${mission.durationDays}d):</span>
              <strong style="color: ${missionSuitability.storageAdequateForDuration ? 'var(--success-green)' : 'var(--warning-orange)'};">
                ${missionSuitability.storageAdequateForDuration ? '✓ Adequate Cargo' : '⚠ Limited Storage'}
              </strong>
            </div>
            <div style="display: flex; align-items: center; justify-content: space-between;">
              <span style="color: var(--text-muted);">Medical Telehealth Facility:</span>
              <strong style="color: ${missionSuitability.medicalCoverageMet ? 'var(--success-green)' : 'var(--critical-red)'};">
                ${missionSuitability.medicalCoverageMet ? '✓ Deployed' : '✗ Missing Med Bay'}
              </strong>
            </div>
            <div style="display: flex; align-items: center; justify-content: space-between;">
              <span style="color: var(--text-muted);">Hygiene to Crew Ratio:</span>
              <strong style="color: ${missionSuitability.hygieneRatioAdequate ? 'var(--success-green)' : 'var(--warning-orange)'};">
                ${missionSuitability.hygieneRatioAdequate ? '✓ Optimal Ratio' : '⚠ Under-provisioned'}
              </strong>
            </div>
          </div>
        </div>

        <!-- Card 6: Flight Recommendations -->
        <div class="glass-panel" style="padding: 18px;">
          <div style="font-size: 13px; font-weight: 700; color: #20DDF5; text-transform: uppercase; border-bottom: 1px solid rgba(40,123,255,0.25); padding-bottom: 8px; margin-bottom: 12px;">
            F. ACTIONABLE RECOMMENDATIONS
          </div>

          <ul style="margin: 0; padding-left: 20px; font-size: 12px; color: #F5F8FF; line-height: 1.6;">
            ${layoutScore.recommendations.map((r) => `<li>${r}</li>`).join('')}
          </ul>
        </div>
      </div>
    </div>
  `;

  container.querySelector('#val-btn-go-optimizer')?.addEventListener('click', () => {
    appState.setTab('optimizer');
  });
}
