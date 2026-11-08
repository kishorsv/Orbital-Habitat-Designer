import { auth, googleAuthProvider, signInWithPopup, signOut } from '../lib/firebase';
import { supabaseService } from '../services/supabaseService';
import { appState, AppViewTab } from '../state';
import { showToast } from '../utils/toast';

export function renderNavbar(container: HTMLElement) {
  const state = appState.getState();

  const tabs: Array<{ id: AppViewTab; label: string; icon: string; badge?: string; badgeColor?: string }> = [
    { id: 'landing', label: 'Overview', icon: '✦' },
    { id: 'dashboard', label: 'Dashboard', icon: '☵' },
    { id: 'config', label: 'Mission Specs', icon: '⚙' },
    { id: 'editor2d', label: '2D Habitat Editor', icon: '◫' },
    { id: 'simulator3d', label: '3D Simulator', icon: '🌐' },
    {
      id: 'validation',
      label: 'Validation Engine',
      icon: '🛡',
      badge: `${state.layoutScore.totalScore}%`,
      badgeColor: state.layoutScore.totalScore >= 80 ? 'var(--success-green)' : state.layoutScore.totalScore >= 60 ? 'var(--warning-orange)' : 'var(--critical-red)',
    },
    { id: 'optimizer', label: 'AI Optimizer', icon: '✨' },
    { id: 'comparison', label: 'Comparison', icon: '⚖' },
    { id: 'reports', label: 'Reports', icon: '📄' },
    { id: 'settings', label: 'Settings', icon: '⛭' },
  ];

  const syncColor = state.isSaving
    ? 'var(--warning-orange)'
    : state.syncStatus === 'synced'
      ? 'var(--success-green)'
      : 'var(--critical-red)';

  const isSupa = supabaseService.isConfigured();
  const syncText = state.isSaving
    ? 'SAVING...'
    : state.syncStatus === 'synced'
      ? isSupa
        ? 'SUPABASE & POSTGRES ONLINE'
        : 'CLOUD SQL POSTGRES ONLINE'
      : 'OFFLINE CACHE';

  const userInitials = state.authUser?.displayName
    ? state.authUser.displayName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'AC';

  container.innerHTML = `
    <header class="glass-panel" style="margin: 12px 16px 0 16px; padding: 10px 18px; border-radius: 12px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; z-index: 50;">
      <!-- Logo & Mission Badge -->
      <div style="display: flex; align-items: center; gap: 16px;">
        <div style="display: flex; align-items: center; gap: 10px; cursor: pointer;" id="nav-brand-logo">
          <div style="width: 36px; height: 36px; border-radius: 8px; background: linear-gradient(135deg, #287BFF, #20DDF5); display: flex; align-items: center; justify-content: center; box-shadow: 0 0 16px rgba(32, 221, 245, 0.4);">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#070B16" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(30 12 12)"></ellipse>
              <circle cx="12" cy="12" r="3" fill="#070B16"></circle>
            </svg>
          </div>
          <div>
            <div class="font-heading" style="font-weight: 700; font-size: 16px; letter-spacing: 0.5px; color: #F5F8FF; display: flex; align-items: center; gap: 8px;">
              ORBITAL HABITAT DESIGNER
              <span style="font-size: 10px; padding: 1px 6px; border-radius: 4px; background: rgba(40, 123, 255, 0.2); border: 1px solid rgba(40, 123, 255, 0.5); color: #20DDF5; font-family: monospace;">SW-4</span>
            </div>
            <div style="font-size: 11px; color: var(--text-muted); display: flex; align-items: center; gap: 6px;">
              <span style="display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: ${syncColor}; box-shadow: 0 0 6px ${syncColor};"></span>
              <span style="color: ${syncColor}; font-weight: 600; font-size: 10px; letter-spacing: 0.5px;">${syncText}</span>
              <span style="color: #475569;">•</span>
              <span class="font-mono" id="nav-utc-clock">UTC --:--:--</span>
            </div>
          </div>
        </div>

        <!-- Current Mission Chip -->
        <div class="desktop-only" style="padding: 4px 10px; background: rgba(15, 27, 51, 0.8); border: 1px solid rgba(40, 123, 255, 0.3); border-radius: 6px; font-size: 11px;">
          <span style="color: var(--text-muted);">ACTIVE HAB:</span>
          <span style="color: #20DDF5; font-weight: 600; margin-left: 4px;">${state.mission.name}</span>
          <span style="color: var(--text-muted); margin-left: 4px;">(${state.mission.crewSize} Crew, ${state.mission.durationDays}d)</span>
        </div>
      </div>

      <!-- Navigation Tabs -->
      <nav style="display: flex; align-items: center; gap: 4px; overflow-x: auto; max-width: 100%; padding: 2px 0;">
        ${tabs
          .map(
            (tab) => `
          <button 
            data-tab="${tab.id}" 
            class="nav-tab-btn" 
            style="
              padding: 6px 12px; 
              border-radius: 6px; 
              border: 1px solid ${state.currentTab === tab.id ? 'var(--cyan)' : 'transparent'}; 
              background: ${state.currentTab === tab.id ? 'rgba(32, 221, 245, 0.15)' : 'transparent'}; 
              color: ${state.currentTab === tab.id ? '#F5F8FF' : 'var(--text-muted)'}; 
              font-size: 12px; 
              font-weight: 600; 
              cursor: pointer; 
              display: flex; 
              align-items: center; 
              gap: 6px; 
              white-space: nowrap; 
              transition: all 0.15s ease;
            "
          >
            <span>${tab.icon}</span>
            <span>${tab.label}</span>
            ${
              tab.badge
                ? `<span style="font-size: 10px; padding: 1px 5px; border-radius: 9999px; background: rgba(0,0,0,0.4); color: ${tab.badgeColor}; border: 1px solid ${tab.badgeColor}; font-family: monospace;">${tab.badge}</span>`
                : ''
            }
          </button>
        `
          )
          .join('')}
      </nav>

      <!-- Right Controls -->
      <div style="display: flex; align-items: center; gap: 10px;">
        <button id="nav-btn-quick-save" class="btn-secondary" style="padding: 6px 12px; font-size: 11px; display: flex; align-items: center; gap: 6px;">
          <span>💾</span>
          <span class="desktop-only">${state.isSaving ? 'Saving...' : 'Save to Cloud SQL'}</span>
        </button>

        <!-- Auth / Profile Control -->
        ${
          state.authUser
            ? `
          <div style="display: flex; align-items: center; gap: 8px; padding: 4px 10px; background: rgba(15, 27, 51, 0.8); border: 1px solid rgba(40, 123, 255, 0.4); border-radius: 20px;">
            ${
              state.authUser.photoURL
                ? `<img src="${state.authUser.photoURL}" alt="User Avatar" style="width: 22px; height: 22px; border-radius: 50%; object-fit: cover;" />`
                : `<div style="width: 22px; height: 22px; border-radius: 50%; background: linear-gradient(135deg, #287BFF, #8055FF); display: flex; align-items: center; justify-content: center; font-size: 10px; font-weight: bold; color: #fff;">${userInitials}</div>`
            }
            <div class="desktop-only" style="text-align: left; line-height: 1.1;">
              <div style="font-size: 11px; font-weight: 600; color: #F5F8FF;">${state.authUser.displayName || state.user.name}</div>
              <div style="font-size: 9px; color: #20DDF5;">VERIFIED FLIGHT CREW</div>
            </div>
            <button id="nav-btn-signout" title="Sign Out" style="background: none; border: none; color: var(--text-muted); cursor: pointer; font-size: 12px; padding: 2px 4px; margin-left: 2px;">
              ✕
            </button>
          </div>
        `
            : `
          <button id="nav-btn-signin" class="btn-aerospace" style="padding: 6px 12px; font-size: 11px; display: flex; align-items: center; gap: 6px;">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12.24 10.285V13.4h6.887C18.2 16.14 15.645 18 12.24 18c-3.315 0-6-2.685-6-6s2.685-6 6-6c1.47 0 2.805.54 3.84 1.425l2.355-2.355C16.89 3.63 14.7 2.7 12.24 2.7 7.08 2.7 2.9 6.885 2.9 12.045s4.18 9.345 9.34 9.345c5.385 0 8.955-3.78 8.955-9.12 0-.615-.06-1.215-.18-1.985H12.24z"/>
            </svg>
            <span>Sign In</span>
          </button>
        `
        }
      </div>
    </header>
  `;

  // Attach event listeners
  const buttons = container.querySelectorAll('.nav-tab-btn');
  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetTab = btn.getAttribute('data-tab') as AppViewTab;
      if (targetTab) {
        appState.setTab(targetTab);
      }
    });
  });

  const saveBtn = container.querySelector('#nav-btn-quick-save');
  saveBtn?.addEventListener('click', async () => {
    try {
      await appState.saveCurrentDesign();
      showToast('Habitat layout safely committed to Cloud SQL database!', 'success');
    } catch (e) {
      showToast('Saved to local catalog (offline cache)', 'info');
    }
  });

  const logoBtn = container.querySelector('#nav-brand-logo');
  logoBtn?.addEventListener('click', () => {
    appState.setTab('landing');
  });

  const signInBtn = container.querySelector('#nav-btn-signin');
  signInBtn?.addEventListener('click', async () => {
    try {
      await signInWithPopup(auth, googleAuthProvider);
      showToast('Successfully authenticated flight credentials with Google!', 'success');
    } catch (e: any) {
      console.warn('Sign-in note:', e);
      showToast(e.message || 'Authentication cancelled or popup blocked', 'info');
    }
  });

  const signOutBtn = container.querySelector('#nav-btn-signout');
  signOutBtn?.addEventListener('click', async () => {
    try {
      await signOut(auth);
      showToast('Signed out of mission console.', 'info');
    } catch (e: any) {
      console.warn('Sign-out note:', e);
    }
  });

  // UTC clock update
  const clockEl = container.querySelector('#nav-utc-clock');
  if (clockEl) {
    const updateClock = () => {
      const now = new Date();
      const utcStr = now.toISOString().replace('T', ' ').substring(0, 19) + ' UTC';
      clockEl.textContent = utcStr;
    };
    updateClock();
  }
}

