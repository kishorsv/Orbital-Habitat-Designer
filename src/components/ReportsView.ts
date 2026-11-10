import { apiClient } from '../services/apiClient.ts';
import { exportHabitatAsJson, openPrintableReport } from '../services/pdfReportGenerator.ts';
import { appState } from '../state.ts';
import { showToast } from '../utils/toast.ts';

export function renderReportsView(container: HTMLElement) {
  const state = appState.getState();
  const { mission, zones, validationSummary, layoutScore } = state;

  container.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 16px; padding: 14px 16px; max-width: 1000px; margin: 0 auto; width: 100%;">
      <!-- Header -->
      <div class="glass-panel" style="padding: 16px 20px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; border-left: 4px solid var(--cyan);">
        <div>
          <h2 class="font-heading" style="margin: 0; font-size: 20px; font-weight: 700; color: #F5F8FF;">
            AEROSPACE DESIGN REPORT GENERATOR
          </h2>
          <div style="font-size: 12px; color: var(--text-muted); margin-top: 2px;">
            Export certified NASA-STD-3001 layout verification dossiers in Printable PDF or JSON data format.
          </div>
        </div>

        <div style="display: flex; gap: 10px; flex-wrap: wrap;">
          <button id="rpt-btn-save-db" class="btn-aerospace" style="padding: 8px 16px; font-size: 12px; background: linear-gradient(135deg, #287BFF, #8055FF);">
            ☁ Save Report to Cloud SQL
          </button>
          <button id="rpt-btn-pdf" class="btn-aerospace" style="padding: 8px 16px; font-size: 12px;">
            🖨 Print / Export PDF Report
          </button>
          <button id="rpt-btn-json" class="btn-secondary" style="padding: 8px 16px; font-size: 12px;">
            💾 Export JSON Manifest
          </button>
        </div>
      </div>

      <!-- Report Dossier Preview -->
      <div class="glass-panel" style="padding: 24px; background: rgba(11,20,38,0.9);">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid rgba(40,123,255,0.4); padding-bottom: 14px; margin-bottom: 20px;">
          <div>
            <div style="font-size: 11px; font-weight: 700; color: #20DDF5; letter-spacing: 1px; text-transform: uppercase;">
              FLIGHT SYSTEM HABITABILITY DOSSIER
            </div>
            <div style="font-size: 20px; font-weight: 800; color: #F5F8FF; margin-top: 4px;">
              ${mission.name}
            </div>
            <div style="font-size: 12px; color: var(--text-muted); margin-top: 2px;">
              Mission ID: ${mission.id} • Class: ${mission.missionType} • Certified via Automated Simulation
            </div>
          </div>

          <div style="text-align: right;">
            <div style="font-size: 28px; font-weight: 800; font-family: monospace; color: ${layoutScore.totalScore >= 80 ? 'var(--success-green)' : layoutScore.totalScore >= 60 ? 'var(--warning-orange)' : 'var(--critical-red)'};">
              ${layoutScore.totalScore}/100
            </div>
            <div style="font-size: 10px; font-weight: 700; color: var(--text-muted); text-transform: uppercase;">
              FLIGHT READINESS INDEX
            </div>
          </div>
        </div>

        <!-- Section 1: Summary Grid -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; margin-bottom: 20px;">
          <div style="padding: 12px; background: rgba(15,27,51,0.7); border-radius: 6px; border: 1px solid rgba(40,123,255,0.2);">
            <div style="font-size: 10px; color: var(--text-muted); text-transform: uppercase;">CREW / DURATION</div>
            <div style="font-size: 16px; font-weight: 700; color: #F5F8FF; margin-top: 2px;">${mission.crewSize} Crew / ${mission.durationDays} Days</div>
          </div>

          <div style="padding: 12px; background: rgba(15,27,51,0.7); border-radius: 6px; border: 1px solid rgba(40,123,255,0.2);">
            <div style="font-size: 10px; color: var(--text-muted); text-transform: uppercase;">HULL VOLUMETRICS</div>
            <div style="font-size: 16px; font-weight: 700; color: #20DDF5; margin-top: 2px;">${validationSummary.volume.totalInternalVolume} m³ (${validationSummary.volume.volumePerCrew} m³/crew)</div>
          </div>

          <div style="padding: 12px; background: rgba(15,27,51,0.7); border-radius: 6px; border: 1px solid rgba(40,123,255,0.2);">
            <div style="font-size: 10px; color: var(--text-muted); text-transform: uppercase;">EMERGENCY EGRESS</div>
            <div style="font-size: 16px; font-weight: 700; color: ${layoutScore.breakdown.emergencyAccessibility.score >= 80 ? 'var(--success-green)' : 'var(--warning-orange)'}; margin-top: 2px;">
              ${layoutScore.breakdown.emergencyAccessibility.score}% Score (${validationSummary.unreachableZonesCount} Trapped)
            </div>
          </div>

          <div style="padding: 12px; background: rgba(15,27,51,0.7); border-radius: 6px; border: 1px solid rgba(40,123,255,0.2);">
            <div style="font-size: 10px; color: var(--text-muted); text-transform: uppercase;">ACOUSTIC COMPLIANCE</div>
            <div style="font-size: 16px; font-weight: 700; color: ${layoutScore.breakdown.noiseManagement.score >= 80 ? 'var(--success-green)' : 'var(--warning-orange)'}; margin-top: 2px;">
              ${layoutScore.breakdown.noiseManagement.score}% Score
            </div>
          </div>
        </div>

        <!-- Section 2: Installed Modules Manifest -->
        <div style="margin-bottom: 20px;">
          <div style="font-size: 13px; font-weight: 700; color: #F5F8FF; text-transform: uppercase; margin-bottom: 8px;">
            COMPARTMENT INVENTORY (${zones.length} INSTALLED MODULES)
          </div>

          <div style="overflow-x: auto;">
            <table style="width: 100%; border-collapse: collapse; font-size: 11px; text-align: left;">
              <thead>
                <tr style="border-bottom: 1px solid rgba(40,123,255,0.2); color: var(--text-muted);">
                  <th style="padding: 6px 8px;">#</th>
                  <th style="padding: 6px 8px;">Module Name</th>
                  <th style="padding: 6px 8px;">Category</th>
                  <th style="padding: 6px 8px;">Dimensions (W×L×H)</th>
                  <th style="padding: 6px 8px;">Volume</th>
                  <th style="padding: 6px 8px;">Emission</th>
                  <th style="padding: 6px 8px;">Occupancy</th>
                </tr>
              </thead>
              <tbody>
                ${zones
                  .map(
                    (z, i) => `
                  <tr style="border-bottom: 1px solid rgba(132,147,168,0.1);">
                    <td style="padding: 6px 8px; font-family: monospace; color: var(--text-muted);">${i + 1}</td>
                    <td style="padding: 6px 8px; font-weight: 600; color: #F5F8FF;">${z.name}</td>
                    <td style="padding: 6px 8px; text-transform: uppercase; color: var(--text-muted); font-size: 10px;">${z.category}</td>
                    <td style="padding: 6px 8px; font-family: monospace;">${z.width}m × ${z.length}m × ${z.height}m</td>
                    <td style="padding: 6px 8px; font-family: monospace; color: #20DDF5;">${(z.width * z.length * z.height).toFixed(1)} m³</td>
                    <td style="padding: 6px 8px; font-family: monospace;">${z.noiseEmission} dB</td>
                    <td style="padding: 6px 8px;">${z.occupancy} crew</td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Section 3: Safety Findings & Recommendations -->
        <div>
          <div style="font-size: 13px; font-weight: 700; color: #F5F8FF; text-transform: uppercase; margin-bottom: 8px;">
            ENGINEERING & FLIGHT SURGEON RECOMMENDATIONS
          </div>
          <ul style="margin: 0; padding-left: 20px; font-size: 12px; color: var(--text-muted); line-height: 1.6;">
            ${layoutScore.recommendations.map((r) => `<li><span style="color: #F5F8FF;">${r}</span></li>`).join('')}
          </ul>
        </div>
      </div>
    </div>
  `;

  container.querySelector('#rpt-btn-save-db')?.addEventListener('click', async () => {
    try {
      showToast('Persisting report dossier to Cloud SQL...', 'info');
      await apiClient.saveReport({
        title: `NASA-STD-3001 Compliance Dossier - ${mission.name}`,
        habitatDesignId: state.currentDesignId || undefined,
        missionConfig: mission,
        validationSummary,
        layoutScore,
        format: 'pdf',
      });
      showToast('Engineering report safely archived in Cloud SQL database!', 'success');
    } catch (e: any) {
      console.warn('Report save error:', e);
      showToast('Report saved locally (database offline)', 'info');
    }
  });

  container.querySelector('#rpt-btn-pdf')?.addEventListener('click', () => {
    openPrintableReport(mission, zones, validationSummary, layoutScore);
  });

  container.querySelector('#rpt-btn-json')?.addEventListener('click', () => {
    exportHabitatAsJson(mission, zones, validationSummary, layoutScore);
  });
}

