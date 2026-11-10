import { appState } from '../state.ts';
import { initLandingSpaceParticles, SpaceParticlesController } from '../scene/spaceParticles3D.ts';

export interface GalleryItem {
  id: string;
  title: string;
  category: 'Crew Berths' | 'Life Support' | 'Science & Labs' | 'Command & Ops' | 'Structural Ring';
  categoryLabel: string;
  imageUrl: string;
  description: string;
  specs: string;
  noiseDb: string;
  targetPresetId?: string;
}

export const HABITAT_GALLERY: GalleryItem[] = [
  {
    id: 'gal-obs-deck',
    title: 'Panoramic Cupola Earth Observation Deck',
    category: 'Command & Ops',
    categoryLabel: 'Command & Human Factors',
    imageUrl: '/assets/spaces/hero_observation_deck.jpg',
    description: 'Ultra-wide fused silica viewport observation deck offering 360° celestial horizons and Earth vistas, reducing confinement stress on 500+ day deep space expeditions.',
    specs: '7 Quartz Viewports • Micrometeoroid Blast Shields • Dual Flight Terminals',
    noiseDb: '< 38 dB',
    targetPresetId: 'preset_mars_transit',
  },
  {
    id: 'gal-biosphere',
    title: 'Orbital Biosphere & Hydroponic Greenhouse',
    category: 'Life Support',
    categoryLabel: 'Life Support & Ecology',
    imageUrl: '/assets/spaces/greenhouse_orbital_biosphere.jpg',
    description: 'Zero-gravity agricultural module featuring multi-tier spectrum-tuned LED growth arrays, automated nutrient dosing, and natural atmospheric O2 regeneration.',
    specs: '68 m² Plant Canopy • 14 kg Fresh Biomass/week • 28% O2 Scrubbing Support',
    noiseDb: '48 dB',
    targetPresetId: 'preset_mars_transit',
  },
  {
    id: 'gal-circadian',
    title: 'Deep-Space Circadian Sleep Berths',
    category: 'Crew Berths',
    categoryLabel: 'Crew Rest & Human Factors',
    imageUrl: '/assets/spaces/quarters_circadian_berth.jpg',
    description: 'Acoustically isolated private crew berths with circadian blue-blocking halo lighting, microgravity restraint pads, and dedicated air filtration.',
    specs: '< 32 dB Noise Isolation • Private HEPA Filtration • Dynamic Circadian Light Rings',
    noiseDb: '30 dB',
    targetPresetId: 'preset_mars_transit',
  },
  {
    id: 'gal-science-lab',
    title: 'Microgravity Science & Biology Laboratory',
    category: 'Science & Labs',
    categoryLabel: 'Scientific Payloads',
    imageUrl: '/assets/spaces/lab_microgravity_research.jpg',
    description: 'Modular research facility with microplate pipetting stations, plant incubation gloveboxes, centrifuges, and observation cupola for orbital biological experiments.',
    specs: '6 ISPR Standard Racks • Class-100 Clean Glovebox • 120V DC Regulated Bus',
    noiseDb: '48 dB',
    targetPresetId: 'preset_lunar_gateway',
  },
  {
    id: 'gal-torus-station',
    title: 'Verne Centrifuge Artificial Gravity Ring',
    category: 'Structural Ring',
    categoryLabel: 'Deep Space Architecture',
    imageUrl: '/assets/spaces/station_torus_centrifuge.jpg',
    description: 'Rotating habitability torus spinning at 4 RPM to simulate 0.38G partial Martian gravity, preventing long-duration bone density degradation and muscle atrophy.',
    specs: '16m Diameter Torus • 0.38G Artificial Gravity • 4 High-Efficiency Solar Arrays',
    noiseDb: '42 dB',
    targetPresetId: 'preset_torus_rotational',
  },
  {
    id: 'gal-flight-bridge',
    title: 'Holographic Briefing & Navigation Bridge',
    category: 'Command & Ops',
    categoryLabel: 'Navigation & Telemetry',
    imageUrl: '/assets/spaces/command_holographic_bridge.jpg',
    description: 'Command and control station with real-time holographic orbital trajectory projections, attitude stabilization thruster controls, and celestial radar displays.',
    specs: '3D Volumetric Radar • S-band / Ka-band Transceivers • Triple Redundant Flight Computers',
    noiseDb: '40 dB',
    targetPresetId: 'preset_mars_transit',
  },
  {
    id: 'gal-orbittrack',
    title: 'OrbitTrack Mission Control Operations Console',
    category: 'Command & Ops',
    categoryLabel: 'Flight Operations & Telemetry',
    imageUrl: '/assets/spaces/orbittrack_console.png',
    description: 'Live mission operations console providing real-time orbital ground track monitoring, subsystem health status, antenna lock states, and flight pass schedules.',
    specs: 'NORAD 43218 • 542km Sun-Sync Orbit • S-band Telemetry Locked at 45.2 dBHz',
    noiseDb: '35 dB',
    targetPresetId: 'preset_mars_transit',
  },
  {
    id: 'gal-digital-twin',
    title: '3D Digital Twin Predictive Maintenance Bay',
    category: 'Command & Ops',
    categoryLabel: 'Diagnostic Telemetry',
    imageUrl: '/assets/spaces/digital_twin_maintenance.jpg',
    description: 'Orbital maintenance workstation utilizing volumetric holographic digital twin projections to track structural stress, thermal heatmaps, and ECLSS pump anomalies.',
    specs: '99.2% Detection Accuracy • 2x Planning Throughput • -23% Cost Exposure',
    noiseDb: '44 dB',
    targetPresetId: 'preset_mars_transit',
  },
  {
    id: 'gal-design-studio',
    title: 'Aerospace Engineering Holographic Studio',
    category: 'Science & Labs',
    categoryLabel: 'Habitat Architecture',
    imageUrl: '/assets/spaces/aerospace_design_studio.jpg',
    description: 'Collaborative aerospace design bay where flight architects formulate multi-deck habitat layouts using holographic CAD models against deep orbital shipyards.',
    specs: 'Interactive Multi-User Spatial Surface • Real-time Stress Simulation • Orbital Drydock View',
    noiseDb: '45 dB',
    targetPresetId: 'preset_mars_transit',
  },
  {
    id: 'gal-medical-bay',
    title: 'Telehealth & Emergency Trauma Bay Corridor',
    category: 'Crew Berths',
    categoryLabel: 'Medical & Crew Safety',
    imageUrl: '/assets/spaces/medical_command_corridor.jpg',
    description: 'Pressurized medical compartment and non-slip transit corridor with vital signs telemetry monitors, surgical restraint stretchers, and emergency defibrillators.',
    specs: 'Zero-G Restraint Bed • Diagnostic Ultrasound • Direct Flight Surgeon Telemetry Link',
    noiseDb: '35 dB',
    targetPresetId: 'preset_mars_transit',
  },
];

