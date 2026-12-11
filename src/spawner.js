/**
 * GHAR TAK — Hand-Authored Pattern Spawner & Obstacle Pools
 * Generates fair, survivable obstacle combinations, signature NPCs, and pickups.
 */

window.GT_SPAWNER = (function() {
  let activeEntities = [];
  let entityPool = [];
  let spawnTimer = 0;
  let nextSpawnDistance = 0;
  let tutorialStep = 0;
  let hazardSpawningEnabled = true;

  // Hand-authored patterns for 3 lanes [Lane 0, Lane 1, Lane 2]
  // null = empty lane (free path)
  const EASY_PATTERNS = [
    // Single lane blockers / jumps to learn controls
    { lanes: ['puddle', null, null], hint: "Press Left/Right to change lane" },
    { lanes: [null, 'bricks', null], hint: "Press Up/W to Jump" },
    { lanes: [null, null, 'banner'], hint: "Press Down/S to Slide" },
    { lanes: ['orb', 'orb', 'orb'] },
    { lanes: ['scooter', null, 'garbage'] },
    { lanes: [null, 'cow', null] },
    { lanes: ['chai', null, 'orb'] }
  ];

  const MID_PATTERNS = [
    { lanes: ['auto', 'orb', null] },
    { lanes: [null, 'cart', 'puddle'] },
    { lanes: ['banner', 'banner', null] }, // Jump/slide path
    { lanes: ['puddle', null, 'bricks'] },
    { lanes: ['cow', 'orb', 'scooter'] },
    { lanes: [null, 'phone', null] },
    { lanes: ['wires', 'wires', null] },
    { lanes: ['awning', null, 'auto'] },
    { lanes: ['garbage', 'chai', 'bricks'] }
  ];

  const HARD_PATTERNS = [
    { lanes: ['auto', 'cart', null] },
    { lanes: [null, 'cow', 'auto'] },
    { lanes: ['banner', 'banner', 'banner'] }, // All 3 can be slid under!
    { lanes: ['bricks', 'puddle', 'bricks'] }, // All 3 can be jumped!
    { lanes: ['scooter', 'banner', 'cow'] },
    { lanes: ['cart', 'orb', 'auto'] },
    { lanes: ['wires', null, 'wires'] }
  ];

  function getEntityFromPool() {
    for (let i = 0; i < entityPool.length; i++) {
      if (!entityPool[i].active) {
        return entityPool[i];
      }
    }
    const newEnt = {
      active: true,
      type: 'street', // 'street', 'person', 'pickup'
      subType: 'puddle',
      personType: null,
      lane: 1,
      targetLane: 1,
      t: 0, // Depth from 0 (horizon) to 1 (player line)
      x: 270,
      y: 300,
      speed: 0.5,
      isJumpable: false,
      isSlidable: false,
      isNearMissAwarded: false,
      isHit: false,
      isSilenced: false,
      whisperTimer: 0,
      dialogueObj: null,
      speechProgress: 0,
      speechFinished: false,
      voiceTriggered: false,
      variant: 0,
      fadeAlpha: 1.0,
      scale: 0.25
    };
    entityPool.push(newEnt);
    return newEnt;
  }

  function reset() {
    activeEntities.forEach(e => { e.active = false; });
    activeEntities = [];
    spawnTimer = 0;
    nextSpawnDistance = 1.8; // Initial calm seconds at start
    tutorialStep = 0;
    hazardSpawningEnabled = true;
  }

  function setHazardSpawning(enabled) {
    hazardSpawningEnabled = enabled;
  }

  function clearQueue() {
    spawnTimer = 0;
    nextSpawnDistance = 999; // Halts automatic spawns until reset
  }

  function fadeRemainingEntities(dt) {
    for (let i = activeEntities.length - 1; i >= 0; i--) {
      const ent = activeEntities[i];
      if (ent.fadeAlpha === undefined) ent.fadeAlpha = 1.0;
      ent.fadeAlpha -= dt * 2.5;
      if (ent.fadeAlpha <= 0) {
        ent.active = false;
        activeEntities.splice(i, 1);
      }
    }
  }

  function spawnEasySettlePattern(speed) {
    const settlePatterns = [
      { lanes: ['orb', null, 'orb'] },
      { lanes: [null, 'puddle', null], hint: "Street continues... Stay strong!" },
      { lanes: ['chai', null, null] },
      { lanes: [null, 'orb', null] }
    ];
    const picked = settlePatterns[Math.floor(Math.random() * settlePatterns.length)];
    spawnRow(picked, speed);
  }

  // Spawn a row based on pattern
  function spawnRow(pattern, speed) {
    for (let lane = 0; lane < 3; lane++) {
      const item = pattern.lanes[lane];
      if (!item) continue;

      const ent = getEntityFromPool();
      ent.active = true;
      ent.lane = lane;
      ent.targetLane = lane;
      ent.t = 0.02; // Start just beyond horizon
      ent.isHit = false;
      ent.isNearMissAwarded = false;
      ent.isSilenced = false;
      ent.speechProgress = 0;
      ent.speechFinished = false;
      ent.fadeAlpha = 1.0;

      // Classify type
      if (['orb', 'chai', 'phone', 'horlicks'].includes(item)) {
        ent.type = 'pickup';
        ent.subType = item;
        ent.isJumpable = false;
        ent.isSlidable = false;
      } else {
        ent.type = 'street';
        ent.subType = item;
        ent.isJumpable = ['puddle', 'bricks', 'garbage'].includes(item);
        ent.isSlidable = ['banner', 'wires', 'awning'].includes(item);
      }

      activeEntities.push(ent);
    }
  }

  // Spawn one of the signature person-obstacles
  function spawnPersonObstacle(personType, dayNumber, speed, targetLane) {
    const ent = getEntityFromPool();
    ent.active = true;
    ent.type = 'person';
    ent.personType = personType;
    ent.subType = personType;
    ent.lane = (typeof targetLane === 'number') ? targetLane : Math.floor(Math.random() * 3);
    ent.targetLane = ent.lane;
    ent.t = 0.01;
    ent.isHit = false;
    ent.isNearMissAwarded = false;
    ent.isSilenced = false;
    ent.isJumpable = false;
    ent.isSlidable = (personType === 'dress_aunty'); // Dress aunty's dupatta can be slid under!
    ent.whisperTimer = 0;
    ent.speechProgress = 0;
    ent.speechFinished = false;
    ent.voiceTriggered = false;
    ent.variant = Math.floor(Math.random() * 2);
    ent.fadeAlpha = 1.0;
    ent.dayNumber = dayNumber;
    ent.dialogueObj = null; // Dialogue selected only on valid hit
    ent.voiceTriggeredOnHit = false;
    ent.hasHitTriggered = false;

    // Trigger non-blocking first-encounter callout card
    if (window.GT_UI && window.GT_UI.notifyFirstEncounter) {
      window.GT_UI.notifyFirstEncounter(personType);
    }

    // Record encounter in run stats
    if (window.GT_GAME && window.GT_GAME.recordProblemEncounter) {
      window.GT_GAME.recordProblemEncounter(personType);
    }

    activeEntities.push(ent);
    return ent;
  }

  function update(dt, speed, dayNumber, routeElapsed, onShowHint) {
    if (hazardSpawningEnabled) {
      spawnTimer += dt;
    }

    // Determine current zone based on route elapsed
    const isEarlyTutorial = (dayNumber === 1 && routeElapsed < 10.0);

    if (hazardSpawningEnabled && spawnTimer >= nextSpawnDistance) {
      spawnTimer = 0;
      nextSpawnDistance = Math.max(window.GT_CONFIG.MIN_SPAWN_GAP, 2.2 - (speed * 0.9));

      if (isEarlyTutorial) {
        // Sequenced tutorial row
        const pat = EASY_PATTERNS[tutorialStep % EASY_PATTERNS.length];
        spawnRow(pat, speed);
        if (pat.hint && onShowHint) onShowHint(pat.hint);
        tutorialStep++;
      } else {
        // 25% chance of spawning a Person Obstacle
        const spawnPersonRoll = Math.random();
        if (spawnPersonRoll < 0.28) {
          const personTypes = ['drunk', 'aunties', 'uncle', 'dress_aunty'];
          const pickedType = personTypes[Math.floor(Math.random() * personTypes.length)];
          spawnPersonObstacle(pickedType, dayNumber, speed);

          // Day 3+: sometimes spawn two drunkards or an extra aunty
          if (dayNumber >= 3 && Math.random() < 0.3) {
            setTimeout(() => {
              if (activeEntities.length < 15) {
                spawnPersonObstacle(pickedType === 'drunk' ? 'drunk' : 'dress_aunty', dayNumber, speed);
              }
            }, 700);
          }
        } else {
          // Regular street obstacle row
          const patterns = (dayNumber >= 3) ? HARD_PATTERNS : (dayNumber === 2 ? MID_PATTERNS : EASY_PATTERNS);
          const pat = patterns[Math.floor(Math.random() * patterns.length)];
          spawnRow(pat, speed);
        }
      }
    }

    // Update active entities position and behaviors
    for (let i = activeEntities.length - 1; i >= 0; i--) {
      const ent = activeEntities[i];
      if (!ent.active) {
        activeEntities.splice(i, 1);
        continue;
      }

      // Advance depth t forward
      ent.t += speed * dt;

      // Special NPC behaviors
      if (ent.type === 'person') {
        // 1. Drunk Man stagger sine-wave across lanes
        if (ent.personType === 'drunk' && !ent.isSilenced) {
          const sway = Math.sin(ent.t * 12) * 0.7;
          ent.targetLane = Math.max(0, Math.min(2, Math.round(ent.lane + sway)));
        }

        // 2. Gossip Aunties tell
        if (ent.personType === 'aunties' && !ent.isSilenced) {
          ent.whisperTimer += dt;
          if (ent.whisperTimer > 1.0 && !ent.whisperFired) {
            ent.whisperFired = true;
          }
        }

        // 3. Marriage Uncle side-step block
        if (ent.personType === 'uncle' && ent.t > 0.4 && !ent.isSilenced && !ent.hasStepped) {
          ent.hasStepped = true;
          // Step to block adjacent lane
          if (ent.lane === 1) ent.lane = Math.random() < 0.5 ? 0 : 2;
        }
      }

      // Despawn if passed player line
      if (ent.t > 1.15) {
        ent.active = false;
        activeEntities.splice(i, 1);
      }
    }
  }

  // Trigger Speak Up on all on-screen person obstacles
  function silenceAllPersons(onNPCReact) {
    let affectedCount = 0;
    activeEntities.forEach(ent => {
      if (ent.type === 'person' && !ent.isSilenced) {
        ent.isSilenced = true;
        affectedCount++;

        // Get reaction line
        const dialogues = window.GT_DIALOGUES[ent.personType];
        if (dialogues && dialogues.speakUpReaction) {
          ent.dialogueObj = dialogues.speakUpReaction;
          ent.speechProgress = 0;
          ent.speechFinished = false;
          if (onNPCReact) onNPCReact(ent.personType, dialogues.speakUpReaction, dialogues.girlComeback);
        }
      }
    });
    return affectedCount;
  }

  return {
    reset: reset,
    update: update,
    spawnRow: spawnRow,
    spawnPersonObstacle: spawnPersonObstacle,
    silenceAllPersons: silenceAllPersons,
    setHazardSpawning: setHazardSpawning,
    clearQueue: clearQueue,
    fadeRemainingEntities: fadeRemainingEntities,
    spawnEasySettlePattern: spawnEasySettlePattern,
    getActiveEntities: () => activeEntities
  };
})();
