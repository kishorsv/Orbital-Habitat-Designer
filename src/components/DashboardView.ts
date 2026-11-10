import * as THREE from 'three';
import { appState } from '../state.ts';
import { showToast } from '../utils/toast.ts';

export function renderDashboardView(container: HTMLElement) {
  const state = appState.getState();
  const { mission, zones, validationSummary, layoutScore } = state;

  container.innerHTML = `
    <div class="nova-dashboard-root" style="
      position: relative;
      width: 100%;
      padding: 4px 18px 20px 18px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      box-sizing: border-box;
      max-width: 1680px;
      margin: 0 auto;
    ">
      
      <!-- Outer Futuristic Frame & Hero Stage (Matching Screenshot) -->
      <section class="nova-hero-stage" style="
        position: relative;
        width: 100%;
        height: 410px;
        min-height: 410px;
        border-radius: 24px;
        background: radial-gradient(circle at 62% 45%, rgba(13, 27, 54, 0.35) 0%, rgba(2, 6, 17, 0.98) 80%), #030712;
        border: 1px solid rgba(255, 255, 255, 0.08);
        box-shadow: inset 0 0 120px rgba(0, 0, 0, 0.85), 0 20px 50px rgba(0, 0, 0, 0.7);
        overflow: hidden;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 22px 38px;
        box-sizing: border-box;
      ">
        
        <!-- Interactive 3D WebGL Globe Canvas Container -->
        <div id="hero-planet-canvas-container" style="
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          pointer-events: auto;
          z-index: 1;
        ">
          <canvas id="hero-planet-canvas" style="width: 100%; height: 100%; display: block;"></canvas>
        </div>

        <!-- Left Audio / Frequency Pill (Matching far-left indicator in reference) -->
        <div style="
          position: absolute;
          left: 18px;
          top: 50%;
          transform: translateY(-50%);
          z-index: 10;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
        ">
          <div style="
            width: 1px;
            height: 32px;
            background: linear-gradient(180deg, transparent, rgba(255,255,255,0.25), transparent);
          "></div>
          <button id="hero-btn-audio-toggle" title="Atmospheric Audio Frequency" style="
            width: 32px;
            height: 32px;
            border-radius: 50%;
            background: rgba(15, 23, 42, 0.65);
            backdrop-filter: blur(12px);
            border: 1px solid rgba(255, 255, 255, 0.12);
            color: rgba(255, 255, 255, 0.8);
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            transition: all 0.2s ease;
          ">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
              <polygon points="5 3 19 12 5 21 5 3"></polygon>
            </svg>
          </button>
          <div style="
            writing-mode: vertical-lr;
            transform: rotate(180deg);
            font-size: 8px;
            letter-spacing: 2px;
            color: rgba(255, 255, 255, 0.3);
            font-family: monospace;
          ">
            ECI-492
          </div>
        </div>

        <!-- Left Headline & Content Block -->
        <div style="
          position: relative;
          z-index: 5;
          max-width: 500px;
          display: flex;
          flex-direction: column;
          gap: 16px;
          pointer-events: none;
        ">
          <!-- System Status Badge -->
          <div style="pointer-events: auto;">
            <div class="system-status-indicator" title="Orbital Telemetry Link Active">
              <span class="system-status-dot-wrapper">
                <span class="system-status-ping"></span>
                <span class="system-status-dot"></span>
              </span>
              <span>SYSTEM STATUS</span>
              <span style="color: rgba(255, 255, 255, 0.3);">•</span>
              <span style="color: #35D69A; font-weight: 600; letter-spacing: 1px;">NOMINAL</span>
            </div>
          </div>

          <!-- Hero Headline -->
          <div style="
            font-family: 'Space Grotesk', -apple-system, sans-serif;
            font-weight: 800;
            font-size: clamp(40px, 4.4vw, 58px);
            line-height: 1.0;
            letter-spacing: -0.5px;
            color: #FFFFFF;
            text-transform: uppercase;
          ">
            <div>EXPLORE.</div>
            <div>DISCOVER.</div>
            <div style="color: #35D69A; text-shadow: 0 0 32px rgba(53, 214, 154, 0.45);">
              BUILD.
            </div>
          </div>

          <!-- Subtitle -->
          <p style="
            font-size: 14px;
            line-height: 1.5;
            color: rgba(255, 255, 255, 0.65);
            margin: 0;
            font-weight: 400;
            max-width: 420px;
          ">
            Design intelligent habitats. Explore new worlds. Build humanity's future beyond Earth.
          </p>

          <!-- Action CTA Buttons -->
          <div style="
            display: flex;
            align-items: center;
            gap: 12px;
            margin-top: 4px;
            pointer-events: auto;
          ">
            <button id="hero-btn-launch-mission" style="
              padding: 10px 24px;
              border-radius: 9999px;
              background: #FFFFFF;
              border: 1px solid #FFFFFF;
              color: #050914;
              font-family: 'Inter', sans-serif;
              font-size: 12px;
              font-weight: 700;
              letter-spacing: 0.5px;
              display: flex;
              align-items: center;
              gap: 8px;
              cursor: pointer;
              transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
              box-shadow: 0 4px 18px rgba(255, 255, 255, 0.25);
            ">
              <span>LAUNCH MISSION</span>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <line x1="7" y1="17" x2="17" y2="7"></line>
                <polyline points="7 7 17 7 17 17"></polyline>
              </svg>
            </button>

            <button id="hero-btn-explore-habitats" style="
              padding: 10px 22px;
              border-radius: 9999px;
              background: rgba(15, 23, 42, 0.6);
              backdrop-filter: blur(16px);
              border: 1px solid rgba(255, 255, 255, 0.18);
              color: #FFFFFF;
              font-family: 'Inter', sans-serif;
              font-size: 12px;
              font-weight: 600;
              letter-spacing: 0.5px;
              display: flex;
              align-items: center;
              gap: 8px;
              cursor: pointer;
              transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
            ">
              <span>EXPLORE HABITATS</span>
              <span style="color: #20DDF5;">✦</span>
            </button>
          </div>
        </div>

        <!-- Floating HUD Target Indicator Box (Near Planet) -->
        <div id="hero-hud-target-indicator" style="
          position: absolute;
          right: 22%;
          top: 20%;
          z-index: 5;
          pointer-events: none;
          display: flex;
          align-items: flex-start;
        ">
          <!-- Target Bracket Reticle -->
          <div style="
            padding: 8px 14px;
            border-radius: 10px;
            background: rgba(5, 11, 24, 0.7);
            backdrop-filter: blur(16px);
            border: 1px solid rgba(255, 255, 255, 0.15);
            box-shadow: 0 8px 24px rgba(0, 0, 0, 0.6);
            display: flex;
            flex-direction: column;
            gap: 2px;
          ">
            <span style="font-size: 8px; letter-spacing: 1.5px; color: rgba(255, 255, 255, 0.5); font-family: monospace;">TARGET</span>
            <span style="font-size: 13px; font-weight: 700; color: #FFFFFF; letter-spacing: 0.5px; font-family: 'Space Grotesk', sans-serif;">
              KEPLER-186F
            </span>
            <span style="font-size: 9px; color: #20DDF5; font-family: monospace;">
              DISTANCE 492.1 LY
            </span>
          </div>
        </div>

        <!-- Right Side Statistics Strip (Matching reference screenshot) -->
        <div style="
          position: relative;
          z-index: 5;
          display: flex;
          flex-direction: column;
          gap: 14px;
          text-align: right;
          pointer-events: auto;
          padding-left: 20px;
        ">
          <!-- Metric 1: Active Missions -->
          <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 2px;">
            <div style="
              width: 24px;
              height: 24px;
              border-radius: 50%;
              border: 1px solid rgba(255, 255, 255, 0.2);
              display: flex;
              align-items: center;
              justify-content: center;
              margin-bottom: 2px;
            ">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2">
                <circle cx="12" cy="12" r="10"></circle>
                <circle cx="12" cy="12" r="3"></circle>
              </svg>
            </div>
            <div style="font-family: 'Space Grotesk', sans-serif; font-size: 24px; font-weight: 800; color: #FFFFFF; line-height: 1;">
              07
            </div>
            <div style="font-size: 8px; letter-spacing: 1.5px; color: rgba(255, 255, 255, 0.5); text-transform: uppercase;">
              ACTIVE MISSIONS
            </div>
          </div>

          <!-- Metric 2: Habitats Designed -->
          <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 2px;">
            <div style="
              width: 24px;
              height: 24px;
              border-radius: 50%;
              border: 1px solid rgba(255, 255, 255, 0.2);
              display: flex;
              align-items: center;
              justify-content: center;
              margin-bottom: 2px;
            ">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2">
                <rect x="3" y="3" width="18" height="18" rx="2"></rect>
                <line x1="9" y1="3" x2="9" y2="21"></line>
              </svg>
            </div>
            <div style="font-family: 'Space Grotesk', sans-serif; font-size: 24px; font-weight: 800; color: #FFFFFF; line-height: 1;">
              23
            </div>
            <div style="font-size: 8px; letter-spacing: 1.5px; color: rgba(255, 255, 255, 0.5); text-transform: uppercase;">
              HABITATS DESIGNED
            </div>
          </div>

          <!-- Metric 3: Planets Explored -->
          <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 2px;">
            <div style="
              width: 24px;
              height: 24px;
              border-radius: 50%;
              border: 1px solid rgba(255, 255, 255, 0.2);
              display: flex;
              align-items: center;
              justify-content: center;
              margin-bottom: 2px;
            ">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2">
                <circle cx="12" cy="12" r="9"></circle>
                <line x1="3.6" y1="9" x2="20.4" y2="9"></line>
                <line x1="3.6" y1="15" x2="20.4" y2="15"></line>
              </svg>
            </div>
            <div style="font-family: 'Space Grotesk', sans-serif; font-size: 24px; font-weight: 800; color: #FFFFFF; line-height: 1;">
              14
            </div>
            <div style="font-size: 8px; letter-spacing: 1.5px; color: rgba(255, 255, 255, 0.5); text-transform: uppercase;">
              PLANETS EXPLORED
            </div>
          </div>

          <!-- Metric 4: Resources Analyzed -->
          <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 2px;">
            <div style="
              width: 24px;
              height: 24px;
              border-radius: 50%;
              border: 1px solid rgba(255, 255, 255, 0.2);
              display: flex;
              align-items: center;
              justify-content: center;
              margin-bottom: 2px;
            ">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2">
                <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"></path>
                <line x1="4" y1="22" x2="4" y2="15"></line>
              </svg>
            </div>
            <div style="font-family: 'Space Grotesk', sans-serif; font-size: 24px; font-weight: 800; color: #FFFFFF; line-height: 1;">
              100%
            </div>
            <div style="font-size: 8px; letter-spacing: 1.5px; color: rgba(255, 255, 255, 0.5); text-transform: uppercase;">
              RESOURCES ANALYZED
            </div>
          </div>
        </div>
      </section>

      <!-- Bottom Dashboard Row: 4 Cards + 1 Edge Peek Card (Matching screenshot) -->
      <section style="
        display: grid;
        grid-template-columns: repeat(4, 1fr) 120px;
        gap: 14px;
        width: 100%;
        box-sizing: border-box;
      ">
        
        <!-- Card 1: FLEET STATUS (Wireframe 3D Spacecraft) -->
        <div id="card-fleet-status" class="nova-dash-card" style="
          border-radius: 18px;
          background: rgba(9, 16, 32, 0.75);
          backdrop-filter: blur(20px);
          border: 1px solid rgba(255, 255, 255, 0.08);
          padding: 14px 16px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          height: 195px;
          cursor: pointer;
          transition: all 0.25s ease;
          position: relative;
          overflow: hidden;
        ">
          <!-- Card Header -->
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="font-size: 11px; font-weight: 700; letter-spacing: 1.5px; color: rgba(255, 255, 255, 0.85); text-transform: uppercase;">
              FLEET STATUS
            </span>
            <span id="fleet-active-badge" class="fleet-count-badge" title="Active Fleet: 3 / 5 Ready">
              3/5
            </span>
          </div>

          <!-- Center Wireframe Spacecraft Canvas with 3D Tilt Stage -->
          <div class="fleet-ship-stage">
            <canvas id="fleet-ship-canvas" style="width: 100%; height: 100%;"></canvas>
          </div>

          <!-- Card Footer -->
          <div>
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px;">
              <div>
                <div style="font-size: 12px; font-weight: 700; color: #FFFFFF; font-family: 'Space Grotesk', sans-serif;">
                  NSS VOYAGER
                </div>
                <div style="font-size: 9px; color: #35D69A; display: flex; align-items: center; gap: 4px; font-family: monospace;">
                  <span style="width: 4px; height: 4px; border-radius: 50%; background: #35D69A; display: inline-block;"></span>
                  READY
                </div>
              </div>
              <span style="font-size: 11px; font-weight: 600; color: rgba(255, 255, 255, 0.6); font-family: monospace;">
                82%
              </span>
            </div>
            <!-- Battery / Propulsion Bar -->
            <div style="width: 100%; height: 4px; border-radius: 2px; background: rgba(255, 255, 255, 0.1); overflow: hidden;">
              <div style="width: 82%; height: 100%; background: linear-gradient(90deg, #35D69A, #20DDF5); border-radius: 2px;"></div>
            </div>
          </div>
        </div>

        <!-- Card 2: NEXT MISSION (Planetary Landscape Preview) -->
        <div id="card-next-mission" class="nova-dash-card" style="
          border-radius: 18px;
          background: rgba(9, 16, 32, 0.75);
          backdrop-filter: blur(20px);
          border: 1px solid rgba(255, 255, 255, 0.08);
          padding: 14px 16px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          height: 195px;
          cursor: pointer;
          transition: all 0.25s ease;
          position: relative;
          overflow: hidden;
        ">
          <!-- Card Header -->
          <div style="display: flex; justify-content: space-between; align-items: center; position: relative; z-index: 2;">
            <span style="font-size: 11px; font-weight: 700; letter-spacing: 1.5px; color: rgba(255, 255, 255, 0.85); text-transform: uppercase;">
              NEXT MISSION
            </span>
            <span style="
              font-size: 10px;
              padding: 2px 7px;
              border-radius: 9999px;
              background: rgba(255, 255, 255, 0.06);
              border: 1px solid rgba(255, 255, 255, 0.12);
              color: rgba(255, 255, 255, 0.7);
              font-family: monospace;
            ">
              ETA 2D 14H
            </span>
          </div>

          <!-- Background/Center Landscape Image -->
          <div style="
            position: absolute;
            top: 36px;
            left: 10px;
            right: 10px;
            bottom: 48px;
            border-radius: 10px;
            overflow: hidden;
            border: 1px solid rgba(255, 255, 255, 0.1);
          ">
            <img
              src="/assets/spaces/kepler_landscape.jpg"
              alt="Kepler-186f Surface Vista"
              style="width: 100%; height: 100%; object-fit: cover; display: block;"
            />
            <div style="position: absolute; inset: 0; background: linear-gradient(180deg, transparent 30%, rgba(5,9,20,0.85) 100%);"></div>
          </div>

          <!-- Card Footer -->
          <div style="position: relative; z-index: 2; display: flex; justify-content: space-between; align-items: flex-end;">
            <div>
              <div style="display: flex; align-items: center; gap: 6px;">
                <span style="width: 3px; height: 12px; background: #35D69A; border-radius: 2px;"></span>
                <span style="font-size: 12px; font-weight: 700; color: #FFFFFF; font-family: 'Space Grotesk', sans-serif;">
                  KEPLER-186F
                </span>
              </div>
              <div style="font-size: 9px; color: rgba(255, 255, 255, 0.5); text-transform: uppercase; margin-left: 9px; margin-top: 1px;">
                SURVEY MISSION
              </div>
            </div>

            <!-- Action Arrow Button -->
            <div style="
              width: 24px;
              height: 24px;
              border-radius: 50%;
              background: rgba(255, 255, 255, 0.1);
              border: 1px solid rgba(255, 255, 255, 0.15);
              display: flex;
              align-items: center;
              justify-content: center;
              color: #FFFFFF;
            ">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                <polyline points="9 18 15 12 9 6"></polyline>
              </svg>
            </div>
          </div>
        </div>

        <!-- Card 3: SYSTEM SCAN (Live Radar Scope with Animated CSS Sweep) -->
        <div id="card-system-scan" class="nova-dash-card" style="
          border-radius: 18px;
          background: rgba(9, 16, 32, 0.75);
          backdrop-filter: blur(20px);
          border: 1px solid rgba(255, 255, 255, 0.08);
          padding: 14px 16px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          height: 195px;
          cursor: pointer;
          transition: all 0.25s ease;
          position: relative;
          overflow: visible;
        ">
          <!-- Ambient Card Scanline Aura -->
          <div class="radar-card-scanline"></div>

          <!-- Card Header -->
          <div style="display: flex; justify-content: space-between; align-items: center; position: relative; z-index: 2;">
            <span style="font-size: 11px; font-weight: 700; letter-spacing: 1.5px; color: rgba(255, 255, 255, 0.85); text-transform: uppercase;">
              SYSTEM SCAN
            </span>
            <span style="
              font-size: 10px;
              padding: 2px 7px;
              border-radius: 9999px;
              background: rgba(53, 214, 154, 0.12);
              border: 1px solid rgba(53, 214, 154, 0.3);
              color: #35D69A;
              font-family: monospace;
              display: flex;
              align-items: center;
              gap: 4px;
            ">
              <span style="width: 4px; height: 4px; border-radius: 50%; background: #35D69A; animation: pulseGlow 1.5s infinite;"></span>
              LIVE
            </span>
          </div>

          <!-- Animated CSS Radar Scope with Real-Time Rotating Sweep -->
          <div class="radar-scope-container" style="position: relative; z-index: 2;">
            <div class="radar-scope">
              <!-- Concentric Range Rings -->
              <div class="radar-ring radar-ring-1"></div>
              <div class="radar-ring radar-ring-2"></div>
              <div class="radar-ring radar-ring-3"></div>

              <!-- Crosshair Grid Axes -->
              <div class="radar-crosshair-h"></div>
              <div class="radar-crosshair-v"></div>

              <!-- Rotating Sweep Beam -->
              <div class="radar-sweep-beam"></div>

              <!-- Center Origin Dot -->
              <div class="radar-center-origin"></div>

              <!-- 7 Detected Signal Blips with Hover Tooltips -->
              <div class="radar-target-blip blip-1 tooltip-below" data-name="SIGNAL ALPHA" data-class="LEO Relay Sat" data-distance="420 km">
                <div class="radar-blip-tooltip">
                  <div class="radar-tooltip-title">
                    <span class="radar-tooltip-dot"></span>
                    <span>SIGNAL ALPHA</span>
                  </div>
                  <div class="radar-tooltip-row">
                    <span class="radar-tooltip-label">CLASS:</span>
                    <span class="radar-tooltip-val-class">LEO Relay Sat</span>
                  </div>
                  <div class="radar-tooltip-row">
                    <span class="radar-tooltip-label">DIST:</span>
                    <span class="radar-tooltip-val-dist">420 km</span>
                  </div>
                </div>
              </div>

              <div class="radar-target-blip blip-2 tooltip-left" data-name="SIGNAL BETA" data-class="Geo-Sync Sat Array" data-distance="35,786 km">
                <div class="radar-blip-tooltip">
                  <div class="radar-tooltip-title">
                    <span class="radar-tooltip-dot"></span>
                    <span>SIGNAL BETA</span>
                  </div>
                  <div class="radar-tooltip-row">
                    <span class="radar-tooltip-label">CLASS:</span>
                    <span class="radar-tooltip-val-class">Geo-Sync Array</span>
                  </div>
                  <div class="radar-tooltip-row">
                    <span class="radar-tooltip-label">DIST:</span>
                    <span class="radar-tooltip-val-dist">35,786 km</span>
                  </div>
                </div>
              </div>

              <div class="radar-target-blip blip-3" data-name="SIGNAL GAMMA" data-class="Lunar Transporter" data-distance="184,200 km">
                <div class="radar-blip-tooltip">
                  <div class="radar-tooltip-title">
                    <span class="radar-tooltip-dot"></span>
                    <span>SIGNAL GAMMA</span>
                  </div>
                  <div class="radar-tooltip-row">
                    <span class="radar-tooltip-label">CLASS:</span>
                    <span class="radar-tooltip-val-class">Lunar Transporter</span>
                  </div>
                  <div class="radar-tooltip-row">
                    <span class="radar-tooltip-label">DIST:</span>
                    <span class="radar-tooltip-val-dist">184,200 km</span>
                  </div>
                </div>
              </div>

              <div class="radar-target-blip blip-4 tooltip-left" data-name="SIGNAL DELTA" data-class="SW-4 Orbital Hab" data-distance="1,280 km">
                <div class="radar-blip-tooltip">
                  <div class="radar-tooltip-title">
                    <span class="radar-tooltip-dot"></span>
                    <span>SIGNAL DELTA</span>
                  </div>
                  <div class="radar-tooltip-row">
                    <span class="radar-tooltip-label">CLASS:</span>
                    <span class="radar-tooltip-val-class">SW-4 Orbital Hab</span>
                  </div>
                  <div class="radar-tooltip-row">
                    <span class="radar-tooltip-label">DIST:</span>
                    <span class="radar-tooltip-val-dist">1,280 km</span>
                  </div>
                </div>
              </div>

              <div class="radar-target-blip blip-5 tooltip-below" data-name="SIGNAL EPSILON" data-class="Chondrite Asteroid" data-distance="490,000 km">
                <div class="radar-blip-tooltip">
                  <div class="radar-tooltip-title">
                    <span class="radar-tooltip-dot"></span>
                    <span>SIGNAL EPSILON</span>
                  </div>
                  <div class="radar-tooltip-row">
                    <span class="radar-tooltip-label">CLASS:</span>
                    <span class="radar-tooltip-val-class">Chondrite Asteroid</span>
                  </div>
                  <div class="radar-tooltip-row">
                    <span class="radar-tooltip-label">DIST:</span>
                    <span class="radar-tooltip-val-dist">490,000 km</span>
                  </div>
                </div>
              </div>

              <div class="radar-target-blip blip-6 tooltip-right" data-name="SIGNAL ZETA" data-class="Optical Relay Beacon" data-distance="12,450 km">
                <div class="radar-blip-tooltip">
                  <div class="radar-tooltip-title">
                    <span class="radar-tooltip-dot"></span>
                    <span>SIGNAL ZETA</span>
                  </div>
                  <div class="radar-tooltip-row">
                    <span class="radar-tooltip-label">CLASS:</span>
                    <span class="radar-tooltip-val-class">Optical Relay</span>
                  </div>
                  <div class="radar-tooltip-row">
                    <span class="radar-tooltip-label">DIST:</span>
                    <span class="radar-tooltip-val-dist">12,450 km</span>
                  </div>
                </div>
              </div>

              <div class="radar-target-blip blip-7" data-name="SIGNAL ETA" data-class="Kepler Survey Probe" data-distance="68,900 km">
                <div class="radar-blip-tooltip">
                  <div class="radar-tooltip-title">
                    <span class="radar-tooltip-dot"></span>
                    <span>SIGNAL ETA</span>
                  </div>
                  <div class="radar-tooltip-row">
                    <span class="radar-tooltip-label">CLASS:</span>
                    <span class="radar-tooltip-val-class">Kepler Probe</span>
                  </div>
                  <div class="radar-tooltip-row">
                    <span class="radar-tooltip-label">DIST:</span>
                    <span class="radar-tooltip-val-dist">68,900 km</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Card Footer -->
          <div style="display: flex; justify-content: space-between; align-items: center; position: relative; z-index: 2;">
            <div>
              <div id="radar-signals-count" style="font-size: 15px; font-weight: 800; color: #FFFFFF; font-family: 'Space Grotesk', sans-serif; line-height: 1;">
                7
              </div>
              <div id="radar-signals-label" style="font-size: 8px; color: rgba(255, 255, 255, 0.5); text-transform: uppercase; letter-spacing: 0.5px;">
                SIGNALS DETECTED
              </div>
            </div>

            <button id="radar-btn-view" style="
              padding: 3px 9px;
              border-radius: 9999px;
              background: rgba(255, 255, 255, 0.08);
              border: 1px solid rgba(255, 255, 255, 0.15);
              color: #FFFFFF;
              font-size: 10px;
              font-weight: 600;
              display: flex;
              align-items: center;
              gap: 4px;
              cursor: pointer;
            ">
              <span>VIEW</span>
              <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                <line x1="7" y1="17" x2="17" y2="7"></line>
                <polyline points="7 7 17 7 17 17"></polyline>
              </svg>
            </button>
          </div>
        </div>

        <!-- Card 4: MISSION TIMELINE -->
        <div id="card-mission-timeline" class="nova-dash-card" style="
          border-radius: 18px;
          background: rgba(9, 16, 32, 0.75);
          backdrop-filter: blur(20px);
          border: 1px solid rgba(255, 255, 255, 0.08);
          padding: 14px 16px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          height: 195px;
          cursor: pointer;
          transition: all 0.25s ease;
          position: relative;
          overflow: hidden;
        ">
          <!-- Card Header -->
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="font-size: 11px; font-weight: 700; letter-spacing: 1.5px; color: rgba(255, 255, 255, 0.85); text-transform: uppercase;">
              MISSION TIMELINE
            </span>
            <span style="
              font-size: 10px;
              padding: 2px 7px;
              border-radius: 9999px;
              background: rgba(255, 255, 255, 0.06);
              border: 1px solid rgba(255, 255, 255, 0.12);
              color: rgba(255, 255, 255, 0.7);
              font-family: monospace;
            ">
              UPCOMING
            </span>
          </div>

          <!-- Stepper Checklist with vertical connector line -->
          <div style="
            display: flex;
            flex-direction: column;
            gap: 7px;
            position: relative;
            margin: 2px 0;
            padding-left: 14px;
          ">
            <!-- Glowing vertical line -->
            <div style="
              position: absolute;
              left: 3px;
              top: 5px;
              bottom: 5px;
              width: 1px;
              background: linear-gradient(180deg, #35D69A 0%, #35D69A 45%, rgba(255,255,255,0.15) 100%);
            "></div>

            <!-- Step 1: Engine Calibration (Complete) -->
            <div style="display: flex; justify-content: space-between; align-items: center; position: relative;">
              <span style="position: absolute; left: -14px; width: 8px; height: 8px; border-radius: 50%; background: #35D69A; box-shadow: 0 0 6px #35D69A;"></span>
              <span style="font-size: 10px; color: rgba(255, 255, 255, 0.9); font-weight: 500;">Engine Calibration</span>
              <span style="font-size: 8px; color: #35D69A; font-family: monospace; font-weight: 600;">COMPLETE</span>
            </div>

            <!-- Step 2: Gravity Assist (In Progress) -->
            <div style="display: flex; justify-content: space-between; align-items: center; position: relative;">
              <span style="position: absolute; left: -14px; width: 8px; height: 8px; border-radius: 50%; border: 2px solid #35D69A; background: #050914;"></span>
              <div>
                <span style="font-size: 10px; color: #FFFFFF; font-weight: 600;">Gravity Assist</span>
                <div style="font-size: 7px; color: rgba(255,255,255,0.4); font-family: monospace;">IN PROGRESS</div>
              </div>
              <span style="font-size: 8px; color: rgba(255, 255, 255, 0.7); font-family: monospace;">16:40</span>
            </div>

            <!-- Step 3: Arrival Kepler-186f (Active highlight button) -->
            <div style="
              display: flex;
              justify-content: space-between;
              align-items: center;
              padding: 4px 6px;
              background: rgba(255, 255, 255, 0.05);
              border: 1px solid rgba(255, 255, 255, 0.1);
              border-radius: 6px;
              position: relative;
            ">
              <span style="position: absolute; left: -14px; width: 8px; height: 8px; border-radius: 50%; background: rgba(255,255,255,0.2);"></span>
              <div style="font-size: 9px; color: #FFFFFF; font-weight: 600;">
                Arrival: Kepler-186f
                <div style="font-size: 7px; color: #20DDF5; font-family: monospace;">ETA 2D 14H</div>
              </div>
              <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <polyline points="9 18 15 12 9 6"></polyline>
              </svg>
            </div>

            <!-- Step 4: Surface Survey (Upcoming) -->
            <div style="display: flex; justify-content: space-between; align-items: center; position: relative;">
              <span style="position: absolute; left: -14px; width: 8px; height: 8px; border-radius: 50%; background: rgba(255,255,255,0.15);"></span>
              <span style="font-size: 9px; color: rgba(255, 255, 255, 0.4);">Surface Survey</span>
              <span style="font-size: 7px; color: rgba(255, 255, 255, 0.3); font-family: monospace;">PENDING</span>
            </div>
          </div>
        </div>

        <!-- Far Right Peek Card: SCROLL TO EXPLORE (Matching screenshot) -->
        <div id="card-scroll-peek" style="
          border-radius: 18px;
          background: rgba(9, 16, 32, 0.75);
          backdrop-filter: blur(20px);
          border: 1px solid rgba(255, 255, 255, 0.08);
          position: relative;
          overflow: hidden;
          height: 195px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: flex-end;
          padding: 12px 6px;
          box-sizing: border-box;
          cursor: pointer;
          transition: all 0.25s ease;
        ">
          <!-- Asteroids Vista Background -->
          <img
            src="/assets/spaces/orbital_asteroid_peek.jpg"
            alt="Orbital Asteroid View"
            style="
              position: absolute;
              inset: 0;
              width: 100%;
              height: 100%;
              object-fit: cover;
              opacity: 0.65;
            "
          />
          <div style="position: absolute; inset: 0; background: linear-gradient(180deg, transparent 20%, rgba(5,9,20,0.92) 100%);"></div>

          <!-- Bottom Prompt -->
          <div style="position: relative; z-index: 2; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 5px;">
            <span style="
              font-size: 9px;
              font-weight: 700;
              letter-spacing: 1.2px;
              color: #FFFFFF;
              text-transform: uppercase;
              line-height: 1.2;
            ">
              SCROLL TO<br/>EXPLORE
            </span>
            <div style="
              width: 22px;
              height: 22px;
              border-radius: 50%;
              background: rgba(255, 255, 255, 0.15);
              border: 1px solid rgba(255, 255, 255, 0.2);
              display: flex;
              align-items: center;
              justify-content: center;
              color: #FFFFFF;
              animation: bounceDown 2s infinite;
            ">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <polyline points="19 12 12 19 5 12"></polyline>
              </svg>
            </div>
          </div>
        </div>
      </section>

      <!-- Extended Habitat Systems & Database Registry Section (Maintained from existing app) -->
      <section id="extended-habitat-systems" style="
        display: flex;
        flex-direction: column;
        gap: 16px;
        margin-top: 6px;
      ">
        <!-- Section Header -->
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
          <div>
            <h2 style="
              margin: 0;
              font-family: 'Space Grotesk', sans-serif;
              font-size: 18px;
              font-weight: 700;
              color: #FFFFFF;
              display: flex;
              align-items: center;
              gap: 8px;
            ">
              <span>ORBITAL HABITAT ARCHITECTURE & TELEMETRY</span>
              <span style="
                font-size: 10px;
                padding: 2px 7px;
                border-radius: 4px;
                background: rgba(53, 214, 154, 0.15);
                border: 1px solid rgba(53, 214, 154, 0.4);
                color: #35D69A;
                font-family: monospace;
              ">
                NASA-STD-3001 COMPLIANT
              </span>
            </h2>
            <p style="margin: 3px 0 0 0; font-size: 11px; color: rgba(255, 255, 255, 0.5);">
              Active pressurized vessel: <strong>${mission.name}</strong> (${mission.geometry.toUpperCase()} • ${mission.crewSize} Crew • ${validationSummary.volume.totalInternalVolume} m³)
            </p>
          </div>

          <div style="display: flex; gap: 8px;">
            <button id="ext-btn-open-editor" class="btn-aerospace" style="padding: 6px 14px; font-size: 11px;">
              <span>◫ Open Habitat Studio</span>
            </button>
            <button id="ext-btn-open-sim" class="btn-secondary" style="padding: 6px 14px; font-size: 11px;">
              <span>🌐 3D Orbital Simulator</span>
            </button>
            <button id="ext-btn-save-db" class="btn-secondary" style="padding: 6px 14px; font-size: 11px;">
              <span>💾 Save to Database</span>
            </button>
          </div>
        </div>

        <!-- 3-Column Diagnostic Summary -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 14px;">
          <!-- Col 1: Volumetrics & Crew Readiness -->
          <div class="glass-panel" style="padding: 16px; border-radius: 14px; display: flex; flex-direction: column; gap: 10px;">
            <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 6px;">
              <span style="font-size: 11px; font-weight: 700; color: #20DDF5; text-transform: uppercase;">
                VOLUMETRIC METRICS
              </span>
              <span style="font-size: 10px; font-family: monospace; color: rgba(255,255,255,0.5);">NET HABITABILITY</span>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; font-family: monospace; font-size: 11px;">
              <div>
                <div style="color: rgba(255,255,255,0.4); font-size: 9px;">INTERNAL VOL</div>
                <div style="font-size: 15px; font-weight: 700; color: #FFFFFF;">${validationSummary.volume.totalInternalVolume} m³</div>
              </div>
              <div>
                <div style="color: rgba(255,255,255,0.4); font-size: 9px;">VOL / CREW</div>
                <div style="font-size: 15px; font-weight: 700; color: ${validationSummary.volume.volumePerCrew >= 25 ? '#35D69A' : '#FFAA42'};">
                  ${validationSummary.volume.volumePerCrew} m³
                </div>
              </div>
              <div>
                <div style="color: rgba(255,255,255,0.4); font-size: 9px;">INSTALLED ZONES</div>
                <div style="font-size: 15px; font-weight: 700; color: #FFFFFF;">${zones.length} Compartments</div>
              </div>
              <div>
                <div style="color: rgba(255,255,255,0.4); font-size: 9px;">OVERALL SCORE</div>
                <div style="font-size: 15px; font-weight: 700; color: #35D69A;">${layoutScore.totalScore} / 100</div>
              </div>
            </div>
          </div>

          <!-- Col 2: Flight Operations & Downlink Status -->
          <div class="glass-panel" style="padding: 16px; border-radius: 14px; display: flex; flex-direction: column; gap: 10px;">
            <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 6px;">
              <span style="font-size: 11px; font-weight: 700; color: #20DDF5; text-transform: uppercase;">
                ORBITAL FLIGHT DOWNLINK
              </span>
              <span style="font-size: 10px; font-family: monospace; color: #35D69A;">LOCKED</span>
            </div>
            <div style="display: flex; flex-direction: column; gap: 6px; font-family: monospace; font-size: 10px;">
              <div style="display: flex; justify-content: space-between;">
                <span style="color: rgba(255,255,255,0.5);">Orbital Velocity:</span>
                <span style="color: #FFFFFF;">7.61 km/s (LEO)</span>
              </div>
              <div style="display: flex; justify-content: space-between;">
                <span style="color: rgba(255,255,255,0.5);">Inclination / Period:</span>
                <span style="color: #FFFFFF;">51.6° / 92.4 min</span>
              </div>
              <div style="display: flex; justify-content: space-between;">
                <span style="color: rgba(255,255,255,0.5);">Cabin Pressure / O2:</span>
                <span style="color: #35D69A;">101.3 kPa | 21.0% O2</span>
              </div>
              <div style="display: flex; justify-content: space-between;">
                <span style="color: rgba(255,255,255,0.5);">Radiation Dosage:</span>
                <span style="color: #20DDF5;">0.48 mSv/day (Nominal)</span>
              </div>
            </div>
          </div>

          <!-- Col 3: Database Persisted Records -->
          <div class="glass-panel" style="padding: 16px; border-radius: 14px; display: flex; flex-direction: column; justify-content: space-between; gap: 10px;">
            <div>
              <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 6px;">
                <span style="font-size: 11px; font-weight: 700; color: #20DDF5; text-transform: uppercase;">
                  CLOUD SQL & SUPABASE
                </span>
                <span style="font-size: 10px; font-family: monospace; color: #35D69A;">SYNCHRONIZED</span>
              </div>
              <p style="font-size: 10px; color: rgba(255,255,255,0.6); margin: 6px 0 0 0;">
                ${state.savedDesigns.length} habitat architecture blueprints securely committed. Realtime session syncing enabled.
              </p>
            </div>
            <div style="display: flex; gap: 6px;">
              <button id="ext-btn-quick-sync" class="btn-aerospace" style="flex: 1; padding: 5px 8px; font-size: 10px; justify-content: center;">
                Synchronize Now
              </button>
              <button id="ext-btn-open-research" class="btn-secondary" style="flex: 1; padding: 5px 8px; font-size: 10px; justify-content: center;">
                AI Optimizer
              </button>
            </div>
          </div>
        </div>
      </section>

    </div>
  `;

  // Initialize WebGL High-Fidelity Planet in Hero
  const cleanupPlanet = initHeroPlanet('hero-planet-canvas');

  // Initialize 3D Wireframe Spaceship in Fleet Card
  const cleanupShip = initFleetWireframeShip('fleet-ship-canvas');

  // Initialize Animated Radar Scope in System Scan Card
  const cleanupRadar = initSystemRadar('system-radar-canvas');

  // Register cleanup on container
  (container as any)._cleanup3D = () => {
    cleanupPlanet();
    cleanupShip();
    cleanupRadar();
  };

  // Wire interactive action buttons
  container.querySelector('#hero-btn-launch-mission')?.addEventListener('click', () => {
    showToast('Mission Launched: Orbital trajectory calculated for Kepler-186f', 'success');
    appState.setTab('simulator3d');
  });

  container.querySelector('#hero-btn-explore-habitats')?.addEventListener('click', () => {
    appState.setTab('editor2d');
  });
  container.querySelector('#hero-btn-view-starmap')?.addEventListener('click', () => {
    appState.setTab('simulator3d');
  });

  container.querySelector('#hero-btn-audio-toggle')?.addEventListener('click', () => {
    showToast('Orbital radio frequency tuned to 1420.4 MHz (Hydrogen Line)', 'info');
  });

  container.querySelector('#card-fleet-status')?.addEventListener('click', () => {
    showToast('Fleet Status: NSS Voyager at 82% charge • Ion thrusters primed', 'success');
  });

  container.querySelector('#card-next-mission')?.addEventListener('click', () => {
    showToast('Kepler-186f Survey: Surface gravity 1.11g • Primary target: Valley of Aurelia', 'info');
    appState.setTab('config');
  });

  container.querySelector('#card-system-scan')?.addEventListener('click', () => {
    showToast('Radar telemetry: 7 gravitational signatures resolved', 'info');
  });

  container.querySelector('#radar-btn-view')?.addEventListener('click', (e) => {
    e.stopPropagation();
    showToast('Sensor Array: Deep space synthetic aperture radar online', 'success');
  });

  // Radar target blips interactive telemetry readout & lock
  const radarCountEl = container.querySelector('#radar-signals-count');
  const radarLabelEl = container.querySelector('#radar-signals-label');
  const radarBlips = container.querySelectorAll<HTMLElement>('.radar-target-blip');

  radarBlips.forEach((blip) => {
    const name = blip.getAttribute('data-name') || 'UNKNOWN TARGET';
    const classification = blip.getAttribute('data-class') || 'Unclassified Signature';
    const distance = blip.getAttribute('data-distance') || '--- km';

    blip.addEventListener('mouseenter', () => {
      if (radarCountEl) radarCountEl.textContent = 'LOCK';
      if (radarLabelEl) radarLabelEl.textContent = `${name} • ${distance}`;
    });

    blip.addEventListener('mouseleave', () => {
      if (radarCountEl) radarCountEl.textContent = '7';
      if (radarLabelEl) radarLabelEl.textContent = 'SIGNALS DETECTED';
    });

    blip.addEventListener('click', (e) => {
      e.stopPropagation();
      showToast(`Radar Lock: ${name} [${classification}] • Range: ${distance}`, 'info');
    });
  });

  container.querySelector('#card-mission-timeline')?.addEventListener('click', () => {
    showToast('Timeline Milestone: Gravity Assist maneuver burns in T-16:40', 'info');
  });

  container.querySelector('#card-scroll-peek')?.addEventListener('click', () => {
    container.querySelector('#extended-habitat-systems')?.scrollIntoView({ behavior: 'smooth' });
  });

  container.querySelector('#ext-btn-open-editor')?.addEventListener('click', () => appState.setTab('editor2d'));
  container.querySelector('#ext-btn-open-sim')?.addEventListener('click', () => appState.setTab('simulator3d'));
  container.querySelector('#ext-btn-open-research')?.addEventListener('click', () => appState.setTab('optimizer'));
  container.querySelector('#ext-btn-save-db')?.addEventListener('click', async () => {
    await appState.saveCurrentDesign();
    showToast('Habitat blueprint saved to PostgreSQL & Supabase database', 'success');
  });
  container.querySelector('#ext-btn-quick-sync')?.addEventListener('click', async () => {
    await appState.saveCurrentDesign();
    showToast('All zones & telemetry synchronized across active sessions', 'success');
  });
}

