import { HabitatZone, LayoutScore, MissionConfig, ValidationSummary } from '../types.ts';
import { showToast } from '../utils/toast.ts';

export function exportHabitatAsJson(
  mission: MissionConfig,
  zones: HabitatZone[],
  summary: ValidationSummary,
  score: LayoutScore
) {
  const exportData = {
    exportVersion: '1.0',
    timestamp: new Date().toISOString(),
    application: 'Orbital Habitat Designer',
    mission,
    zones,
    validationSummary: summary,
    score,
  };

  const jsonStr = JSON.stringify(exportData, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${mission.name.replace(/\s+/g, '_')}_HabReport.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function openPrintableReport(
  mission: MissionConfig,
  zones: HabitatZone[],
  summary: ValidationSummary,
  score: LayoutScore
) {
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    showToast('Please allow popups to generate the engineering report window.', 'warning');
    return;
  }

  const zoneRows = zones
    .map(
      (z, idx) => `
    <tr>
      <td style="padding: 6px 10px; border-bottom: 1px solid #cbd5e1; font-family: monospace;">${idx + 1}</td>
      <td style="padding: 6px 10px; border-bottom: 1px solid #cbd5e1; font-weight: 600;">${z.name}</td>
      <td style="padding: 6px 10px; border-bottom: 1px solid #cbd5e1; text-transform: uppercase; font-size: 11px;">${z.type}</td>
      <td style="padding: 6px 10px; border-bottom: 1px solid #cbd5e1;">${z.width}m × ${z.length}m × ${z.height}m</td>
      <td style="padding: 6px 10px; border-bottom: 1px solid #cbd5e1;">${(z.width * z.length).toFixed(1)} m² / ${(z.width * z.length * z.height).toFixed(1)} m³</td>
      <td style="padding: 6px 10px; border-bottom: 1px solid #cbd5e1;">${z.noiseEmission} dB</td>
      <td style="padding: 6px 10px; border-bottom: 1px solid #cbd5e1;">${z.privacyLevel}</td>
      <td style="padding: 6px 10px; border-bottom: 1px solid #cbd5e1;">${z.occupancy} crew</td>
    </tr>`
    )
    .join('');

  const conflictRows =
    summary.conflicts.length > 0
      ? summary.conflicts
          .map(
            (c) => `
      <div style="margin-bottom: 8px; padding: 10px; border-left: 4px solid ${
        c.severity === 'critical' ? '#ef4444' : '#f59e0b'
      }; background: #f8fafc; border-radius: 4px;">
        <strong style="color: ${c.severity === 'critical' ? '#b91c1c' : '#b45309'}; text-transform: uppercase;">[${
              c.severity
            }] ${c.type}</strong>
        <p style="margin: 4px 0 2px 0; font-size: 13px;">${c.message}</p>
        <span style="font-size: 12px; color: #475569;">Recommendation: ${c.recommendation}</span>
      </div>`
          )
          .join('')
      : '<p style="color: #15803d; font-weight: 500;">✓ No zone conflicts or safety collisions detected.</p>';

  const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <title>Engineering Design Report — ${mission.name}</title>
  <style>
    body {
      font-family: 'Segoe UI', Helvetica, Arial, sans-serif;
      margin: 0;
      padding: 30px;
      color: #0f172a;
      background: #ffffff;
      line-height: 1.5;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2px solid #0f172a;
      padding-bottom: 16px;
      margin-bottom: 24px;
    }
    .title {
      font-size: 24px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: -0.5px;
    }
    .badge {
      display: inline-block;
      padding: 4px 10px;
      background: #0f172a;
      color: #ffffff;
      border-radius: 4px;
      font-size: 12px;
      font-weight: 700;
    }
    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      margin-bottom: 24px;
    }
    .card {
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 16px;
      background: #f8fafc;
    }
    .card h3 {
      margin-top: 0;
      font-size: 14px;
      text-transform: uppercase;
      color: #64748b;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 6px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
      margin-top: 12px;
    }
    th {
      background: #f1f5f9;
      text-align: left;
      padding: 8px 10px;
      border-bottom: 2px solid #cbd5e1;
      font-weight: 700;
    }
    .score-circle {
      font-size: 36px;
      font-weight: 800;
      color: ${score.totalScore >= 80 ? '#16a34a' : score.totalScore >= 60 ? '#d97706' : '#dc2626'};
    }
    @media print {
      body { padding: 0; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="no-print" style="margin-bottom: 20px; text-align: right;">
    <button onclick="window.print()" style="padding: 8px 18px; background: #2563eb; color: #fff; border: none; border-radius: 6px; cursor: pointer; font-weight: 600;">Print / Save PDF</button>
  </div>

  <div class="header">
    <div>
      <div class="badge">NASA-STD-3001 COMPLIANCE REVIEW</div>
      <div class="title" style="margin-top: 6px;">ORBITAL HABITAT DESIGN REPORT</div>
      <div style="color: #64748b; font-size: 13px;">Generated: ${new Date().toUTCString()} | Model: ${mission.name}</div>
    </div>
    <div style="text-align: right;">
      <div class="score-circle">${score.totalScore}/100</div>
      <div style="font-size: 12px; font-weight: 700; color: #64748b;">FLIGHT READINESS INDEX</div>
    </div>
  </div>

  <div class="grid-2">
    <div class="card">
      <h3>Mission Profile</h3>
      <p style="margin: 4px 0;"><strong>Mission Type:</strong> ${mission.missionType}</p>
      <p style="margin: 4px 0;"><strong>Crew Complement:</strong> ${mission.crewSize} Astronauts</p>
      <p style="margin: 4px 0;"><strong>Mission Duration:</strong> ${mission.durationDays} Days</p>
      <p style="margin: 4px 0;"><strong>Emergency Airlocks:</strong> ${mission.emergencyExitsCount} Designated Units</p>
    </div>

    <div class="card">
      <h3>Pressure Hull Volumetrics</h3>
      <p style="margin: 4px 0;"><strong>Geometry:</strong> ${mission.geometry.toUpperCase()} (${mission.length}m × ${mission.width}m × ${mission.height}m)</p>
      <p style="margin: 4px 0;"><strong>Internal Hull Volume:</strong> ${summary.volume.totalInternalVolume} m³</p>
      <p style="margin: 4px 0;"><strong>Net Volume per Crew:</strong> ${summary.volume.volumePerCrew} m³ (Target: ${mission.targetVolumePerCrew} m³)</p>
      <p style="margin: 4px 0;"><strong>Space Utilization Ratio:</strong> ${summary.volume.spaceUtilizationPct}% floor area allocated</p>
    </div>
  </div>

  <div style="margin-bottom: 24px;">
    <h3 style="font-size: 16px; border-bottom: 2px solid #0f172a; padding-bottom: 6px;">1. HABITAT COMPARTMENT MANIFEST (${zones.length} MODULES)</h3>
    <table>
      <thead>
        <tr>
          <th>#</th>
          <th>Zone Name</th>
          <th>Class</th>
          <th>Dimensions</th>
          <th>Area / Volume</th>
          <th>Acoustics</th>
          <th>Privacy</th>
          <th>Capacity</th>
        </tr>
      </thead>
      <tbody>
        ${zoneRows}
      </tbody>
    </table>
  </div>

  <div style="margin-bottom: 24px;">
    <h3 style="font-size: 16px; border-bottom: 2px solid #0f172a; padding-bottom: 6px;">2. REAL-TIME SAFETY & ACOUSTIC VALIDATION</h3>
    ${conflictRows}
  </div>

  <div class="grid-2">
    <div class="card">
      <h3>Emergency Egress Analysis</h3>
      <p style="margin: 4px 0;"><strong>Total Habitable Zones:</strong> ${zones.length}</p>
      <p style="margin: 4px 0;"><strong>Trapped / Unreachable Compartments:</strong> ${summary.unreachableZonesCount}</p>
      <p style="margin: 4px 0;"><strong>Egress Score:</strong> ${score.breakdown.emergencyAccessibility.score}/100 (${score.breakdown.emergencyAccessibility.status.toUpperCase()})</p>
      <p style="font-size: 12px; color: #64748b; margin-top: 8px;">${score.breakdown.emergencyAccessibility.details}</p>
    </div>

    <div class="card">
      <h3>Flight Surgeon & Mission Recommendations</h3>
      <ul style="margin: 4px 0; padding-left: 20px; font-size: 13px;">
        ${score.recommendations.map((r) => `<li>${r}</li>`).join('')}
      </ul>
    </div>
  </div>

  <div style="margin-top: 32px; padding-top: 16px; border-top: 1px solid #cbd5e1; font-size: 11px; color: #94a3b8; text-align: center;">
    Orbital Habitat Designer — Flight Systems Architecture Directorate — Confidential & Proprietary
  </div>
</body>
</html>
`;

  printWindow.document.open();
  printWindow.document.write(htmlContent);
  printWindow.document.close();
}
