import { auth, googleAuthProvider, signInWithPopup, signOut } from '../lib/firebase.ts';
import { supabaseService } from '../services/supabaseService.ts';
import { appState, AppViewTab } from '../state.ts';
import { showToast } from '../utils/toast.ts';

export function renderNavbar(container: HTMLElement) {
  const state = appState.getState();

  // Navigation tabs matching the user's explicit specification:
  // Dashboard, Missions, Habitat Studio, Star Map, Research, Logs
  const primaryTabs: Array<{ id: AppViewTab; label: string }> = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'config', label: 'Missions' },
    { id: 'editor2d', label: 'Habitat Studio' },
    { id: 'simulator3d', label: 'Star Map' },
    { id: 'optimizer', label: 'Research' },
    { id: 'reports', label: 'Logs' },
  ];

  const syncColor = state.isSaving
    ? '#FFAA42'
    : state.syncStatus === 'synced'
      ? '#35D69A'
      : '#FF465F';

  const isSupa = supabaseService.isConfigured();
  const syncLabel = state.isSaving
    ? 'SAVING'
    : state.syncStatus === 'synced'
      ? isSupa
        ? 'SUPABASE ONLINE'
        : 'CLOUD SQL ONLINE'
      : 'OFFLINE';

  const userInitials = state.authUser?.displayName
    ? state.authUser.displayName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'OH';

  container.innerHTML = `
    <header class="nova-navbar-container" style="
      position: sticky;
      top: 14px;
      z-index: 100;
      margin: 12px 20px 0 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      pointer-events: auto;
    ">
      <!-- Left: Brand Logo -->
      <div id="nav-brand-logo" style="
        display: flex;
        align-items: center;
        gap: 12px;
        cursor: pointer;
        user-select: none;
      ">
        <!-- Minimalist sci-fi geometric logo -->
        <div style="
          width: 32px;
          height: 32px;
          border-radius: 8px;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.15);
          display: flex;
          align-items: center;
          justify-content: center;
          backdrop-filter: blur(12px);
          transition: all 0.25s ease;
        ">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polygon points="12 2 22 8.5 22 15.5 12 22 2 15.5 2 8.5 12 2"></polygon>
            <line x1="12" y1="22" x2="12" y2="15.5"></line>
            <polyline points="22 8.5 12 15.5 2 8.5"></polyline>
            <polyline points="2 15.5 12 8.5 22 15.5"></polyline>
            <line x1="12" y1="2" x2="12" y2="8.5"></line>
          </svg>
        </div>
        <div style="display: flex; flex-direction: column;">
          <div style="
            font-family: 'Space Grotesk', sans-serif;
            font-weight: 700;
            font-size: 14px;
            letter-spacing: 2px;
            color: #FFFFFF;
            text-transform: uppercase;
            display: flex;
            align-items: center;
            gap: 8px;
          ">
            ORBITAL HABITAT DESIGNER
          </div>
          <div style="
            font-size: 10px;
            color: rgba(255, 255, 255, 0.45);
            letter-spacing: 0.5px;
            display: flex;
            align-items: center;
            gap: 6px;
          ">
            <span style="display: inline-block; width: 5px; height: 5px; border-radius: 50%; background: ${syncColor}; box-shadow: 0 0 8px ${syncColor};"></span>
            <span style="color: ${syncColor}; font-weight: 600; font-family: monospace;">${syncLabel}</span>
            <span>•</span>
            <span style="font-family: monospace;">SYS 4.8.2</span>
          </div>
        </div>
      </div>

      <!-- Center: Transparent Glass Capsule Navigation -->
      <nav style="
        display: flex;
        align-items: center;
        gap: 4px;
        background: rgba(15, 23, 42, 0.65);
        backdrop-filter: blur(24px);
        -webkit-backdrop-filter: blur(24px);
        padding: 4px 6px;
        border-radius: 9999px;
        border: 1px solid rgba(255, 255, 255, 0.08);
        box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.37);
      ">
        ${primaryTabs
          .map((tab) => {
            const isActive =
              state.currentTab === tab.id ||
              (tab.id === 'config' && state.currentTab === 'config') ||
              (tab.id === 'editor2d' && state.currentTab === 'editor2d') ||
              (tab.id === 'simulator3d' && state.currentTab === 'simulator3d') ||
              (tab.id === 'optimizer' && (state.currentTab === 'optimizer' || state.currentTab === 'validation')) ||
              (tab.id === 'reports' && (state.currentTab === 'reports' || state.currentTab === 'comparison'));

            return `
            <button
              data-tab="${tab.id}"
              class="nova-nav-btn"
              style="
                padding: 7px 18px;
                border-radius: 9999px;
                border: 1px solid ${isActive ? 'rgba(255, 255, 255, 0.16)' : 'transparent'};
                background: ${isActive ? 'rgba(255, 255, 255, 0.12)' : 'transparent'};
                color: ${isActive ? '#FFFFFF' : 'rgba(255, 255, 255, 0.6)'};
                font-family: 'Inter', sans-serif;
                font-size: 13px;
                font-weight: ${isActive ? '600' : '400'};
                cursor: pointer;
                transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
                white-space: nowrap;
                outline: none;
              "
            >
              ${tab.label}
            </button>
          `;
          })
          .join('')}
      </nav>

      <!-- Right Controls: Search, Notifications, Profile Avatar -->
      <div style="display: flex; align-items: center; gap: 10px;">
        <!-- Search Button -->
        <button id="nav-btn-search" title="Search Habitats & Missions" style="
          width: 38px;
          height: 38px;
          border-radius: 50%;
          background: rgba(15, 23, 42, 0.65);
          backdrop-filter: blur(16px);
          border: 1px solid rgba(255, 255, 255, 0.08);
          color: rgba(255, 255, 255, 0.8);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.2s ease;
        ">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
        </button>

        <!-- Notification Bell -->
        <div style="position: relative;">
          <button id="nav-btn-notifications" title="System Alerts & Telemetry Feed" style="
            width: 38px;
            height: 38px;
            border-radius: 50%;
            background: rgba(15, 23, 42, 0.65);
            backdrop-filter: blur(16px);
            border: 1px solid rgba(255, 255, 255, 0.08);
            color: rgba(255, 255, 255, 0.8);
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            transition: all 0.2s ease;
          ">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
              <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
            </svg>
          </button>
          <!-- Notification Unread Dot -->
          <span style="
            position: absolute;
            top: 7px;
            right: 8px;
            width: 7px;
            height: 7px;
            border-radius: 50%;
            background: #35D69A;
            box-shadow: 0 0 8px #35D69A;
          "></span>
        </div>

        <!-- User Profile Avatar / Sign In -->
        ${
          state.authUser
            ? `
          <div id="nav-profile-trigger" style="
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 3px 10px 3px 4px;
            background: rgba(15, 23, 42, 0.65);
            backdrop-filter: blur(16px);
            border: 1px solid rgba(255, 255, 255, 0.12);
            border-radius: 9999px;
            cursor: pointer;
            transition: all 0.2s ease;
          ">
            ${
              state.authUser.photoURL
                ? `<img src="${state.authUser.photoURL}" alt="Commander" style="width: 28px; height: 28px; border-radius: 50%; object-fit: cover;" />`
                : `<div style="width: 28px; height: 28px; border-radius: 50%; background: linear-gradient(135deg, #35D69A, #20DDF5); color: #050914; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 800;">${userInitials}</div>`
            }
            <div style="display: flex; flex-direction: column; text-align: left; padding-right: 4px;">
              <span style="font-size: 12px; font-weight: 600; color: #FFFFFF;">${state.authUser.displayName || 'Flight Director'}</span>
            </div>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.5)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </div>
        `
            : `
          <button id="nav-btn-signin" style="
            padding: 8px 16px;
            border-radius: 9999px;
            background: rgba(255, 255, 255, 0.1);
            backdrop-filter: blur(16px);
            border: 1px solid rgba(255, 255, 255, 0.18);
            color: #FFFFFF;
            font-size: 12px;
            font-weight: 600;
            display: flex;
            align-items: center;
            gap: 8px;
            cursor: pointer;
            transition: all 0.2s ease;
          ">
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

  // Attach navigation tab event listeners
  container.querySelectorAll('.nova-nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetTab = btn.getAttribute('data-tab') as AppViewTab;
      if (targetTab) {
        appState.setTab(targetTab);
      }
    });
  });

  // Brand click returns to Dashboard
  container.querySelector('#nav-brand-logo')?.addEventListener('click', () => {
    appState.setTab('dashboard');
  });

  // Profile sign-in and sign-out
  container.querySelector('#nav-btn-signin')?.addEventListener('click', async () => {
    try {
      await signInWithPopup(auth, googleAuthProvider);
      showToast('Flight credentials authenticated via Google', 'success');
    } catch (e: any) {
      showToast(e.message || 'Authentication cancelled', 'info');
    }
  });

  container.querySelector('#nav-profile-trigger')?.addEventListener('click', async () => {
    const confirmOut = confirm('Sign out of active flight station session?');
    if (confirmOut) {
      await signOut(auth);
      showToast('Signed out of flight terminal', 'info');
    }
  });

  // Search modal or filter trigger
  container.querySelector('#nav-btn-search')?.addEventListener('click', () => {
    const query = prompt('Search Habitat Templates, Zones, or Missions:');
    if (query && query.trim()) {
      showToast(`Filtering orbital systems for "${query.trim()}"`, 'info');
      appState.setTab('editor2d');
    }
  });

  // Notifications trigger
  container.querySelector('#nav-btn-notifications')?.addEventListener('click', () => {
    showToast(`System Alerts: 7 sensor signatures active • NASA-STD-3001 Compliance 98%`, 'success');
  });
}