export function renderLandingView(container: HTMLElement) {
  let activeLightboxItem: GalleryItem | null = null;
  let activeCategory: string = 'ALL';

  // 1. Set up fixed background layer for Three.js particles and content host layer
  container.innerHTML = `
    <div id="landing-particles-background" style="position: fixed; inset: 0; pointer-events: none; z-index: 0; overflow: hidden;"></div>
    <div id="landing-content-host" style="position: relative; z-index: 10; width: 100%;"></div>
  `;

  const bgHost = container.querySelector<HTMLElement>('#landing-particles-background');
  const contentHost = container.querySelector<HTMLElement>('#landing-content-host');

  let particleController: SpaceParticlesController | null = null;
  if (bgHost) {
    particleController = initLandingSpaceParticles(bgHost);
  }

  // Register clean disposal for when switching views away from landing page
  (container as any)._cleanup3D = () => {
    if (particleController) {
      particleController.dispose();
      particleController = null;
    }
  };

  const render = () => {
    if (!contentHost) return;

    const filteredGallery =
      activeCategory === 'ALL'
        ? HABITAT_GALLERY
        : HABITAT_GALLERY.filter((item) => item.category === activeCategory);

    contentHost.innerHTML = `
      <div style="display: flex; flex-direction: column; gap: 48px; padding: 20px 24px 80px 24px; max-width: 1340px; margin: 0 auto; width: 100%; position: relative; z-index: 10;">
        
        <!-- Cinematic Full-Screen Style Hero Section -->
        <section 
          class="glass-panel" 
          style="
            position: relative;
            padding: 80px 40px; 
            text-align: center; 
            border-radius: 28px; 
            background: linear-gradient(180deg, rgba(9, 22, 43, 0.88) 0%, rgba(5, 9, 20, 0.96) 100%);
            border: 1px solid rgba(40, 123, 255, 0.55);
            box-shadow: 0 20px 80px rgba(0, 0, 0, 0.9), 0 0 40px rgba(32, 221, 245, 0.15);
            overflow: hidden;
          "
        >
          <!-- Hero Background Showcase Image with Soft Radial Vignette -->
          <div 
            style="
              position: absolute; 
              top: 0; 
              left: 0; 
              right: 0; 
              bottom: 0; 
              background-image: url('/assets/spaces/hero_observation_deck.jpg'); 
              background-size: cover; 
              background-position: center 35%; 
              opacity: 0.28; 
              filter: saturate(1.2) brightness(0.8);
              pointer-events: none;
              transform: scale(1.02);
              transition: transform 12s ease-out;
            "
          ></div>
          <div style="position: absolute; inset: 0; background: radial-gradient(circle at 50% 30%, rgba(5,9,20,0.5) 0%, rgba(5,9,20,0.95) 85%); pointer-events: none;"></div>

          <!-- Top glowing pill -->
          <div style="display: inline-flex; align-items: center; gap: 8px; padding: 6px 18px; border-radius: 9999px; background: rgba(40, 123, 255, 0.22); border: 1px solid rgba(32, 221, 245, 0.5); margin-bottom: 24px; backdrop-filter: blur(8px); position: relative; z-index: 2;">
            <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #20DDF5; box-shadow: 0 0 12px #20DDF5;"></span>
            <span style="font-size: 11px; font-weight: 700; color: #20DDF5; letter-spacing: 1.4px; text-transform: uppercase;">
              SW-4 HABITAT LAYOUT CREATOR • NASA-STD-3001 COMPLIANCE
            </span>
          </div>

          <!-- Main Hero Headline -->
          <h1 class="font-heading" style="margin: 0 0 20px 0; font-size: clamp(34px, 5.8vw, 64px); font-weight: 900; color: #F5F8FF; letter-spacing: -1.4px; line-height: 1.1; position: relative; z-index: 2;">
            ENGINEERING THE FUTURE OF<br>
            <span style="background: linear-gradient(135deg, #20DDF5 0%, #287BFF 50%, #8055FF 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">
              HUMAN LIFE IN SPACE.
            </span>
          </h1>

          <!-- Subtitle -->
          <p style="margin: 0 auto 38px auto; max-width: 800px; font-size: clamp(16px, 1.8vw, 19px); color: #C4D2E6; line-height: 1.65; font-weight: 400; position: relative; z-index: 2;">
            Design smarter habitats. Simulate living environments. Optimize every cubic metre.
            An intelligent aerospace architecture platform to design, simulate, validate and optimize sustainable human living environments beyond Earth.
          </p>

          <!-- Primary Hero Action Buttons -->
          <div style="display: flex; justify-content: center; align-items: center; gap: 16px; flex-wrap: wrap; position: relative; z-index: 2;">
            <button id="hero-btn-start" class="btn-aerospace" style="padding: 15px 36px; font-size: 15px; font-weight: 700;">
              <span>🚀 Launch Habitat Designer</span>
            </button>
            <button id="hero-btn-explore-mission" class="btn-secondary" style="padding: 15px 28px; font-size: 15px; font-weight: 600;">
              <span>☵ Explore the Mission</span>
            </button>
            <button id="hero-btn-3d" class="btn-secondary" style="padding: 15px 28px; font-size: 15px; font-weight: 600;">
              <span>🌐 View 3D Simulation</span>
            </button>
          </div>

          <!-- Metrics Strip -->
          <div style="margin-top: 56px; padding-top: 32px; border-top: 1px solid rgba(132, 147, 168, 0.22); display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 20px; text-align: center; position: relative; z-index: 2;">
            <div style="padding: 12px; border-radius: 12px; background: rgba(5,9,20,0.5); border: 1px solid rgba(40,123,255,0.2);">
              <div style="font-size: 28px; font-weight: 800; color: #20DDF5; font-family: monospace;">12 MODULES</div>
              <div style="font-size: 11px; color: var(--text-muted); text-transform: uppercase; margin-top: 4px;">Standard Compartments</div>
            </div>
            <div style="padding: 12px; border-radius: 12px; background: rgba(5,9,20,0.5); border: 1px solid rgba(53,214,154,0.2);">
              <div style="font-size: 28px; font-weight: 800; color: var(--success-green); font-family: monospace;">NASA-STD-3001</div>
              <div style="font-size: 11px; color: var(--text-muted); text-transform: uppercase; margin-top: 4px;">Multi-Physics Audit</div>
            </div>
            <div style="padding: 12px; border-radius: 12px; background: rgba(5,9,20,0.5); border: 1px solid rgba(128,85,255,0.2);">
              <div style="font-size: 28px; font-weight: 800; color: #8055FF; font-family: monospace;">BFS EGRESS</div>
              <div style="font-size: 11px; color: var(--text-muted); text-transform: uppercase; margin-top: 4px;">Emergency Escape Paths</div>
            </div>
            <div style="padding: 12px; border-radius: 12px; background: rgba(5,9,20,0.5); border: 1px solid rgba(255,170,66,0.2);">
              <div style="font-size: 28px; font-weight: 800; color: var(--warning-orange); font-family: monospace;">AI OPTIMIZER</div>
              <div style="font-size: 11px; color: var(--text-muted); text-transform: uppercase; margin-top: 4px;">Deterministic Re-Zoning</div>
            </div>
          </div>
        </section>

        <!-- Dedicated Section: EXPLORE THE FUTURE OF SPACE HABITATS -->
        <section>
          <div style="display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 24px; flex-wrap: wrap; gap: 14px;">
            <div>
              <div style="display: flex; align-items: center; gap: 8px;">
                <span style="font-size: 16px;">🌌</span>
                <span style="font-size: 11px; font-weight: 700; color: #20DDF5; letter-spacing: 1.2px; text-transform: uppercase;">
                  CINEMATIC SPACE HABITAT ARCHITECTURE
                </span>
              </div>
              <h2 class="font-heading" style="margin: 6px 0 0 0; font-size: clamp(24px, 3.8vw, 36px); color: #F5F8FF; font-weight: 800; letter-spacing: -0.6px;">
                EXPLORE THE FUTURE OF SPACE HABITATS
              </h2>
            </div>
            <div style="font-size: 12px; color: var(--text-muted);">
              High-resolution flight architectures • Click any card for interactive inspection
            </div>
          </div>

          <!-- Category Filter Bar -->
          <div style="display: flex; gap: 8px; margin-bottom: 24px; flex-wrap: wrap;">
            ${[
              { id: 'ALL', label: 'All Architectures (10)' },
              { id: 'Crew Berths', label: 'Crew Rest & Health' },
              { id: 'Life Support', label: 'Ecology & Greenhouses' },
              { id: 'Science & Labs', label: 'Laboratories & Engineering' },
              { id: 'Command & Ops', label: 'Mission Control & Telemetry' },
              { id: 'Structural Ring', label: 'Centrifuge & Torus' },
            ]
              .map(
                (cat) => `
              <button 
                class="filter-pill ${activeCategory === cat.id ? 'active' : ''}" 
                data-category="${cat.id}"
                style="
                  padding: 8px 16px; 
                  border-radius: 9999px; 
                  font-size: 12px; 
                  font-weight: 600; 
                  cursor: pointer; 
                  border: 1px solid ${activeCategory === cat.id ? '#20DDF5' : 'rgba(132,147,168,0.25)'};
                  background: ${activeCategory === cat.id ? 'rgba(32,221,245,0.18)' : 'rgba(13,29,56,0.6)'};
                  color: ${activeCategory === cat.id ? '#20DDF5' : 'var(--text-muted)'};
                  transition: all 0.2s ease;
                "
              >
                ${cat.label}
              </button>
            `
              )
              .join('')}
          </div>

          <!-- Gallery Cards Grid (10 high-impact visual cards) -->
          <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(310px, 1fr)); gap: 24px;">
            ${filteredGallery
              .map(
                (item) => `
              <div class="gallery-card" data-gallery-id="${item.id}" style="border-radius: 18px; overflow: hidden; background: rgba(9, 22, 43, 0.85); border: 1px solid rgba(40,123,255,0.3); box-shadow: 0 10px 30px rgba(0,0,0,0.5); cursor: pointer; transition: all 0.35s cubic-bezier(0.16, 1, 0.3, 1);">
                <div style="position: relative; height: 220px; overflow: hidden;">
                  <img 
                    src="${item.imageUrl}" 
                    alt="${item.title}" 
                    loading="lazy" 
                    style="width: 100%; height: 100%; object-fit: cover; transition: transform 0.65s cubic-bezier(0.16, 1, 0.3, 1);"
                    onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80';"
                  />
                  <div style="position: absolute; top: 12px; left: 12px; padding: 4px 10px; border-radius: 6px; background: rgba(5,9,20,0.82); border: 1px solid rgba(32,221,245,0.5); font-size: 10px; font-weight: 700; color: #20DDF5; text-transform: uppercase;">
                    ${item.categoryLabel}
                  </div>
                  <div style="position: absolute; top: 12px; right: 12px; padding: 4px 8px; border-radius: 6px; background: rgba(5,9,20,0.82); border: 1px solid rgba(53,214,154,0.4); font-size: 10px; font-family: monospace; color: var(--success-green); font-weight: 700;">
                    ${item.noiseDb}
                  </div>
                </div>

                <div style="padding: 18px; display: flex; flex-direction: column; justify-content: space-between; min-height: 140px;">
                  <div>
                    <h3 style="margin: 0 0 6px 0; font-size: 16px; font-weight: 700; color: #F5F8FF; line-height: 1.3;">
                      ${item.title}
                    </h3>
                    <p style="margin: 0 0 12px 0; font-size: 12px; color: var(--text-muted); line-height: 1.45; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">
                      ${item.description}
                    </p>
                  </div>
                  <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid rgba(132,147,168,0.15); padding-top: 10px;">
                    <span style="font-size: 11px; color: #20DDF5; font-weight: 600;">Inspect Architecture →</span>
                    <span style="font-size: 10px; color: var(--text-muted); font-family: monospace;">AEROSPACE-GRADE</span>
                  </div>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        </section>

        <!-- Problem Statement & Solution -->
        <section style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 24px;">
          <div class="glass-panel" style="padding: 28px; border-left: 4px solid var(--critical-red);">
            <div style="font-size: 11px; font-weight: 700; color: var(--critical-red); text-transform: uppercase; margin-bottom: 8px;">
              THE CHALLENGE (SW-4 PROBLEM STATEMENT)
            </div>
            <h3 style="margin: 0 0 10px 0; font-size: 19px; color: #F5F8FF; font-weight: 700;">
              High-Risk Microgravity Habitability
            </h3>
            <p style="font-size: 13px; color: var(--text-muted); line-height: 1.6; margin: 0;">
              Astronauts during extended spaceflight face extreme acoustic stress, viral contamination risks, and spatial confinement. Incompatible neighboring compartments (e.g. treadmill vibration adjacent to sleep pods, or waste systems near food galleys) induce chronic physiological fatigue and compromise mission safety.
            </p>
          </div>

          <div class="glass-panel" style="padding: 28px; border-left: 4px solid var(--success-green);">
            <div style="font-size: 11px; font-weight: 700; color: var(--success-green); text-transform: uppercase; margin-bottom: 8px;">
              THE SOLUTION (ORBITAL HABITAT DESIGNER)
            </div>
            <h3 style="margin: 0 0 10px 0; font-size: 19px; color: #F5F8FF; font-weight: 700;">
              Automated Multi-Physics Validation
            </h3>
            <p style="font-size: 13px; color: var(--text-muted); line-height: 1.6; margin: 0;">
              Our platform couples real-time 2D deck arrangement with 3D cutaway simulation, multi-variable acoustic distance attenuation, graph-based BFS evacuation pathfinding, and deterministic AI re-zoning. Planners get immediate flight readiness scores from 0 to 100 based on NASA-STD-3001.
            </p>
          </div>
        </section>

        <!-- Canonical Presets Showcase -->
        <section class="glass-panel" style="padding: 30px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 22px; flex-wrap: wrap; gap: 10px;">
            <div>
              <h3 style="margin: 0; font-size: 20px; color: #F5F8FF; font-weight: 700;">EXPLORE CANONICAL HABITAT PROFILES</h3>
              <div style="font-size: 12px; color: var(--text-muted); margin-top: 4px;">Pre-configured flight architectures ready for simulation, multi-physics audits, and 3D exploration</div>
            </div>
          </div>

          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 18px;">
            <div style="padding: 18px; background: rgba(13, 29, 56, 0.85); border: 1px solid rgba(40, 123, 255, 0.3); border-radius: 12px; display: flex; flex-direction: column; justify-content: space-between;">
              <div>
                <div style="font-size: 16px; font-weight: 700; color: #20DDF5;">Ares V: Mars Transit Hab</div>
                <div style="font-size: 12px; color: var(--text-muted); margin: 6px 0 16px 0; line-height: 1.45;">
                  6 Crew • 540 Days • 12m × 7m Cylindrical Pressure Vessel with Fore/Mid/Aft zoning.
                </div>
              </div>
              <button class="btn-secondary btn-load-preset" data-preset="preset_mars_transit" style="width: 100%; justify-content: center; font-size: 12px; font-weight: 600;">
                Load Profile into Editor →
              </button>
            </div>

            <div style="padding: 18px; background: rgba(13, 29, 56, 0.85); border: 1px solid rgba(40, 123, 255, 0.3); border-radius: 12px; display: flex; flex-direction: column; justify-content: space-between;">
              <div>
                <div style="font-size: 16px; font-weight: 700; color: #20DDF5;">Artemis Gateway: HALO Outpost</div>
                <div style="font-size: 12px; color: var(--text-muted); margin: 6px 0 16px 0; line-height: 1.45;">
                  4 Crew • 90 Days • 8.5m × 4.8m Cylindrical lunar orbit exploration habitat.
                </div>
              </div>
              <button class="btn-secondary btn-load-preset" data-preset="preset_lunar_gateway" style="width: 100%; justify-content: center; font-size: 12px; font-weight: 600;">
                Load Profile into Editor →
              </button>
            </div>

            <div style="padding: 18px; background: rgba(13, 29, 56, 0.85); border: 1px solid rgba(40, 123, 255, 0.3); border-radius: 12px; display: flex; flex-direction: column; justify-content: space-between;">
              <div>
                <div style="font-size: 16px; font-weight: 700; color: #20DDF5;">Verne Artificial Gravity Ring</div>
                <div style="font-size: 12px; color: var(--text-muted); margin: 6px 0 16px 0; line-height: 1.45;">
                  8 Crew • 365 Days • 14m Diameter Circular Torus with 0.38G rotation.
                </div>
              </div>
              <button class="btn-secondary btn-load-preset" data-preset="preset_torus_rotational" style="width: 100%; justify-content: center; font-size: 12px; font-weight: 600;">
                Load Profile into Editor →
              </button>
            </div>
          </div>
        </section>

        <!-- Lightbox Modal if an image is clicked -->
        ${
          activeLightboxItem
            ? `
          <div class="image-lightbox-modal" id="gallery-lightbox" style="position: fixed; inset: 0; background: rgba(5,9,20,0.88); backdrop-filter: blur(12px); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 20px;">
            <div class="glass-panel" style="max-width: 980px; width: 100%; max-height: 92vh; overflow-y: auto; padding: 28px; position: relative; border: 1px solid rgba(40,123,255,0.6); box-shadow: 0 0 50px rgba(40,123,255,0.25);">
              <button id="btn-close-lightbox" style="position: absolute; top: 18px; right: 18px; background: rgba(255,255,255,0.12); border: 1px solid rgba(255,255,255,0.3); color: #fff; width: 36px; height: 36px; border-radius: 50%; font-size: 18px; cursor: pointer; display: flex; align-items: center; justify-content: center; z-index: 10;">
                ✕
              </button>

              <div style="position: relative; border-radius: 14px; overflow: hidden; margin-bottom: 20px; border: 1px solid var(--border-glow);">
                <img 
                  src="${activeLightboxItem.imageUrl}" 
                  alt="${activeLightboxItem.title}" 
                  style="width: 100%; max-height: 480px; object-fit: cover; display: block;"
                />
                <div style="position: absolute; bottom: 0; left: 0; right: 0; background: linear-gradient(180deg, transparent 0%, rgba(5,9,20,0.9) 100%); padding: 14px 20px; display: flex; justify-content: space-between; align-items: center;">
                  <span style="font-size: 12px; font-weight: 700; color: #20DDF5; text-transform: uppercase;">
                    ${activeLightboxItem.categoryLabel}
                  </span>
                  <span style="font-size: 11px; font-family: monospace; color: var(--success-green); font-weight: 700;">
                    ACOUSTIC PROFILE: ${activeLightboxItem.noiseDb}
                  </span>
                </div>
              </div>

              <h3 style="margin: 0 0 10px 0; font-size: 24px; color: #F5F8FF; font-weight: 800;">
                ${activeLightboxItem.title}
              </h3>
              <p style="font-size: 15px; color: var(--text-muted); line-height: 1.65; margin: 0 0 18px 0;">
                ${activeLightboxItem.description}
              </p>

              <div style="padding: 14px 18px; background: rgba(13,29,56,0.85); border: 1px solid var(--border-glow); border-radius: 10px; font-size: 13px; font-family: monospace; color: #F5F8FF; margin-bottom: 22px;">
                <span style="color: #20DDF5; font-weight: bold;">SPECIFICATIONS:</span> ${activeLightboxItem.specs}
              </div>

              <div style="display: flex; gap: 12px; flex-wrap: wrap;">
                <button id="lightbox-btn-editor" class="btn-aerospace" style="padding: 12px 24px; font-size: 13px; font-weight: 700;">
                  <span>◫ Open in 2D Habitat Editor</span>
                </button>
                <button id="lightbox-btn-sim" class="btn-secondary" style="padding: 12px 24px; font-size: 13px;">
                  <span>🌐 Explore in 3D Simulator</span>
                </button>
                <button id="lightbox-btn-dash" class="btn-secondary" style="padding: 12px 24px; font-size: 13px;">
                  <span>☵ Mission Control Telemetry</span>
                </button>
              </div>
            </div>
          </div>
        `
            : ''
        }
      </div>
    `;

    // Attach event listeners
    contentHost.querySelector('#hero-btn-start')?.addEventListener('click', () => appState.setTab('editor2d'));
    contentHost.querySelector('#hero-btn-explore-mission')?.addEventListener('click', () => appState.setTab('dashboard'));
    contentHost.querySelector('#hero-btn-3d')?.addEventListener('click', () => appState.setTab('simulator3d'));

    // Filter pills
    contentHost.querySelectorAll('.filter-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.getAttribute('data-category');
        if (cat) {
          activeCategory = cat;
          render();
        }
      });
    });

    // Gallery cards
    const galleryCards = contentHost.querySelectorAll('.gallery-card');
    galleryCards.forEach((card) => {
      card.addEventListener('click', () => {
        const gid = card.getAttribute('data-gallery-id');
        const found = HABITAT_GALLERY.find((item) => item.id === gid);
        if (found) {
          activeLightboxItem = found;
          render();
        }
      });
    });

    // Lightbox modal events
    contentHost.querySelector('#btn-close-lightbox')?.addEventListener('click', () => {
      activeLightboxItem = null;
      render();
    });

    contentHost.querySelector('#gallery-lightbox')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) {
        activeLightboxItem = null;
        render();
      }
    });

    contentHost.querySelector('#lightbox-btn-editor')?.addEventListener('click', () => {
      if (activeLightboxItem?.targetPresetId) {
        appState.loadPreset(activeLightboxItem.targetPresetId);
      }
      activeLightboxItem = null;
      appState.setTab('editor2d');
    });

    contentHost.querySelector('#lightbox-btn-sim')?.addEventListener('click', () => {
      activeLightboxItem = null;
      appState.setTab('simulator3d');
    });

    contentHost.querySelector('#lightbox-btn-dash')?.addEventListener('click', () => {
      activeLightboxItem = null;
      appState.setTab('dashboard');
    });

    // Preset cards
    const presetBtns = contentHost.querySelectorAll('.btn-load-preset');
    presetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.getAttribute('data-preset');
        if (pid) {
          appState.loadPreset(pid);
          appState.setTab('editor2d');
        }
      });
    });
  };

  render();
}
