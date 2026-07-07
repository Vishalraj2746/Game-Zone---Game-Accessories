/**
 * auth.js — GameZone Authentication Module
 * ─────────────────────────────────────────
 * Central, self-contained auth state manager.
 * Include this script on EVERY page.
 *
 * Exposes:  window.GZAuth
 * Methods:  isLoggedIn(), getUser(), updateNavbar(), logout()
 *
 * Preserved on logout: gamezone_cart, gamezone_wishlist, gamezone_orders
 */

(function () {
  'use strict';

  // ── Storage keys ────────────────────────────────────────────────────────
  const KEYS = {
    isLoggedIn : 'isLoggedIn',
    user       : 'gamezone_user',
    // Keys intentionally NOT cleared on logout:
    // 'gamezone_cart', 'gamezone_wishlist', 'gamezone_orders'
  };

  // ── Inject CSS once ──────────────────────────────────────────────────────
  (function injectStyles() {
    if (document.getElementById('gz-auth-styles')) return;
    const s = document.createElement('style');
    s.id = 'gz-auth-styles';
    s.textContent = `
      /* ── Login / Sign Up header links ────────────────────────────────── */
      .btn-login,
      .btn-signup {
        display: inline-flex;
        align-items: center;
        padding: 8px 18px;
        border-radius: 20px;
        font-size: 13px;
        font-weight: 600;
        text-decoration: none;
        transition: all 0.3s ease;
        cursor: pointer;
        white-space: nowrap;
        font-family: inherit;
      }
      .btn-login {
        color: rgba(255,255,255,0.75);
        border: 1px solid rgba(255,255,255,0.12);
        background: transparent;
      }
      .btn-login:hover {
        color: #00d4ff;
        border-color: rgba(0,212,255,0.4);
        background: rgba(0,212,255,0.06);
      }
      .btn-signup {
        color: #0c0d0e;
        background: linear-gradient(135deg, #00d4ff 0%, #0055ff 100%);
        border: none;
        box-shadow: 0 4px 14px rgba(0,212,255,0.25);
      }
      .btn-signup:hover {
        transform: translateY(-2px);
        box-shadow: 0 6px 20px rgba(0,212,255,0.45);
        color: #fff;
      }

      /* ── Profile button (avatar mode) ───────────────────────────────── */
      #profileBtn.gz-avatar-mode {
        background: transparent !important;
        border: none !important;
        padding: 4px 8px !important;
        border-radius: 40px !important;
        gap: 8px;
        cursor: pointer;
        transition: background 0.3s ease !important;
      }
      #profileBtn.gz-avatar-mode:hover {
        background: rgba(0,212,255,0.07) !important;
      }

      /* ── Circular avatar ─────────────────────────────────────────────── */
      .gz-avatar {
        width: 36px;
        height: 36px;
        border-radius: 50%;
        background: linear-gradient(135deg, #061520 0%, #0b2030 100%);
        border: 2px solid #00d4ff;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 15px;
        font-weight: 700;
        color: #00d4ff;
        flex-shrink: 0;
        box-shadow: 0 0 12px rgba(0,212,255,0.22);
        transition: box-shadow 0.3s ease, transform 0.3s ease;
        overflow: hidden;
        user-select: none;
      }
      .gz-avatar img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        border-radius: 50%;
      }
      #profileBtn.gz-avatar-mode:hover .gz-avatar {
        box-shadow: 0 0 22px rgba(0,212,255,0.5);
        transform: scale(1.06);
      }
      .gz-avatar-name {
        font-size: 13px;
        font-weight: 600;
        color: #e6eef8;
        transition: color 0.3s ease;
        max-width: 80px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      #profileBtn.gz-avatar-mode:hover .gz-avatar-name {
        color: #00d4ff;
      }

      /* ── Profile dropdown ────────────────────────────────────────────── */
      .gz-dropdown {
        position: absolute;
        top: calc(100% + 10px);
        right: 0;
        min-width: 230px;
        background: rgba(14, 16, 20, 0.98);
        border: 1px solid rgba(0,212,255,0.14);
        border-radius: 16px;
        padding: 8px;
        z-index: 99999;
        backdrop-filter: blur(20px);
        -webkit-backdrop-filter: blur(20px);
        box-shadow: 0 24px 48px rgba(0,0,0,0.65), 0 0 24px rgba(0,212,255,0.07);
        animation: gz-fade-in 0.18s cubic-bezier(0.34,1.56,0.64,1) forwards;
        transform-origin: top right;
      }
      @keyframes gz-fade-in {
        from { opacity:0; transform: translateY(-8px) scale(0.95); }
        to   { opacity:1; transform: translateY(0) scale(1); }
      }
      .gz-dropdown-user {
        display: flex;
        align-items: center;
        gap: 11px;
        padding: 10px 12px;
        border-radius: 10px;
        background: rgba(0,212,255,0.04);
        margin-bottom: 2px;
      }
      .gz-dropdown-avatar {
        width: 38px;
        height: 38px;
        border-radius: 50%;
        background: linear-gradient(135deg, #061520, #0b2030);
        border: 2px solid rgba(0,212,255,0.45);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 16px;
        font-weight: 700;
        color: #00d4ff;
        flex-shrink: 0;
        overflow: hidden;
      }
      .gz-dropdown-avatar img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        border-radius: 50%;
      }
      .gz-dropdown-name {
        font-size: 13px;
        font-weight: 700;
        color: #ffffff;
        line-height: 1.3;
      }
      .gz-dropdown-sub {
        font-size: 11px;
        color: #8e95a5;
        margin-top: 2px;
      }
      .gz-dropdown-divider {
        height: 1px;
        background: rgba(255,255,255,0.06);
        margin: 6px 2px;
      }
      .gz-dropdown-item {
        display: flex;
        align-items: center;
        gap: 10px;
        width: 100%;
        padding: 9px 12px;
        border-radius: 9px;
        font-size: 13px;
        font-weight: 500;
        color: #c8d0dc;
        text-decoration: none;
        background: transparent;
        border: none;
        cursor: pointer;
        transition: background 0.18s ease, color 0.18s ease;
        text-align: left;
        font-family: inherit;
      }
      .gz-dropdown-item:hover {
        background: rgba(0,212,255,0.08);
        color: #00d4ff;
      }
      .gz-dropdown-item svg {
        flex-shrink: 0;
        opacity: 0.75;
      }
      .gz-dropdown-item:hover svg {
        opacity: 1;
      }
      .gz-dropdown-logout {
        color: #ff8088 !important;
      }
      .gz-dropdown-logout:hover {
        background: rgba(220,53,69,0.1) !important;
        color: #ff4757 !important;
      }

      /* ── Auth buttons group ──────────────────────────────────────────── */
      .auth-buttons {
        display: flex;
        align-items: center;
        gap: 10px;
      }
    `;
    (document.head || document.documentElement).appendChild(s);
  })();

  // ── Helpers ──────────────────────────────────────────────────────────────
  function _safe(fn) {
    try { return fn(); } catch (e) { return null; }
  }

  function _svgIcon(d, size = 15) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              ${d}
            </svg>`;
  }

  // ── Core GZAuth API ───────────────────────────────────────────────────────
  const GZAuth = {

    /** Returns true when a valid session exists */
    isLoggedIn() {
      return localStorage.getItem(KEYS.isLoggedIn) === 'true';
    },

    /** Returns parsed user object or null */
    getUser() {
      return _safe(() => JSON.parse(localStorage.getItem(KEYS.user))) || null;
    },

    /**
     * updateNavbar()
     * ─────────────
     * The SINGLE function to call after any auth event.
     * Reads localStorage and syncs ALL navbar auth elements.
     */
    updateNavbar() {
      const loggedIn   = GZAuth.isLoggedIn();
      const user       = GZAuth.getUser();
      const profileBtn = document.getElementById('profileBtn');
      const loginBtn   = document.getElementById('headerLoginBtn');
      const signupBtn  = document.getElementById('headerSignupBtn');

      // Nothing to update on this page
      if (!profileBtn && !loginBtn && !signupBtn) return;

      if (loggedIn && user) {
        // ── STATE 2: Logged In ──────────────────────────────────────────
        if (loginBtn)  loginBtn.style.display  = 'none';
        if (signupBtn) signupBtn.style.display = 'none';

        if (profileBtn) {
          profileBtn.style.display = 'flex';
          GZAuth._renderAvatar(profileBtn, user);
        }
      } else {
        // ── STATE 1: Logged Out ─────────────────────────────────────────
        if (loginBtn)  loginBtn.style.display  = '';
        if (signupBtn) signupBtn.style.display = '';

        if (profileBtn) {
          profileBtn.style.display = 'none';
          GZAuth._resetProfileBtn(profileBtn);
        }

        // Remove any leftover dropdown
        _removeDropdown();
      }
    },

    // ── Private: render the circular avatar inside #profileBtn ────────────
    _renderAvatar(btn, user) {
      // Mark button as avatar-mode (CSS class controls styling)
      btn.classList.add('gz-avatar-mode');

      const letter = (user.name || 'U').charAt(0).toUpperCase();
      const existingAvatar = btn.querySelector('.gz-avatar');

      // If avatar already rendered, just refresh the letter / chip text
      if (existingAvatar) {
        const nameChip = btn.querySelector('.gz-avatar-name');
        if (!existingAvatar.querySelector('img')) existingAvatar.textContent = letter;
        if (nameChip) nameChip.textContent = (user.name || '').split(' ')[0];
        // Re-attach click handler (may have been reset)
        btn.onclick = (e) => { e.stopPropagation(); GZAuth._toggleDropdown(btn, user); };
        return;
      }

      // Build avatar circle
      const avatar = document.createElement('div');
      avatar.className = 'gz-avatar';

      if (user.avatar) {
        const img = document.createElement('img');
        img.src = user.avatar;
        img.alt = user.name;
        img.onerror = () => { img.remove(); avatar.textContent = letter; };
        avatar.appendChild(img);
      } else {
        avatar.textContent = letter;
      }

      // Name chip
      const chip = document.createElement('span');
      chip.className = 'gz-avatar-name';
      chip.textContent = (user.name || '').split(' ')[0];

      // Replace button content
      btn.innerHTML = '';
      btn.appendChild(avatar);
      btn.appendChild(chip);

      // Wire dropdown toggle (override any old onclick)
      btn.onclick = (e) => { e.stopPropagation(); GZAuth._toggleDropdown(btn, user); };
    },

    // ── Private: reset #profileBtn back to its default SVG state ─────────
    _resetProfileBtn(btn) {
      btn.classList.remove('gz-avatar-mode');
      btn.onclick = null;
      btn.innerHTML = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
             stroke="currentColor" stroke-width="2"
             stroke-linecap="round" stroke-linejoin="round">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
          <circle cx="12" cy="7" r="4"/>
        </svg>
        <span class="profile-name" id="profileName">Profile</span>`;
    },

    // ── Private: toggle the profile dropdown ──────────────────────────────
    _toggleDropdown(anchor, user) {
      if (document.getElementById('gz-profile-dropdown')) {
        _removeDropdown();
        return;
      }

      const letter    = (user.name || 'U').charAt(0).toUpperCase();
      const avatarHtml = user.avatar
        ? `<img src="${user.avatar}" alt="${user.name}" onerror="this.outerHTML='${letter}'">`
        : letter;

      const dd = document.createElement('div');
      dd.id = 'gz-profile-dropdown';
      dd.className = 'gz-dropdown';
      dd.innerHTML = `
        <div class="gz-dropdown-user">
          <div class="gz-dropdown-avatar">${avatarHtml}</div>
          <div>
            <div class="gz-dropdown-name">${_esc(user.name || 'User')}</div>
            <div class="gz-dropdown-sub">${_esc(user.email || user.phone || 'GameZone Member')}</div>
          </div>
        </div>
        <div class="gz-dropdown-divider"></div>
        <a href="index.html" class="gz-dropdown-item">
          ${_svgIcon('<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>')}
          Shop
        </a>
        <a href="cart.html" class="gz-dropdown-item">
          ${_svgIcon('<circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>')}
          My Cart
        </a>
        <div class="gz-dropdown-divider"></div>
        <button class="gz-dropdown-item gz-dropdown-logout"
                onclick="window.GZAuth.logout(); return false;">
          ${_svgIcon('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>')}
          Logout
        </button>`;

      // Position relative to the profile button
      anchor.style.position = 'relative';
      anchor.appendChild(dd);

      // Close on any outside click
      const closeOnOutside = (e) => {
        if (!anchor.contains(e.target)) {
          _removeDropdown();
          document.removeEventListener('click', closeOnOutside, true);
        }
      };
      // Use capture so it fires before other listeners
      setTimeout(() => document.addEventListener('click', closeOnOutside, true), 0);
    },

    /**
     * logout()
     * ────────
     * Removes ONLY auth keys.
     * cart / wishlist / orders are intentionally preserved.
     */
    logout() {
      // Remove auth session keys
      localStorage.removeItem(KEYS.isLoggedIn);
      localStorage.removeItem(KEYS.user);
      localStorage.removeItem('isAdmin');
      localStorage.removeItem('adminUser');
      // ⚠️  DO NOT touch: gamezone_cart, gamezone_wishlist, gamezone_orders

      // Tear down dropdown immediately
      _removeDropdown();

      // Reset avatar button to default state
      const profileBtn = document.getElementById('profileBtn');
      if (profileBtn) GZAuth._resetProfileBtn(profileBtn);

      // Sync navbar, then redirect home
      GZAuth.updateNavbar();
      window.location.href = 'index.html';
    },
  };

  // ── Utility: HTML-escape to avoid XSS in dropdown ────────────────────────
  function _esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function _removeDropdown() {
    const dd = document.getElementById('gz-profile-dropdown');
    if (dd) dd.remove();
  }

  // ── Auto-initialise on DOM ready ─────────────────────────────────────────
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => GZAuth.updateNavbar());
  } else {
    // DOM already ready (script loaded at end of body)
    GZAuth.updateNavbar();
  }

  // ── Expose globally ───────────────────────────────────────────────────────
  window.GZAuth = GZAuth;

  // Backward-compat: keep the old window.logout working
  window.logout = () => GZAuth.logout();

})();
