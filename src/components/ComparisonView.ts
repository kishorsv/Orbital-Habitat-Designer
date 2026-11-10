import { appState } from '../state.ts';
import { showToast } from '../utils/toast.ts';

export function renderComparisonView(container: HTMLElement) {
  const state = appState.getState();
  const { savedDesigns, mission, layoutScore, validationSummary, zones } = state;

  const currentAsSaved = {
    id: 'current_active',
    name: `${mission.name} (Current Active)`,
    description: 'Current real-time layout in workspace',
    createdAt: 'Just now',
    updatedAt: 'Just now',
    mission,
    zones,
    score: layoutScore,
    version: 1,
  };

  const allItems = [currentAsSaved, ...savedDesigns];

  container.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 16px; padding: 14px 16px; max-width: 1300px; margin: 0 auto; width: 100%;">
      <!-- Header -->
      <div class="glass-panel" style="padding: 16px 20px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; border-left: 4px solid var(--purple);">
        <div>
          <h2 class="font-heading" style="margin: 0; font-size: 20px; font-weight: 700; color: #F5F8FF;">
            HABITAT DESIGN COMPARISON CENTER
          </h2>
          <div style="font-size: 12px; color: var(--text-muted); margin-top: 2px;">
            Side-by-side aerospace trade study: evaluate competing compartment arrangements across flight criteria.
          </div>
        </div>

        <button id="cmp-btn-save-current" class="btn-aerospace" style="padding: 6px 14px; font-size: 12px;">
          💾 Snapshot Current Layout
        </button>
      </div>

      <!-- Comparison Matrix Table -->
      <div class="glass-panel" style="padding: 20px; overflow-x: auto;">
        <table style="width: 100%; border-collapse: collapse; font-size: 12px; text-align: left; min-width: 700px;">
          <thead>
            <tr style="border-bottom: 2px solid rgba(40,123,255,0.3); color: var(--text-muted); font-size: 11px; text-transform: uppercase;">
              <th style="padding: 10px 14px; width: 220px;">ENGINEERING METRIC</th>
              ${allItems
                .map(
                  (item, idx) => `
                <th style="padding: 10px 14px;">
                  <div style="color: ${idx === 0 ? 'var(--cyan)' : '#F5F8FF'}; font-weight: 700; font-size: 13px;">
                    ${item.name}
                  </div>
                  <div style="font-size: 10px; color: var(--text-muted); font-weight: normal; margin-top: 2px;">
                    ${item.mission.crewSize} Crew • ${item.mission.durationDays}d
                  </div>
                </th>
              `
                )
                .join('')}
            </tr>
          </thead>
          <tbody>
            <!-- Total Score -->
            <tr style="border-bottom: 1px solid rgba(132,147,168,0.15); background: rgba(15,27,51,0.4);">
              <td style="padding: 12px 14px; font-weight: 700; color: #F5F8FF;">TOTAL FLIGHT SCORE</td>
              ${allItems
                .map(
                  (item) => `
                <td style="padding: 12px 14px;">
                  <span style="font-size: 18px; font-weight: 800; font-family: monospace; color: ${
                    item.score.totalScore >= 80 ? 'var(--success-green)' : item.score.totalScore >= 60 ? 'var(--warning-orange)' : 'var(--critical-red)'
                  };">
                    ${item.score.totalScore}/100
                  </span>
                </td>
              `
                )
                .join('')}
            </tr>

            <!-- Volume / Crew -->
            <tr style="border-bottom: 1px solid rgba(132,147,168,0.1);">
              <td style="padding: 10px 14px; color: var(--text-muted);">Net Vol / Astronaut (m³)</td>
              ${allItems
                .map((item) => {
                  const volPerCrew =
                    item.mission.geometry === 'cylindrical'
                      ? (Math.PI * Math.pow(item.mission.width / 2, 2) * item.mission.length) / item.mission.crewSize
                      : (item.mission.length * item.mission.width * item.mission.height) / item.mission.crewSize;
                  return `
                  <td style="padding: 10px 14px; font-family: monospace; font-weight: 600;">
                    ${volPerCrew.toFixed(1)} m³
                  </td>
                `;
                })
                .join('')}
            </tr>

            <!-- Zone Conflicts -->
            <tr style="border-bottom: 1px solid rgba(132,147,168,0.1);">
              <td style="padding: 10px 14px; color: var(--text-muted);">Safety & Zoning Conflicts</td>
              ${allItems
                .map(
                  (item) => `
                <td style="padding: 10px 14px; font-family: monospace; color: ${
                  item.score.criticalFailures.length > 0 ? 'var(--critical-red)' : 'var(--success-green)'
                };">
                  ${item.score.criticalFailures.length} Critical
                </td>
              `
                )
                .join('')}
            </tr>

            <!-- Acoustic Rating -->
            <tr style="border-bottom: 1px solid rgba(132,147,168,0.1);">
              <td style="padding: 10px 14px; color: var(--text-muted);">Acoustic Management (15%)</td>
              ${allItems
                .map(
                  (item) => `
                <td style="padding: 10px 14px; font-family: monospace;">
                  ${item.score.breakdown.noiseManagement.score}%
                </td>
              `
                )
                .join('')}
            </tr>

            <!-- Emergency Egress -->
            <tr style="border-bottom: 1px solid rgba(132,147,168,0.1);">
              <td style="padding: 10px 14px; color: var(--text-muted);">Emergency Egress (25%)</td>
              ${allItems
                .map(
                  (item) => `
                <td style="padding: 10px 14px; font-family: monospace; font-weight: bold; color: ${
                  item.score.breakdown.emergencyAccessibility.score >= 80 ? 'var(--success-green)' : 'var(--warning-orange)'
                };">
                  ${item.score.breakdown.emergencyAccessibility.score}%
                </td>
              `
                )
                .join('')}
            </tr>

            <!-- Space Utilization -->
            <tr style="border-bottom: 1px solid rgba(132,147,168,0.1);">
              <td style="padding: 10px 14px; color: var(--text-muted);">Deck Floor Allocation</td>
              ${allItems
                .map(
                  (item) => `
                <td style="padding: 10px 14px; font-family: monospace;">
                  ${item.score.breakdown.spaceUtilization.score}%
                </td>
              `
                )
                .join('')}
            </tr>

            <!-- Action: Load Design -->
            <tr>
              <td style="padding: 12px 14px; color: var(--text-muted);">Action</td>
              ${allItems
                .map((item, idx) =>
                  idx === 0
                    ? `
                  <td style="padding: 12px 14px;">
                    <span style="font-size: 11px; color: var(--cyan); font-weight: bold;">ACTIVE WORKSPACE</span>
                  </td>
                `
                    : `
                  <td style="padding: 12px 14px;">
                    <button class="btn-secondary btn-load-saved-design" data-design-id="${item.id}" style="padding: 4px 10px; font-size: 11px;">
                      Load into Editor →
                    </button>
                  </td>
                `
                )
                .join('')}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `;

  container.querySelector('#cmp-btn-save-current')?.addEventListener('click', () => {
    appState.saveCurrentDesign();
    showToast('Current layout snapshot added to design comparison matrix!', 'success');
    renderComparisonView(container);
  });

  const loadBtns = container.querySelectorAll('.btn-load-saved-design');
  loadBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const did = btn.getAttribute('data-design-id');
      if (did) {
        appState.loadSavedDesign(did);
        appState.setTab('editor2d');
      }
    });
  });
}
