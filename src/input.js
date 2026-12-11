/**
 * GHAR TAK — Input Management System
 * Handles keyboard, touch gestures (swipes), and on-screen buttons with input buffering.
 */

window.GT_INPUT = (function() {
  const bufferedInputs = [];
  const BUFFER_WINDOW = 0.22; // seconds

  const state = {
    left: false,
    right: false,
    jump: false,
    slide: false,
    speakUp: false,
    pause: false,
    mute: false,
    debugToggle: false,
    debugKey: null
  };

  let touchStartX = 0;
  let touchStartY = 0;
  let touchStartTime = 0;
  const MIN_SWIPE_DIST = 35; // px
  const MAX_SWIPE_TIME = 450; // ms

  function pushBuffer(action) {
    const now = performance.now() / 1000;
    bufferedInputs.push({ action: action, time: now });
    // Also trigger instant state
    if (action === 'left') state.left = true;
    if (action === 'right') state.right = true;
    if (action === 'jump') state.jump = true;
    if (action === 'slide') state.slide = true;
    if (action === 'speakUp') state.speakUp = true;
  }

  function init() {
    // Keyboard listeners
    window.addEventListener('keydown', function(e) {
      // Prevent browser scroll on arrow keys and space
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }

      if (e.repeat) return;

      switch(e.code) {
        case 'ArrowLeft':
        case 'KeyA':
          pushBuffer('left');
          break;
        case 'ArrowRight':
        case 'KeyD':
          pushBuffer('right');
          break;
        case 'ArrowUp':
        case 'KeyW':
          pushBuffer('jump');
          break;
        case 'ArrowDown':
        case 'KeyS':
          pushBuffer('slide');
          break;
        case 'Space':
          pushBuffer('speakUp');
          break;
        case 'KeyP':
        case 'Escape':
          state.pause = true;
          break;
        case 'KeyM':
          state.mute = true;
          break;
        case 'Backquote':
          state.debugToggle = true;
          break;
        case 'Digit1':
        case 'Digit2':
        case 'Digit3':
        case 'Digit4':
          state.debugKey = e.code;
          break;
        case 'KeyO':
        case 'KeyV':
        case 'KeyH':
        case 'KeyC':
          state.debugKey = e.code;
          break;
      }
    });

    window.addEventListener('keyup', function(e) {
      if (['ArrowLeft', 'KeyA'].includes(e.code)) state.left = false;
      if (['ArrowRight', 'KeyD'].includes(e.code)) state.right = false;
      if (['ArrowUp', 'KeyW'].includes(e.code)) state.jump = false;
      if (['ArrowDown', 'KeyS'].includes(e.code)) state.slide = false;
      if (e.code === 'Space') state.speakUp = false;
    });

    // Touch event listeners for canvas/container
    const container = document.getElementById('game-container') || document.body;

    container.addEventListener('touchstart', function(e) {
      if (e.touches.length > 0) {
        const touch = e.touches[0];
        touchStartX = touch.clientX;
        touchStartY = touch.clientY;
        touchStartTime = performance.now();
      }
    }, { passive: true });

    container.addEventListener('touchend', function(e) {
      if (e.changedTouches.length === 0) return;
      const touch = e.changedTouches[0];
      const distX = touch.clientX - touchStartX;
      const distY = touch.clientY - touchStartY;
      const elapsed = performance.now() - touchStartTime;

      if (elapsed <= MAX_SWIPE_TIME) {
        const absX = Math.abs(distX);
        const absY = Math.abs(distY);

        if (Math.max(absX, absY) >= MIN_SWIPE_DIST) {
          if (absX > absY) {
            // Horizontal swipe
            if (distX > 0) pushBuffer('right');
            else pushBuffer('left');
          } else {
            // Vertical swipe
            if (distY > 0) pushBuffer('slide');
            else pushBuffer('jump');
          }
        }
      }
    }, { passive: true });
  }

  // Consume a buffered input if present within window
  function consume(action) {
    const now = performance.now() / 1000;
    for (let i = bufferedInputs.length - 1; i >= 0; i--) {
      const item = bufferedInputs[i];
      if (now - item.time > BUFFER_WINDOW) {
        bufferedInputs.splice(i, 1);
        continue;
      }
      if (item.action === action) {
        bufferedInputs.splice(i, 1);
        return true;
      }
    }
    return false;
  }

  function consumeAny() {
    const now = performance.now() / 1000;
    while (bufferedInputs.length > 0) {
      const item = bufferedInputs.shift();
      if (now - item.time <= BUFFER_WINDOW) {
        return item.action;
      }
    }
    return null;
  }

  function pollSingleAction(key) {
    if (state[key]) {
      state[key] = false;
      return true;
    }
    return false;
  }

  function pollDebugKey() {
    const k = state.debugKey;
    state.debugKey = null;
    return k;
  }

  function triggerAction(action) {
    pushBuffer(action);
  }

  return {
    init: init,
    consume: consume,
    consumeAny: consumeAny,
    pollSingleAction: pollSingleAction,
    pollDebugKey: pollDebugKey,
    triggerAction: triggerAction,
    state: state
  };
})();
