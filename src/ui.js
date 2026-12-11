/**
 * GHAR TAK — UI System & Overlays
 * Manages Title screen, HUD, Settings, Subtitles, Dialog cards, Game Over, and the Ending screen.
 */

window.GT_UI = (function() {
  // Elements cache
  let screens = {};
  let hudElements = {};
  let settingsState = {
    subtitles: true,
    reduceEffects: false,
    musicVol: 0.7,
    sfxVol: 0.8,
    voiceVol: 0.95
  };

  // LocalStorage wrapper
  function loadSettings() {
    try {
      const saved = localStorage.getItem('ghar_tak_settings');
      if (saved) {
        settingsState = Object.assign(settingsState, JSON.parse(saved));
      }
    } catch(e) {
      console.warn("Storage blocked, using defaults.");
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem('ghar_tak_settings', JSON.stringify(settingsState));
    } catch(e) {}
  }

  function init(callbacks) {
    loadSettings();

    // Cache DOM
    screens = {
      title: document.getElementById('screen-title'),
      about: document.getElementById('screen-about'),
      howToPlay: document.getElementById('screen-how-to-play'),
      settings: document.getElementById('screen-settings'),
      hud: document.getElementById('screen-hud'),
      pause: document.getElementById('screen-pause'),
      dayCard: document.getElementById('screen-day-card'),
      gameOver: document.getElementById('screen-game-over'),
      ending: document.getElementById('screen-ending'),
      profile: document.getElementById('screen-profile'),
      scores: document.getElementById('screen-scores'),
      credits: document.getElementById('screen-credits')
    };

    hudElements = {
      confidenceFill: document.getElementById('hud-confidence-fill'),
      confidenceText: document.getElementById('hud-confidence-text'),
      courageFill: document.getElementById('hud-courage-fill'),
      speakUpBtn: document.getElementById('hud-speak-up-btn'),
      dayCounter: document.getElementById('hud-day-counter'),
      routeFill: document.getElementById('hud-route-fill'),
      routeMarker: document.getElementById('hud-route-marker'),
      scoreText: document.getElementById('hud-score-text'),
      voicesList: document.getElementById('hud-voices-list'),
      subtitleBox: document.getElementById('hud-subtitle-box'),
      subtitleText: document.getElementById('hud-subtitle-text'),
      subtitleSub: document.getElementById('hud-subtitle-sub'),
      controlHint: document.getElementById('hud-control-hint')
    };

    let currentTutorialStep = 1;
    let isFirstTimeTutorialFlow = false;

    function setTutorialStep(step) {
      currentTutorialStep = Math.max(1, Math.min(5, step));
      for (let s = 1; s <= 5; s++) {
        const el = document.getElementById(`tutorial-step-${s}`);
        if (el) el.style.display = (s === currentTutorialStep) ? 'block' : 'none';
      }
      const indicator = document.getElementById('tutorial-step-indicator');
      if (indicator) indicator.textContent = `STEP ${currentTutorialStep} OF 5`;

      const dots = document.querySelectorAll('.tutorial-dot');
      dots.forEach((dot, idx) => {
        if (idx + 1 === currentTutorialStep) {
          dot.classList.add('active');
        } else {
          dot.classList.remove('active');
        }
      });

      const btnPrev = document.getElementById('btn-tutorial-prev');
      if (btnPrev) btnPrev.disabled = (currentTutorialStep === 1);

      const btnNext = document.getElementById('btn-tutorial-next');
      if (btnNext) {
        if (currentTutorialStep === 5) {
          btnNext.textContent = isFirstTimeTutorialFlow ? 'START WALK ▶' : 'CLOSE ▶';
        } else {
          btnNext.textContent = 'NEXT ▶';
        }
      }
    }

    function exitTutorial() {
      try { localStorage.setItem('ghartak_tutorial_seen', 'true'); } catch(e) {}
      if (isFirstTimeTutorialFlow) {
        isFirstTimeTutorialFlow = false;
        callbacks.onStart();
      } else {
        if (window.GT_GAME && window.GT_GAME.getState() === 'paused') {
          showScreen('pause');
        } else {
          showScreen('title');
        }
      }
    }

    // Button event bindings
    document.getElementById('btn-start').onclick = () => {
      if (window.GT_AUDIO) window.GT_AUDIO.unlock();
      let hasSeen = false;
      try { hasSeen = (localStorage.getItem('ghartak_tutorial_seen') === 'true'); } catch(e) {}
      if (!hasSeen) {
        isFirstTimeTutorialFlow = true;
        setTutorialStep(1);
        showScreen('howToPlay');
      } else {
        callbacks.onStart();
      }
    };

    const btnAbout = document.getElementById('btn-about');
    if (btnAbout) btnAbout.onclick = () => showScreen('about');

    const btnAboutPause = document.getElementById('btn-about-pause');
    if (btnAboutPause) btnAboutPause.onclick = () => showScreen('about');

    const btnAboutGotIt = document.getElementById('btn-about-got-it');
    if (btnAboutGotIt) {
      btnAboutGotIt.onclick = () => {
        try { localStorage.setItem('ghar_tak_about_seen', 'true'); } catch(e) {}
        if (window.GT_GAME && window.GT_GAME.getState() === 'paused') {
          showScreen('pause');
        } else {
          showScreen('title');
        }
      };
    }

    const btnHowToPlay = document.getElementById('btn-how-to-play');
    if (btnHowToPlay) {
      btnHowToPlay.onclick = () => {
        isFirstTimeTutorialFlow = false;
        setTutorialStep(1);
        showScreen('howToPlay');
      };
    }

    const btnTutorialPause = document.getElementById('btn-tutorial-pause');
    if (btnTutorialPause) {
      btnTutorialPause.onclick = () => {
        isFirstTimeTutorialFlow = false;
        setTutorialStep(1);
        showScreen('howToPlay');
      };
    }

    const btnPrev = document.getElementById('btn-tutorial-prev');
    if (btnPrev) btnPrev.onclick = () => setTutorialStep(currentTutorialStep - 1);

    const btnNext = document.getElementById('btn-tutorial-next');
    if (btnNext) {
      btnNext.onclick = () => {
        if (currentTutorialStep < 5) {
          setTutorialStep(currentTutorialStep + 1);
        } else {
          exitTutorial();
        }
      };
    }

    const btnSkipTop = document.getElementById('btn-tutorial-skip-top');
    if (btnSkipTop) btnSkipTop.onclick = exitTutorial;

    const btnSkipBottom = document.getElementById('btn-tutorial-skip-bottom');
    if (btnSkipBottom) btnSkipBottom.onclick = exitTutorial;

    document.querySelectorAll('.tutorial-dot').forEach(dot => {
      dot.onclick = () => {
        const step = parseInt(dot.getAttribute('data-step') || '1', 10);
        setTutorialStep(step);
      };
    });

    // Profile & Score History bindings
    updateTitleProfileBadge();

    const btnChangeProfile = document.getElementById('btn-change-profile');
    if (btnChangeProfile) btnChangeProfile.onclick = () => showProfileModal('title');

    const btnMyScores = document.getElementById('btn-my-scores');
    if (btnMyScores) btnMyScores.onclick = () => showScoresScreen();

    const btnScoresChange = document.getElementById('btn-scores-change-profile');
    if (btnScoresChange) btnScoresChange.onclick = () => showProfileModal('scores');

    const btnScoresClose = document.getElementById('btn-scores-close');
    if (btnScoresClose) btnScoresClose.onclick = () => showScreen('title');

    const btnProfileCancel = document.getElementById('btn-profile-cancel');
    if (btnProfileCancel) {
      btnProfileCancel.onclick = () => {
        showScreen(profileReturnScreen || 'title');
      };
    }

    const btnProfileSave = document.getElementById('btn-profile-save');
    if (btnProfileSave) {
      btnProfileSave.onclick = () => {
        const input = document.getElementById('input-nickname');
        const err = document.getElementById('nickname-error');
        if (!input || !window.GT_PROFILES) return;
        const res = window.GT_PROFILES.setActiveNickname(input.value);
        if (!res.valid) {
          if (err) err.textContent = res.error;
          return;
        }
        updateTitleProfileBadge();
        if (profileReturnScreen === 'scores') {
          showScoresScreen();
        } else {
          showScreen('title');
        }
      };
    }

    document.getElementById('btn-settings').onclick = () => showScreen('settings');

    const btnCredits = document.getElementById('btn-credits');
    if (btnCredits) btnCredits.onclick = () => showScreen('credits');

    const btnCreditsBack = document.getElementById('btn-credits-back');
    if (btnCreditsBack) btnCreditsBack.onclick = () => showScreen('title');

    document.getElementById('btn-settings-close').onclick = () => {
      saveSettings();
      if (window.GT_GAME && window.GT_GAME.getState() === 'paused') {
        showScreen('pause');
      } else {
        showScreen('title');
      }
    };

    document.getElementById('btn-pause').onclick = callbacks.onTogglePause;
    document.getElementById('btn-resume').onclick = callbacks.onTogglePause;
    document.getElementById('btn-mute').onclick = () => {
      const isMuted = window.GT_AUDIO ? window.GT_AUDIO.toggleMute() : false;
      document.getElementById('btn-mute').textContent = isMuted ? '🔇' : '🔊';
    };

    document.getElementById('btn-fullscreen').onclick = toggleFullscreen;

    document.getElementById('btn-restart').onclick = callbacks.onRestart;
    const btnGovRestart = document.getElementById('btn-game-over-restart');
    if (btnGovRestart) btnGovRestart.onclick = callbacks.onRestart;
    document.getElementById('btn-game-over-menu').onclick = () => showScreen('title');

    document.getElementById('btn-ending-continue').onclick = callbacks.onEndlessContinue;
    document.getElementById('btn-ending-replay').onclick = callbacks.onRestart;

    // Speak Up HUD button
    hudElements.speakUpBtn.onclick = () => {
      if (callbacks.onSpeakUp) callbacks.onSpeakUp();
    };

    // On-screen direction buttons for touch
    const btnTouchLeft = document.getElementById('touch-left');
    const btnTouchRight = document.getElementById('touch-right');
    const btnTouchJump = document.getElementById('touch-jump');
    const btnTouchSlide = document.getElementById('touch-slide');

    if (btnTouchLeft) btnTouchLeft.onclick = () => window.GT_INPUT.triggerAction('left');
    if (btnTouchRight) btnTouchRight.onclick = () => window.GT_INPUT.triggerAction('right');
    if (btnTouchJump) btnTouchJump.onclick = () => window.GT_INPUT.triggerAction('jump');
    if (btnTouchSlide) btnTouchSlide.onclick = () => window.GT_INPUT.triggerAction('slide');

    // Settings inputs
    const subToggle = document.getElementById('setting-subtitles');
    if (subToggle) {
      subToggle.checked = settingsState.subtitles;
      subToggle.onchange = (e) => { settingsState.subtitles = e.target.checked; saveSettings(); };
    }

    const shakeToggle = document.getElementById('setting-reduce-effects');
    if (shakeToggle) {
      shakeToggle.checked = settingsState.reduceEffects;
      shakeToggle.onchange = (e) => { settingsState.reduceEffects = e.target.checked; saveSettings(); };
    }

    const resetProgBtn = document.getElementById('btn-reset-progress');
    if (resetProgBtn) {
      resetProgBtn.onclick = () => {
        if (confirm("Reset all unlocked Voices and high scores?")) {
          callbacks.onResetProgress();
          alert("Progress reset.");
        }
      };
    }
  }

  let profileReturnScreen = 'title';

  function updateTitleProfileBadge() {
    if (window.GT_PROFILES) {
      const name = window.GT_PROFILES.getActiveNickname();
      const el = document.getElementById('title-player-name');
      if (el) el.textContent = name;
    }
  }

  function showProfileModal(fromScreen = 'title') {
    profileReturnScreen = fromScreen;
    const input = document.getElementById('input-nickname');
    const err = document.getElementById('nickname-error');
    if (err) err.textContent = '';
    if (input && window.GT_PROFILES) {
      input.value = window.GT_PROFILES.getActiveNickname();
    }

    // Populate existing profiles dropdown
    const select = document.getElementById('select-existing-profile');
    const container = document.getElementById('profile-select-container');
    if (select && container && window.GT_PROFILES) {
      const profiles = window.GT_PROFILES.getAllProfiles();
      if (profiles.length > 1) {
        container.style.display = 'block';
        select.innerHTML = '';
        const activeName = window.GT_PROFILES.getActiveNickname();
        profiles.forEach(p => {
          const opt = document.createElement('option');
          opt.value = p;
          opt.textContent = p;
          if (p === activeName) opt.selected = true;
          select.appendChild(opt);
        });
        select.onchange = (e) => {
          if (input) input.value = e.target.value;
          if (err) err.textContent = '';
        };
      } else {
        container.style.display = 'none';
      }
    }

    showScreen('profile');
  }

  function showScoresScreen() {
    if (!window.GT_PROFILES) return;
    const prof = window.GT_PROFILES.getActiveProfile();
    const nameEl = document.getElementById('scores-player-name');
    const bestEl = document.getElementById('scores-best-score');
    const walksEl = document.getElementById('scores-total-walks');
    const listEl = document.getElementById('scores-history-list');

    if (nameEl) nameEl.textContent = prof.nickname;
    if (bestEl) bestEl.textContent = (prof.bestScore || 0).toLocaleString();
    if (walksEl) walksEl.textContent = (prof.totalRuns || 0).toLocaleString();

    if (listEl) {
      listEl.innerHTML = '';
      if (prof.history && prof.history.length > 0) {
        prof.history.forEach(run => {
          const row = document.createElement('div');
          row.className = 'score-row-item';
          row.innerHTML = `
            <span class="row-date">${run.date || 'Recent'}</span>
            <span>Day ${run.daysWalked || 1}</span>
            <span>${run.distance || 0}m</span>
            <span class="row-score">${(run.score || 0).toLocaleString()}</span>
          `;
          listEl.appendChild(row);
        });
      } else {
        listEl.innerHTML = `
          <div class="scores-empty-state">
            No completed runs recorded for <strong>${prof.nickname}</strong> yet.<br>
            Start a walk to set your first score!
          </div>
        `;
      }
    }

    showScreen('scores');
  }

  function showScreen(name) {
    Object.keys(screens).forEach(k => {
      if (screens[k]) screens[k].classList.remove('active');
    });
    if (screens[name]) {
      screens[name].classList.add('active');
    }
  }

  function updateHUD(data) {
    // Confidence bar
    const confPct = Math.max(0, Math.min(100, data.confidence));
    hudElements.confidenceFill.style.width = confPct + '%';
    hudElements.confidenceText.textContent = Math.round(confPct) + '%';
    if (confPct <= 30) {
      hudElements.confidenceFill.style.backgroundColor = '#E63946';
    } else {
      hudElements.confidenceFill.style.backgroundColor = '#2A9D8F';
    }

    // Courage meter & Speak Up button
    const couragePct = Math.max(0, Math.min(100, data.courage));
    hudElements.courageFill.style.width = couragePct + '%';
    if (couragePct >= 100) {
      hudElements.speakUpBtn.classList.add('ready');
      hudElements.speakUpBtn.disabled = false;
    } else {
      hudElements.speakUpBtn.classList.remove('ready');
      hudElements.speakUpBtn.disabled = true;
    }

    // Day counter
    hudElements.dayCounter.innerHTML = `<span class="infinity-icon">∞</span> DAY ${data.day}`;

    // Route progress
    const routePct = Math.min(100, (data.routeDistance / data.routeTotal) * 100);
    hudElements.routeFill.style.width = routePct + '%';
    hudElements.routeMarker.style.left = routePct + '%';

    // Score & Distance
    hudElements.scoreText.textContent = `SCORE: ${Math.floor(data.score)} · ${Math.floor(data.distance)}m`;

    // Voice Badges
    const voiceTypes = ['drunk', 'aunties', 'uncle', 'dress_aunty'];
    voiceTypes.forEach(v => {
      const el = document.getElementById(`voice-icon-${v}`);
      if (el) {
        if (data.unlockedVoices && data.unlockedVoices[v]) {
          el.classList.add('unlocked');
        } else {
          el.classList.remove('unlocked');
        }
      }
    });
  }

  function setSubtitle(speaker, hinglishText, englishSub, durationSeconds) {
    if (!settingsState.subtitles || !hinglishText) {
      hudElements.subtitleBox.style.display = 'none';
      return;
    }
    hudElements.subtitleBox.style.display = 'block';
    hudElements.subtitleText.textContent = hinglishText;
    hudElements.subtitleSub.textContent = englishSub ? `(${englishSub})` : '';

    if (durationSeconds) {
      setTimeout(() => {
        hudElements.subtitleBox.style.display = 'none';
      }, durationSeconds * 1000);
    }
  }

  function hideSubtitle() {
    hudElements.subtitleBox.style.display = 'none';
  }

  function showHint(text, duration) {
    if (!hudElements.controlHint) return;
    hudElements.controlHint.textContent = text;
    hudElements.controlHint.classList.add('visible');
    setTimeout(() => {
      hudElements.controlHint.classList.remove('visible');
    }, (duration || 3) * 1000);
  }

  function showDayCard(dayNumber, onComplete) {
    const card = screens.dayCard;
    const title = document.getElementById('day-card-title');
    const msg = document.getElementById('day-card-msg');

    title.textContent = `HOME SAFE... FOR TODAY.`;
    msg.textContent = `The door shuts. But tomorrow, the street will be there again.`;
    showScreen('dayCard');

    setTimeout(() => {
      if (onComplete) onComplete();
    }, 2800);
  }

  let dayBannerTimer = null;
  function showDayBanner(dayNumber, titleText, subtitleText, duration = 2.4) {
    const banner = document.getElementById('hud-day-banner');
    const title = document.getElementById('hud-banner-title');
    const sub = document.getElementById('hud-banner-subtitle');
    if (!banner || !title || !sub) return;

    title.textContent = titleText || `DAY ${dayNumber}`;
    sub.textContent = subtitleText || "Same street. Same words. Break the loop.";

    banner.classList.add('visible');
    if (dayBannerTimer) clearTimeout(dayBannerTimer);
    dayBannerTimer = setTimeout(() => {
      banner.classList.remove('visible');
      dayBannerTimer = null;
    }, duration * 1000);
  }

  // Non-blocking first encounter callout (slides in at top for 3s, never pauses)
  let problemCalloutTimer = null;
  const seenProblems = {};

  function showProblemCallout(personType) {
    const callout = document.getElementById('hud-problem-callout');
    const iconEl = document.getElementById('callout-icon');
    const titleEl = document.getElementById('callout-title');
    const descEl = document.getElementById('callout-desc');
    if (!callout || !iconEl || !titleEl || !descEl) return;

    const prob = (window.GT_DIALOGUES && window.GT_DIALOGUES.problems && window.GT_DIALOGUES.problems[personType]) || {
      icon: "⚠️",
      title: "STREET HARASSMENT",
      desc: "strangers who catcall, follow and block her path."
    };

    iconEl.textContent = prob.icon;
    titleEl.textContent = prob.title;
    descEl.textContent = prob.desc;

    callout.classList.add('visible');
    if (problemCalloutTimer) clearTimeout(problemCalloutTimer);
    problemCalloutTimer = setTimeout(() => {
      callout.classList.remove('visible');
      problemCalloutTimer = null;
    }, 3000);
  }

  function notifyFirstEncounter(personType) {
    if (!seenProblems[personType]) {
      seenProblems[personType] = true;
      try {
        const key = 'ghar_tak_seen_' + personType;
        if (!localStorage.getItem(key)) {
          localStorage.setItem(key, 'true');
          showProblemCallout(personType);
        }
      } catch(e) {
        showProblemCallout(personType);
      }
    }
  }

  function updateProblemRecap(prefix, pStats) {
    if (!pStats) return;
    const types = [
      { key: 'drunk', id: 'drunk' },
      { key: 'aunties', id: 'aunties' },
      { key: 'uncle', id: 'uncle' },
      { key: 'dress_aunty', id: 'dress' }
    ];
    types.forEach(t => {
      const el = document.getElementById(prefix + t.id);
      if (el && pStats[t.key]) {
        el.textContent = `${pStats[t.key].encounters} faced · ${pStats[t.key].spoken} spoken up`;
      }
    });
  }

  function showGameOver(stats) {
    document.getElementById('stat-days').textContent = stats.days;
    document.getElementById('stat-distance').textContent = Math.floor(stats.distance) + ' m';
    document.getElementById('stat-spoken').textContent = stats.speakUps;
    document.getElementById('stat-voices').textContent = `${stats.voicesCount} / 4`;

    const scoreEl = document.getElementById('stat-score');
    if (scoreEl) {
      scoreEl.textContent = Math.floor(stats.score || 0).toLocaleString();
    }
    const bestEl = document.getElementById('stat-best');
    if (bestEl) {
      const best = stats.bestScore || stats.score || 0;
      bestEl.innerHTML = stats.isNewBest ? `${Math.floor(best).toLocaleString()} <span style="font-size:10px;color:#FFD166;">★ NEW!</span>` : Math.floor(best).toLocaleString();
    }

    if (stats.problemStats) {
      updateProblemRecap('stat-recap-', stats.problemStats);
    }
    showScreen('gameOver');
  }

  function showEnding(stats) {
    if (stats && stats.problemStats) {
      updateProblemRecap('ending-recap-', stats.problemStats);
    }
    showScreen('ending');
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      if (document.exitFullscreen) document.exitFullscreen();
    }
  }

  return {
    init: init,
    showScreen: showScreen,
    updateHUD: updateHUD,
    setSubtitle: setSubtitle,
    hideSubtitle: hideSubtitle,
    showHint: showHint,
    showDayBanner: showDayBanner,
    showProblemCallout: showProblemCallout,
    notifyFirstEncounter: notifyFirstEncounter,
    showDayCard: showDayCard,
    showGameOver: showGameOver,
    showEnding: showEnding,
    showScoresScreen: showScoresScreen,
    showProfileModal: showProfileModal,
    updateTitleProfileBadge: updateTitleProfileBadge,
    getSettings: () => settingsState
  };
})();
