import { generateOptimizedLayout, queryGeminiArchitect } from '../services/optimizerEngine.ts';
import { appState } from '../state.ts';
import { OptimizedLayoutProposal } from '../types.ts';
import { showToast } from '../utils/toast.ts';

export function renderAiOptimizerView(container: HTMLElement) {
  const state = appState.getState();
  const { mission, zones, layoutScore } = state;

  let activeProposal: OptimizedLayoutProposal | null = null;
  let isOptimizing = false;
  let aiReviewText = '';
  let isReviewingAI = false;

  const renderContent = () => {
    container.innerHTML = `
      <div style="display: flex; flex-direction: column; gap: 16px; padding: 14px 16px; max-width: 1200px; margin: 0 auto; width: 100%;">
        <!-- Header Strip -->
        <div class="glass-panel" style="padding: 18px 22px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 14px; border-left: 4px solid #8055FF;">
          <div>
            <div style="display: flex; align-items: center; gap: 10px;">
              <h2 class="font-heading" style="margin: 0; font-size: 20px; font-weight: 700; color: #F5F8FF;">
                AI HABITAT OPTIMIZATION CENTER
              </h2>
              <span style="font-size: 11px; padding: 2px 8px; border-radius: 4px; background: rgba(128,85,255,0.25); border: 1px solid rgba(128,85,255,0.5); color: #C084FC; font-weight: bold;">
                GEN-ENGINE v4.2
              </span>
            </div>
            <div style="font-size: 12px; color: var(--text-muted); margin-top: 4px;">
              Deterministic spatial constraint solver & Gemini Aerospace Flight Architect multi-agent critique.
            </div>
          </div>

          <div style="display: flex; gap: 10px; flex-wrap: wrap;">
            <button id="opt-btn-run" class="btn-aerospace" style="padding: 8px 16px; background: linear-gradient(135deg, rgba(128,85,255,0.4), rgba(32,221,245,0.3)); border-color: #8055FF;">
              <span>⚡ Optimize My Habitat</span>
            </button>
            <button id="opt-btn-gemini-ask" class="btn-secondary" style="padding: 8px 16px;">
              <span>🤖 Query Gemini Architect</span>
            </button>
          </div>
        </div>

        <!-- Before & After Comparison Panel (if proposal exists) -->
        ${
          activeProposal
            ? `
          <div class="glass-panel" style="padding: 20px; border: 1px solid rgba(128,85,255,0.4); box-shadow: 0 0 24px rgba(128,85,255,0.15);">
            <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(40,123,255,0.25); padding-bottom: 10px; margin-bottom: 14px;">
              <div>
                <div style="font-size: 16px; font-weight: 700; color: #F5F8FF;">
                  PROPOSED OPTIMIZATION: ${activeProposal.name}
                </div>
                <div style="font-size: 12px; color: var(--text-muted); margin-top: 2px;">
                  ${activeProposal.rationale}
                </div>
              </div>

              <!-- Score delta pill -->
              <div style="display: flex; align-items: center; gap: 14px;">
                <div style="text-align: right;">
                  <div style="font-size: 11px; color: var(--text-muted);">BEFORE</div>
                  <div style="font-size: 20px; font-weight: 700; color: #8493A8; font-family: monospace;">${activeProposal.beforeScore}/100</div>
                </div>
                <div style="font-size: 20px; color: var(--cyan);">→</div>
                <div style="text-align: left;">
                  <div style="font-size: 11px; color: var(--text-muted);">OPTIMIZED</div>
                  <div style="font-size: 24px; font-weight: 800; color: var(--success-green); font-family: monospace;">${activeProposal.afterScore}/100</div>
                </div>
                <div style="padding: 4px 10px; border-radius: 6px; background: rgba(53,214,154,0.2); border: 1px solid var(--success-green); color: var(--success-green); font-weight: bold; font-size: 12px; font-family: monospace;">
                  +${activeProposal.scoreImprovement} PTS
                </div>
              </div>
            </div>

            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 14px; margin-bottom: 16px;">
              <div style="padding: 12px; background: rgba(15,27,51,0.8); border-radius: 8px; border: 1px solid rgba(40,123,255,0.2);">
                <div style="font-size: 11px; font-weight: 700; color: var(--success-green); text-transform: uppercase; margin-bottom: 6px;">
                  RESOLVED ISSUES (${activeProposal.resolvedConflicts.length})
                </div>
                <ul style="margin: 0; padding-left: 18px; font-size: 11px; color: #F5F8FF; line-height: 1.5;">
                  ${activeProposal.resolvedConflicts.map((c) => `<li>${c}</li>`).join('')}
                </ul>
              </div>

              <div style="padding: 12px; background: rgba(15,27,51,0.8); border-radius: 8px; border: 1px solid rgba(40,123,255,0.2);">
                <div style="font-size: 11px; font-weight: 700; color: var(--cyan); text-transform: uppercase; margin-bottom: 6px;">
                  KEY ARCHITECTURAL CHANGES
                </div>
                <ul style="margin: 0; padding-left: 18px; font-size: 11px; color: #F5F8FF; line-height: 1.5;">
                  <li>Tri-sector partition: Fore (Sleep/Hygiene) | Mid (Social/Lab) | Aft (Exercise/ECLSS)</li>
                  <li>Continuous 1.4m central longitudinal evacuation corridor established</li>
                  <li>Airlocks stationed at opposite structural bulkheads for dual egress vectors</li>
                </ul>
              </div>
            </div>

            <!-- Accept / Reject Actions -->
            <div style="display: flex; justify-content: flex-end; gap: 10px;">
              <button id="opt-btn-reject" class="btn-secondary" style="padding: 8px 16px;">
                Discard Proposal
              </button>
              <button id="opt-btn-accept" class="btn-aerospace" style="padding: 8px 20px; background: var(--success-green); border-color: var(--success-green); color: #070B16; font-weight: 700;">
                ✓ Accept & Apply Optimized Layout
              </button>
            </div>
          </div>
        `
            : `
          <div class="glass-panel" style="padding: 24px; text-align: center; border: 1px dashed rgba(128,85,255,0.4);">
            <div style="width: 100%; max-height: 260px; border-radius: 12px; overflow: hidden; position: relative; margin-bottom: 18px; border: 1px solid rgba(40,123,255,0.35);">
              <img 
                src="/assets/spaces/aerospace_design_studio.jpg" 
                alt="Aerospace Engineering Holographic Design Studio" 
                style="width: 100%; height: 260px; object-fit: cover; display: block;" 
              />
              <div style="position: absolute; bottom: 0; left: 0; right: 0; background: linear-gradient(180deg, transparent 0%, rgba(5,9,20,0.92) 100%); padding: 12px 18px; display: flex; justify-content: space-between; align-items: center;">
                <span style="font-size: 11px; font-weight: 700; color: #20DDF5; text-transform: uppercase;">
                  MULTI-AGENT FLIGHT ARCHITECTURE STUDIO
                </span>
                <span style="font-size: 10px; font-family: monospace; color: var(--success-green);">
                  DETERMINISTIC SOLVER READY
                </span>
              </div>
            </div>
            <div style="font-size: 18px; font-weight: 700; color: #F5F8FF; margin-bottom: 6px;">
              Ready to Re-Architect Your Habitat Deck Plan
            </div>
            <div style="font-size: 13px; color: var(--text-muted); max-width: 660px; margin: 0 auto 18px auto; line-height: 1.55;">
              Click "Optimize My Habitat" to execute our deterministic zoning solver. The engine eliminates acoustic interference between workout and sleep pods, aligns food preparation with air purifiers, and guarantees unobstructed dual-hatch evacuation vectors.
            </div>
            <button id="opt-btn-run-empty" class="btn-aerospace" style="padding: 12px 28px; font-size: 14px; font-weight: 700;">
              ⚡ Optimize My Habitat Now
            </button>
          </div>
        `
        }

        <!-- Gemini Space Architect AI Section -->
        <div class="glass-panel" style="padding: 20px;">
          <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(40,123,255,0.25); padding-bottom: 10px; margin-bottom: 14px;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <span style="font-size: 18px;">🤖</span>
              <span style="font-size: 14px; font-weight: 700; color: #20DDF5; text-transform: uppercase;">
                GEMINI FLIGHT ARCHITECT ADVISOR (NASA-STD-3001)
              </span>
            </div>
            <span style="font-size: 11px; color: var(--text-muted); font-family: monospace;">AI ASSISTANT</span>
          </div>

          <div style="display: flex; flex-direction: column; gap: 12px;">
            <div style="display: flex; gap: 8px;">
              <input 
                type="text" 
                id="gemini-custom-prompt" 
                placeholder="Ask Gemini: e.g. 'How can I optimize acoustic dampening for a 6-person Mars mission?'" 
                style="flex: 1; background: #070B16; border: 1px solid rgba(40,123,255,0.4); border-radius: 6px; padding: 10px 14px; color: #fff; font-size: 13px;"
              />
              <button id="gemini-btn-send" class="btn-aerospace" style="padding: 8px 18px; font-size: 13px;">
                ${isReviewingAI ? 'Analyzing…' : 'Ask Architect'}
              </button>
            </div>

            <div 
              id="gemini-response-box" 
              style="
                padding: 16px; 
                background: rgba(7, 11, 22, 0.85); 
                border: 1px solid rgba(40, 123, 255, 0.25); 
                border-radius: 8px; 
                font-size: 13px; 
                line-height: 1.6; 
                color: #F5F8FF; 
                max-height: 380px; 
                overflow-y: auto;
              "
            >
              ${
                isReviewingAI
                  ? '<div style="color: var(--cyan); text-align: center; padding: 20px;">Analyzing pressure hull layout across microgravity human-factors criteria…</div>'
                  : aiReviewText
                  ? `<div style="white-space: pre-line;">${aiReviewText}</div>`
                  : `<div style="color: var(--text-muted); text-align: center; padding: 20px;">Click "Query Gemini Architect" or enter a query above for an aerospace ergonomics critique.</div>`
              }
            </div>
          </div>
        </div>
      </div>
    `;

    // Event attachments
    const handleRunOpt = () => {
      activeProposal = generateOptimizedLayout(mission, zones);
      renderContent();
    };

    container.querySelector('#opt-btn-run')?.addEventListener('click', handleRunOpt);
    container.querySelector('#opt-btn-run-empty')?.addEventListener('click', handleRunOpt);

    container.querySelector('#opt-btn-accept')?.addEventListener('click', () => {
      if (activeProposal) {
        appState.setZones(activeProposal.zones);
        showToast('Optimized layout accepted and applied to primary flight deck!', 'success');
        activeProposal = null;
        appState.setTab('editor2d');
      }
    });

    container.querySelector('#opt-btn-reject')?.addEventListener('click', () => {
      activeProposal = null;
      renderContent();
    });

    const handleGeminiQuery = async (customQ?: string) => {
      isReviewingAI = true;
      renderContent();
      const response = await queryGeminiArchitect(mission, zones, customQ);
      isReviewingAI = false;
      aiReviewText = response;
      renderContent();
    };

    container.querySelector('#opt-btn-gemini-ask')?.addEventListener('click', () => handleGeminiQuery());
    container.querySelector('#gemini-btn-send')?.addEventListener('click', () => {
      const input = container.querySelector('#gemini-custom-prompt') as HTMLInputElement;
      handleGeminiQuery(input?.value);
    });
  };

  renderContent();
}
