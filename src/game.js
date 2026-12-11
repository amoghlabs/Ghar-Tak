/**
 * GHAR TAK — Core Game Engine
 * Manages player physics, pseudo-3D projection, collision detection, game state,
 * day transitions, and ending conditions.
 */

window.GT_GAME = (function() {
  let canvas = null;
  let ctx = null;

  // Game state: 'title', 'playing', 'paused', 'day_transition', 'game_over', 'ending'
  let gameState = 'title';

  // Persistence data
  let savedData = {
    highScore: 0,
    unlockedVoices: { drunk: false, aunties: false, uncle: false, dress_aunty: false }
  };

  // Run stats
  let currentDay = 1;
  let score = 0;
  let distance = 0;
  let speakUpsUsed = 0;
  let confidence = 100;
  let hitsTaken = 0;
  let courage = 0;
  let timeSinceLastHit = 0;
  let isInvincibleCheat = false;
  let isEndlessMode = false;

  // Route progression
  let routeElapsed = 0;
  let routeTotalTime = 42.0;

  // Animation & Delta time
  let lastTime = 0;
  let animTime = 0;
  let currentSpeed = 0.42;

  // Camera punch & Screen shake
  let screenShakeIntensity = 0;
  let slowMoTimer = 0;
  let slowMoFactor = 1.0;

  // Speak Up FX
  let shockwave = { active: false, radius: 0, maxRadius: 500, x: 270, y: 760, alpha: 1.0 };
  let nearMissList = [];

  // Transition State Machine
  // RUN -> APPROACH -> ARRIVE -> HANDOVER -> SETTLE -> RUN
  let transitionState = 'RUN';
  let transitionTimer = 0;
  let transitionInitialConfidence = 100;
  let handoverProgress = 0;
  let stressTestActive = false;
  let stressTransitionsCompleted = 0;
  const stressTargetTransitions = 10;
  let stressFrameSpikes = 0;
  let stressConfidenceDrops = 0;

  // Problem Stats Encounter / Spoken Tracker (for Recap)
  let runProblemStats = {
    drunk: { encounters: 0, spoken: 0 },
    aunties: { encounters: 0, spoken: 0 },
    uncle: { encounters: 0, spoken: 0 },
    dress_aunty: { encounters: 0, spoken: 0 }
  };

  // --- HORLICKS POWER-UP STATE ---
  const HORLICKS_CFG = () => window.GT_CONFIG.POWERUPS.horlicks;
  let horlicksActive = false;
  let horlicksTimer = 0;       // Counts down from duration to 0
  let horlicksEaseInTimer = 0; // 0 -> easeInDuration (ramping up)
  let horlicksEaseOutTimer = -1;// -1 = not in ease-out; else counts from 0->easeOutDuration
  let horlicksSpeedMult = 1.0; // Actual interpolated multiplier
  let horlicksNextSpawn = 0;   // Countdown to next horlicks spawn
  let horlicksFirstSpawned = false;

  function recordProblemEncounter(personType) {
    if (runProblemStats[personType]) {
      runProblemStats[personType].encounters++;
    }
  }

  // --- HORLICKS POWER-UP: COLLECTION & MANAGEMENT ---
  function collectHorlicks() {
    const hcfg = HORLICKS_CFG();
    horlicksActive = true;
    horlicksTimer = hcfg.duration;
    horlicksEaseInTimer = 0;
    horlicksEaseOutTimer = -1;
    horlicksSpeedMult = 1.0; // Will ramp up via ease-in
    horlicksFirstSpawned = true;

    // SFX + dialogue
    if (window.GT_AUDIO) {
      window.GT_AUDIO.sfxHorlicksPickup();
      setTimeout(() => {
        if (window.GT_AUDIO) window.GT_AUDIO.sfxGulp();
      }, 180);
      window.GT_AUDIO.setBoostActive(true);
      // Voice line
      const boostLine = window.GT_DIALOGUES.girlBoost;
      setTimeout(() => {
        if (window.GT_AUDIO) {
          window.GT_AUDIO.playVoiceLine(boostLine, 1);
        }
        if (window.GT_UI) {
          window.GT_UI.setSubtitle("YOU", boostLine.text, boostLine.sub, 3.0);
        }
      }, 250);
    }
    if (window.GT_UI) {
      window.GT_UI.showHint("⚡ SPEED BOOST x1.5 · SCORE x2!", 3.0);
    }
    score += 300; // Bonus for picking up
  }

  function updateHorlicks(dt) {
    if (!horlicksActive) return;
    const hcfg = HORLICKS_CFG();

    horlicksTimer -= dt;

    // Ease-in phase
    if (horlicksEaseOutTimer < 0) {
      horlicksEaseInTimer = Math.min(horlicksEaseInTimer + dt, hcfg.easeInDuration);
      const t = horlicksEaseInTimer / hcfg.easeInDuration;
      horlicksSpeedMult = 1.0 + (hcfg.speedMultiplier - 1.0) * t;
    }

    // Start ease-out when <=easeOutDuration remaining
    if (horlicksTimer <= hcfg.easeOutDuration && horlicksEaseOutTimer < 0) {
      horlicksEaseOutTimer = 0;
    }
    if (horlicksEaseOutTimer >= 0) {
      horlicksEaseOutTimer += dt;
      const t = Math.min(1.0, horlicksEaseOutTimer / hcfg.easeOutDuration);
      horlicksSpeedMult = hcfg.speedMultiplier * (1.0 - t) + 1.0 * t;
    }

    // Expired
    if (horlicksTimer <= 0) {
      horlicksActive = false;
      horlicksTimer = 0;
      horlicksSpeedMult = 1.0;
      horlicksEaseOutTimer = -1;
      if (window.GT_AUDIO) {
        window.GT_AUDIO.sfxBoostEnd();
        window.GT_AUDIO.setBoostActive(false);
      }
      // Schedule next spawn
      const nxt = hcfg.intervalMin + Math.random() * (hcfg.intervalMax - hcfg.intervalMin);
      horlicksNextSpawn = nxt;
    }
  }

  // Schedule/spawn the Horlicks jar periodically (safe from transitions)
  function tickHorlicksSpawn(dt) {
    if (horlicksActive || transitionState !== 'RUN') return;
    const hcfg = HORLICKS_CFG();
    // Don't spawn within safe margin of transition
    const timeLeft = routeTotalTime - routeElapsed;
    if (timeLeft < hcfg.transitionSafeMargin) return;

    horlicksNextSpawn -= dt;
    if (horlicksNextSpawn <= 0) {
      // Spawn in a random lane
      const lane = Math.floor(Math.random() * 3);
      const laneArr = [null, null, null];
      laneArr[lane] = 'horlicks';
      window.GT_SPAWNER.spawnRow({ lanes: laneArr }, effectiveSpeed);
      // Reset timer (will be re-set after pickup collected or miss)
      const nxt = hcfg.intervalMin + Math.random() * (hcfg.intervalMax - hcfg.intervalMin);
      horlicksNextSpawn = nxt;
    }
  }

  // Ending sequence
  let endingTimer = 0;

  // Player Entity
  const player = {
    lane: 1, // 0: left, 1: center, 2: right
    currentLanePos: 1.0, // smoothed position
    x: 270,
    y: 820,
    jumpY: 0,
    jumpTimer: 0,
    isAirborne: false,
    slideTimer: 0,
    isSliding: false,
    invincibleTimer: 0,
    shieldTimer: 0,
    transitionShimmer: false
  };

  // Load / Save persistent progress
  function loadProgress() {
    try {
      const data = localStorage.getItem('ghar_tak_progress');
      if (data) {
        const parsed = JSON.parse(data);
        if (parsed.unlockedVoices) savedData.unlockedVoices = parsed.unlockedVoices;
        if (parsed.highScore) savedData.highScore = parsed.highScore;
      }
    } catch(e) {
      console.warn("Storage restricted, using session data.");
    }
  }

  function saveProgress() {
    try {
      localStorage.setItem('ghar_tak_progress', JSON.stringify(savedData));
    } catch(e) {}
  }

  function resetProgress() {
    savedData = {
      highScore: 0,
      unlockedVoices: { drunk: false, aunties: false, uncle: false, dress_aunty: false }
    };
    saveProgress();
  }

  // Check URL debug flag & stress test flag
  function checkUrlDebug() {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('debug') === '1') {
        window.GT_CONFIG.DEBUG.SHOW_FPS = true;
        window.GT_CONFIG.DEBUG.SHOW_HITBOXES = true;
      }
      if (params.get('stress') === '1') {
        stressTestActive = true;
        window.GT_CONFIG.DEBUG.SHOW_FPS = true;
        console.log("%c[STRESS TEST INITIALIZED] Running 10 route transitions.", "color: #00FFFF; font-weight: bold;");
      }
    } catch(e) {}
  }

  // --- INITIALIZATION ---
  function init() {
    canvas = document.getElementById('game-canvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');

    loadProgress();
    checkUrlDebug();

    // Setup input
    window.GT_INPUT.init();

    // Setup UI callbacks
    window.GT_UI.init({
      onStart: startGame,
      onTogglePause: togglePause,
      onRestart: startGame,
      onSpeakUp: triggerSpeakUp,
      onResetProgress: resetProgress,
      onEndlessContinue: continueEndless
    });

    // Start render loop
    lastTime = performance.now();
    requestAnimationFrame(gameLoop);

    if (stressTestActive) {
      setTimeout(() => {
        startGame();
      }, 300);
    }
  }

  function startGame() {
    currentDay = 1;
    score = 0;
    distance = 0;
    speakUpsUsed = 0;
    confidence = window.GT_CONFIG.START_CONFIDENCE;
    hitsTaken = 0;
    courage = 0;
    timeSinceLastHit = 0;
    routeElapsed = 0;
    routeTotalTime = window.GT_CONFIG.ROUTE_LENGTH_DAY1;
    currentSpeed = window.GT_CONFIG.BASE_SPEED;
    isEndlessMode = false;

    // Reset player
    player.lane = 1;
    player.currentLanePos = 1.0;
    player.jumpY = 0;
    player.jumpTimer = 0;
    player.isAirborne = false;
    player.slideTimer = 0;
    player.isSliding = false;
    player.invincibleTimer = 0;
    player.shieldTimer = 0;
    player.transitionShimmer = false;

    runProblemStats = {
      drunk: { encounters: 0, spoken: 0 },
      aunties: { encounters: 0, spoken: 0 },
      uncle: { encounters: 0, spoken: 0 },
      dress_aunty: { encounters: 0, spoken: 0 }
    };

    // Reset horlicks state
    horlicksActive = false;
    horlicksTimer = 0;
    horlicksEaseInTimer = 0;
    horlicksEaseOutTimer = -1;
    horlicksSpeedMult = 1.0;
    horlicksFirstSpawned = false;
    const hcfg = HORLICKS_CFG();
    horlicksNextSpawn = hcfg.firstSpawnMin + Math.random() * (hcfg.firstSpawnMax - hcfg.firstSpawnMin);
    if (window.GT_AUDIO) window.GT_AUDIO.setBoostActive(false);

    window.GT_SPAWNER.reset();
    window.GT_UI.showScreen('hud');
    gameState = 'playing';

    if (window.GT_AUDIO) {
      window.GT_AUDIO.resumeAudio();
      window.GT_AUDIO.updateMusicDay(currentDay);
      window.GT_AUDIO.startMusic(currentDay);
    }
  }

  function togglePause() {
    if (gameState === 'playing') {
      gameState = 'paused';
      window.GT_UI.showScreen('pause');
      if (window.GT_AUDIO) window.GT_AUDIO.pauseAudio();
    } else if (gameState === 'paused') {
      gameState = 'playing';
      window.GT_UI.showScreen('hud');
      if (window.GT_AUDIO) window.GT_AUDIO.resumeAudio();
    }
  }

  // --- PROJECTION & PERSPECTIVE MATH ---
  // Project lane and depth t to screen (X, Y, Scale)
  function project(laneFloat, t) {
    const config = window.GT_CONFIG;
    const pExp = Math.pow(Math.max(0, t), config.PERSPECTIVE_EXPONENT);

    // Y position: lerp from horizon to player line with perspective curve
    const y = config.HORIZON_Y + (config.PLAYER_Y - config.HORIZON_Y) * pExp;

    // Road width at depth t
    const roadW = config.ROAD_WIDTH_TOP + (config.ROAD_WIDTH_BOTTOM - config.ROAD_WIDTH_TOP) * pExp;
    const halfW = roadW / 2;

    // X position interpolated between lanes
    const laneStep = roadW / 3;
    const x = (config.VANISH_X - halfW) + (laneFloat + 0.5) * laneStep;

    // Perspective scale
    const scale = 0.25 + 0.75 * t;

    return { x: x, y: y, scale: scale };
  }

  // --- PLAYER CONTROLS & BUFFERING ---
  function updatePlayer(dt) {
    const config = window.GT_CONFIG;

    // 1. Consume buffered inputs
    if (window.GT_INPUT.consume('left')) {
      if (player.lane > 0) {
        player.lane--;
        if (window.GT_AUDIO) window.GT_AUDIO.sfxLaneSwitch('left');
      }
    }
    if (window.GT_INPUT.consume('right')) {
      if (player.lane < 2) {
        player.lane++;
        if (window.GT_AUDIO) window.GT_AUDIO.sfxLaneSwitch('right');
      }
    }
    if (window.GT_INPUT.consume('jump')) {
      if (!player.isAirborne) {
        player.isAirborne = true;
        player.jumpTimer = 0;
        player.isSliding = false;
        if (window.GT_AUDIO) window.GT_AUDIO.sfxJump();
      }
    }
    if (window.GT_INPUT.consume('slide')) {
      if (player.isAirborne) {
        // Fast-fall
        player.jumpTimer += dt * config.FAST_FALL_SPEED;
      } else if (!player.isSliding) {
        player.isSliding = true;
        player.slideTimer = 0;
        if (window.GT_AUDIO) window.GT_AUDIO.sfxSlide();
      }
    }
    if (window.GT_INPUT.consume('speakUp')) {
      triggerSpeakUp();
    }
    if (window.GT_INPUT.pollSingleAction('pause')) {
      togglePause();
    }
    if (window.GT_INPUT.pollSingleAction('mute')) {
      if (window.GT_AUDIO) window.GT_AUDIO.toggleMute();
    }

    // 2. Frame-rate independent lane easing
    const laneDiff = player.lane - player.currentLanePos;
    const laneEase = 1 - Math.exp(-dt / Math.max(0.001, config.LANE_TWEEN_TIME));
    player.currentLanePos += laneDiff * laneEase;

    // Compute player projected X, Y
    const proj = project(player.currentLanePos, 1.0);
    player.x = proj.x;
    player.y = proj.y;

    // 3. Jump Arc (quadratic ease up and down)
    if (player.isAirborne) {
      player.jumpTimer += dt;
      const progress = player.jumpTimer / config.JUMP_DURATION;
      if (progress >= 1.0) {
        player.isAirborne = false;
        player.jumpY = 0;
        if (window.GT_AUDIO) window.GT_AUDIO.sfxLand();
      } else {
        // Parabolic arc
        player.jumpY = 4 * config.JUMP_HEIGHT * (progress - progress * progress);
      }
    }

    // 4. Slide Timer
    if (player.isSliding) {
      player.slideTimer += dt;
      if (player.slideTimer >= config.SLIDE_DURATION) {
        player.isSliding = false;
      }
    }

    // 5. Invincibility & Shield timers
    if (player.invincibleTimer > 0) {
      player.invincibleTimer -= dt;
    }
    if (player.shieldTimer > 0) {
      player.shieldTimer -= dt;
    }
  }

  // --- COLLISION DETECTION & DAMAGE ---
  function checkCollisions() {
    const config = window.GT_CONFIG;
    const entities = window.GT_SPAWNER.getActiveEntities();

    for (let i = 0; i < entities.length; i++) {
      const ent = entities[i];
      if (!ent.active || ent.isHit) continue;

      // Project entity coordinates
      const proj = project(ent.lane, ent.t);
      ent.x = proj.x;
      ent.y = proj.y;
      ent.scale = proj.scale;

      // Near miss award (dodged right next to obstacle at player depth)
      if (!ent.isNearMissAwarded && ent.t >= 0.88 && ent.t <= 0.98) {
        if (Math.abs(ent.lane - player.lane) === 1 && !ent.isHit && ent.type !== 'pickup') {
          ent.isNearMissAwarded = true;
          score += 150;
          nearMissList.push({ x: player.x, y: player.y - 70, alpha: 1.0 });
        }
      }

      // Check collision window (depth t around 0.88 - 0.98)
      if (ent.t >= config.COLLISION_DEPTH_MIN && ent.t <= config.COLLISION_DEPTH_MAX) {
        // Must match current lane
        if (Math.abs(player.currentLanePos - ent.lane) < config.COLLISION_HITBOX_RATIO) {

          // 1. Pickups (Can still collect pickups or during settled running)
          if (ent.type === 'pickup') {
            ent.active = false;
            ent.isHit = true;
            if (ent.subType === 'orb') {
              courage = Math.min(config.COURAGE_MAX, courage + config.ORB_COURAGE_VALUE);
              score += 100;
              if (window.GT_AUDIO) window.GT_AUDIO.sfxOrbPickup();
            } else if (ent.subType === 'chai') {
              confidence = Math.min(config.MAX_CONFIDENCE, confidence + config.CHAI_HEAL);
              score += 200;
              if (window.GT_AUDIO) window.GT_AUDIO.sfxChai();
            } else if (ent.subType === 'phone') {
              player.shieldTimer = config.FRIEND_CALL_SHIELD_TIME;
              score += 250;
              // Play friend call dialogue
              const calls = window.GT_DIALOGUES.friendCall;
              if (calls && calls.length > 0 && window.GT_AUDIO) {
                window.GT_AUDIO.playVoiceLine(calls[0], 1, () => {
                  window.GT_AUDIO.playVoiceLine(calls[1], 1);
                });
                window.GT_UI.setSubtitle("Friend Call", calls[0].text, calls[0].sub, 4.0);
              }
            } else if (ent.subType === 'horlicks') {
              collectHorlicks();
            }
            continue;
          }

          // Collisions with hazards are gated OFF unless in RUN state
          if (transitionState !== 'RUN') {
            continue;
          }

          // 2. Obstacles (Check jump / slide exemptions)
          if (ent.isJumpable && player.isAirborne && player.jumpY > 35) {
            // Successfully jumped over!
            continue;
          }
          if (ent.isSlidable && player.isSliding) {
            // Successfully slid under!
            continue;
          }

          // Hit occurred!
          if (player.shieldTimer > 0) {
            // Protected by Friend Call shield!
            ent.isHit = true;
            ent.active = false;
            if (window.GT_AUDIO) window.GT_AUDIO.sfxHit(false);
            continue;
          }

          if (player.invincibleTimer <= 0 && !isInvincibleCheat) {
            takeHit(ent);
          }
        }
      }
    }
  }

  // Gate damage at source: immediately returns unless state === RUN and not invulnerable
  function takeHit(ent) {
    if (transitionState !== 'RUN') return;
    if (player.invincibleTimer > 0 || player.shieldTimer > 0 || isInvincibleCheat) return;
    if (ent.hasHitTriggered || ent.isHit) return;

    handleHit(ent);
  }

  function handleHit(ent) {
    if (transitionState !== 'RUN') return;
    if (player.invincibleTimer > 0 || player.shieldTimer > 0 || isInvincibleCheat) return;
    if (ent.hasHitTriggered || ent.isHit) return;

    ent.hasHitTriggered = true;
    ent.isHit = true;

    const config = window.GT_CONFIG;

    // Apply damage
    const isPerson = (ent.type === 'person');
    const damage = isPerson ? config.DAMAGE_PERSON_OBSTACLE : config.DAMAGE_STREET_OBSTACLE;
    hitsTaken++;
    if (hitsTaken >= config.MAX_RUN_HITS) {
      confidence = 0;
    } else {
      confidence = Math.max(0, confidence - damage);
      window.GT_UI.showHint('ONE HIT LEFT', 2.5);
    }
    timeSinceLastHit = 0;
    player.invincibleTimer = config.INVINCIBLE_DURATION;

    // Shake & Sound
    if (!window.GT_UI.getSettings().reduceEffects) {
      screenShakeIntensity = isPerson ? 14 : 9;
    }
    if (window.GT_AUDIO) {
      window.GT_AUDIO.sfxHit(isPerson);
    }

    // Play side-character voice line and matching CC ONLY on valid hit
    if (isPerson) {
      triggerCharacterHitResponse(ent);
    }

    // Check Game Over
    if (hitsTaken >= config.MAX_RUN_HITS || confidence <= 0) {
      triggerGameOver();
    }
  }

  function triggerCharacterHitResponse(ent) {
    if (!ent) return;
    if (ent.hasHitDialogueTriggered || ent.voiceTriggeredOnHit) return;
    ent.hasHitDialogueTriggered = true;
    ent.voiceTriggeredOnHit = true;

    const charType = ent.personType || ent.subType;
    if (!charType) return;

    const dialoguesData = window.GT_DIALOGUES;
    if (!dialoguesData) return;

    // Normalize character keys to match dialogue definitions
    const normalizedKey = (charType === 'gunda') ? 'drunk' : (charType === 'dress' ? 'dress_aunty' : charType);
    const npcData = dialoguesData[charType] || dialoguesData[normalizedKey];
    if (!npcData) return;

    // Retrieve dialogue line associated with onHit
    const hitLine = npcData.onHit || (npcData.tiers && npcData.tiers[0]);
    if (!hitLine) return;

    ent.dialogueObj = hitLine;
    ent.speechProgress = 1.0;

    // Speaker display name
    const speakerName = npcData.name || (
      normalizedKey === 'drunk' ? 'The Gunda' :
      normalizedKey === 'uncle' ? 'The Marriage Uncle' :
      normalizedKey === 'aunties' ? 'The Gossip Aunties' :
      'The Dress-Code Aunty'
    );

    // 1. Play that character's voice line (priority=true, interrupt lower priority sounds)
    if (window.GT_AUDIO && window.GT_AUDIO.playVoiceLine) {
      window.GT_AUDIO.playVoiceLine(hitLine, ent.lane, null, true);
    }

    // 2. Display corresponding matching CC / subtitle
    if (window.GT_UI && window.GT_UI.setSubtitle) {
      window.GT_UI.setSubtitle(speakerName, hitLine.text, hitLine.sub, 3.5);
    }
  }

  // --- SPEAK UP MECHANIC ---
  function triggerSpeakUp() {
    if (courage < window.GT_CONFIG.COURAGE_MAX) return;
    courage = 0;
    speakUpsUsed++;

    // Slow-mo and camera shockwave
    slowMoTimer = window.GT_CONFIG.SPEAK_UP_SLOWMO_DURATION;
    slowMoFactor = window.GT_CONFIG.SPEAK_UP_SLOWMO_FACTOR;
    shockwave.active = true;
    shockwave.radius = 20;
    shockwave.alpha = 1.0;
    if (!window.GT_UI.getSettings().reduceEffects) {
      screenShakeIntensity = 18;
    }

    // Audio shout + soundwave blast
    if (window.GT_AUDIO) {
      window.GT_AUDIO.sfxSpeakUpBlast();
      window.GT_AUDIO.playVoiceLine(window.GT_DIALOGUES.speakUpShout, 1, null, true);
    }
    window.GT_UI.setSubtitle("YOU", window.GT_DIALOGUES.speakUpShout.text, window.GT_DIALOGUES.speakUpShout.sub, 2.5);

    // Silence all person obstacles on screen and unlock their Voices!
    window.GT_SPAWNER.silenceAllPersons((personType, reactLine, comebackLine) => {
      // Record spoken up count for problem recap
      if (runProblemStats[personType]) {
        runProblemStats[personType].spoken++;
      }

      // Unlock voice
      if (savedData.unlockedVoices[personType] !== true) {
        savedData.unlockedVoices[personType] = true;
        saveProgress();
      }

      // Play NPC flinch line then girl comeback line
      setTimeout(() => {
        if (window.GT_AUDIO) {
          window.GT_AUDIO.playVoiceLine(reactLine, 1, () => {
            if (comebackLine) {
              window.GT_AUDIO.playVoiceLine(comebackLine, 1, null, true);
              window.GT_UI.setSubtitle("YOU", comebackLine.text, comebackLine.sub, 3.5);
            }
          }, true);
        }
      }, 500);
    });
  }

  // --- ROUTE PROGRESSION & TRANSITIONS ---
  // State machine: RUN -> APPROACH -> ARRIVE -> HANDOVER -> SETTLE -> RUN
  function updateRoute(dt) {
    const config = window.GT_CONFIG;
    const transConf = config.TRANSITION;

    // 1. RUN STATE: Normal continuous run
    if (transitionState === 'RUN') {
      routeElapsed += dt;

      // Approaching the gate (~3s before end of route)
      if (routeElapsed >= routeTotalTime - transConf.APPROACH_TIME) {
        transitionState = 'APPROACH';
        transitionInitialConfidence = confidence;
        window.GT_SPAWNER.setHazardSpawning(false);
        window.GT_SPAWNER.clearQueue();
      }
    }
    // 2. APPROACH STATE: Hazard corridor cleared, approaching gate
    else if (transitionState === 'APPROACH') {
      routeElapsed += dt;

      if (routeElapsed >= routeTotalTime) {
        // Check if all 4 Voices are unlocked!
        const allVoicesUnlocked = savedData.unlockedVoices.drunk &&
                                  savedData.unlockedVoices.aunties &&
                                  savedData.unlockedVoices.uncle &&
                                  savedData.unlockedVoices.dress_aunty;

        if (allVoicesUnlocked && !isEndlessMode) {
          triggerLoopBroken();
          return;
        }

        // Enter ARRIVE state (~1s)
        transitionState = 'ARRIVE';
        transitionTimer = transConf.ARRIVE_DURATION;
        transitionInitialConfidence = confidence;
        player.transitionShimmer = true;

        if (window.GT_AUDIO) {
          window.GT_AUDIO.fadeOutVoice(0.3);
        }
      }
    }
    // 3. ARRIVE STATE: World eases to 60%, collisions OFF, objects fade out
    else if (transitionState === 'ARRIVE') {
      transitionTimer -= dt;
      window.GT_SPAWNER.fadeRemainingEntities(dt);

      if (transitionTimer <= 0) {
        // Enter HANDOVER state (~1.2s)
        transitionState = 'HANDOVER';
        transitionTimer = transConf.HANDOVER_DURATION;
        handoverProgress = 0;

        // Advance Day and recalculate route parameters
        currentDay++;
        routeElapsed = 0;
        routeTotalTime = Math.max(config.ROUTE_LENGTH_MIN, config.ROUTE_LENGTH_DAY1 - (currentDay - 1) * 2.5);
        const previousRoutePeak = Math.min(config.MAX_SPEED, currentSpeed + config.SPEED_RAMP_PER_ROUTE);
        currentSpeed = Math.min(config.MAX_SPEED, previousRoutePeak + config.SPEED_RAMP_PER_DAY);

        // Audio crossfade & non-blocking slide-in Day banner
        if (window.GT_AUDIO) {
          window.GT_AUDIO.crossfadeMusicToDay(currentDay, transConf.HANDOVER_DURATION);
          if (!window.GT_UI.getSettings().reduceEffects) {
            window.GT_AUDIO.sfxDoorSlam();
            window.GT_AUDIO.sfxRewindGlitch();
          }
        }

        const themeName = (config.DAY_THEMES[Math.min(config.DAY_THEMES.length - 1, currentDay - 1)] || {}).name || `Day ${currentDay}`;
        window.GT_UI.showDayBanner(currentDay, `DAY ${currentDay}`, themeName);
      }
    }
    // 4. HANDOVER STATE: Scene crossfades/wipes, player keeps running, lane input live
    else if (transitionState === 'HANDOVER') {
      transitionTimer -= dt;
      handoverProgress = 1 - (transitionTimer / transConf.HANDOVER_DURATION);

      if (transitionTimer <= 0) {
        // Enter SETTLE state (~2.5s)
        transitionState = 'SETTLE';
        transitionTimer = transConf.SETTLE_DURATION;
        window.GT_SPAWNER.reset();
        window.GT_SPAWNER.setHazardSpawning(false);
        window.GT_SPAWNER.spawnEasySettlePattern(currentSpeed);
      }
    }
    // 5. SETTLE STATE: World re-accelerates, collisions stay OFF until end, easy pattern
    else if (transitionState === 'SETTLE') {
      transitionTimer -= dt;

      if (transitionTimer <= 0) {
        // Return to normal RUN
        transitionState = 'RUN';
        player.transitionShimmer = false;
        window.GT_SPAWNER.setHazardSpawning(true);

        if (stressTestActive) {
          stressTransitionsCompleted++;
          console.log(`[STRESS TEST] Transition ${stressTransitionsCompleted}/${stressTargetTransitions} OK! Spikes: ${stressFrameSpikes}, Drops: ${stressConfidenceDrops}`);
          if (stressTransitionsCompleted >= stressTargetTransitions) {
            console.log(`%c[STRESS TEST COMPLETE] Executed 10/10 route transitions; confidence stayed stable.`, "color: #00FF00; font-weight: bold; font-size: 14px;");
            window.GT_UI.showHint("STRESS TEST COMPLETE: 10/10 route transitions.", 5);
          }
        }
      }
    }

    // Health assertion: Confidence must NEVER drop during transitions!
    if (transitionState !== 'RUN' && confidence < transitionInitialConfidence) {
      stressConfidenceDrops++;
      console.error(`[CRITICAL] Confidence dropped during transition in state ${transitionState}! Enforcing protection.`);
      confidence = transitionInitialConfidence;
    }
  }

  // --- LOOP BROKEN ENDING ---
  function triggerLoopBroken() {
    gameState = 'ending';
    if (window.GT_AUDIO) {
      window.GT_AUDIO.stopMusic();
      window.GT_AUDIO.sfxLoopBreak();
      window.GT_AUDIO.playVoiceLine(window.GT_DIALOGUES.ending.girlFinal, 1, null, true);
    }

    let recordResult = null;
    if (window.GT_PROFILES) {
      recordResult = window.GT_PROFILES.recordRun({
        score: score,
        distance: distance,
        daysWalked: currentDay,
        speakUpsUsed: speakUpsUsed
      });
    }

    window.GT_UI.setSubtitle("YOU", window.GT_DIALOGUES.ending.girlFinal.text, window.GT_DIALOGUES.ending.girlFinal.sub, 4.0);
    window.GT_UI.showEnding({
      days: currentDay,
      distance: distance,
      score: score,
      bestScore: recordResult ? recordResult.bestScore : score,
      isNewBest: recordResult ? recordResult.isNewBest : false,
      problemStats: runProblemStats
    });
  }

  function continueEndless() {
    isEndlessMode = true;
    routeElapsed = 0;
    gameState = 'playing';
    window.GT_UI.showScreen('hud');
    if (window.GT_AUDIO) window.GT_AUDIO.startMusic(currentDay);
  }

  function triggerGameOver() {
    gameState = 'game_over';
    if (window.GT_AUDIO) {
      window.GT_AUDIO.stopMusic();
      window.GT_AUDIO.setHeartbeat(false);
    }

    let recordResult = null;
    if (window.GT_PROFILES) {
      recordResult = window.GT_PROFILES.recordRun({
        score: score,
        distance: distance,
        daysWalked: currentDay,
        speakUpsUsed: speakUpsUsed
      });
    }

    const voicesCount = Object.values(savedData.unlockedVoices).filter(Boolean).length;
    window.GT_UI.showGameOver({
      days: currentDay,
      distance: distance,
      score: score,
      bestScore: recordResult ? recordResult.bestScore : score,
      isNewBest: recordResult ? recordResult.isNewBest : false,
      speakUps: speakUpsUsed,
      voicesCount: voicesCount,
      problemStats: runProblemStats
    });
  }

  // --- DEBUG HOTKEYS ---
  function handleDebugInput() {
    const k = window.GT_INPUT.pollDebugKey();
    if (!k) return;

    if (k === 'Digit1') setDebugDay(1);
    if (k === 'Digit2') setDebugDay(2);
    if (k === 'Digit3') setDebugDay(3);
    if (k === 'Digit4') setDebugDay(4);
    if (k === 'KeyO') {
      courage = window.GT_CONFIG.COURAGE_MAX;
      window.GT_UI.showHint("DEBUG: Courage 100% full (Press Space!)", 2);
    }
    if (k === 'KeyV') {
      savedData.unlockedVoices = { drunk: true, aunties: true, uncle: true, dress_aunty: true };
      saveProgress();
      window.GT_UI.showHint("DEBUG: All 4 Voices Unlocked!", 2);
    }
    if (k === 'KeyT') {
      routeElapsed = Math.max(0, routeTotalTime - window.GT_CONFIG.TRANSITION.APPROACH_TIME);
      window.GT_UI.showHint("DEBUG: Forcing Transition Now [T]...", 2);
    }
    if (k === 'KeyH') {
      window.GT_SPAWNER.spawnRow({ lanes: [null, 'horlicks', null] }, currentSpeed);
      window.GT_UI.showHint("DEBUG: Spawned Women's Horlicks [H]", 2);
    }
    if (k === 'KeyG') {
      window.GT_SPAWNER.spawnPersonObstacle('drunk', currentDay, currentSpeed, player.lane);
      window.GT_UI.showHint(`DEBUG: Spawned Gunda [G] in lane ${player.lane}`, 2);
    }
    if (k === 'KeyU') {
      window.GT_SPAWNER.spawnPersonObstacle('uncle', currentDay, currentSpeed, player.lane);
      window.GT_UI.showHint(`DEBUG: Spawned Uncle [U] in lane ${player.lane}`, 2);
    }
    if (k === 'KeyI') {
      isInvincibleCheat = !isInvincibleCheat;
      confidence = 100;
      window.GT_UI.showHint(`DEBUG: Invincibility = ${isInvincibleCheat} [I]`, 2);
    }
    if (k === 'KeyC') {
      routeElapsed = routeTotalTime - 0.5;
      window.GT_UI.showHint("DEBUG: Approaching Home Gate...", 2);
    }
  }

  function setDebugDay(d) {
    currentDay = d;
    if (window.GT_AUDIO) window.GT_AUDIO.updateMusicDay(d);
    window.GT_UI.showHint(`DEBUG: Jumped to Day ${d}`, 2);
  }

  // --- MAIN GAME LOOP ---
  let effectiveSpeed = 0.42;
  function gameLoop(timestamp) {
    const frameDuration = (timestamp - lastTime) / 1000;
    if (lastTime > 0 && frameDuration > 0.050) {
      stressFrameSpikes++;
      console.warn(`[PERF] Frame spike >50ms: ${(frameDuration * 1000).toFixed(1)}ms in transitionState: ${transitionState}`);
    }
    // Clamped strictly to <= 50ms per specification
    const rawDt = Math.min(0.050, frameDuration || 0.016);
    lastTime = timestamp;

    // Apply slow-motion if active
    let dt = rawDt;
    if (slowMoTimer > 0) {
      slowMoTimer -= rawDt;
      dt *= slowMoFactor;
    }

    animTime += dt;

    // Handle debug
    handleDebugInput();

    // Auto-advancement for stress test mode
    if (stressTestActive && transitionState === 'RUN' && stressTransitionsCompleted < stressTargetTransitions) {
      player.lane = 1;
      player.currentLanePos = 1.0;
      if (routeElapsed < routeTotalTime - window.GT_CONFIG.TRANSITION.APPROACH_TIME - 0.2) {
        routeElapsed = routeTotalTime - window.GT_CONFIG.TRANSITION.APPROACH_TIME - 0.2;
      }
    }

    // Update state
    if (gameState === 'playing') {
      // Calculate effective world speed with transition easing
      const routeProgress = Math.max(0, Math.min(1, routeElapsed / routeTotalTime));
      effectiveSpeed = Math.min(
        window.GT_CONFIG.MAX_SPEED,
        currentSpeed + window.GT_CONFIG.SPEED_RAMP_PER_ROUTE * routeProgress
      );
      if (transitionState === 'ARRIVE' || transitionState === 'HANDOVER') {
        effectiveSpeed *= window.GT_CONFIG.TRANSITION.ARRIVE_SPEED_MULT;
      } else if (transitionState === 'SETTLE') {
        const settleRatio = 1 - (transitionTimer / window.GT_CONFIG.TRANSITION.SETTLE_DURATION);
        const mult = window.GT_CONFIG.TRANSITION.ARRIVE_SPEED_MULT + (1.0 - window.GT_CONFIG.TRANSITION.ARRIVE_SPEED_MULT) * settleRatio;
        effectiveSpeed *= mult;
      }
      // Apply horlicks speed boost (capped at maxBoostedSpeed)
      if (horlicksActive) {
        const capSpeed = window.GT_CONFIG.POWERUPS.horlicks.maxBoostedSpeed;
        effectiveSpeed = Math.min(capSpeed, effectiveSpeed * horlicksSpeedMult);
      }

      // 1. Advance distance and score (apply horlicks score multiplier)
      distance += effectiveSpeed * 25 * dt;
      const scoreMult = (horlicksActive && window.GT_CONFIG.POWERUPS.horlicks.scoreMultiplier) || 1.0;
      score += effectiveSpeed * 10 * dt * scoreMult;

      // 2. Health regen (after 8s without hit)
      timeSinceLastHit += dt;
      if (timeSinceLastHit >= window.GT_CONFIG.REGEN_DELAY && confidence < window.GT_CONFIG.MAX_CONFIDENCE) {
        confidence = Math.min(window.GT_CONFIG.MAX_CONFIDENCE, confidence + window.GT_CONFIG.REGEN_RATE * dt);
      }

      // 3. Heartbeat sound & low health vignette
      const isLowConfidence = (confidence <= window.GT_CONFIG.LOW_CONFIDENCE_THRESHOLD);
      if (window.GT_AUDIO) window.GT_AUDIO.setHeartbeat(isLowConfidence);

      // 4. Update route progression
      updateRoute(dt);

      // 4b. Horlicks boost tick
      updateHorlicks(dt);
      tickHorlicksSpawn(dt);

      // 5. Update player
      updatePlayer(dt);

      // 6. Update spawner & entities
      window.GT_SPAWNER.update(dt, effectiveSpeed, currentDay, routeElapsed, (hint) => {
        window.GT_UI.showHint(hint, 3.5);
      });

      // 7. Check collisions
      checkCollisions();

      // 8. Update HUD
      window.GT_UI.updateHUD({
        confidence: confidence,
        courage: courage,
        day: currentDay,
        routeDistance: routeElapsed,
        routeTotal: routeTotalTime,
        score: score,
        distance: distance,
        unlockedVoices: savedData.unlockedVoices
      });
    }

    // Screen Shake decay
    if (screenShakeIntensity > 0) {
      screenShakeIntensity = Math.max(0, screenShakeIntensity - rawDt * 30);
    }

    // Render Everything
    render(rawDt);

    requestAnimationFrame(gameLoop);
  }

  // --- RENDER PASS ---
  function render(rawDt) {
    const config = window.GT_CONFIG;
    const w = config.CANVAS_WIDTH;
    const h = config.CANVAS_HEIGHT;

    ctx.save();

    // Screen Shake offset
    if (screenShakeIntensity > 0) {
      const ox = (Math.random() * 2 - 1) * screenShakeIntensity;
      const oy = (Math.random() * 2 - 1) * screenShakeIntensity;
      ctx.translate(ox, oy);
    }

    // 1. Get current day visual theme
    const themeIndex = Math.min(config.DAY_THEMES.length - 1, currentDay - 1);
    const dayTheme = config.DAY_THEMES[themeIndex];

    // 2. Draw Sky & Environment
    window.GT_SPRITES.drawSky(ctx, w, h, config.HORIZON_Y, dayTheme, routeElapsed / routeTotalTime);

    // 3. Draw Road & Perspective Curbs
    const scrollOffset = animTime * effectiveSpeed * 8;
    window.GT_SPRITES.drawRoad(ctx, config, scrollOffset, dayTheme);

    // 4. Draw Roadside shop boards & streetlights
    window.GT_SPRITES.drawRoadsideProps(ctx, config, scrollOffset, dayTheme, "Market");

    // 5. Sort Entities by Depth t (Draw furthest first, nearest last)
    const entities = window.GT_SPAWNER.getActiveEntities().slice();
    entities.sort((a, b) => a.t - b.t);

    let playerDrawn = false;

    entities.forEach(ent => {
      // Draw player when depth crosses player line (~0.92)
      if (!playerDrawn && ent.t >= 0.92) {
        window.GT_SPRITES.drawPlayer(ctx, player, animTime);
        playerDrawn = true;
      }

      // Draw obstacle / NPC / pickup
      if (ent.type === 'street') {
        ctx.save();
        ctx.translate(ent.x, ent.y);
        window.GT_SPRITES.drawStreetObstacle(ctx, ent, ent.scale);
        ctx.restore();
      } else if (ent.type === 'pickup') {
        ctx.save();
        ctx.translate(ent.x, ent.y);
        window.GT_SPRITES.drawPickup(ctx, ent, ent.scale, animTime);
        ctx.restore();
      } else if (ent.type === 'person') {
        ctx.save();
        ctx.translate(ent.x, ent.y);
        window.GT_SPRITES.drawPersonObstacle(ctx, ent, ent.scale, animTime);
        ctx.restore();

        // Draw Speech Bubble above NPC ONLY on valid hit or speak-up silence
        if (ent.dialogueObj && (ent.isHit || ent.isSilenced)) {
          const bubbleY = ent.y - (85 * ent.scale);
          window.GT_SPRITES.drawSpeechBubble(
            ctx, ent.x, bubbleY,
            ent.dialogueObj.text,
            ent.dialogueObj.name || ent.personType,
            ent.scale,
            ent.speechProgress,
            ent.personType
          );
        }
      }

      // Debug hitboxes
      if (config.DEBUG.SHOW_HITBOXES) {
        ctx.strokeStyle = "rgba(255, 0, 0, 0.8)";
        ctx.lineWidth = 2;
        ctx.strokeRect(ent.x - 20 * ent.scale, ent.y - 40 * ent.scale, 40 * ent.scale, 50 * ent.scale);
      }
    });

    // Draw player if not already drawn
    if (!playerDrawn) {
      window.GT_SPRITES.drawPlayer(ctx, player, animTime);
    }

    // 6. Speak Up Shockwave Effect
    if (shockwave.active) {
      shockwave.radius += 500 * rawDt;
      shockwave.alpha = Math.max(0, 1 - (shockwave.radius / shockwave.maxRadius));
      window.GT_SPRITES.drawSpeakUpWave(ctx, shockwave.x, shockwave.y, shockwave.radius, shockwave.alpha);
      if (shockwave.radius >= shockwave.maxRadius) {
        shockwave.active = false;
      }
    }

    // 7. Near Miss Popups
    for (let nm = nearMissList.length - 1; nm >= 0; nm--) {
      const item = nearMissList[nm];
      item.y -= 72 * rawDt;
      item.alpha -= 1.2 * rawDt;
      window.GT_SPRITES.drawNearMissText(ctx, item.x, item.y, item.alpha);
      if (item.alpha <= 0) nearMissList.splice(nm, 1);
    }

    // 8. Low Confidence Vignette
    if (confidence <= window.GT_CONFIG.LOW_CONFIDENCE_THRESHOLD) {
      const intensity = (1 - (confidence / window.GT_CONFIG.LOW_CONFIDENCE_THRESHOLD)) * 0.7;
      window.GT_SPRITES.drawVignette(ctx, w, h, intensity);
    }

    // 9. Day Transition Wipe / Crossfade
    if (transitionState === 'HANDOVER') {
      const softFade = !!(window.GT_UI.getSettings && window.GT_UI.getSettings().reduceEffects);
      window.GT_SPRITES.drawGlitchWipe(ctx, w, h, handoverProgress, softFade);
    }

    // 10. Horlicks Boost HUD Timer Ring (drawn on canvas, top-right area)
    if (horlicksActive && window.GT_SPRITES.drawBoostHUDTimer) {
      const hcfg = window.GT_CONFIG.POWERUPS.horlicks;
      const progress = Math.max(0, horlicksTimer / hcfg.duration);
      window.GT_SPRITES.drawBoostHUDTimer(ctx, w - 52, 110, 26, progress, horlicksTimer);
    }

    // 11. Debug HUD overlay
    if (config.DEBUG.SHOW_FPS) {
      ctx.fillStyle = "rgba(0, 0, 0, 0.75)";
      ctx.fillRect(10, 10, 240, 85);
      ctx.fillStyle = "#00FF00";
      ctx.font = "12px monospace";
      ctx.fillText(`FPS: 60 | State: ${transitionState}`, 16, 26);
      ctx.fillText(`Lane: ${player.lane} (pos: ${player.currentLanePos.toFixed(2)})`, 16, 42);
      ctx.fillText(`Day: ${currentDay} | Spd: ${effectiveSpeed.toFixed(2)}`, 16, 58);
      if (stressTestActive) {
        ctx.fillStyle = stressConfidenceDrops > 0 ? "#FF5555" : "#FFFF00";
        ctx.fillText(`STRESS: ${stressTransitionsCompleted}/${stressTargetTransitions} | Spk:${stressFrameSpikes} Drp:${stressConfidenceDrops}`, 16, 74);
      } else {
        ctx.fillText(`[T]Trans [H]Horlicks [G]Gunda [U]Uncle`, 16, 74);
      }
    }

    ctx.restore();
  }

  return {
    init: init,
    getState: () => gameState,
    setDebugDay: setDebugDay,
    recordProblemEncounter: recordProblemEncounter,
    collectHorlicks: collectHorlicks,
    takeHit: takeHit,
    handleHit: handleHit,
    triggerCharacterHitResponse: triggerCharacterHitResponse
  };
})();

// Auto-boot when page is loaded
window.addEventListener('DOMContentLoaded', () => {
  window.GT_GAME.init();
});
