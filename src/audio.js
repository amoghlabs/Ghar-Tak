/**
 * GHAR TAK — Complete Web Audio API & Speech Synthesis System
 * Features:
 *  - Master, Music, SFX, and Voice gain buses
 *  - Dynamic multi-layer procedural music loop (Drum -> Bass -> Melody -> Tension)
 *  - Spatial StereoPannerNode (-0.7 to +0.7) & distance attenuation for approaching NPCs
 *  - Audio ducking (music ducks 40% when voice plays)
 *  - 3-tier Voice Fallback Chain: Bundled clips -> SpeechSynthesis (hi-IN) -> Synthesized Blip-talk
 *  - Full procedural synthesizer fallbacks for all SFX, loops, and stings
 */

window.GT_AUDIO = (function() {
  let ctx = null;
  let isUnlocked = false;
  let isMuted = false;
  let isPaused = false;

  // Audio Buses
  let masterGain = null;
  let musicGain = null;
  let sfxGain = null;
  let voiceGain = null;

  // Volume levels (0.0 to 1.0)
  const volumes = {
    master: 0.9,
    music: 0.65,
    sfx: 0.8,
    voice: 0.95
  };

  // Music state
  let currentDay = 1;
  let isMusicPlaying = false;
  let musicStep = 0;
  let musicTimer = null;
  const BPM = 124;
  const STEP_TIME = (60 / BPM) / 4; // 16th note in seconds (~0.121s)

  // Footsteps & Heartbeat loops
  let footstepTimer = null;
  let heartbeatNode = null;
  let isHeartbeatRunning = false;

  // Active voice source tracking
  let isVoiceSpeaking = false;
  let activeVoiceAudio = null;
  let activeUtterance = null;
  let activeBlipInterval = null;
  let audioAssetCache = {};
  let voiceQueue = [];

  function init() {
    // Lazy audio context creation on user gesture
    if (ctx) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) {
      console.warn("Web Audio API not supported on this browser.");
      return;
    }
    ctx = new AudioContext();

    // Setup bus topology
    masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(isMuted ? 0 : volumes.master, ctx.currentTime);
    masterGain.connect(ctx.destination);

    musicGain = ctx.createGain();
    musicGain.gain.setValueAtTime(volumes.music, ctx.currentTime);
    musicGain.connect(masterGain);

    sfxGain = ctx.createGain();
    sfxGain.gain.setValueAtTime(volumes.sfx, ctx.currentTime);
    sfxGain.connect(masterGain);

    voiceGain = ctx.createGain();
    voiceGain.gain.setValueAtTime(volumes.voice, ctx.currentTime);
    voiceGain.connect(masterGain);

    isUnlocked = true;
  }

  function unlock() {
    if (!ctx) init();
    if (window.speechSynthesis && window.speechSynthesis.getVoices) {
      window.speechSynthesis.getVoices();
    }
    if (ctx && ctx.state !== 'running') {
      try {
        const resumePromise = ctx.resume();
        if (resumePromise && resumePromise.then) {
          resumePromise.then(() => { isUnlocked = ctx.state === 'running'; }).catch(() => {});
        }
      } catch(e) {}
    } else if (ctx) {
      isUnlocked = true;
    }
  }

  function setMute(muted) {
    isMuted = muted;
    if (masterGain && ctx) {
      masterGain.gain.setValueAtTime(isMuted ? 0 : volumes.master, ctx.currentTime);
    }
    // Also cancel any ongoing SpeechSynthesis
    if (isMuted && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }

  function toggleMute() {
    setMute(!isMuted);
    return isMuted;
  }

  function setVolumes(newVols) {
    if (newVols.master !== undefined) volumes.master = newVols.master;
    if (newVols.music !== undefined) volumes.music = newVols.music;
    if (newVols.sfx !== undefined) volumes.sfx = newVols.sfx;
    if (newVols.voice !== undefined) volumes.voice = newVols.voice;

    if (ctx) {
      if (!isMuted) masterGain.gain.setValueAtTime(volumes.master, ctx.currentTime);
      musicGain.gain.setValueAtTime(volumes.music, ctx.currentTime);
      sfxGain.gain.setValueAtTime(volumes.sfx, ctx.currentTime);
      voiceGain.gain.setValueAtTime(volumes.voice, ctx.currentTime);
    }
  }

  // --- AUDIO DUCKING ---
  function duckMusic(enable) {
    if (!musicGain || !ctx) return;
    const targetGain = enable ? volumes.music * 0.45 : volumes.music;
    musicGain.gain.cancelScheduledValues(ctx.currentTime);
    musicGain.gain.linearRampToValueAtTime(targetGain, ctx.currentTime + 0.15);
  }

  // --- PROCEDURAL SFX SYNTHESIZERS ---
  function playTone(freq, type, duration, gainVal, pan, bus) {
    if (!ctx || isMuted || isPaused) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();

    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);

    g.gain.setValueAtTime(gainVal || 0.2, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

    let destination = bus || sfxGain;
    if (pan !== undefined && ctx.createStereoPanner) {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), ctx.currentTime);
      g.connect(panner);
      panner.connect(destination);
    } else {
      g.connect(destination);
    }

    osc.connect(g);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  function playNoise(duration, gainVal, isLowPass, pan) {
    if (!ctx || isMuted || isPaused) return;
    const bufferSize = ctx.sampleRate * duration;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const g = ctx.createGain();
    g.gain.setValueAtTime(gainVal, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

    let finalNode = g;
    if (isLowPass) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(600, ctx.currentTime);
      noise.connect(filter);
      filter.connect(g);
    } else {
      noise.connect(g);
    }

    if (pan !== undefined && ctx.createStereoPanner) {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(pan, ctx.currentTime);
      finalNode.connect(panner);
      panner.connect(sfxGain);
    } else {
      finalNode.connect(sfxGain);
    }

    noise.start();
  }

  // --- SPECIFIC SOUND EFFECTS ---
  function sfxLaneSwitch(direction) {
    // Quick swoosh
    if (!ctx) return;
    const pan = direction === 'left' ? -0.4 : 0.4;
    playTone(280, 'sine', 0.1, 0.25, pan);
    playNoise(0.08, 0.15, true, pan);
  }

  function sfxJump() {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(540, ctx.currentTime + 0.18);
    g.gain.setValueAtTime(0.28, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
    osc.connect(g);
    g.connect(sfxGain);
    osc.start();
    osc.stop(ctx.currentTime + 0.22);
  }

  function sfxSlide() {
    if (!ctx) return;
    playNoise(0.25, 0.3, true);
    playTone(180, 'triangle', 0.18, 0.2);
  }

  function sfxLand() {
    if (!ctx) return;
    playTone(90, 'sine', 0.12, 0.35);
  }

  function sfxOrbPickup() {
    if (!ctx) return;
    const freqs = [523.25, 659.25, 783.99, 1046.50]; // C - E - G - C arpeggio
    freqs.forEach((f, i) => {
      setTimeout(() => {
        playTone(f, 'sine', 0.18, 0.22);
      }, i * 35);
    });
  }

  function sfxChai() {
    if (!ctx) return;
    // Pleasant sipping slurp + warmth chime
    playTone(600, 'sine', 0.2, 0.2);
    playTone(800, 'triangle', 0.25, 0.2);
    setTimeout(() => { playTone(950, 'sine', 0.3, 0.25); }, 120);
  }

  // --- WOMEN'S HORLICKS SFX & SPEED BOOST ---
  let isBoostActive = false;
  let boostLoopOsc = null;
  let boostLoopGain = null;

  function sfxHorlicksPickup() {
    if (!ctx) return;
    // Crisp glass clink / jar pop + rising golden chime
    playTone(1320, 'sine', 0.08, 0.35);
    setTimeout(() => playTone(1650, 'triangle', 0.1, 0.3), 45);
    setTimeout(() => playTone(1980, 'sine', 0.15, 0.25), 90);
  }

  function sfxGulp() {
    if (!ctx) return;
    // Satisfying liquid gulp sound
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(380, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(140, ctx.currentTime + 0.18);
    g.gain.setValueAtTime(0.35, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
    osc.connect(g);
    g.connect(sfxGain);
    osc.start();
    osc.stop(ctx.currentTime + 0.2);
  }

  function sfxBoostLoop(active) {
    if (!ctx) return;
    if (active) {
      if (boostLoopOsc) return;
      try {
        boostLoopOsc = ctx.createOscillator();
        boostLoopGain = ctx.createGain();
        boostLoopOsc.type = 'triangle';
        boostLoopOsc.frequency.setValueAtTime(160, ctx.currentTime);
        boostLoopGain.gain.setValueAtTime(0.01, ctx.currentTime);
        boostLoopGain.gain.linearRampToValueAtTime(0.08, ctx.currentTime + 0.35);
        boostLoopOsc.connect(boostLoopGain);
        boostLoopGain.connect(musicGain);
        boostLoopOsc.start();
      } catch(e) {}
    } else {
      if (boostLoopOsc && boostLoopGain) {
        try {
          const now = ctx.currentTime;
          boostLoopGain.gain.linearRampToValueAtTime(0.001, now + 0.25);
          boostLoopOsc.stop(now + 0.25);
        } catch(e) {}
      }
      boostLoopOsc = null;
      boostLoopGain = null;
    }
  }

  function sfxBoostEnd() {
    if (!ctx) return;
    // Gentle wind-down chime
    playTone(520, 'triangle', 0.18, 0.2);
    setTimeout(() => playTone(392, 'sine', 0.22, 0.18), 100);
  }

  function setBoostActive(active) {
    isBoostActive = active;
    sfxBoostLoop(active);
  }

  function sfxHit(isPerson) {
    if (!ctx) return;
    // Impact thud + harsh buzz
    playTone(70, 'sawtooth', 0.3, 0.5);
    playNoise(0.35, 0.4, false);
    if (isPerson) {
      setTimeout(() => {
        playTone(140, 'triangle', 0.25, 0.3);
      }, 70);
    }
  }

  function sfxSpeakUpBlast() {
    if (!ctx) return;
    // Massive echoing shockwave blast + cinematic slow-mo rumble
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(320, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(60, ctx.currentTime + 0.8);
    g.gain.setValueAtTime(0.65, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.85);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.85);

    osc.connect(filter);
    filter.connect(g);
    g.connect(sfxGain);

    osc.start();
    osc.stop(ctx.currentTime + 0.85);

    // Chime resolution
    setTimeout(() => {
      playTone(880, 'sine', 0.5, 0.3);
      playTone(1320, 'sine', 0.6, 0.25);
    }, 180);
  }

  function sfxDoorSlam() {
    if (!ctx) return;
    // Deep wooden door slam
    playTone(65, 'sine', 0.4, 0.7);
    playNoise(0.25, 0.5, true);
  }

  function sfxAlarmClock() {
    if (!ctx) return;
    // Retro electronic alarm beep "BEEP BEEP BEEP"
    for (let b = 0; b < 3; b++) {
      setTimeout(() => {
        playTone(1200, 'square', 0.08, 0.25);
      }, b * 140);
    }
  }

  function sfxRewindGlitch() {
    if (!ctx) return;
    // VHS tape rewind screamer & pitch slide up
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(2400, ctx.currentTime + 0.5);
    g.gain.setValueAtTime(0.35, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
    osc.connect(g);
    g.connect(sfxGain);
    osc.start();
    osc.stop(ctx.currentTime + 0.55);
  }

  function sfxLoopBreak() {
    if (!ctx) return;
    // Glass shatter + shimmering major chord
    playNoise(0.4, 0.5, false);
    const chord = [261.63, 329.63, 392.00, 523.25, 659.25]; // C Major
    chord.forEach((note, i) => {
      setTimeout(() => {
        playTone(note, 'sine', 1.8, 0.35);
      }, i * 60);
    });
  }

  // --- NPC SIGNATURE SFX ---
  function sfxDrunkHiccup(pan) {
    if (!ctx) return;
    playTone(280, 'sine', 0.12, 0.25, pan);
    setTimeout(() => { playTone(180, 'triangle', 0.15, 0.2, pan); }, 80);
  }

  function sfxAuntiesWhisperWave(pan) {
    if (!ctx) return;
    // Tongue click "tsk tsk"
    playTone(1400, 'triangle', 0.04, 0.3, pan);
    setTimeout(() => { playTone(1400, 'triangle', 0.04, 0.3, pan); }, 100);
    // Soap-opera "DUN-DUN-DUN" sting!
    setTimeout(() => {
      playTone(160, 'sawtooth', 0.3, 0.35, pan);
      setTimeout(() => playTone(140, 'sawtooth', 0.3, 0.4, pan), 120);
      setTimeout(() => playTone(110, 'sawtooth', 0.5, 0.5, pan), 240);
    }, 220);
  }

  function sfxUncleAhem(pan) {
    if (!ctx) return;
    // Throat clear "ahem"
    playNoise(0.12, 0.25, true, pan);
    setTimeout(() => playNoise(0.16, 0.3, true, pan), 100);
    // Shehnai motif
    setTimeout(() => {
      playTone(587, 'sawtooth', 0.2, 0.2, pan);
      setTimeout(() => playTone(659, 'sawtooth', 0.3, 0.25, pan), 120);
    }, 220);
  }

  function sfxDressAuntySnap(pan) {
    if (!ctx) return;
    // Sharp tak-tak finger snap + dupatta whoosh
    playTone(1800, 'sine', 0.03, 0.4, pan);
    setTimeout(() => playTone(1800, 'sine', 0.03, 0.4, pan), 80);
    playNoise(0.3, 0.35, true, pan);
  }

  // --- HEARTBEAT LOOP (at one remaining life) ---
  function setHeartbeat(active) {
    if (active === isHeartbeatRunning) return;
    isHeartbeatRunning = active;
    if (active) {
      triggerHeartbeatPulse();
    }
  }

  function triggerHeartbeatPulse() {
    if (!isHeartbeatRunning || !ctx || isMuted || isPaused) return;
    // Lub-dub
    playTone(60, 'sine', 0.15, 0.45);
    setTimeout(() => {
      playTone(50, 'sine', 0.2, 0.4);
    }, 160);
    setTimeout(triggerHeartbeatPulse, 750); // 80 bpm heartbeat
  }

  // --- MULTI-LAYER DYNAMIC MUSIC LOOP ---
  // Layer 1: Percussion / Dholak groove (Day 1+)
  // Layer 2: Bassline (Day 2+)
  // Layer 3: Melody Motif (Day 3+)
  // Layer 4: Tension Arpeggio (Day 4+)
  const BASS_NOTES = [110, 110, 130.8, 146.8, 110, 98, 110, 130.8]; // A minor groove
  const MELODY_NOTES = [440, 0, 523.25, 587.33, 659.25, 587.33, 523.25, 440];
  const TENSION_NOTES = [880, 987.77, 1046.50, 1174.66];

  function startMusic(day) {
    currentDay = day || 1;
    if (isMusicPlaying) return;
    isMusicPlaying = true;
    musicStep = 0;
    scheduleMusicStep();
  }

  function updateMusicDay(day) {
    currentDay = day;
  }

  function crossfadeMusicToDay(newDay, duration = 1.0) {
    if (!ctx || !musicGain) {
      currentDay = newDay;
      return;
    }
    try {
      const now = ctx.currentTime;
      // Smoothly duck music during handover then restore with new layer arrangement
      musicGain.gain.cancelScheduledValues(now);
      musicGain.gain.setValueAtTime(musicGain.gain.value, now);
      musicGain.gain.linearRampToValueAtTime(0.35, now + (duration * 0.4));
      setTimeout(() => {
        currentDay = newDay;
        if (ctx && musicGain) {
          const resumeNow = ctx.currentTime;
          musicGain.gain.cancelScheduledValues(resumeNow);
          musicGain.gain.setValueAtTime(musicGain.gain.value, resumeNow);
          musicGain.gain.linearRampToValueAtTime(1.0, resumeNow + (duration * 0.6));
        }
      }, (duration * 0.4) * 1000);
    } catch(e) {
      currentDay = newDay;
    }
  }

  function stopMusic() {
    isMusicPlaying = false;
    if (musicTimer) {
      clearTimeout(musicTimer);
      musicTimer = null;
    }
  }

  function scheduleMusicStep() {
    if (!isMusicPlaying || !ctx || isPaused) return;

    // 16-step bar
    const step = musicStep % 16;
    const bar = Math.floor(musicStep / 16);

    if (!isMuted) {
      // Layer 1: Percussion Beat (Indian rhythmic groove)
      // Dholak / Tabla Bass hit on 0, 6, 10
      if (step === 0 || step === 6 || step === 10) {
        playTone(85, 'sine', 0.14, 0.45, 0, musicGain);
      }
      // Sharp snap / rim on 4, 12
      if (step === 4 || step === 12) {
        playTone(340, 'triangle', 0.06, 0.28, 0, musicGain);
        playNoise(0.05, 0.2, true, 0);
      }
      // Shaker / ghungroo on every 2nd 16th note
      if (step % 2 === 0) {
        playNoise(0.03, 0.08, false, 0.2);
      }

      // Layer 2: Bass Groove (Day 2+)
      if (currentDay >= 2 && step % 2 === 0) {
        const bassNote = BASS_NOTES[(step / 2) % BASS_NOTES.length];
        playTone(bassNote, 'triangle', 0.15, 0.35, 0, musicGain);
      }

      // Layer 3: Lead Melody (Day 3+)
      if (currentDay >= 3 && step % 2 === 0) {
        const melNote = MELODY_NOTES[(step / 2) % MELODY_NOTES.length];
        if (melNote > 0) {
          playTone(melNote, 'sine', 0.22, 0.25, -0.15, musicGain);
        }
      }

      // Layer 4: Tension Arp (Day 4+)
      if (currentDay >= 4) {
        const tensNote = TENSION_NOTES[step % TENSION_NOTES.length];
        playTone(tensNote, 'sawtooth', 0.08, 0.16, 0.25, musicGain);
      }
    }

    musicStep++;
    musicTimer = setTimeout(scheduleMusicStep, STEP_TIME * 1000);
  }

  // --- PAUSE & RESUME AUDIO SYSTEM ---
  function pauseAudio() {
    isPaused = true;
    if (musicTimer) {
      clearTimeout(musicTimer);
      musicTimer = null;
    }
    if (activeVoiceAudio) {
      try { activeVoiceAudio.pause(); } catch(e) {}
    }
    if (window.speechSynthesis) {
      try { window.speechSynthesis.pause(); } catch(e) {}
    }
    if (activeBlipInterval) {
      clearInterval(activeBlipInterval);
      activeBlipInterval = null;
    }
    // Suspend AudioContext to stop all audio nodes immediately
    if (ctx && ctx.state === 'running') {
      try { ctx.suspend(); } catch(e) {}
    }
  }

  function resumeAudio() {
    if (!isPaused) return;
    isPaused = false;
    if (ctx && ctx.state === 'suspended') {
      try { ctx.resume(); } catch(e) {}
    }
    if (window.speechSynthesis && window.speechSynthesis.paused) {
      try { window.speechSynthesis.resume(); } catch(e) {}
    }
    if (activeVoiceAudio && !activeVoiceAudio.ended && isVoiceSpeaking) {
      try { activeVoiceAudio.play().catch(() => {}); } catch(e) {}
    }
    // Resume music loop without resetting position or restarting abruptly
    if (isMusicPlaying && !musicTimer) {
      scheduleMusicStep();
    }
  }

  function isVoiceActive() {
    return isVoiceSpeaking;
  }

  // --- 3-TIER VOICE FALLBACK SYSTEM ---
  function fadeOutVoice(duration = 0.2) {
    if (activeVoiceAudio) {
      const audioToFade = activeVoiceAudio;
      activeVoiceAudio = null;
      try {
        audioToFade.pause();
        audioToFade.currentTime = 0;
      } catch (e) {}
    }
    if (window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch(e) {}
    }
    if (activeBlipInterval) {
      clearInterval(activeBlipInterval);
      activeBlipInterval = null;
    }
    activeUtterance = null;
    window._gtActiveUtterance = null;
    voiceQueue = [];
    isVoiceSpeaking = false;
    duckMusic(false);
  }

  function playVoiceLine(dialogueObj, lane, onEndedCallback, priority = false, isValidFn = null) {
    if (!dialogueObj || isPaused) {
      if (onEndedCallback) onEndedCallback();
      return;
    }
    if (isMuted) {
      if (onEndedCallback) onEndedCallback();
      return;
    }

    // If another voice line is currently speaking
    if (isVoiceSpeaking) {
      if (priority) {
        // High-priority interruption (e.g. hit or speak-up)
        fadeOutVoice(0.05);
      } else {
        // Queue encounter line so voices do not talk over each other
        if (voiceQueue.length < 2) {
          voiceQueue.push({ dialogueObj, lane, onEndedCallback, isValidFn });
        }
        return;
      }
    }

    // Lane stereo panning (-0.7 left, 0 center, +0.7 right)
    const pan = (lane === 0) ? -0.7 : (lane === 2 ? 0.7 : 0);

    // Duck background music
    duckMusic(true);
    isVoiceSpeaking = true;

    let testAudio = null;

    function finishVoice() {
      if (activeVoiceAudio === testAudio) activeVoiceAudio = null;
      duckMusic(false);
      isVoiceSpeaking = false;
      if (onEndedCallback) onEndedCallback();

      // Check next queued dialogue line
      if (voiceQueue.length > 0 && !isPaused && !isMuted) {
        const next = voiceQueue.shift();
        if (!next.isValidFn || next.isValidFn()) {
          setTimeout(() => {
            if (!isPaused && !isMuted && (!next.isValidFn || next.isValidFn())) {
              playVoiceLine(next.dialogueObj, next.lane, next.onEndedCallback, false, next.isValidFn);
            }
          }, 100);
        } else {
          finishVoice();
        }
      }
    }

    const audioKey = dialogueObj.id;

    // The previous system voices remain available as a restore mode and as a fallback.
    const voiceMode = window.GT_CONFIG && window.GT_CONFIG.VOICE_MODE;
    if (voiceMode === 'system' || audioAssetCache[audioKey] === false) {
      trySpeechSynthesis(dialogueObj, pan, finishVoice);
      return;
    }

    let fallbackStarted = false;
    let fallbackTimer = null;

    function runFallback() {
      if (fallbackStarted) return;
      fallbackStarted = true;
      if (fallbackTimer) {
        clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
      if (testAudio) {
        testAudio.onerror = null;
        testAudio.oncanplay = null;
      }
      if (activeVoiceAudio === testAudio) activeVoiceAudio = null;
      audioAssetCache[audioKey] = false;
      trySpeechSynthesis(dialogueObj, pan, finishVoice);
    }

    // Step 1: Play the bundled dialogue clip in assets/audio/<id>.wav.
    testAudio = new Audio();
    testAudio.preload = 'auto';
    activeVoiceAudio = testAudio;

    testAudio.oncanplay = function() {
      if (fallbackStarted) return;
      if (fallbackTimer) clearTimeout(fallbackTimer);
      audioAssetCache[audioKey] = true;
      testAudio.onended = finishVoice;
      testAudio.play().catch(runFallback);
    };

    testAudio.onerror = function() {
      runFallback();
    };
    testAudio.src = `assets/audio/${audioKey}.wav`;

    // Allow enough time for slower mobile connections to load the WAV clip.
    fallbackTimer = setTimeout(() => {
      runFallback();
    }, 5000);
  }

  function trySpeechSynthesis(dialogueObj, pan, finishCallback) {
    if (isMuted || isPaused) {
      if (finishCallback) finishCallback();
      return;
    }

    let textToSpeak = dialogueObj.tts || dialogueObj.text;
    const speakerKey = dialogueObj.speaker || dialogueObj.id.split('_')[0];
    const presets = (window.GT_DIALOGUES && window.GT_DIALOGUES.VOICE_PRESETS) || {};
    const preset = presets[speakerKey] || presets.drunk || { pitch: 1.0, rate: 1.0, lang: 'hi-IN', blipPitch: 440 };

    if (window.speechSynthesis && window.SpeechSynthesisUtterance) {
      try {
        window.speechSynthesis.cancel(); // clear previous speech
        const utter = new SpeechSynthesisUtterance(textToSpeak);
        activeUtterance = utter;
        window._gtActiveUtterance = utter; // Prevent Chrome garbage collection bug

        const voices = (window.speechSynthesis.getVoices && window.speechSynthesis.getVoices()) || [];
        function bestVoiceFor(localePattern) {
          return voices
            .filter(voice => localePattern.test((voice.lang || '').replace(/_/g, '-').toLowerCase()))
            .sort((a, b) => {
              const qualityHint = voice => /natural|neural/i.test(voice.name || '') ? 1 : 0;
              return qualityHint(b) - qualityHint(a);
            })[0] || null;
        }

        // Never treat an English (India) voice as a Hindi voice. Use Hinglish text with it.
        const hindiVoice = bestVoiceFor(/^hi(?:-|$)/);
        const indianEnglishVoice = bestVoiceFor(/^en-in$/);
        if (hindiVoice) {
          utter.voice = hindiVoice;
          utter.lang = hindiVoice.lang;
          textToSpeak = dialogueObj.tts || dialogueObj.text;
        } else if (indianEnglishVoice) {
          utter.voice = indianEnglishVoice;
          utter.lang = indianEnglishVoice.lang;
          textToSpeak = dialogueObj.text || textToSpeak;
        } else {
          utter.lang = preset.lang || 'hi-IN';
        }

        utter.text = textToSpeak;
        utter.pitch = Math.max(0.9, Math.min(1.1, preset.pitch || 1.0));
        utter.rate = Math.max(0.9, Math.min(1.05, preset.rate || 1.0));

        let finished = false;
        let speechStarted = false;
        let startWatchdog = null;
        let safetyTimer = null;
        function clearSpeechTimers() {
          if (startWatchdog) clearTimeout(startWatchdog);
          if (safetyTimer) clearTimeout(safetyTimer);
          startWatchdog = null;
          safetyTimer = null;
        }
        function done() {
          if (finished) return;
          finished = true;
          clearSpeechTimers();
          activeUtterance = null;
          window._gtActiveUtterance = null;
          if (finishCallback) finishCallback();
        }

        function fallBackToBlip() {
          if (finished) return;
          finished = true;
          clearSpeechTimers();
          activeUtterance = null;
          window._gtActiveUtterance = null;
          try { window.speechSynthesis.cancel(); } catch(e) {}
          playBlipTalk(dialogueObj.text, preset.blipPitch || 440, pan, finishCallback);
        }

        utter.onend = done;
        utter.onstart = () => {
          speechStarted = true;
          if (startWatchdog) clearTimeout(startWatchdog);
          startWatchdog = null;
        };
        utter.onerror = fallBackToBlip;

        const durationEst = Math.max(2500, textToSpeak.length * 90);
        startWatchdog = setTimeout(() => {
          if (!speechStarted) fallBackToBlip();
        }, 1200);
        safetyTimer = setTimeout(() => {
          if (!speechStarted) fallBackToBlip();
          else done();
        }, durationEst);

        window.speechSynthesis.speak(utter);
        return;
      } catch(e) {
        console.warn("SpeechSynthesis error, falling back to blip-talk", e);
      }
    }

    // Step 3: Pure procedural blip-talk
    playBlipTalk(dialogueObj.text, preset.blipPitch || 440, pan, finishCallback);
  }

  // Typewriter synchronized synthesized speech chirps
  function playBlipTalk(text, basePitch, pan, finishCallback) {
    if (isMuted || isPaused) {
      if (finishCallback) finishCallback();
      return;
    }
    const chars = Math.min(32, (text || '').length);
    let count = 0;
    activeBlipInterval = setInterval(() => {
      if (count >= chars || isMuted || isPaused) {
        clearInterval(activeBlipInterval);
        activeBlipInterval = null;
        if (finishCallback) finishCallback();
        return;
      }
      const pitchMod = basePitch + (Math.sin(count * 1.5) * 60) + (Math.random() * 30);
      playTone(pitchMod, 'triangle', 0.05, 0.22, pan, voiceGain);
      count++;
    }, 45);
  }

  return {
    init: init,
    unlock: unlock,
    setMute: setMute,
    toggleMute: toggleMute,
    setVolumes: setVolumes,
    pauseAudio: pauseAudio,
    resumeAudio: resumeAudio,
    isVoiceActive: isVoiceActive,
    duckMusic: duckMusic,
    startMusic: startMusic,
    updateMusicDay: updateMusicDay,
    crossfadeMusicToDay: crossfadeMusicToDay,
    stopMusic: stopMusic,
    playVoiceLine: playVoiceLine,
    fadeOutVoice: fadeOutVoice,
    setHeartbeat: setHeartbeat,
    // SFX triggers
    sfxLaneSwitch: sfxLaneSwitch,
    sfxJump: sfxJump,
    sfxSlide: sfxSlide,
    sfxLand: sfxLand,
    sfxOrbPickup: sfxOrbPickup,
    sfxChai: sfxChai,
    sfxHit: sfxHit,
    sfxSpeakUpBlast: sfxSpeakUpBlast,
    sfxDoorSlam: sfxDoorSlam,
    sfxAlarmClock: sfxAlarmClock,
    sfxRewindGlitch: sfxRewindGlitch,
    sfxLoopBreak: sfxLoopBreak,
    sfxDrunkHiccup: sfxDrunkHiccup,
    sfxAuntiesWhisperWave: sfxAuntiesWhisperWave,
    sfxUncleAhem: sfxUncleAhem,
    sfxDressAuntySnap: sfxDressAuntySnap,
    // Horlicks power-up SFX
    sfxHorlicksPickup: sfxHorlicksPickup,
    sfxGulp: sfxGulp,
    sfxBoostEnd: sfxBoostEnd,
    setBoostActive: setBoostActive
  };
})();
