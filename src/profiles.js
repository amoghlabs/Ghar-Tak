/**
 * GHAR TAK — Local Player Profiles & Persistent Score History
 * Provides local device profile management, nickname validation,
 * and persistent score history per profile using HTML5 LocalStorage.
 */

window.GT_PROFILES = (function() {
  const STORE_KEY = 'ghartak_profiles_store';
  const ACTIVE_KEY = 'ghartak_active_profile';

  function safeGet(key, defaultVal) {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultVal;
    } catch(e) {
      console.warn('LocalStorage access warning:', e);
      return defaultVal;
    }
  }

  function safeSet(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch(e) {
      console.warn('LocalStorage write warning:', e);
    }
  }

  function loadStore() {
    const defaultStore = {
      profiles: {},
      activeNickname: 'Player'
    };
    const store = safeGet(STORE_KEY, defaultStore);
    if (!store.profiles || typeof store.profiles !== 'object') {
      store.profiles = {};
    }

    // Check if active nickname is saved separately
    let active = null;
    try { active = localStorage.getItem(ACTIVE_KEY); } catch(e) {}
    if (active && typeof active === 'string' && active.trim().length > 0) {
      store.activeNickname = active.trim();
    } else if (!store.activeNickname) {
      store.activeNickname = 'Player';
    }

    // Ensure active profile exists
    if (!store.profiles[store.activeNickname]) {
      // Check if legacy ghartak_save exists to carry over high score
      let legacyBest = 0;
      try {
        const legacy = localStorage.getItem('ghartak_save');
        if (legacy) {
          const parsed = JSON.parse(legacy);
          if (parsed && typeof parsed.highScore === 'number') legacyBest = parsed.highScore;
        }
      } catch(e) {}

      store.profiles[store.activeNickname] = {
        nickname: store.activeNickname,
        createdAt: Date.now(),
        bestScore: legacyBest,
        totalRuns: 0,
        history: []
      };
      safeSet(STORE_KEY, store);
    }

    return store;
  }

  function saveStore(store) {
    safeSet(STORE_KEY, store);
    try {
      localStorage.setItem(ACTIVE_KEY, store.activeNickname);
    } catch(e) {}
  }

  function validateNickname(name) {
    if (typeof name !== 'string') {
      return { valid: false, error: 'Nickname must be text.', cleaned: '' };
    }
    const cleaned = name.trim();
    if (cleaned.length < 2) {
      return { valid: false, error: 'Nickname must be at least 2 characters.', cleaned };
    }
    if (cleaned.length > 16) {
      return { valid: false, error: 'Nickname cannot exceed 16 characters.', cleaned };
    }
    // Letters, numbers, spaces, underscores, hyphens
    const regex = /^[a-zA-Z0-9 _-]+$/;
    if (!regex.test(cleaned)) {
      return { valid: false, error: 'Only letters, numbers, spaces, underscores, and hyphens allowed.', cleaned };
    }
    return { valid: true, error: null, cleaned };
  }

  function getActiveNickname() {
    const store = loadStore();
    return store.activeNickname || 'Player';
  }

  function setActiveNickname(name) {
    const check = validateNickname(name);
    if (!check.valid) return check;

    const store = loadStore();
    const cleanName = check.cleaned;
    if (!store.profiles[cleanName]) {
      store.profiles[cleanName] = {
        nickname: cleanName,
        createdAt: Date.now(),
        bestScore: 0,
        totalRuns: 0,
        history: []
      };
    }
    store.activeNickname = cleanName;
    saveStore(store);
    return { valid: true, error: null, cleaned: cleanName };
  }

  function getActiveProfile() {
    const store = loadStore();
    const active = store.activeNickname;
    return store.profiles[active] || {
      nickname: active,
      bestScore: 0,
      totalRuns: 0,
      history: []
    };
  }

  function getAllProfiles() {
    const store = loadStore();
    return Object.keys(store.profiles);
  }

  function recordRun(runData) {
    const store = loadStore();
    const active = store.activeNickname;
    if (!store.profiles[active]) {
      store.profiles[active] = {
        nickname: active,
        createdAt: Date.now(),
        bestScore: 0,
        totalRuns: 0,
        history: []
      };
    }

    const prof = store.profiles[active];
    const finalScore = Math.max(0, Math.floor(runData.score || 0));
    const isNewBest = finalScore > (prof.bestScore || 0);

    prof.bestScore = Math.max(prof.bestScore || 0, finalScore);
    prof.totalRuns = (prof.totalRuns || 0) + 1;

    // Date and time in clean human-readable format
    const now = new Date();
    const dateFormatted = now.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    }) + ' ' + now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const entry = {
      score: finalScore,
      bestScore: prof.bestScore,
      distance: Math.floor(runData.distance || 0),
      daysWalked: runData.daysWalked || 1,
      speakUps: runData.speakUpsUsed || 0,
      date: dateFormatted,
      timestamp: Date.now()
    };

    if (!Array.isArray(prof.history)) prof.history = [];
    prof.history.unshift(entry);
    if (prof.history.length > 50) prof.history.pop(); // keep last 50 runs

    saveStore(store);

    return {
      isNewBest: isNewBest,
      finalScore: finalScore,
      bestScore: prof.bestScore,
      totalRuns: prof.totalRuns,
      nickname: active
    };
  }

  return {
    validateNickname: validateNickname,
    getActiveNickname: getActiveNickname,
    setActiveNickname: setActiveNickname,
    getActiveProfile: getActiveProfile,
    getAllProfiles: getAllProfiles,
    recordRun: recordRun
  };
})();
