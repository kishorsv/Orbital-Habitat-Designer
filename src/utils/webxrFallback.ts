export interface WebXRCapabilityResult {
  supported: boolean;
  mode: 'immersive-ar' | 'simulation';
  reason: string;
}

let cachedResult: WebXRCapabilityResult | null = null;
let inFlightCheck: Promise<WebXRCapabilityResult> | null = null;

/**
 * Safely checks whether the current browser/device supports WebXR `immersive-ar`.
 * Never throws and never emits console errors on unsupported browsers or sandboxed iframes.
 */
export async function checkWebXRAvailability(forceRefresh = false): Promise<WebXRCapabilityResult> {
  if (!forceRefresh && cachedResult) {
    return cachedResult;
  }
  if (!forceRefresh && inFlightCheck) {
    return inFlightCheck;
  }

  inFlightCheck = (async (): Promise<WebXRCapabilityResult> => {
    try {
      if (typeof navigator === 'undefined' || !('xr' in navigator) || !navigator.xr) {
        return {
          supported: false,
          mode: 'simulation',
          reason: 'WebXR API is not available in this browser.',
        };
      }

      const xr = navigator.xr as XRSystem;
      if (typeof xr.isSessionSupported !== 'function') {
        return {
          supported: false,
          mode: 'simulation',
          reason: 'WebXR session inspection is unavailable.',
        };
      }

      const isSupported = await xr.isSessionSupported('immersive-ar');
      if (isSupported) {
        return {
          supported: true,
          mode: 'immersive-ar',
          reason: 'WebXR immersive-ar hardware detected.',
        };
      }

      return {
        supported: false,
        mode: 'simulation',
        reason: 'Immersive AR is not supported on this device.',
      };
    } catch {
      return {
        supported: false,
        mode: 'simulation',
        reason: 'WebXR session access restricted; running in desktop simulation mode.',
      };
    }
  })();

  cachedResult = await inFlightCheck;
  inFlightCheck = null;
  return cachedResult;
}

/**
 * Resets cached WebXR capability state (useful for unit tests).
 */
export function resetWebXRCapabilityCache(): void {
  cachedResult = null;
  inFlightCheck = null;
}

/**
 * Hides any AR initiation buttons in the DOM when WebXR AR is unavailable,
 * and mounts a sleek, non-intrusive "Simulation Mode" badge.
 */
export function applyWebXRFallbackUI(capability: WebXRCapabilityResult): void {
  if (typeof document === 'undefined') return;

  // Toggle visibility of all AR initiation triggers across the DOM
  const arTriggerSelectors = [
    '#XRButtonWrapper',
    '.XRButton',
    '[data-ar-initiate="true"]',
    '#sim-btn-enter-ar',
  ];

  const arTriggers = document.querySelectorAll<HTMLElement>(arTriggerSelectors.join(', '));
  arTriggers.forEach((el) => {
    if (!capability.supported) {
      el.classList.add('ar-hidden');
      el.setAttribute('aria-hidden', 'true');
      el.style.display = 'none';
    } else {
      el.classList.remove('ar-hidden');
      el.removeAttribute('aria-hidden');
      el.style.display = '';
    }
  });

  // Manage the non-intrusive global "Simulation Mode" badge
  const existingBadge = document.getElementById('global-simulation-mode-badge');

  if (capability.supported) {
    existingBadge?.remove();
    return;
  }

  if (!existingBadge) {
    const badge = document.createElement('div');
    badge.id = 'global-simulation-mode-badge';
    badge.className = 'simulation-mode-badge';
    badge.setAttribute('role', 'status');
    badge.setAttribute('aria-live', 'polite');
    badge.setAttribute(
      'title',
      `${capability.reason} Interactive 3D orbital habitat simulation is active.`
    );
    badge.innerHTML = `
      <span class="sim-mode-dot" aria-hidden="true"></span>
      <span class="sim-mode-label">Simulation Mode</span>
      <span class="sim-mode-divider" aria-hidden="true">•</span>
      <span class="sim-mode-sub">Desktop 3D</span>
    `;
    document.body.appendChild(badge);
  }
}