/**
 * High-fidelity Three.js WebGL globe matching the reference screenshot:
 * - Habitable exoplanet with atmospheric rim glow shader
 * - Independent rotating cloud layer
 * - Glowing elliptical orbital trajectory ring
 * - Moon positioned bottom-center-right of planet
 */
function initHeroPlanet(canvasId: string): () => void {
  const canvas = document.getElementById(canvasId) as HTMLCanvasElement | null;
  if (!canvas) return () => {};

  const rect = canvas.getBoundingClientRect();
  const width = rect.width || canvas.clientWidth || 900;
  const height = rect.height || canvas.clientHeight || 480;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
  camera.position.set(0.4, 0.0, 3.8);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  // Planet group positioned slightly to the right, matching the reference screenshot
  const planetGroup = new THREE.Group();
  planetGroup.position.set(0.68, 0.0, 0);
  scene.add(planetGroup);

  // Procedural canvas texture for realistic exoplanet continents & oceans
  const planetCanvas = document.createElement('canvas');
  planetCanvas.width = 1024;
  planetCanvas.height = 512;
  const pctx = planetCanvas.getContext('2d')!;

  // Deep ocean gradient
  const oceanGrad = pctx.createLinearGradient(0, 0, 0, 512);
  oceanGrad.addColorStop(0, '#041026');
  oceanGrad.addColorStop(0.35, '#07244d');
  oceanGrad.addColorStop(0.65, '#0d3b66');
  oceanGrad.addColorStop(1, '#041026');
  pctx.fillStyle = oceanGrad;
  pctx.fillRect(0, 0, 1024, 512);

  // Continental landmasses
  pctx.fillStyle = '#1c4934';
  const drawContinent = (cx: number, cy: number, baseR: number) => {
    pctx.beginPath();
    for (let a = 0; a < Math.PI * 2; a += 0.2) {
      const dist = baseR * (0.75 + Math.sin(a * 3) * 0.18 + Math.cos(a * 5) * 0.12);
      const px = cx + Math.cos(a) * dist;
      const py = cy + Math.sin(a) * dist * 0.7;
      if (a === 0) pctx.moveTo(px, py);
      else pctx.lineTo(px, py);
    }
    pctx.closePath();
    pctx.fill();
  };

  // Major continental clusters
  drawContinent(220, 200, 120);
  drawContinent(340, 260, 95);
  drawContinent(680, 210, 130);
  drawContinent(820, 310, 80);
  drawContinent(150, 360, 65);

  // Inland green & mountain highlights
  pctx.fillStyle = '#2d6a4f';
  drawContinent(220, 190, 80);
  drawContinent(680, 200, 85);
  pctx.fillStyle = '#40916c';
  drawContinent(230, 185, 45);
  drawContinent(690, 195, 50);

  const planetTexture = new THREE.CanvasTexture(planetCanvas);
  planetTexture.wrapS = THREE.RepeatWrapping;

  // 1. Core Habitable Planet Mesh
  const planetRadius = 1.32;
  const planetGeo = new THREE.SphereGeometry(planetRadius, 64, 64);
  const planetMat = new THREE.MeshStandardMaterial({
    map: planetTexture,
    roughness: 0.55,
    metalness: 0.15,
  });
  const planetMesh = new THREE.Mesh(planetGeo, planetMat);
  planetGroup.add(planetMesh);

  // 2. Translucent Drifting Cloud Sphere
  const cloudCanvas = document.createElement('canvas');
  cloudCanvas.width = 1024;
  cloudCanvas.height = 512;
  const cctx = cloudCanvas.getContext('2d')!;
  cctx.clearRect(0, 0, 1024, 512);

  // Smooth swirly clouds using gradient arcs
  for (let i = 0; i < 45; i++) {
    const cx = (i * 24 + Math.random() * 40) % 1024;
    const cy = 60 + Math.random() * 380;
    const rw = 50 + Math.random() * 120;
    const rh = 12 + Math.random() * 30;
    const grad = cctx.createRadialGradient(cx, cy, 2, cx, cy, rw);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.45)');
    grad.addColorStop(0.5, 'rgba(235, 248, 255, 0.2)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    cctx.fillStyle = grad;
    cctx.beginPath();
    cctx.ellipse(cx, cy, rw, rh, 0.15, 0, Math.PI * 2);
    cctx.fill();
  }

  const cloudTexture = new THREE.CanvasTexture(cloudCanvas);
  cloudTexture.wrapS = THREE.RepeatWrapping;

  const cloudGeo = new THREE.SphereGeometry(planetRadius * 1.015, 48, 48);
  const cloudMat = new THREE.MeshStandardMaterial({
    map: cloudTexture,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
  planetGroup.add(cloudMesh);

  // 3. Custom Atmosphere Rim Shader Glow
  const atmosphereVertex = `
    varying vec3 vNormal;
    void main() {
      vNormal = normalize(normalMatrix * normal);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;
  const atmosphereFragment = `
    varying vec3 vNormal;
    void main() {
      float intensity = pow(0.68 - dot(vNormal, vec3(0, 0, 1.0)), 2.0);
      gl_FragColor = vec4(0.22, 0.82, 0.98, 1.0) * intensity * 1.6;
    }
  `;
  const atmosphereMat = new THREE.ShaderMaterial({
    vertexShader: atmosphereVertex,
    fragmentShader: atmosphereFragment,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    transparent: true,
  });
  const atmosphereMesh = new THREE.Mesh(new THREE.SphereGeometry(planetRadius * 1.1, 48, 48), atmosphereMat);
  planetGroup.add(atmosphereMesh);

  // 4. Glowing Elliptical Orbital Trajectory Rings
  const orbitCurve = new THREE.EllipseCurve(
    0, 0,
    2.05, 1.45,
    0, 2 * Math.PI,
    false,
    0
  );
  const orbitPoints = orbitCurve.getPoints(120);
  const orbitGeo = new THREE.BufferGeometry().setFromPoints(orbitPoints);
  const orbitMat = new THREE.LineBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.4,
    blending: THREE.AdditiveBlending,
  });
  const orbitRing = new THREE.Line(orbitGeo, orbitMat);
  orbitRing.rotation.x = Math.PI / 2.3;
  orbitRing.rotation.y = -Math.PI / 8;
  planetGroup.add(orbitRing);

  // 5. Small Moonlet at the bottom-center/right of the planet (matching screenshot position)
  const moonGeo = new THREE.SphereGeometry(0.24, 32, 32);
  const moonMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.85,
    metalness: 0.1,
  });
  const moonMesh = new THREE.Mesh(moonGeo, moonMat);
  // Positioned directly below the planet slightly forward, matching screenshot
  moonMesh.position.set(0.15, -1.05, 0.65);
  planetGroup.add(moonMesh);

  // 5b. Distant Ringed Celestial Body (upper-left of main planet horizon, matching reference screenshot)
  const distantPlanetGroup = new THREE.Group();
  distantPlanetGroup.position.set(-1.8, 0.48, -0.6);
  
  const distantGeo = new THREE.SphereGeometry(0.18, 32, 32);
  const distantMat = new THREE.MeshStandardMaterial({
    color: 0x8a9ba8,
    roughness: 0.7,
    metalness: 0.2,
  });
  const distantMesh = new THREE.Mesh(distantGeo, distantMat);
  distantPlanetGroup.add(distantMesh);

  // Thin ring around distant planet
  const distantRingGeo = new THREE.RingGeometry(0.24, 0.38, 48);
  const distantRingMat = new THREE.MeshBasicMaterial({
    color: 0x94a3b8,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.45,
  });
  const distantRingMesh = new THREE.Mesh(distantRingGeo, distantRingMat);
  distantRingMesh.rotation.x = Math.PI / 2.4;
  distantRingMesh.rotation.y = -Math.PI / 6;
  distantPlanetGroup.add(distantRingMesh);

  planetGroup.add(distantPlanetGroup);

  // 6. Orbiting Spacecraft / Satellite beacon
  const satGeo = new THREE.ConeGeometry(0.035, 0.08, 8);
  const satMat = new THREE.MeshBasicMaterial({ color: 0x35d69a });
  const satMesh = new THREE.Mesh(satGeo, satMat);
  planetGroup.add(satMesh);

  // Cinematic Lighting: Bright sunlight from top-left, casting soft dark shadow on lower right
  const sunLight = new THREE.DirectionalLight(0xffffff, 3.8);
  sunLight.position.set(-3, 4, 3.5);
  scene.add(sunLight);

  const ambientLight = new THREE.AmbientLight(0x06142a, 0.8);
  scene.add(ambientLight);

  const rimLight = new THREE.DirectionalLight(0x20ddf5, 1.8);
  rimLight.position.set(5, -2, -2);
  scene.add(rimLight);

  // Background stars particles
  const starsGeo = new THREE.BufferGeometry();
  const starCount = 300;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount * 3; i += 3) {
    starPositions[i] = (Math.random() - 0.5) * 28;
    starPositions[i + 1] = (Math.random() - 0.5) * 18;
    starPositions[i + 2] = -3 - Math.random() * 12;
  }
  starsGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starsMat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.035,
    transparent: true,
    opacity: 0.8,
  });
  const starsPoints = new THREE.Points(starsGeo, starsMat);
  scene.add(starsPoints);

  let animationFrameId: number;
  let time = 0;

  const animate = () => {
    animationFrameId = requestAnimationFrame(animate);
    time += 0.006;

    planetMesh.rotation.y += 0.001;
    cloudMesh.rotation.y += 0.0016;
    distantPlanetGroup.rotation.y += 0.0012;

    // Slow subtle breathing bob for moonlet
    moonMesh.position.y = -1.05 + Math.sin(time * 0.5) * 0.03;

    // Orbiting satellite position along the trajectory
    const satAngle = time * 1.1;
    satMesh.position.set(
      Math.cos(satAngle) * 2.05,
      Math.sin(satAngle) * 0.55 - 0.15,
      Math.sin(satAngle) * 0.85
    );
    satMesh.rotation.z = satAngle + Math.PI / 2;

    renderer.render(scene, camera);
  };

  animate();

  const handleResize = () => {
    const newRect = canvas.getBoundingClientRect();
    const w = newRect.width || canvas.clientWidth || 900;
    const h = newRect.height || canvas.clientHeight || 480;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };

  window.addEventListener('resize', handleResize);

  return () => {
    cancelAnimationFrame(animationFrameId);
    window.removeEventListener('resize', handleResize);
    renderer.dispose();
    planetGeo.dispose();
    planetMat.dispose();
    cloudGeo.dispose();
    cloudMat.dispose();
    atmosphereMat.dispose();
    starsGeo.dispose();
    starsMat.dispose();
    moonGeo.dispose();
    moonMat.dispose();
    satGeo.dispose();
    satMat.dispose();
    distantGeo.dispose();
    distantMat.dispose();
    distantRingGeo.dispose();
    distantRingMat.dispose();
  };
}

/**
 * Animated 3D Wireframe Spaceship for Card 1 (Fleet Status)
 */
function initFleetWireframeShip(canvasId: string): () => void {
  const canvas = document.getElementById(canvasId) as HTMLCanvasElement | null;
  if (!canvas) return () => {};

  const rect = canvas.getBoundingClientRect();
  const width = rect.width || 200;
  const height = rect.height || 95;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 20);
  camera.position.set(0, 0.55, 2.3);
  camera.lookAt(0, 0, 0);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  // Build sleek wireframe exploration spacecraft
  const shipGroup = new THREE.Group();
  shipGroup.scale.setScalar(1.25);

  // Central command fuselage
  const bodyGeo = new THREE.ConeGeometry(0.5, 1.7, 6, 2);
  const wireMat = new THREE.MeshBasicMaterial({
    color: 0x93c5fd,
    wireframe: true,
    transparent: true,
    opacity: 0.8,
  });
  const body = new THREE.Mesh(bodyGeo, wireMat);
  body.rotation.x = Math.PI / 2;
  shipGroup.add(body);

  // Wings / radiators
  const wingGeo = new THREE.BoxGeometry(1.5, 0.02, 0.65);
  const wing = new THREE.Mesh(wingGeo, wireMat);
  wing.position.set(0, 0, -0.2);
  shipGroup.add(wing);

  // Thruster bell
  const engineGeo = new THREE.CylinderGeometry(0.28, 0.42, 0.35, 8, 1, true);
  const engineMat = new THREE.MeshBasicMaterial({
    color: 0x35d69a,
    wireframe: true,
  });
  const engine = new THREE.Mesh(engineGeo, engineMat);
  engine.rotation.x = Math.PI / 2;
  engine.position.set(0, 0, -0.95);
  shipGroup.add(engine);

  scene.add(shipGroup);

  let frameId: number;
  let isHovered = false;
  let targetRotationY = 0;
  let targetRotationX = 0;
  let currentRotationY = 0;
  let currentRotationX = 0;

  const card = document.getElementById('card-fleet-status');
  const onMouseEnter = () => {
    isHovered = true;
    wireMat.color.setHex(0x35d69a); // highlight wireframe in soft green on hover
    wireMat.opacity = 1.0;
    engineMat.color.setHex(0x20ddf5);
  };

  const onMouseLeave = () => {
    isHovered = false;
    targetRotationX = 0;
    targetRotationY = 0;
    wireMat.color.setHex(0x93c5fd);
    wireMat.opacity = 0.8;
    engineMat.color.setHex(0x35d69a);
  };

  const onMouseMove = (e: MouseEvent) => {
    if (!card) return;
    const cardRect = card.getBoundingClientRect();
    const nx = ((e.clientX - cardRect.left) / cardRect.width) * 2 - 1;
    const ny = -(((e.clientY - cardRect.top) / cardRect.height) * 2 - 1);
    targetRotationY = nx * 0.7;
    targetRotationX = ny * 0.45;
  };

  if (card) {
    card.addEventListener('mouseenter', onMouseEnter);
    card.addEventListener('mouseleave', onMouseLeave);
    card.addEventListener('mousemove', onMouseMove);
  }

  const animateShip = () => {
    frameId = requestAnimationFrame(animateShip);
    const speed = isHovered ? 0.038 : 0.016;
    shipGroup.rotation.y += speed;

    if (isHovered) {
      currentRotationX += (targetRotationX - currentRotationX) * 0.08;
      currentRotationY += (targetRotationY - currentRotationY) * 0.08;
      shipGroup.rotation.x = currentRotationX + Math.sin(Date.now() * 0.003) * 0.08;
      shipGroup.rotation.z = -currentRotationY * 0.35;
    } else {
      shipGroup.rotation.x = Math.sin(Date.now() * 0.002) * 0.12;
      shipGroup.rotation.z *= 0.92;
    }

    renderer.render(scene, camera);
  };

  animateShip();

  return () => {
    cancelAnimationFrame(frameId);
    if (card) {
      card.removeEventListener('mouseenter', onMouseEnter);
      card.removeEventListener('mouseleave', onMouseLeave);
      card.removeEventListener('mousemove', onMouseMove);
    }
    renderer.dispose();
    bodyGeo.dispose();
    wingGeo.dispose();
    engineGeo.dispose();
    wireMat.dispose();
    engineMat.dispose();
  };
}

/**
 * Animated 2D/Canvas Radar Scope for Card 3 (System Scan)
 */
function initSystemRadar(canvasId: string): () => void {
  const canvas = document.getElementById(canvasId) as HTMLCanvasElement | null;
  if (!canvas) return () => {};

  const ctx = canvas.getContext('2d')!;
  canvas.width = 190;
  canvas.height = 190;

  const centerX = 95;
  const centerY = 95;
  const radius = 80;

  let angle = 0;
  let frameId: number;

  // Signal blips around radar
  const blips = [
    { r: 35, a: 0.8, alpha: 1 },
    { r: 62, a: 2.1, alpha: 1 },
    { r: 48, a: 3.7, alpha: 1 },
    { r: 72, a: 4.8, alpha: 1 },
    { r: 24, a: 5.4, alpha: 1 },
  ];

  const drawRadar = () => {
    frameId = requestAnimationFrame(drawRadar);
    ctx.clearRect(0, 0, 190, 190);

    // Concentric green circles
    ctx.strokeStyle = 'rgba(53, 214, 154, 0.22)';
    ctx.lineWidth = 1;
    [0.3, 0.6, 0.95].forEach((scale) => {
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius * scale, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Crosshairs
    ctx.beginPath();
    ctx.moveTo(centerX - radius, centerY);
    ctx.lineTo(centerX + radius, centerY);
    ctx.moveTo(centerX, centerY - radius);
    ctx.lineTo(centerX, centerY + radius);
    ctx.stroke();

    // Rotating Sweep Arc
    angle = (angle + 0.035) % (Math.PI * 2);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.arc(centerX, centerY, radius * 0.95, angle - 0.45, angle);
    ctx.closePath();
    const grad = ctx.createRadialGradient(centerX, centerY, 5, centerX, centerY, radius);
    grad.addColorStop(0, 'rgba(53, 214, 154, 0.4)');
    grad.addColorStop(1, 'rgba(53, 214, 154, 0)');
    ctx.fillStyle = grad;
    ctx.fill();

    // Sweep line
    ctx.strokeStyle = 'rgba(53, 214, 154, 0.85)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(centerX + Math.cos(angle) * radius * 0.95, centerY + Math.sin(angle) * radius * 0.95);
    ctx.stroke();
    ctx.restore();

    // Draw detected blips with glowing pings
    blips.forEach((b) => {
      const bx = centerX + Math.cos(b.a) * b.r;
      const by = centerY + Math.sin(b.a) * b.r;

      // Glow if sweep line is near
      const diff = Math.abs(angle - b.a);
      const isPinged = diff < 0.35 || diff > Math.PI * 2 - 0.35;

      ctx.fillStyle = isPinged ? '#FFFFFF' : '#35D69A';
      ctx.beginPath();
      ctx.arc(bx, by, isPinged ? 3.5 : 2.5, 0, Math.PI * 2);
      ctx.fill();

      if (isPinged) {
        ctx.strokeStyle = 'rgba(53, 214, 154, 0.6)';
        ctx.beginPath();
        ctx.arc(bx, by, 6, 0, Math.PI * 2);
        ctx.stroke();
      }
    });
  };

  drawRadar();

  return () => {
    cancelAnimationFrame(frameId);
  };
}
