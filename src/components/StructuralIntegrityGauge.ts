import { calculateStructuralStress, StructuralStressReport } from '../services/structuralStressEngine.ts';
import { HabitatZone, MissionConfig } from '../types.ts';

export interface StructuralGaugeCallbacks {
  onToggleStressHeatmap?: (enabled: boolean, report: StructuralStressReport) => void;
  onSelectZone?: (zoneId: string) => void;
}

export class StructuralIntegrityGauge {
  private container: HTMLElement;
  private mission: MissionConfig;
  private zones: HabitatZone[];
  private callbacks: StructuralGaugeCallbacks;
  
  private isExpanded: boolean = false;
  private isHeatmapActive: boolean = false;
  private currentDisplayMode: 'integrity' | 'stress' = 'integrity'; // Toggle between % and MPa
  private report: StructuralStressReport;

  constructor(
    parent: HTMLElement,
    mission: MissionConfig,
    zones: HabitatZone[],
    callbacks: StructuralGaugeCallbacks = {}
  ) {
    this.container = document.createElement('div');
    this.container.id = 'structural-integrity-gauge-widget';
    this.container.className = 'structural-gauge-panel';
    parent.appendChild(this.container);

    this.mission = mission;
    this.zones = zones;
    this.callbacks = callbacks;
    this.report = calculateStructuralStress(mission, zones);

    this.render();
  }

  public updateData(mission: MissionConfig, zones: HabitatZone[]) {
    this.mission = mission;
    this.zones = zones;
    this.report = calculateStructuralStress(mission, zones);
    this.render();

    // If heatmap is active, notify 3D viewer of updated report
    if (this.isHeatmapActive && this.callbacks.onToggleStressHeatmap) {
      this.callbacks.onToggleStressHeatmap(true, this.report);
    }
  }

  public getReport(): StructuralStressReport {
    return this.report;
  }

  public isHeatmapEnabled(): boolean {
    return this.isHeatmapActive;
  }

  public dispose() {
    this.container.remove();
  }

