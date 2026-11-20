import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyWebXRFallbackUI,
  checkWebXRAvailability,
  resetWebXRCapabilityCache,
} from './webxrFallback.ts';

function withMockNavigator(mockNav: unknown, fn: () => Promise<void> | void): Promise<void> {
  const originalDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', {
    value: mockNav,
    configurable: true,
    writable: true,
  });

  const restore = () => {
    if (originalDescriptor) {
      Object.defineProperty(globalThis, 'navigator', originalDescriptor);
    } else {
      delete (globalThis as Record<string, unknown>).navigator;
    }
  };

  return Promise.resolve()
    .then(() => fn())
    .finally(restore);
}

test('WebXR Fallback: returns simulation mode when navigator.xr is missing without console errors', async () => {
  resetWebXRCapabilityCache();
  const originalConsoleError = console.error;
  const errors: unknown[] = [];
  console.error = (...args: unknown[]) => errors.push(args);

  try {
    await withMockNavigator({}, async () => {
      const result = await checkWebXRAvailability(true);
      assert.equal(result.supported, false);
      assert.equal(result.mode, 'simulation');
      assert.ok(result.reason.length > 0);
    });
    assert.equal(errors.length, 0, 'Should not log any console errors');
  } finally {
    console.error = originalConsoleError;
  }
});

test('WebXR Fallback: returns simulation mode when immersive-ar is unsupported', async () => {
  resetWebXRCapabilityCache();
  let requestedMode = '';

  await withMockNavigator(
    {
      xr: {
        isSessionSupported: async (mode: string) => {
          requestedMode = mode;
          return false;
        },
      },
    },
    async () => {
      const result = await checkWebXRAvailability(true);
      assert.equal(requestedMode, 'immersive-ar');
      assert.equal(result.supported, false);
      assert.equal(result.mode, 'simulation');
    }
  );
});

test('WebXR Fallback: handles rejected isSessionSupported gracefully without throwing or logging errors', async () => {
  resetWebXRCapabilityCache();
  const originalConsoleError = console.error;
  const errors: unknown[] = [];
  console.error = (...args: unknown[]) => errors.push(args);

  try {
    await withMockNavigator(
      {
        xr: {
          isSessionSupported: async () => {
            throw new DOMException('Blocked by permissions policy', 'SecurityError');
          },
        },
      },
      async () => {
        const result = await checkWebXRAvailability(true);
        assert.equal(result.supported, false);
        assert.equal(result.mode, 'simulation');
      }
    );
    assert.equal(errors.length, 0, 'Should not emit console errors on SecurityError');
  } finally {
    console.error = originalConsoleError;
  }
});

test('WebXR Fallback: detects immersive-ar support and caches results', async () => {
  resetWebXRCapabilityCache();
  let calls = 0;

  await withMockNavigator(
    {
      xr: {
        isSessionSupported: async (mode: string) => {
          calls += 1;
          return mode === 'immersive-ar';
        },
      },
    },
    async () => {
      const first = await checkWebXRAvailability();
      const second = await checkWebXRAvailability();
      assert.equal(first.supported, true);
      assert.equal(first.mode, 'immersive-ar');
      assert.equal(second.supported, true);
      assert.equal(calls, 1, 'Should cache capability check across calls');
    }
  );
});

test('WebXR Fallback UI: hides AR buttons and mounts Simulation Mode badge when unsupported, and reverses when supported', () => {
  const originalDocument = (globalThis as Record<string, unknown>).document;

  class MockElement {
    id = '';
    className = '';
    innerHTML = '';
    style: Record<string, string> = {};
    attributes = new Map<string, string>();
    classSet = new Set<string>();
    removed = false;

    classList = {
      add: (cls: string) => this.classSet.add(cls),
      remove: (cls: string) => this.classSet.delete(cls),
      contains: (cls: string) => this.classSet.has(cls),
    };

    setAttribute(name: string, value: string) {
      this.attributes.set(name, value);
    }

    removeAttribute(name: string) {
      this.attributes.delete(name);
    }

    remove() {
      this.removed = true;
      const idx = bodyChildren.indexOf(this);
      if (idx >= 0) bodyChildren.splice(idx, 1);
    }
  }

  const arButton = new MockElement();
  arButton.id = 'sim-btn-enter-ar';
  const bodyChildren: MockElement[] = [];

  const mockDocument = {
    querySelectorAll: () => [arButton],
    getElementById: (id: string) => bodyChildren.find((el) => el.id === id) ?? null,
    createElement: () => new MockElement(),
    body: {
      appendChild: (el: MockElement) => {
        bodyChildren.push(el);
        return el;
      },
    },
  };

  (globalThis as Record<string, unknown>).document = mockDocument;

  try {
    // Unsupported -> hide AR button & show badge
    applyWebXRFallbackUI({
      supported: false,
      mode: 'simulation',
      reason: 'Immersive AR is not supported on this device.',
    });

    assert.equal(arButton.classList.contains('ar-hidden'), true);
    assert.equal(arButton.attributes.get('aria-hidden'), 'true');
    assert.equal(arButton.style.display, 'none');
    assert.equal(bodyChildren.length, 1);
    assert.equal(bodyChildren[0].id, 'global-simulation-mode-badge');
    assert.ok(bodyChildren[0].innerHTML.includes('Simulation Mode'));

    // Calling again should not duplicate badge
    applyWebXRFallbackUI({
      supported: false,
      mode: 'simulation',
      reason: 'Immersive AR is not supported on this device.',
    });
    assert.equal(bodyChildren.length, 1, 'Should not mount duplicate Simulation Mode badges');

    // Supported -> reveal AR button & remove badge
    applyWebXRFallbackUI({
      supported: true,
      mode: 'immersive-ar',
      reason: 'WebXR immersive-ar hardware detected.',
    });

    assert.equal(arButton.classList.contains('ar-hidden'), false);
    assert.equal(arButton.attributes.has('aria-hidden'), false);
    assert.equal(arButton.style.display, '');
    assert.equal(bodyChildren.length, 0, 'Should remove Simulation Mode badge when AR is supported');
  } finally {
    if (originalDocument === undefined) {
      delete (globalThis as Record<string, unknown>).document;
    } else {
      (globalThis as Record<string, unknown>).document = originalDocument;
    }
  }
});
