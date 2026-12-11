/**
 * GHAR TAK — Game Configuration
 * All tunable parameters, speeds, timings, damage values, and colors live here.
 */

window.GT_CONFIG = {
  // Screen and viewport
  CANVAS_WIDTH: 540,
  CANVAS_HEIGHT: 960,
  TARGET_FPS: 60,

  // Road Perspective & Projection Math
  HORIZON_Y: 300,        // Y position of horizon
  VANISH_X: 270,         // X vanishing point (center)
  PLAYER_Y: 820,         // Base Y position of the player line
  LANE_X: [130, 270, 410], // X positions of lanes 0, 1, 2 at player line
  HORIZON_LANE_X: [248, 270, 292], // X positions at horizon
  ROAD_WIDTH_BOTTOM: 480, // Road width at player line
  ROAD_WIDTH_TOP: 90,     // Road width at horizon
  PERSPECTIVE_EXPONENT: 1.4, // t^1.4 for pseudo-3D compression

  // Player Movement & Physics
  LANE_TWEEN_TIME: 0.06,  // Lane-change easing time constant
  JUMP_DURATION: 0.60,    // 0.6s total jump time
  JUMP_HEIGHT: 120,       // Max jump height in pixels
  SLIDE_DURATION: 0.50,   // 0.5s slide time
  FAST_FALL_SPEED: 3.5,   // Multiplier when pressing down while jumping
  INPUT_BUFFER_TIME: 0.22,// 220 ms input buffering window

  // Collision Detection
  COLLISION_DEPTH_MIN: 0.88,
  COLLISION_DEPTH_MAX: 0.98,
  COLLISION_HITBOX_RATIO: 0.65,

  // Confidence (Health) System
  MAX_CONFIDENCE: 100,
  START_CONFIDENCE: 100,
  MAX_RUN_HITS: 2,
  DAMAGE_STREET_OBSTACLE: 50,
  DAMAGE_PERSON_OBSTACLE: 50,
  INVINCIBLE_DURATION: 1.5, // 1.5s invincibility after hit
  REGEN_DELAY: 8.0,         // 8 seconds without hit to start regen
  REGEN_RATE: 1.0,          // +1 confidence per second
  LOW_CONFIDENCE_THRESHOLD: 30, // Vignette & heartbeat kick in below 30%

  // Pickups
  CHAI_HEAL: 15,
  ORB_COURAGE_VALUE: 18,     // 6 orbs to fill 100% Courage
  FRIEND_CALL_SHIELD_TIME: 5.0, // 5s invulnerability shield

  // Satirical Power-Up: Women's Horlicks (generic malt-drink jar speed boost)
  POWERUPS: {
    horlicks: {
      label: "Women's Horlicks",
      duration: 6.0,          // 6 seconds active boost
      speedMultiplier: 1.5,   // World speed x1.5
      easeInDuration: 0.4,    // Eased in over 0.4s
      easeOutDuration: 1.0,   // Eased out over 1.0s
      maxBoostedSpeed: 0.95,  // Combined speed cap (Day ramp x boost)
      scoreMultiplier: 2.0,   // Score x2 while active
      firstSpawnMin: 12.0,    // 12-18s on Day 1
      firstSpawnMax: 18.0,
      intervalMin: 25.0,      // Every 25-35s thereafter
      intervalMax: 35.0,
      transitionSafeMargin: 4.0 // Never within 4s of transition
    }
  },

  // Speed and Difficulty Ramp
  BASE_SPEED: 0.42,         // Speed in depth units per second (Day 1)
  SPEED_RAMP_PER_DAY: 0.06,  // Additional speed per Day
  SPEED_RAMP_PER_ROUTE: 0.08, // Gradual increase from route start to finish
  MAX_SPEED: 0.78,          // Maximum speed cap
  ROUTE_LENGTH_DAY1: 42.0,  // ~42 seconds route length on Day 1
  ROUTE_LENGTH_MIN: 34.0,   // Minimum duration for higher days
  MIN_SPAWN_GAP: 0.7,       // Minimum gap between obstacle rows (scaled with speed)

  // Speak Up & Courage
  COURAGE_MAX: 100,
  SPEAK_UP_SLOWMO_FACTOR: 0.25,
  SPEAK_UP_SLOWMO_DURATION: 1.6, // seconds in real time

  // Transition State Machine Timings (RUN -> APPROACH -> ARRIVE -> HANDOVER -> SETTLE -> RUN)
  TRANSITION: {
    APPROACH_TIME: 3.0,     // Last 3s before gate: hazards stop spawning, pattern queue cleared
    ARRIVE_DURATION: 1.0,   // ~1s: world eases to 60% speed, collisions OFF, linger objects fade, shield shimmer
    HANDOVER_DURATION: 1.2, // ~1.2s: crossfade scene, non-blocking Day banner slides in, input stays live
    SETTLE_DURATION: 2.5,   // ~2.5s: world re-accelerates, easy telegraphed patterns, collisions stay OFF
    ARRIVE_SPEED_MULT: 0.60 // Eased speed multiplier during ARRIVE and early SETTLE
  },

  // Day Colors & Ambience (Sky and Road lighting)
  DAY_THEMES: [
    {
      name: "Day 1 - Afternoon",
      skyTop: "#F49D37",
      skyBottom: "#FFD166",
      roadColor: "#3A3540",
      curbColor: "#E09F3E",
      buildingTint: "#B07D62",
      ambientVolume: 0.5,
      lampGlow: 0.0
    },
    {
      name: "Day 2 - Sunset",
      skyTop: "#D84A75",
      skyBottom: "#FFAAA6",
      roadColor: "#2F2B36",
      curbColor: "#FF6F59",
      buildingTint: "#7E4E60",
      ambientVolume: 0.6,
      lampGlow: 0.3
    },
    {
      name: "Day 3 - Dusk",
      skyTop: "#3F2E56",
      skyBottom: "#8C4F6E",
      roadColor: "#24202B",
      curbColor: "#5E548E",
      buildingTint: "#3D2B4A",
      ambientVolume: 0.7,
      lampGlow: 0.7
    },
    {
      name: "Day 4+ - Night",
      skyTop: "#0F1123",
      skyBottom: "#2A2342",
      roadColor: "#171520",
      curbColor: "#3F37C9",
      buildingTint: "#1C1B29",
      ambientVolume: 0.8,
      lampGlow: 1.0
    }
  ],

  // Debug options
  DEBUG: {
    SHOW_HITBOXES: false,
    SHOW_FPS: false,
    INVINCIBLE: false,
    LOG_SPAWNS: false
  }
};