  private render() {
    const r = this.report;
    const isNominal = r.status === 'NOMINAL';
    const isElevated = r.status === 'ELEVATED';
    const isCritical = r.status === 'CRITICAL';

    // SVG Circular Arc Geometry
    // We use a 270-degree circular arc (from 135 deg to 405 deg)
    const radius = 68;
    const strokeWidth = 9;
    const arcTotalLength = 2 * Math.PI * radius * (270 / 360); // approx 320.44

    // Normalized progress value (0 to 1)
    const progressFrac = this.currentDisplayMode === 'integrity'
      ? r.integrityPct / 100
      : Math.min(1.0, r.peakStressMpa / r.nominalMaxMpa);

    const strokeDashoffset = arcTotalLength * (1 - Math.max(0.01, progressFrac));

    // Dynamic gradient color stops based on status
    const gradStart = isCritical ? '#FFAA42' : isElevated ? '#287BFF' : '#20DDF5';
    const gradEnd = isCritical ? '#FF465F' : isElevated ? '#FFAA42' : '#35D69A';
    const glowColor = r.statusColor;

    // Generate radial calibration tick marks for the outer ring
    const totalTicks = 28;
    let ticksSvg = '';
    for (let i = 0; i <= totalTicks; i++) {
      const angleDeg = 135 + (i / totalTicks) * 270;
      const angleRad = (angleDeg * Math.PI) / 180;
      const isMajor = i % 7 === 0;
      const innerR = isMajor ? 79 : 82;
      const outerR = 86;

      const x1 = 100 + innerR * Math.cos(angleRad);
      const y1 = 100 + innerR * Math.sin(angleRad);
      const x2 = 100 + outerR * Math.cos(angleRad);
      const y2 = 100 + outerR * Math.sin(angleRad);

      const tickColor = (i / totalTicks) <= progressFrac ? r.statusColor : 'rgba(132, 147, 168, 0.28)';
      const tickWidth = isMajor ? 2.5 : 1.2;

      ticksSvg += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${tickColor}" stroke-width="${tickWidth}" stroke-linecap="round" />`;
    }

    this.container.innerHTML = `
      <div 
        class="glass-panel" 
        style="
          position: absolute;
          top: 14px;
          right: 18px;
          z-index: 25;
          width: ${this.isExpanded ? '320px' : '220px'};
          padding: 14px 16px;
          border-radius: 20px;
          border: 1px solid ${isCritical ? 'rgba(255,70,95,0.6)' : isElevated ? 'rgba(255,170,66,0.5)' : 'rgba(40,123,255,0.45)'};
          background: linear-gradient(180deg, rgba(9, 22, 43, 0.94) 0%, rgba(5, 9, 20, 0.97) 100%);
          box-shadow: 0 16px 40px rgba(0,0,0,0.7), 0 0 25px ${glowColor}25;
          transition: width 0.3s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.3s ease;
          backdrop-filter: blur(16px);
          user-select: none;
        "
      >
        <!-- Header Strip -->
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
          <div style="display: flex; align-items: center; gap: 6px;">
            <span style="display: inline-block; width: 7px; height: 7px; border-radius: 50%; background: ${r.statusColor}; box-shadow: 0 0 8px ${r.statusColor};"></span>
            <span style="font-size: 10px; font-weight: 800; color: #20DDF5; letter-spacing: 1.1px; font-family: monospace; text-transform: uppercase;">
              STRUCTURAL INTEGRITY
            </span>
          </div>

          <div style="display: flex; align-items: center; gap: 4px;">
            <button 
              id="gauge-btn-toggle-expand"
              title="${this.isExpanded ? 'Collapse telemetry' : 'Expand full telemetry'}"
              style="
                background: rgba(40, 123, 255, 0.15); 
                border: 1px solid rgba(40, 123, 255, 0.35); 
                color: #C4D2E6; 
                border-radius: 6px; 
                width: 24px; 
                height: 24px; 
                display: flex; 
                align-items: center; 
                justify-content: center; 
                font-size: 11px; 
                cursor: pointer;
              "
            >
              ${this.isExpanded ? '⤢' : '⤡'}
            </button>
          </div>
        </div>

        <!-- Circular SVG Gauge Component -->
        <div style="display: flex; justify-content: center; align-items: center; position: relative; margin: 4px 0 6px 0;">
          <svg 
            id="circular-svg-gauge-canvas"
            viewBox="0 0 200 200" 
            style="width: 172px; height: 172px; cursor: pointer; filter: drop-shadow(0 4px 14px rgba(0,0,0,0.5));"
            title="Click to toggle between Structural Integrity (%) and Peak Shear Stress (MPa)"
          >
            <defs>
              <!-- Dynamic Linear Gradient for the Arc -->
              <linearGradient id="gauge-arc-grad" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="${gradStart}" />
                <stop offset="100%" stop-color="${gradEnd}" />
              </linearGradient>

              <!-- Radial glow filter for critical/high stress -->
              <filter id="gauge-filter-glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="3.5" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
            </defs>

            <!-- Background Concentric Rings -->
            <circle cx="100" cy="100" r="94" fill="none" stroke="rgba(40, 123, 255, 0.12)" stroke-width="1" stroke-dasharray="3, 3" />
            <circle cx="100" cy="100" r="68" fill="none" stroke="rgba(11, 20, 38, 0.9)" stroke-width="${strokeWidth}" />
            <circle cx="100" cy="100" r="54" fill="rgba(5, 9, 20, 0.72)" stroke="rgba(40, 123, 255, 0.2)" stroke-width="1" />

            <!-- Calibration Radial Ticks -->
            ${ticksSvg}

            <!-- Background Track Arc (270 deg) -->
            <!-- Path from (100+r*cos(135), 100+r*sin(135)) to (100+r*cos(405), 100+r*sin(405)) -->
            <path
              d="M 51.92 148.08 A 68 68 0 1 1 148.08 148.08"
              fill="none"
              stroke="rgba(132, 147, 168, 0.16)"
              stroke-width="${strokeWidth}"
              stroke-linecap="round"
            />

            <!-- Active Animated Colored Progress Arc -->
            <path
              d="M 51.92 148.08 A 68 68 0 1 1 148.08 148.08"
              fill="none"
              stroke="url(#gauge-arc-grad)"
              stroke-width="${strokeWidth}"
              stroke-linecap="round"
              stroke-dasharray="${arcTotalLength.toFixed(1)}"
              stroke-dashoffset="${strokeDashoffset.toFixed(1)}"
              filter="${isCritical ? 'url(#gauge-filter-glow)' : 'none'}"
              style="transition: stroke-dashoffset 0.8s cubic-bezier(0.16, 1, 0.3, 1), stroke 0.4s ease;"
            />

            <!-- Center Numerical Readout & Labels (Clickable to toggle mode) -->
            <g transform="translate(100, 92)" text-anchor="middle">
              ${
                this.currentDisplayMode === 'integrity'
                  ? `
                  <text y="-2" fill="#F5F8FF" font-family="'Space Grotesk', Inter, sans-serif" font-size="34" font-weight="900" letter-spacing="-1">
                    ${r.integrityPct}<tspan font-size="16" font-weight="600" fill="${r.statusColor}">%</tspan>
                  </text>
                  <text y="18" fill="#8493A8" font-family="monospace" font-size="8.5" font-weight="700" letter-spacing="1">
                    HULL INTEGRITY
                  </text>
                `
                  : `
                  <text y="-2" fill="${r.statusColor}" font-family="'Space Grotesk', Inter, sans-serif" font-size="28" font-weight="900" letter-spacing="-0.5">
                    ${r.peakStressMpa}
                  </text>
                  <text y="18" fill="#8493A8" font-family="monospace" font-size="8.5" font-weight="700" letter-spacing="1">
                    PEAK MPa LOAD
                  </text>
                `
              }
              <text y="32" fill="${r.statusColor}" font-family="monospace" font-size="9" font-weight="800" letter-spacing="0.8">
                ${r.status}
              </text>
            </g>

            <!-- Bottom Indicator Scale Min/Max -->
            <text x="46" y="166" fill="#8493A8" font-family="monospace" font-size="8" text-anchor="middle">0%</text>
            <text x="100" y="182" fill="#20DDF5" font-family="monospace" font-size="7.5" text-anchor="middle">CLICK TO TOGGLE</text>
            <text x="154" y="166" fill="#8493A8" font-family="monospace" font-size="8" text-anchor="middle">100%</text>
          </svg>
        </div>

        <!-- Primary Readout Quick Bar -->
        <div style="display: flex; justify-content: space-between; align-items: center; background: rgba(5,9,20,0.6); padding: 6px 10px; border-radius: 8px; border: 1px solid rgba(40,123,255,0.2); margin-top: 4px;">
          <div style="font-size: 10px; color: var(--text-muted); font-family: monospace;">
            PEAK STRESS:
          </div>
          <div style="font-size: 11px; font-weight: 700; color: ${r.statusColor}; font-family: monospace;">
            ${r.peakStressMpa} / ${r.nominalMaxMpa} MPa
          </div>
        </div>

        <!-- 3D Stress Heatmap Action Button -->
        <div style="margin-top: 8px;">
          <button 
            id="gauge-btn-toggle-heatmap" 
            class="${this.isHeatmapActive ? 'btn-aerospace' : 'btn-secondary'}" 
            style="width: 100%; justify-content: center; padding: 6px 10px; font-size: 11px; font-weight: 700;"
          >
            <span>${this.isHeatmapActive ? '🔥 3D Stress Heatmap: ON' : '👁 View 3D Stress Heatmap'}</span>
          </button>
        </div>

        <!-- Expanded Telemetry Drawer -->
        ${
          this.isExpanded
            ? `
          <div style="margin-top: 12px; padding-top: 10px; border-top: 1px solid rgba(132, 147, 168, 0.2); display: flex; flex-direction: column; gap: 8px;">
            <div style="font-size: 10px; font-weight: 700; color: #20DDF5; letter-spacing: 0.8px; text-transform: uppercase;">
              REAL-TIME STRESS DECOMPOSITION
            </div>

            <!-- Metric 1: Mass Balance / Center of Mass Offset -->
            <div>
              <div style="display: flex; justify-content: space-between; font-size: 10px; margin-bottom: 2px;">
                <span style="color: var(--text-muted);">CoM Axial Deviation:</span>
                <span style="font-family: monospace; font-weight: 700; color: ${r.comOffsetM > r.comOffsetToleranceM ? '#FF465F' : '#35D69A'};">
                  ${r.comOffsetM.toFixed(2)}m (Max: ${r.comOffsetToleranceM}m)
                </span>
              </div>
              <div style="width: 100%; height: 5px; background: rgba(132,147,168,0.2); border-radius: 3px; overflow: hidden;">
                <div style="width: ${r.massBalanceScore}%; height: 100%; background: ${r.massBalanceScore > 75 ? '#35D69A' : r.massBalanceScore > 50 ? '#FFAA42' : '#FF465F'};"></div>
              </div>
            </div>

            <!-- Metric 2: Safety Margin Factor -->
            <div>
              <div style="display: flex; justify-content: space-between; font-size: 10px; margin-bottom: 2px;">
                <span style="color: var(--text-muted);">NASA Safety Margin:</span>
                <span style="font-family: monospace; font-weight: 700; color: ${r.safetyMarginFactor >= 1.4 ? '#35D69A' : '#FF465F'};">
                  ${r.safetyMarginFactor.toFixed(2)}x (Min: 1.40x)
                </span>
              </div>
              <div style="width: 100%; height: 5px; background: rgba(132,147,168,0.2); border-radius: 3px; overflow: hidden;">
                <div style="width: ${Math.min(100, (r.safetyMarginFactor / 2.0) * 100)}%; height: 100%; background: ${r.safetyMarginFactor >= 1.4 ? '#20DDF5' : '#FF465F'};"></div>
              </div>
            </div>

            <!-- Metric 3: Acoustic / Resonance Strain -->
            <div>
              <div style="display: flex; justify-content: space-between; font-size: 10px; margin-bottom: 2px;">
                <span style="color: var(--text-muted);">Vibration Dampening:</span>
                <span style="font-family: monospace; font-weight: 700; color: ${r.vibrationFatigueScore > 70 ? '#35D69A' : '#FFAA42'};">
                  ${r.vibrationFatigueScore}%
                </span>
              </div>
              <div style="width: 100%; height: 5px; background: rgba(132,147,168,0.2); border-radius: 3px; overflow: hidden;">
                <div style="width: ${r.vibrationFatigueScore}%; height: 100%; background: ${r.vibrationFatigueScore > 70 ? '#35D69A' : '#FFAA42'};"></div>
              </div>
            </div>

            <!-- Localized Critical Stress Alert -->
            <div style="padding: 6px 8px; border-radius: 6px; background: rgba(5,9,20,0.7); border: 1px solid rgba(40,123,255,0.2); font-size: 9.5px; line-height: 1.35;">
              <span style="color: #20DDF5; font-weight: 700;">MAX LOCAL LOAD:</span>
              <span style="color: #F5F8FF;">${r.highestStressZoneName}</span>
              <div style="color: var(--text-muted); margin-top: 2px;">
                Total Launch / Habitat Mass: <span style="color: #F5F8FF; font-family: monospace;">${r.totalMassKg} kg</span>
              </div>
            </div>
          </div>
        `
            : ''
        }
      </div>
    `;

    // Event Listeners
    // 1. Toggle mode when clicking SVG
    this.container.querySelector('#circular-svg-gauge-canvas')?.addEventListener('click', () => {
      this.currentDisplayMode = this.currentDisplayMode === 'integrity' ? 'stress' : 'integrity';
      this.render();
    });

    // 2. Expand/Collapse toggle
    this.container.querySelector('#gauge-btn-toggle-expand')?.addEventListener('click', () => {
      this.isExpanded = !this.isExpanded;
      this.render();
    });

    // 3. 3D Stress Heatmap toggle
    this.container.querySelector('#gauge-btn-toggle-heatmap')?.addEventListener('click', () => {
      this.isHeatmapActive = !this.isHeatmapActive;
      this.render();
      if (this.callbacks.onToggleStressHeatmap) {
        this.callbacks.onToggleStressHeatmap(this.isHeatmapActive, this.report);
      }
    });
  }
}
