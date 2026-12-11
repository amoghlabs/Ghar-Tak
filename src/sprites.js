/**
 * GHAR TAK — Sprites & Procedural Rendering
 * High-quality vector rendering for player, environment, obstacles, NPCs, pickups, and VFX.
 * Allows instant drop-in replacement if image files exist in assets/img/<name>.png.
 */

window.GT_SPRITES = (function() {
  const imageCache = {};

  // Try loading optional custom images
  function tryLoadImage(name) {
    if (imageCache[name] !== undefined) return imageCache[name];
    const img = new Image();
    img.src = 'assets/img/' + name + '.png';
    img.onload = () => { imageCache[name] = img; };
    img.onerror = () => { imageCache[name] = null; };
    return null;
  }

  // Pre-probe known image keys
  const ASSET_KEYS = ['player', 'drunk', 'aunties', 'uncle', 'dress_aunty', 'cow', 'auto', 'scooter', 'cart', 'orb', 'chai', 'phone', 'horlicks'];
  ASSET_KEYS.forEach(tryLoadImage);

  // Helper: draw rounded rectangle
  function roundRect(ctx, x, y, width, height, radius, fill, stroke) {
    if (typeof radius === 'number') {
      radius = { tl: radius, tr: radius, br: radius, bl: radius };
    }
    ctx.beginPath();
    ctx.moveTo(x + radius.tl, y);
    ctx.lineTo(x + width - radius.tr, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius.tr);
    ctx.lineTo(x + width, y + height - radius.br);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius.br, y + height);
    ctx.lineTo(x + radius.bl, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius.bl);
    ctx.lineTo(x, y + radius.tl);
    ctx.quadraticCurveTo(x, y, x + radius.tl, y);
    ctx.closePath();
    if (fill) ctx.fill();
    if (stroke) ctx.stroke();
  }

  // --- 1. ENVIRONMENT DRAWING ---
  function drawSky(ctx, width, height, horizonY, dayTheme, routeProgress) {
    // Gradient sky
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    skyGrad.addColorStop(0, dayTheme.skyTop);
    skyGrad.addColorStop(1, dayTheme.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, horizonY);

    // Sun / Moon based on theme
    const sunX = width * 0.78;
    const sunY = horizonY * 0.42;
    if (dayTheme.lampGlow > 0.6) {
      // Moon
      ctx.fillStyle = "#FFFDE8";
      ctx.beginPath();
      ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = dayTheme.skyTop;
      ctx.beginPath();
      ctx.arc(sunX + 10, sunY - 4, 22, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Sun with warm halo
      const haloGrad = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 55);
      haloGrad.addColorStop(0, "rgba(255, 235, 160, 0.9)");
      haloGrad.addColorStop(0.5, "rgba(255, 180, 80, 0.4)");
      haloGrad.addColorStop(1, "rgba(255, 160, 60, 0)");
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 55, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#FFF9E6";
      ctx.beginPath();
      ctx.arc(sunX, sunY, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant city silhouette
    ctx.fillStyle = dayTheme.buildingTint;
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    const skylinePoints = [
      [0, 60], [35, 60], [35, 90], [70, 90], [90, 45], [115, 45], [130, 80],
      [180, 80], [210, 50], [240, 50], [250, 75], [290, 75], [320, 35],
      [350, 35], [365, 85], [420, 85], [450, 55], [490, 55], [510, 70], [540, 70]
    ];
    for (let i = 0; i < skylinePoints.length; i++) {
      ctx.lineTo(skylinePoints[i][0], horizonY - skylinePoints[i][1]);
    }
    ctx.lineTo(width, horizonY);
    ctx.closePath();
    ctx.fill();
  }

  function drawRoad(ctx, config, scrollOffset, dayTheme) {
    const w = config.CANVAS_WIDTH;
    const h = config.CANVAS_HEIGHT;
    const hy = config.HORIZON_Y;
    const vx = config.VANISH_X;

    // Ground / Sidewalks outside road
    ctx.fillStyle = dayTheme.buildingTint;
    ctx.fillRect(0, hy, w, h - hy);

    // Main Asphalt Road Trapeze
    ctx.fillStyle = dayTheme.roadColor;
    ctx.beginPath();
    ctx.moveTo(vx - config.ROAD_WIDTH_TOP / 2, hy);
    ctx.lineTo(vx + config.ROAD_WIDTH_TOP / 2, hy);
    ctx.lineTo(vx + config.ROAD_WIDTH_BOTTOM / 2, h);
    ctx.lineTo(vx - config.ROAD_WIDTH_BOTTOM / 2, h);
    ctx.closePath();
    ctx.fill();

    // Road Curbs (Yellow/Black striped perspective curb stones)
    const curbSegments = 14;
    for (let i = 0; i < curbSegments; i++) {
      const t1 = Math.pow((i + (scrollOffset % 1)) / curbSegments, 1.4);
      const t2 = Math.pow((i + 1 + (scrollOffset % 1)) / curbSegments, 1.4);
      if (t2 > 1.05) continue;

      const y1 = hy + (h - hy) * t1;
      const y2 = hy + (h - hy) * t2;
      const rw1 = (config.ROAD_WIDTH_TOP + (config.ROAD_WIDTH_BOTTOM - config.ROAD_WIDTH_TOP) * t1) / 2;
      const rw2 = (config.ROAD_WIDTH_TOP + (config.ROAD_WIDTH_BOTTOM - config.ROAD_WIDTH_TOP) * t2) / 2;
      const curbWidth1 = 10 + 24 * t1;
      const curbWidth2 = 10 + 24 * t2;

      ctx.fillStyle = (i % 2 === 0) ? dayTheme.curbColor : "#1E1E24";

      // Left curb
      ctx.beginPath();
      ctx.moveTo(vx - rw1, y1);
      ctx.lineTo(vx - rw1 - curbWidth1, y1);
      ctx.lineTo(vx - rw2 - curbWidth2, y2);
      ctx.lineTo(vx - rw2, y2);
      ctx.closePath();
      ctx.fill();

      // Right curb
      ctx.beginPath();
      ctx.moveTo(vx + rw1, y1);
      ctx.lineTo(vx + rw1 + curbWidth1, y1);
      ctx.lineTo(vx + rw2 + curbWidth2, y2);
      ctx.lineTo(vx + rw2, y2);
      ctx.closePath();
      ctx.fill();
    }

    // 2 White Dashed Lane Dividers (between lanes 0-1 and lanes 1-2)
    const laneDivT = [0.333, 0.666];
    ctx.fillStyle = "rgba(255, 255, 255, 0.75)";

    for (let ld = 0; ld < laneDivT.length; ld++) {
      const divFrac = laneDivT[ld];
      for (let s = 0; s < 10; s++) {
        const t1 = Math.pow((s * 2 + (scrollOffset * 2 % 2)) / 20, 1.4);
        const t2 = Math.pow((s * 2 + 1 + (scrollOffset * 2 % 2)) / 20, 1.4);
        if (t2 > 1.02) continue;

        const y1 = hy + (h - hy) * t1;
        const y2 = hy + (h - hy) * t2;
        const rw1 = config.ROAD_WIDTH_TOP + (config.ROAD_WIDTH_BOTTOM - config.ROAD_WIDTH_TOP) * t1;
        const rw2 = config.ROAD_WIDTH_TOP + (config.ROAD_WIDTH_BOTTOM - config.ROAD_WIDTH_TOP) * t2;

        const x1 = (vx - rw1 / 2) + rw1 * divFrac;
        const x2 = (vx - rw2 / 2) + rw2 * divFrac;
        const thickness = 2 + 6 * t2;

        ctx.beginPath();
        ctx.moveTo(x1 - thickness / 2, y1);
        ctx.lineTo(x1 + thickness / 2, y1);
        ctx.lineTo(x2 + thickness / 2, y2);
        ctx.lineTo(x2 - thickness / 2, y2);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  // Draw roadside shop boards and streetlights
  function drawRoadsideProps(ctx, config, scrollOffset, dayTheme, zoneName) {
    const hy = config.HORIZON_Y;
    const h = config.CANVAS_HEIGHT;
    const vx = config.VANISH_X;

    // Fictional Hinglish shop signs
    const shopSigns = [
      { text: "Sharma Chai Corner", color: "#E76F51", textCol: "#FFF" },
      { text: "Wine Shop", color: "#6A0572", textCol: "#FFD166" },
      { text: "Rishta Centre", color: "#2A9D8F", textCol: "#FFF" },
      { text: "Sai Sweets & Chaat", color: "#F4A261", textCol: "#1D3557" }
    ];

    const propCount = 6;
    for (let i = 0; i < propCount; i++) {
      const t = Math.pow(((i * 1.5 + (scrollOffset * 0.4 % 1.5)) / (propCount * 1.5)), 1.3);
      if (t < 0.15 || t > 0.98) continue;

      const scale = 0.3 + 0.8 * t;
      const y = hy + (h - hy) * t;
      const rw = (config.ROAD_WIDTH_TOP + (config.ROAD_WIDTH_BOTTOM - config.ROAD_WIDTH_TOP) * t) / 2;

      // Draw shop sign on left side
      const signSide = (i % 2 === 0) ? -1 : 1;
      const signX = (signSide === -1) ? (vx - rw - 50 * scale) : (vx + rw + 50 * scale);
      const signInfo = shopSigns[i % shopSigns.length];

      ctx.save();
      ctx.translate(signX, y - 50 * scale);

      // Pole
      ctx.strokeStyle = "#4A4E69";
      ctx.lineWidth = 3 * scale;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 50 * scale);
      ctx.stroke();

      // Signboard
      const signW = 90 * scale;
      const signH = 34 * scale;
      ctx.fillStyle = signInfo.color;
      roundRect(ctx, -signW / 2, -signH, signW, signH, 4 * scale, true, false);

      ctx.fillStyle = signInfo.textCol;
      ctx.font = `bold ${Math.max(8, Math.round(9 * scale))}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(signInfo.text, 0, -signH / 2);

      // Night streetlight glow if applicable
      if (dayTheme.lampGlow > 0.2) {
        const glowGrad = ctx.createRadialGradient(0, -signH, 5 * scale, 0, -signH, 45 * scale);
        glowGrad.addColorStop(0, `rgba(255, 230, 150, ${0.4 * dayTheme.lampGlow})`);
        glowGrad.addColorStop(1, "rgba(255, 200, 100, 0)");
        ctx.fillStyle = glowGrad;
        ctx.beginPath();
        ctx.arc(0, -signH, 45 * scale, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  // --- 2. PLAYER DRAWING ---
  function drawPlayer(ctx, player, animTime) {
    const x = player.x;
    const y = player.y - player.jumpY;
    const isSliding = player.isSliding;
    const isAirborne = player.isAirborne;
    const isHit = player.invincibleTimer > 0;

    // Flicker when invincible
    if (isHit && Math.floor(animTime * 20) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    ctx.save();
    ctx.translate(x, y);

    // 1. Ground Shadow (stays on the road)
    const shadowScale = isAirborne ? Math.max(0.4, 1 - (player.jumpY / 160)) : (isSliding ? 1.3 : 1.0);
    const shadowAlpha = isAirborne ? Math.max(0.2, 0.5 - (player.jumpY / 300)) : 0.45;
    ctx.fillStyle = `rgba(0, 0, 0, ${shadowAlpha})`;
    ctx.beginPath();
    ctx.ellipse(0, player.jumpY + 12, 34 * shadowScale, 11 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Shield Ring (Friend Call)
    if (player.shieldTimer > 0) {
      const shieldPulse = 1 + 0.08 * Math.sin(animTime * 10);
      const shieldGrad = ctx.createRadialGradient(0, -45, 30 * shieldPulse, 0, -45, 55 * shieldPulse);
      shieldGrad.addColorStop(0, "rgba(64, 224, 208, 0.15)");
      shieldGrad.addColorStop(0.8, "rgba(72, 202, 228, 0.6)");
      shieldGrad.addColorStop(1, "rgba(255, 255, 255, 0.9)");
      ctx.strokeStyle = shieldGrad;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, -45, 48 * shieldPulse, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Soft Shield Shimmer during Day Transitions
    if (player.transitionShimmer) {
      const shimmerPulse = 1 + 0.05 * Math.sin(animTime * 8);
      ctx.save();
      ctx.strokeStyle = `rgba(255, 209, 102, ${0.4 + 0.25 * Math.sin(animTime * 6)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, -42, 36 * shimmerPulse, 56 * shimmerPulse, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Body Rendering
    if (isSliding) {
      // --- SLIDE POSE ---
      // Low profile crouch-slide forward
      // Sneakers & legs extended
      ctx.fillStyle = "#1E2A38"; // Dark denim
      ctx.beginPath();
      roundRect(ctx, -24, -18, 48, 20, 6, true, false);

      // Sneakers
      ctx.fillStyle = "#F4F1DE";
      roundRect(ctx, 16, -10, 20, 10, 4, true, false);
      ctx.fillStyle = "#E76F51"; // Sneaker accent
      ctx.fillRect(20, -10, 8, 4);

      // Torso angled
      ctx.fillStyle = "#2A9D8F"; // Teal college t-shirt
      roundRect(ctx, -26, -34, 38, 22, 5, true, false);

      // Backpack resting low
      ctx.fillStyle = "#E76F51"; // Coral backpack
      roundRect(ctx, -34, -38, 20, 22, 6, true, false);

      // Head & Ponytail streaming back
      ctx.fillStyle = "#D4A373"; // Skin
      ctx.beginPath();
      ctx.arc(10, -38, 12, 0, Math.PI * 2);
      ctx.fill();

      // Dark brown hair & ponytail
      ctx.fillStyle = "#2B1E1A";
      ctx.beginPath();
      ctx.arc(8, -40, 13, 0, Math.PI * 2);
      ctx.fill();

      // Streaming ponytail
      ctx.beginPath();
      ctx.ellipse(-12, -42, 16, 7, -0.3, 0, Math.PI * 2);
      ctx.fill();

      // Dust puffs from sliding
      ctx.fillStyle = "rgba(240, 230, 210, 0.6)";
      for (let d = 0; d < 3; d++) {
        const puffX = -28 - d * 10 - (animTime * 30 % 8);
        const puffY = -4 + (d % 2) * 4;
        ctx.beginPath();
        ctx.arc(puffX, puffY, 5 + d * 2, 0, Math.PI * 2);
        ctx.fill();
      }

    } else if (isAirborne) {
      // --- JUMP POSE ---
      // Tucked sneakers
      ctx.fillStyle = "#1E2A38"; // Jeans
      roundRect(ctx, -14, -22, 12, 22, 4, true, false);
      roundRect(ctx, 2, -26, 12, 22, 4, true, false);

      // Sneakers tucked
      ctx.fillStyle = "#F4F1DE";
      roundRect(ctx, -15, -4, 14, 10, 4, true, false);
      roundRect(ctx, 1, -8, 14, 10, 4, true, false);

      // Torso
      ctx.fillStyle = "#2A9D8F"; // T-shirt
      roundRect(ctx, -16, -56, 32, 36, 6, true, false);

      // Backpack
      ctx.fillStyle = "#E76F51";
      roundRect(ctx, -15, -54, 30, 28, 8, true, false);
      ctx.fillStyle = "#F4A261"; // Pocket
      roundRect(ctx, -11, -44, 22, 14, 4, true, false);

      // Arms raised slightly
      ctx.fillStyle = "#D4A373";
      ctx.beginPath();
      ctx.ellipse(-18, -48, 5, 12, 0.4, 0, Math.PI * 2);
      ctx.ellipse(18, -48, 5, 12, -0.4, 0, Math.PI * 2);
      ctx.fill();

      // Head & Hair
      ctx.fillStyle = "#D4A373";
      ctx.beginPath();
      ctx.arc(0, -68, 13, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#2B1E1A"; // Hair
      ctx.beginPath();
      ctx.arc(0, -70, 14, 0, Math.PI * 2);
      ctx.fill();

      // Ponytail flying up
      ctx.beginPath();
      ctx.ellipse(0, -84, 8, 14, 0, 0, Math.PI * 2);
      ctx.fill();

    } else {
      // --- RUN CYCLE ---
      const runCycle = (animTime * 11) % (Math.PI * 2);
      const legOffset = Math.sin(runCycle) * 14;
      const bodyBob = Math.abs(Math.sin(runCycle * 2)) * 4;

      // Legs (Jeans)
      ctx.fillStyle = "#1E2A38";
      // Left leg
      ctx.save();
      ctx.translate(-7, -26 + bodyBob);
      roundRect(ctx, -5, 0, 10, 26 + legOffset * 0.4, 4, true, false);
      // Left sneaker
      ctx.fillStyle = "#F4F1DE";
      roundRect(ctx, -6, 22 + legOffset * 0.4, 13, 8, 3, true, false);
      ctx.restore();

      // Right leg
      ctx.fillStyle = "#1E2A38";
      ctx.save();
      ctx.translate(7, -26 + bodyBob);
      roundRect(ctx, -5, 0, 10, 26 - legOffset * 0.4, 4, true, false);
      // Right sneaker
      ctx.fillStyle = "#F4F1DE";
      roundRect(ctx, -6, 22 - legOffset * 0.4, 13, 8, 3, true, false);
      ctx.restore();

      // Torso (College T-Shirt)
      ctx.fillStyle = "#2A9D8F";
      roundRect(ctx, -16, -60 + bodyBob, 32, 34, 6, true, false);

      // Backpack (Coral red with zip pocket & cute keychain)
      ctx.fillStyle = "#E76F51";
      roundRect(ctx, -14, -58 + bodyBob, 28, 28, 7, true, false);
      ctx.fillStyle = "#F4A261";
      roundRect(ctx, -10, -48 + bodyBob, 20, 14, 4, true, false);

      // Keychain hanging and swaying
      const sway = Math.sin(animTime * 14) * 5;
      ctx.strokeStyle = "#FFD166";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-11, -40 + bodyBob);
      ctx.lineTo(-14 + sway, -32 + bodyBob);
      ctx.stroke();
      ctx.fillStyle = "#E63946";
      ctx.beginPath();
      ctx.arc(-14 + sway, -30 + bodyBob, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Arms swinging
      const armSwing = Math.sin(runCycle) * 10;
      ctx.fillStyle = "#D4A373";
      ctx.beginPath();
      ctx.ellipse(-17, -48 + bodyBob + armSwing * 0.4, 4.5, 11, armSwing * 0.05, 0, Math.PI * 2);
      ctx.ellipse(17, -48 + bodyBob - armSwing * 0.4, 4.5, 11, -armSwing * 0.05, 0, Math.PI * 2);
      ctx.fill();

      // Head
      ctx.fillStyle = "#D4A373";
      ctx.beginPath();
      ctx.arc(0, -70 + bodyBob, 13, 0, Math.PI * 2);
      ctx.fill();

      // Hair
      ctx.fillStyle = "#2B1E1A";
      ctx.beginPath();
      ctx.arc(0, -72 + bodyBob, 14, 0, Math.PI * 2);
      ctx.fill();

      // Ponytail bouncing with run
      const ponyBob = Math.sin(runCycle * 2) * 5;
      ctx.beginPath();
      ctx.ellipse(0, -82 + bodyBob + ponyBob, 7, 12, Math.sin(runCycle) * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    ctx.globalAlpha = 1.0;
  }

  // --- 3. STREET OBSTACLES DRAWING ---
  function drawStreetObstacle(ctx, obs, scale) {
    ctx.save();
    ctx.scale(scale, scale);

    switch(obs.subType) {
      // JUMPABLE LOW OBSTACLES:
      case 'puddle':
        // Broken road edge with standing rainwater in the pothole
        ctx.fillStyle = "rgba(28, 31, 36, 0.48)";
        ctx.beginPath();
        ctx.ellipse(1, 2, 51, 19, -0.05, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(-43, -1);
        ctx.lineTo(-36, -10);
        ctx.lineTo(-23, -8);
        ctx.lineTo(-16, -15);
        ctx.lineTo(-4, -12);
        ctx.lineTo(5, -17);
        ctx.lineTo(18, -12);
        ctx.lineTo(31, -14);
        ctx.lineTo(42, -5);
        ctx.lineTo(39, 5);
        ctx.lineTo(29, 10);
        ctx.lineTo(12, 9);
        ctx.lineTo(1, 15);
        ctx.lineTo(-16, 11);
        ctx.lineTo(-31, 13);
        ctx.lineTo(-42, 6);
        ctx.closePath();
        ctx.fillStyle = "#34383d";
        ctx.fill();
        ctx.strokeStyle = "#171a1e";
        ctx.lineWidth = 2;
        ctx.stroke();

        const water = ctx.createRadialGradient(-8, -8, 2, 0, 0, 43);
        water.addColorStop(0, "rgba(84, 111, 128, 0.88)");
        water.addColorStop(0.65, "rgba(39, 64, 79, 0.92)");
        water.addColorStop(1, "rgba(20, 32, 42, 0.96)");
        ctx.beginPath();
        ctx.ellipse(0, 0, 37, 11, -0.04, 0, Math.PI * 2);
        ctx.fillStyle = water;
        ctx.fill();
        ctx.strokeStyle = "rgba(12, 19, 25, 0.8)";
        ctx.lineWidth = 2;
        ctx.stroke();

        // Water glints and broken asphalt cracks
        ctx.strokeStyle = "rgba(198, 220, 229, 0.68)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(-7, -2, 19, 4, -0.08, Math.PI * 1.08, Math.PI * 1.82);
        ctx.moveTo(8, 3);
        ctx.quadraticCurveTo(18, 1, 27, 3);
        ctx.stroke();
        ctx.strokeStyle = "#56595b";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-43, -1);
        ctx.lineTo(-50, -5);
        ctx.lineTo(-53, -10);
        ctx.moveTo(39, 4);
        ctx.lineTo(47, 8);
        ctx.lineTo(52, 7);
        ctx.moveTo(-27, 11);
        ctx.lineTo(-33, 16);
        ctx.moveTo(22, -12);
        ctx.lineTo(27, -18);
        ctx.stroke();
        ctx.fillStyle = "#77736b";
        ctx.beginPath();
        ctx.ellipse(-47, 12, 3, 1.6, 0.2, 0, Math.PI * 2);
        ctx.ellipse(46, -11, 2.5, 1.4, -0.3, 0, Math.PI * 2);
        ctx.fill();
        break;

      case 'garbage':
        // Tied refuse sacks with a folded piece of cardboard
        ctx.fillStyle = "rgba(24, 24, 26, 0.36)";
        ctx.beginPath();
        ctx.ellipse(0, 1, 34, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#304b4b";
        ctx.beginPath();
        ctx.moveTo(-34, -5); ctx.quadraticCurveTo(-40, -16, -29, -28);
        ctx.lineTo(-19, -34); ctx.lineTo(-12, -29); ctx.lineTo(-7, -9);
        ctx.quadraticCurveTo(-19, -2, -34, -5); ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#263a42";
        ctx.beginPath();
        ctx.moveTo(-10, -5); ctx.quadraticCurveTo(-15, -19, -4, -31);
        ctx.lineTo(4, -36); ctx.lineTo(11, -29); ctx.lineTo(17, -8);
        ctx.quadraticCurveTo(4, -2, -10, -5); ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#3b5551";
        ctx.beginPath();
        ctx.moveTo(8, -5); ctx.quadraticCurveTo(6, -17, 18, -27);
        ctx.lineTo(28, -30); ctx.lineTo(34, -23); ctx.lineTo(36, -7);
        ctx.quadraticCurveTo(23, -2, 8, -5); ctx.closePath();
        ctx.fill();
        // Tied necks, plastic creases, and reflected light
        ctx.strokeStyle = "#202d31";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-25, -30); ctx.lineTo(-21, -35); ctx.lineTo(-17, -30);
        ctx.moveTo(0, -32); ctx.lineTo(4, -38); ctx.lineTo(8, -31);
        ctx.moveTo(23, -28); ctx.lineTo(27, -33); ctx.lineTo(31, -27);
        ctx.stroke();
        ctx.strokeStyle = "rgba(197, 218, 198, 0.52)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-32, -15); ctx.quadraticCurveTo(-25, -21, -16, -21);
        ctx.moveTo(-5, -17); ctx.quadraticCurveTo(1, -23, 9, -21);
        ctx.moveTo(15, -14); ctx.quadraticCurveTo(22, -20, 31, -18);
        ctx.stroke();
        ctx.save();
        ctx.translate(31, -5);
        ctx.rotate(-0.18);
        ctx.fillStyle = "#aa8054";
        ctx.beginPath();
        ctx.moveTo(-2, 0); ctx.lineTo(6, -12); ctx.lineTo(20, -8);
        ctx.lineTo(17, 1); ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#70523a";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
        break;

      case 'bricks':
        // Short broken roadside wall, laid in courses with one section missing
        ctx.fillStyle = "rgba(25, 20, 18, 0.35)";
        ctx.beginPath();
        ctx.ellipse(0, 1, 31, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#4b3b32";
        roundRect(ctx, -28, -11, 56, 13, 2, true, false);

        const bricks = [
          [-27, -13, 18, 11, "#a8432e"], [-8, -13, 18, 11, "#b64c34"], [11, -13, 16, 11, "#933b2b"],
          [-26, -24, 24, 11, "#bc5738"], [-1, -24, 21, 11, "#a44831"], [21, -23, 6, 10, "#b64c34"],
          [-25, -35, 20, 10, "#933b2b"], [1, -35, 18, 10, "#a8432e"]
        ];
        for (const [x, y, w, h, color] of bricks) {
          ctx.fillStyle = "#632c23";
          roundRect(ctx, x + 1, y + 2, w, h, 2, true, false);
          ctx.fillStyle = color;
          roundRect(ctx, x, y, w, h, 2, true, false);
          ctx.strokeStyle = "rgba(242, 154, 112, 0.55)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x + 3, y + 2);
          ctx.lineTo(x + w - 4, y + 2);
          ctx.stroke();
        }
        // Chips and mortar dust at the foot of the pile
        ctx.fillStyle = "#c47a55";
        ctx.beginPath();
        ctx.moveTo(-30, -5); ctx.lineTo(-25, -9); ctx.lineTo(-22, -4); ctx.closePath();
        ctx.moveTo(22, -4); ctx.lineTo(28, -8); ctx.lineTo(31, -3); ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#733226";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-2, -34); ctx.lineTo(1, -30); ctx.lineTo(-1, -27);
        ctx.moveTo(17, -24); ctx.lineTo(14, -20);
        ctx.stroke();
        break;

      // SLIDABLE HIGH OBSTACLES:
      case 'banner':
        // Cloth sale banner tied across the street
        ctx.strokeStyle = "#4d4b49";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-58, -92);
        ctx.quadraticCurveTo(0, -87, 58, -92);
        ctx.stroke();
        ctx.fillStyle = "#9f2f32";
        ctx.beginPath();
        ctx.moveTo(-52, -89); ctx.quadraticCurveTo(0, -84, 52, -89);
        ctx.lineTo(50, -61);
        for (let i = 0; i < 8; i++) {
          const x = 50 - i * 13;
          ctx.quadraticCurveTo(x - 6.5, -53, x - 13, -61);
        }
        ctx.closePath();
        ctx.fill();
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(-52, -89); ctx.quadraticCurveTo(0, -84, 52, -89);
        ctx.lineTo(50, -61);
        for (let i = 0; i < 8; i++) {
          const x = 50 - i * 13;
          ctx.quadraticCurveTo(x - 6.5, -53, x - 13, -61);
        }
        ctx.closePath();
        ctx.clip();
        ctx.fillStyle = "#df6250";
        for (let i = 0; i < 8; i++) ctx.fillRect(-50 + i * 13, -91, 6, 42);
        ctx.restore();
        ctx.strokeStyle = "rgba(255, 207, 155, 0.7)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-47, -85); ctx.quadraticCurveTo(0, -81, 47, -85);
        ctx.stroke();
        ctx.fillStyle = "#e4cf9e";
        ctx.beginPath();
        ctx.arc(-53, -88, 2.5, 0, Math.PI * 2);
        ctx.arc(53, -88, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#FFF";
        ctx.font = "bold 12px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("महा SALE 50%", 0, -70);
        break;

      case 'wires':
        // Sagging service cables with wall anchors and ceramic insulators
        ctx.strokeStyle = "#292a2e";
        ctx.lineCap = "round";
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(-60, -96); ctx.quadraticCurveTo(-5, -43, 60, -91);
        ctx.stroke();
        ctx.strokeStyle = "#45464a";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-56, -87); ctx.quadraticCurveTo(8, -38, 56, -82);
        ctx.stroke();
        ctx.strokeStyle = "#17181b";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-60, -96); ctx.quadraticCurveTo(5, -67, 60, -91);
        ctx.stroke();
        ctx.lineCap = "butt";
        ctx.fillStyle = "#ad9b72";
        roundRect(ctx, -64, -101, 8, 8, 2, true, false);
        roundRect(ctx, 56, -97, 8, 8, 2, true, false);
        ctx.strokeStyle = "#7c7157";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-60, -96); ctx.lineTo(-60, -104);
        ctx.moveTo(60, -91); ctx.lineTo(60, -99);
        ctx.stroke();
        break;

      case 'awning':
        // Striped shop canopy with a scalloped cloth edge
        ctx.strokeStyle = "#554c43";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-55, -95); ctx.lineTo(55, -95);
        ctx.moveTo(-52, -95); ctx.lineTo(-52, -61);
        ctx.moveTo(52, -95); ctx.lineTo(52, -61);
        ctx.stroke();
        ctx.fillStyle = "#e3aa6a";
        ctx.beginPath();
        ctx.moveTo(-52, -94); ctx.lineTo(52, -94);
        ctx.lineTo(50, -64);
        for (let i = 0; i < 6; i++) {
          const x = 50 - i * 17;
          ctx.quadraticCurveTo(x - 8.5, -57, x - 17, -64);
        }
        ctx.closePath();
        ctx.fill();
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(-52, -94); ctx.lineTo(52, -94); ctx.lineTo(50, -64);
        for (let i = 0; i < 6; i++) {
          const x = 50 - i * 17;
          ctx.quadraticCurveTo(x - 8.5, -57, x - 17, -64);
        }
        ctx.closePath();
        ctx.clip();
        ctx.fillStyle = "#c95749";
        for (let i = 0; i < 6; i++) {
          ctx.beginPath();
          ctx.moveTo(-52 + i * 17, -94);
          ctx.lineTo(-43 + i * 17, -94);
          ctx.lineTo(-44 + i * 17, -61);
          ctx.lineTo(-52 + i * 17, -61);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
        ctx.strokeStyle = "rgba(255, 235, 192, 0.75)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-49, -89); ctx.lineTo(49, -89);
        ctx.stroke();
        break;

      // LANE BLOCKERS:
      case 'cow':
        // Calm street cow with a broad body, visible legs, and a simple halter
        ctx.fillStyle = "rgba(0,0,0,0.28)";
        ctx.beginPath();
        ctx.ellipse(0, 3, 40, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        // Tail and legs sit behind the body
        ctx.strokeStyle = "#b7b8b0";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-31, -38); ctx.quadraticCurveTo(-42, -34, -39, -21);
        ctx.stroke();
        ctx.fillStyle = "#5a4737";
        ctx.beginPath();
        ctx.ellipse(-39, -20, 3, 5, -0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#c5c4ba";
        roundRect(ctx, -24, -23, 7, 23, 3, true, false);
        roundRect(ctx, -8, -21, 7, 21, 3, true, false);
        roundRect(ctx, 11, -22, 7, 22, 3, true, false);
        roundRect(ctx, 23, -24, 7, 24, 3, true, false);
        ctx.fillStyle = "#5b5147";
        roundRect(ctx, -25, -3, 8, 4, 1, true, false);
        roundRect(ctx, -9, -3, 8, 4, 1, true, false);
        roundRect(ctx, 10, -3, 8, 4, 1, true, false);
        roundRect(ctx, 22, -3, 8, 4, 1, true, false);

        // Body and shoulders
        ctx.fillStyle = "#eee9dc";
        ctx.beginPath();
        ctx.ellipse(-1, -31, 34, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#d9d6ca";
        roundRect(ctx, 13, -47, 18, 29, 8, true, false);
        // Irregular dark coat patches
        ctx.fillStyle = "#5c5a55";
        ctx.beginPath();
        ctx.ellipse(-18, -34, 10, 8, -0.35, 0, Math.PI * 2);
        ctx.ellipse(2, -24, 8, 6, 0.2, 0, Math.PI * 2);
        ctx.fill();

        // Head, ears, horns, eyes, and muzzle
        ctx.fillStyle = "#eee9dc";
        ctx.beginPath();
        ctx.ellipse(29, -46, 13, 13, 0.12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#c9c1b3";
        ctx.beginPath();
        ctx.ellipse(17, -48, 8, 4, -0.45, 0, Math.PI * 2);
        ctx.ellipse(39, -48, 8, 4, 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#a96f68";
        ctx.beginPath();
        ctx.ellipse(17, -48, 4, 2, -0.45, 0, Math.PI * 2);
        ctx.ellipse(39, -48, 4, 2, 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#7c6247";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(22, -55); ctx.quadraticCurveTo(17, -63, 15, -60);
        ctx.moveTo(34, -55); ctx.quadraticCurveTo(39, -63, 42, -59);
        ctx.stroke();
        ctx.fillStyle = "#171717";
        ctx.beginPath();
        ctx.arc(33, -49, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#e6b3a4";
        ctx.beginPath();
        ctx.ellipse(39, -41, 7, 5, 0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#6b3c3b";
        ctx.beginPath();
        ctx.arc(38, -42, 1, 0, Math.PI * 2);
        ctx.arc(42, -40, 1, 0, Math.PI * 2);
        ctx.fill();
        // Red neck cord and a small brass bell
        ctx.strokeStyle = "#b14a43";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(15, -30); ctx.quadraticCurveTo(22, -24, 30, -29);
        ctx.stroke();
        ctx.fillStyle = "#d5a43a";
        ctx.beginPath();
        ctx.arc(24, -25, 3, 0, Math.PI * 2);
        ctx.fill();
        break;

      case 'auto':
        // Front view of a yellow-and-green auto-rickshaw
        ctx.fillStyle = "rgba(0,0,0,0.32)";
        ctx.beginPath();
        ctx.ellipse(0, 3, 38, 11, 0, 0, Math.PI * 2);
        ctx.fill();

        // Rear wheels and body shell
        ctx.fillStyle = "#202327";
        ctx.beginPath();
        ctx.ellipse(-27, -2, 8, 10, 0, 0, Math.PI * 2);
        ctx.ellipse(27, -2, 8, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#3b4144";
        ctx.beginPath();
        ctx.arc(-27, -2, 3, 0, Math.PI * 2);
        ctx.arc(27, -2, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#2d7657";
        ctx.beginPath();
        ctx.moveTo(-31, -31); ctx.quadraticCurveTo(-35, -26, -32, -8);
        ctx.quadraticCurveTo(-30, -2, -22, -1); ctx.lineTo(22, -1);
        ctx.quadraticCurveTo(31, -3, 32, -10); ctx.lineTo(29, -31);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#1b513e";
        ctx.lineWidth = 2;
        ctx.stroke();

        // Yellow canopy, windshield, and side pillars
        ctx.fillStyle = "#f4b51c";
        ctx.beginPath();
        ctx.moveTo(-28, -59); ctx.quadraticCurveTo(-28, -68, -18, -69);
        ctx.lineTo(18, -69); ctx.quadraticCurveTo(28, -68, 28, -59);
        ctx.lineTo(24, -34); ctx.lineTo(-24, -34); ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#183d3a";
        ctx.beginPath();
        ctx.moveTo(-18, -57); ctx.lineTo(18, -57);
        ctx.lineTo(20, -38); ctx.lineTo(-20, -38); ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#ffe08a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-23, -61); ctx.lineTo(-21, -36);
        ctx.moveTo(23, -61); ctx.lineTo(21, -36);
        ctx.moveTo(0, -56); ctx.lineTo(0, -39);
        ctx.stroke();
        // Headlights, grille, and bumper
        ctx.fillStyle = "#f9e4a1";
        ctx.beginPath();
        ctx.ellipse(-22, -25, 4, 3, 0, 0, Math.PI * 2);
        ctx.ellipse(22, -25, 4, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#194a3c";
        roundRect(ctx, -7, -22, 14, 10, 2, true, false);
        ctx.strokeStyle = "#a9c5b5";
        ctx.lineWidth = 1;
        for (let y = -20; y <= -15; y += 3) {
          ctx.beginPath(); ctx.moveTo(-5, y); ctx.lineTo(5, y); ctx.stroke();
        }
        ctx.strokeStyle = "#d4d2c9";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-27, -6); ctx.quadraticCurveTo(0, -2, 27, -6);
        ctx.stroke();
        ctx.fillStyle = "#202327";
        ctx.beginPath();
        ctx.ellipse(0, 0, 6, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        break;

      case 'scooter':
        // Side view of a classic step-through scooter
        ctx.fillStyle = "rgba(0,0,0,0.3)";
        ctx.beginPath();
        ctx.ellipse(0, 2, 35, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#212529";
        ctx.beginPath();
        ctx.arc(-23, -7, 8, 0, Math.PI * 2);
        ctx.arc(23, -7, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#adb5bd";
        ctx.beginPath();
        ctx.arc(-23, -7, 3, 0, Math.PI * 2);
        ctx.arc(23, -7, 3, 0, Math.PI * 2);
        ctx.fill();

        // Step-through frame and curved front shield
        ctx.fillStyle = "#55a988";
        ctx.beginPath();
        ctx.moveTo(-25, -18); ctx.quadraticCurveTo(-23, -30, -13, -34);
        ctx.lineTo(-9, -48); ctx.quadraticCurveTo(-7, -53, 0, -52);
        ctx.lineTo(12, -49); ctx.quadraticCurveTo(17, -47, 17, -40);
        ctx.lineTo(15, -18); ctx.quadraticCurveTo(1, -13, -14, -16);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#34775e";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#4a9b7b";
        roundRect(ctx, -13, -21, 29, 6, 2, true, false);
        roundRect(ctx, -28, -31, 13, 14, 5, true, false);

        // Seat, handlebar, headlamp, and tail light
        ctx.fillStyle = "#24272b";
        roundRect(ctx, -21, -42, 23, 6, 3, true, false);
        ctx.strokeStyle = "#454b50";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(13, -45); ctx.lineTo(20, -56); ctx.lineTo(27, -56);
        ctx.moveTo(20, -56); ctx.lineTo(22, -8);
        ctx.stroke();
        ctx.fillStyle = "#f8e9aa";
        ctx.beginPath();
        ctx.arc(19, -49, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#d8574d";
        ctx.beginPath();
        ctx.ellipse(-26, -34, 3, 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#d9e4db";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(-23, -7, 10, Math.PI, Math.PI * 2);
        ctx.arc(23, -7, 10, Math.PI, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#f3d37a";
        ctx.beginPath();
        ctx.arc(-2, -27, 2, 0, Math.PI * 2);
        ctx.fill();
        break;

      case 'cart':
        // Market vegetable thela with a slatted box, handles, and spoked wheels
        ctx.fillStyle = "rgba(0,0,0,0.35)";
        ctx.beginPath();
        ctx.ellipse(0, 3, 46, 9, 0, 0, Math.PI * 2);
        ctx.fill();

        // Long push handles and cart frame
        ctx.strokeStyle = "#66452f";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-25, -27); ctx.lineTo(-49, -18);
        ctx.moveTo(25, -27); ctx.lineTo(49, -18);
        ctx.stroke();

        // Wheels with wooden spokes and metal hubs
        ctx.fillStyle = "#282522";
        ctx.beginPath();
        ctx.arc(-25, -9, 10, 0, Math.PI * 2);
        ctx.arc(25, -9, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#b58a55";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(-25, -9, 7, 0, Math.PI * 2);
        ctx.arc(25, -9, 7, 0, Math.PI * 2);
        for (const wheelX of [-25, 25]) {
          for (let spoke = 0; spoke < 8; spoke++) {
            const angle = spoke * Math.PI / 4;
            ctx.moveTo(wheelX, -9);
            ctx.lineTo(wheelX + Math.cos(angle) * 7, -9 + Math.sin(angle) * 7);
          }
        }
        ctx.stroke();
        ctx.fillStyle = "#d2ad6e";
        ctx.beginPath();
        ctx.arc(-25, -9, 2, 0, Math.PI * 2);
        ctx.arc(25, -9, 2, 0, Math.PI * 2);
        ctx.fill();

        // Wooden slat crate
        ctx.fillStyle = "#8e5e3d";
        roundRect(ctx, -36, -34, 72, 22, 3, true, false);
        ctx.fillStyle = "#5e402d";
        ctx.fillRect(-33, -28, 66, 2);
        ctx.fillRect(-33, -20, 66, 2);
        ctx.strokeStyle = "#c18a56";
        ctx.lineWidth = 1;
        ctx.strokeRect(-34, -33, 68, 18);

        // Tomatoes, onions, and a leafy bunch piled above the rim
        ctx.fillStyle = "#cf4540";
        ctx.beginPath();
        ctx.arc(-22, -39, 7, 0, Math.PI * 2);
        ctx.arc(-9, -41, 7, 0, Math.PI * 2);
        ctx.arc(7, -39, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#8d4e63";
        ctx.beginPath();
        ctx.arc(23, -38, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#4c8c55";
        ctx.beginPath();
        ctx.moveTo(-2, -38); ctx.quadraticCurveTo(-8, -52, -2, -49);
        ctx.quadraticCurveTo(1, -54, 3, -45); ctx.quadraticCurveTo(11, -53, 10, -43);
        ctx.quadraticCurveTo(16, -49, 16, -39); ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#a8c56e";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(1, -40); ctx.lineTo(-2, -49);
        ctx.moveTo(7, -40); ctx.lineTo(10, -48);
        ctx.stroke();
        break;
    }

    ctx.restore();
  }

  // --- 4. PICKUPS DRAWING ---
  function drawPickup(ctx, pickup, scale, animTime) {
    ctx.save();
    ctx.scale(scale, scale);

    const bob = Math.sin(animTime * 6 + pickup.lane) * 6;
    ctx.translate(0, bob);

    switch(pickup.subType) {
      case 'orb':
        // Courage Orb: Glowing rotating diamond with sparkling particles
        const rot = animTime * 3;
        ctx.save();
        ctx.rotate(rot);

        // Glow
        const orbGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, 24);
        orbGrad.addColorStop(0, "#FFF");
        orbGrad.addColorStop(0.4, "#FFD166");
        orbGrad.addColorStop(1, "rgba(255, 107, 107, 0)");
        ctx.fillStyle = orbGrad;
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.fill();

        // Diamond
        ctx.fillStyle = "#FFB703";
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.lineTo(15, 0);
        ctx.lineTo(0, 18);
        ctx.lineTo(-15, 0);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#FFF";
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(8, 0);
        ctx.lineTo(0, 10);
        ctx.lineTo(-8, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        break;

      case 'phone':
        // Friend Call: Smartphone with glowing ring
        const pulse = 1 + 0.12 * Math.sin(animTime * 12);
        ctx.strokeStyle = "#48CAE4";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 24 * pulse, 0, Math.PI * 2);
        ctx.stroke();

        // Phone body
        ctx.fillStyle = "#023E8A";
        roundRect(ctx, -14, -22, 28, 44, 6, true, false);
        // Screen
        ctx.fillStyle = "#90E0EF";
        roundRect(ctx, -11, -18, 22, 36, 4, true, false);
        // Call icon
        ctx.fillStyle = "#2EC4B6";
        ctx.beginPath();
        ctx.arc(0, 2, 7, 0, Math.PI * 2);
        ctx.fill();
        break;

      case 'chai':
        // Steaming cutting chai glass
        ctx.fillStyle = "rgba(0,0,0,0.25)";
        ctx.beginPath();
        ctx.ellipse(0, 8, 16, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Glass
        ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
        ctx.strokeStyle = "#E2E8F0";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-12, -22);
        ctx.lineTo(12, -22);
        ctx.lineTo(9, 6);
        ctx.lineTo(-9, 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Rich spiced tea liquid
        ctx.fillStyle = "#D48B47";
        ctx.beginPath();
        ctx.moveTo(-10, -14);
        ctx.lineTo(10, -14);
        ctx.lineTo(8, 4);
        ctx.lineTo(-8, 4);
        ctx.closePath();
        ctx.fill();

        // Rising steam curls
        ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
        ctx.lineWidth = 1.8;
        const steam1 = Math.sin(animTime * 6) * 4;
        ctx.beginPath();
        ctx.moveTo(-4, -24);
        ctx.quadraticCurveTo(-4 + steam1, -34, -2, -42);
        ctx.stroke();
        const steam2 = Math.cos(animTime * 5) * 4;
        ctx.beginPath();
        ctx.moveTo(4, -24);
        ctx.quadraticCurveTo(4 + steam2, -34, 6, -44);
        ctx.stroke();
        break;

      case 'horlicks':
        // Women's Horlicks jar: amber malt drink with speed-boost aura
        {
          const spin = animTime * 4;
          // Rotating speed lines / rays
          ctx.save();
          ctx.rotate(spin);
          ctx.strokeStyle = "rgba(255, 200, 50, 0.45)";
          ctx.lineWidth = 2;
          for (let r = 0; r < 8; r++) {
            const ang = (r / 8) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(ang) * 22, Math.sin(ang) * 22);
            ctx.lineTo(Math.cos(ang) * 38, Math.sin(ang) * 38);
            ctx.stroke();
          }
          ctx.restore();

          // Outer glow ring
          const boostGrad = ctx.createRadialGradient(0, 0, 14, 0, 0, 36);
          boostGrad.addColorStop(0, "rgba(255, 200, 50, 0.55)");
          boostGrad.addColorStop(0.6, "rgba(255, 140, 0, 0.25)");
          boostGrad.addColorStop(1, "rgba(255, 100, 0, 0)");
          ctx.fillStyle = boostGrad;
          ctx.beginPath();
          ctx.arc(0, 0, 36, 0, Math.PI * 2);
          ctx.fill();

          // Ground shadow
          ctx.fillStyle = "rgba(0,0,0,0.25)";
          ctx.beginPath();
          ctx.ellipse(0, 14, 14, 5, 0, 0, Math.PI * 2);
          ctx.fill();

          // Jar body (amber/brown)
          ctx.fillStyle = "#C8762A";
          roundRect(ctx, -13, -26, 26, 38, 5, true, false);
          // Jar highlight
          ctx.fillStyle = "rgba(255, 220, 120, 0.55)";
          roundRect(ctx, -9, -24, 8, 30, 3, true, false);
          // Label stripe (cream with red accent)
          ctx.fillStyle = "#FFF5D6";
          roundRect(ctx, -11, -16, 22, 18, 3, true, false);
          // Red label text lines
          ctx.fillStyle = "#CC1E1E";
          ctx.fillRect(-8, -13, 16, 3);
          ctx.fillStyle = "#333";
          ctx.fillRect(-7, -8, 14, 2);
          ctx.fillRect(-7, -3, 14, 2);
          // Lid
          ctx.fillStyle = "#8B3A00";
          roundRect(ctx, -13, -32, 26, 8, { tl: 5, tr: 5, bl: 0, br: 0 }, true, false);
          // "W" text on lid
          ctx.fillStyle = "#FFD166";
          ctx.font = "bold 9px sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("W", 0, -28);
        }
        break;
    }

    ctx.restore();
  }

  // --- Horlicks Boost HUD Timer Ring (drawn on canvas) ---
  function drawBoostHUDTimer(ctx, x, y, radius, progress, timeLeft) {
    ctx.save();
    // Background ring
    ctx.strokeStyle = "rgba(255, 200, 50, 0.25)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(x, y, radius, -Math.PI / 2, Math.PI * 1.5);
    ctx.stroke();
    // Foreground arc
    const endAng = -Math.PI / 2 + progress * Math.PI * 2;
    const flashFast = (timeLeft < 2.0) && (Math.floor(timeLeft * 5) % 2 === 0);
    ctx.strokeStyle = flashFast ? "#FF6B35" : "#FFD166";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(x, y, radius, -Math.PI / 2, endAng);
    ctx.stroke();
    // Inner label
    ctx.fillStyle = flashFast ? "#FF6B35" : "#FFD166";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("x2", x, y - 6);
    ctx.font = "bold 9px sans-serif";
    ctx.fillText("⚡", x, y + 5);
    ctx.restore();
  }

  // --- 4.5 DETAILED CHARACTER RENDERING: GUNDA & UNCLE ---

  function drawGundaObstacle(ctx, npc, walkBob, animTime) {
    const isSilenced = npc.isSilenced;
    const variant = npc.variant || 0; // 0: Street Loiterer (Leather Jacket), 1: Corner Wine-Shop Bystander (Flannel)

    ctx.save();

    // Body swagger & posture tilt
    const swaggerRoll = isSilenced ? 0 : (variant === 0 ? Math.sin(animTime * 6) * 0.08 : Math.sin(animTime * 4.5) * 0.16 + Math.cos(animTime * 2) * 0.04);
    const swaggerX = isSilenced ? 0 : Math.sin(animTime * 6) * 2;
    ctx.translate(swaggerX, 0);
    ctx.rotate(swaggerRoll);

    // 1. LEGS & FOOTWEAR
    if (variant === 0) {
      // Dark denim jeans with knee crease shading
      ctx.fillStyle = "#1D2D44";
      roundRect(ctx, -14, -28, 11, 26, 3, true, true);
      roundRect(ctx, 3, -28, 11, 26, 3, true, true);
      // Knee highlight creases
      ctx.strokeStyle = "#3E5C76";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-11, -14); ctx.lineTo(-6, -13);
      ctx.moveTo(6, -14); ctx.lineTo(11, -13);
      ctx.stroke();

      // Combat boots
      ctx.fillStyle = "#111116";
      roundRect(ctx, -16, -5, 14, 7, 2, true, true);
      roundRect(ctx, 2, -5, 14, 7, 2, true, true);
      // Boot laces & sole
      ctx.fillStyle = "#495057";
      ctx.fillRect(-16, -1, 14, 2);
      ctx.fillRect(2, -1, 14, 2);
    } else {
      // Distressed / faded blue jeans
      ctx.fillStyle = "#415A77";
      roundRect(ctx, -13, -28, 11, 26, 3, true, true);
      roundRect(ctx, 2, -28, 11, 26, 3, true, true);
      // Knee patch / scuff
      ctx.fillStyle = "#778DA9";
      ctx.fillRect(-10, -16, 5, 4);
      ctx.fillRect(5, -14, 5, 4);

      // Scuffed sneakers
      ctx.fillStyle = "#343A40";
      roundRect(ctx, -15, -5, 13, 6, 2, true, true);
      roundRect(ctx, 2, -5, 13, 6, 2, true, true);
      ctx.fillStyle = "#E9ECEF"; // White toe cap
      ctx.beginPath();
      ctx.arc(-4, -2, 3, 0, Math.PI * 2);
      ctx.arc(13, -2, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. TORSO & CLOTHING SILHOUETTE
    const torsoY = -62 + walkBob;
    if (variant === 0) {
      // Inner Red Graphic Tee
      ctx.fillStyle = "#B7094C";
      roundRect(ctx, -10, torsoY + 4, 20, 32, 4, true, false);
      // Graphic print (lightning motif)
      ctx.fillStyle = "#FFD166";
      ctx.beginPath();
      ctx.moveTo(-2, torsoY + 12); ctx.lineTo(2, torsoY + 12);
      ctx.lineTo(-1, torsoY + 18); ctx.lineTo(3, torsoY + 18);
      ctx.lineTo(-3, torsoY + 24); ctx.lineTo(0, torsoY + 17);
      ctx.closePath();
      ctx.fill();

      // Shiny Black/Dark Brown Leather Jacket with lapels
      ctx.fillStyle = "#1E1E24";
      ctx.strokeStyle = "#0B090A";
      ctx.lineWidth = 1.5;
      // Left jacket half
      roundRect(ctx, -18, torsoY, 11, 35, 5, true, true);
      // Right jacket half
      roundRect(ctx, 7, torsoY, 11, 35, 5, true, true);
      // Jacket lapels / collar folded back
      ctx.fillStyle = "#2B2D42";
      ctx.beginPath();
      ctx.moveTo(-18, torsoY); ctx.lineTo(-8, torsoY + 14); ctx.lineTo(-14, torsoY + 14); ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(18, torsoY); ctx.lineTo(8, torsoY + 14); ctx.lineTo(14, torsoY + 14); ctx.closePath();
      ctx.fill();

      // Belt with silver buckle
      ctx.fillStyle = "#111";
      ctx.fillRect(-12, torsoY + 33, 24, 4);
      ctx.fillStyle = "#E0E1DD";
      ctx.strokeRect(-4, torsoY + 32, 8, 6);

      // Gold chain around neck
      ctx.strokeStyle = "#FFD700";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, torsoY + 6, 7, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();
    } else {
      // Grey vest / undershirt
      ctx.fillStyle = "#6C757D";
      roundRect(ctx, -9, torsoY + 4, 18, 32, 4, true, false);

      // Open Plaid / Checkered Overshirt (Mustard & Olive check pattern)
      ctx.fillStyle = "#D4A373";
      roundRect(ctx, -18, torsoY, 11, 34, 5, true, true);
      roundRect(ctx, 7, torsoY, 11, 34, 5, true, true);
      // Checkered stripes
      ctx.strokeStyle = "#582F0E";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-18, torsoY + 10); ctx.lineTo(-7, torsoY + 10);
      ctx.moveTo(-18, torsoY + 20); ctx.lineTo(-7, torsoY + 20);
      ctx.moveTo(7, torsoY + 10); ctx.lineTo(18, torsoY + 10);
      ctx.moveTo(7, torsoY + 20); ctx.lineTo(18, torsoY + 20);
      ctx.stroke();
    }

    // 3. ARMS & PROPS
    // Left arm (often hooked back or swaggering)
    ctx.fillStyle = (variant === 0) ? "#1E1E24" : "#D4A373";
    ctx.save();
    ctx.translate(-16, torsoY + 6);
    ctx.rotate(isSilenced ? 0.3 : -0.25 + Math.sin(animTime * 6) * 0.1);
    roundRect(ctx, -5, 0, 7, 24, 3, true, true);
    // Hand
    ctx.fillStyle = "#DDBEA9";
    ctx.beginPath();
    ctx.arc(-2, 25, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Right arm (holding bottle or pointing)
    ctx.save();
    ctx.translate(16, torsoY + 6);
    const rightArmAngle = isSilenced ? 0.6 : (variant === 0 ? 0.2 + Math.cos(animTime * 6) * 0.15 : 0.4 + Math.sin(animTime * 4.5) * 0.25);
    ctx.rotate(rightArmAngle);
    ctx.fillStyle = (variant === 0) ? "#1E1E24" : "#D4A373";
    roundRect(ctx, -2, 0, 7, 22, 3, true, true);
    // Right Hand
    ctx.fillStyle = "#DDBEA9";
    ctx.beginPath();
    ctx.arc(2, 23, 4, 0, Math.PI * 2);
    ctx.fill();

    // Bottle in hand (or dropped if silenced)
    if (!isSilenced) {
      // Glass bottle
      ctx.fillStyle = (variant === 0) ? "#2D6A4F" : "#7F4F24"; // Green or Amber bottle
      roundRect(ctx, 3, 14, 9, 20, 2, true, true);
      // Label
      ctx.fillStyle = "#FFF";
      ctx.fillRect(4, 20, 7, 8);
      // Neck of bottle
      ctx.fillStyle = (variant === 0) ? "#52B788" : "#99582A";
      roundRect(ctx, 5, 8, 5, 7, 1, true, false);
      // Crown cap
      ctx.fillStyle = "#FFD166";
      ctx.fillRect(5, 6, 5, 2);
    }
    ctx.restore();

    if (isSilenced) {
      // Dropped bottle on the road
      ctx.fillStyle = (variant === 0) ? "#2D6A4F" : "#7F4F24";
      roundRect(ctx, 22, 0, 18, 7, 2, true, true);
      ctx.fillStyle = "#FFD166";
      ctx.fillRect(38, 2, 3, 3);
    }

    // 4. NECK & HEAD
    const headY = torsoY - 14;

    // Muscular neck
    ctx.fillStyle = "#CB997E";
    roundRect(ctx, -5, headY + 8, 10, 10, 2, true, false);

    // Head base (jaw & ears)
    ctx.fillStyle = "#DDBEA9";
    ctx.strokeStyle = "#6B4D3C";
    ctx.lineWidth = 1.2;
    // Ears
    ctx.beginPath();
    ctx.arc(-14, headY, 4, 0, Math.PI * 2);
    ctx.arc(14, headY, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Head oval with defined jawline
    ctx.beginPath();
    ctx.ellipse(0, headY, 13, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 5 o'clock shadow / stubble
    ctx.fillStyle = "rgba(43, 45, 66, 0.28)";
    ctx.beginPath();
    ctx.arc(0, headY + 4, 11, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.fill();

    // 5. FACIAL FEATURES (Eyes, Eyebrows, Nose, Mouth)
    if (isSilenced) {
      // Stunned / shocked expression after being shouted at
      // Wide startled eyes
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(-5, headY - 2, 3.5, 0, Math.PI * 2);
      ctx.arc(5, headY - 2, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#111116";
      ctx.beginPath();
      ctx.arc(-5, headY - 2, 1.5, 0, Math.PI * 2);
      ctx.arc(5, headY - 2, 1.5, 0, Math.PI * 2);
      ctx.fill();

      // High raised shocked eyebrows
      ctx.strokeStyle = "#1E1E24";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(-5, headY - 8, 4, 1.1 * Math.PI, 1.9 * Math.PI);
      ctx.arc(5, headY - 8, 4, 1.1 * Math.PI, 1.9 * Math.PI);
      ctx.stroke();

      // Open 'O' shaped shocked mouth
      ctx.fillStyle = "#6B1D2F";
      ctx.beginPath();
      ctx.ellipse(0, headY + 8, 3, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      // Street Harasser Aggressive / Cocky Expressions
      if (variant === 0) {
        // Variant 0: Cocky squint & arrogant smirk
        // Eyes: Narrowed cocky squint with intense dark pupils
        ctx.fillStyle = "#FFF";
        ctx.beginPath();
        ctx.ellipse(-5, headY - 1, 3.5, 2.2, -0.15, 0, Math.PI * 2);
        ctx.ellipse(5, headY - 1, 3.5, 2.2, 0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#1E1E24";
        ctx.beginPath();
        ctx.arc(-4.5, headY - 1, 1.4, 0, Math.PI * 2);
        ctx.arc(5.5, headY - 1, 1.4, 0, Math.PI * 2);
        ctx.fill();

        // Eyebrows: Left raised arrogantly, right furrowed low
        ctx.strokeStyle = "#1A1A1D";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-9, headY - 7); ctx.lineTo(-2, headY - 5);
        ctx.moveTo(2, headY - 4); ctx.lineTo(9, headY - 6);
        ctx.stroke();

        // Nose: Sharp bridge with nostril shadow
        ctx.strokeStyle = "#9C6644";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-0.5, headY - 3); ctx.lineTo(1, headY + 2); ctx.lineTo(-1.5, headY + 3);
        ctx.stroke();

        // Mouth: Asymmetric sneer / smirk
        ctx.strokeStyle = "#5C1D24";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-5, headY + 8);
        ctx.quadraticCurveTo(0, headY + 6, 6, headY + 8.5);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(6, headY + 8.5); ctx.lineTo(8, headY + 6.5);
        ctx.stroke();
      } else {
        // Variant 1: Drunken flushed leer with red nose
        ctx.fillStyle = "rgba(230, 57, 70, 0.25)";
        ctx.beginPath();
        ctx.arc(-7, headY + 2, 4.5, 0, Math.PI * 2);
        ctx.arc(7, headY + 2, 4.5, 0, Math.PI * 2);
        ctx.fill();

        // Droopy, bloodshot drunken eyes
        ctx.fillStyle = "#FFF0F2";
        ctx.beginPath();
        ctx.ellipse(-5, headY - 1, 3.5, 2.5, 0.2, 0, Math.PI * 2);
        ctx.ellipse(5, headY - 1, 3.5, 2.5, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#4A154B";
        ctx.beginPath();
        ctx.arc(-5, headY - 1, 1.4, 0, Math.PI * 2);
        ctx.arc(5, headY - 1, 1.4, 0, Math.PI * 2);
        ctx.fill();

        // Heavy unruly eyebrows
        ctx.strokeStyle = "#2B2D42";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-9, headY - 5); ctx.lineTo(-1, headY - 3);
        ctx.moveTo(1, headY - 3); ctx.lineTo(9, headY - 5);
        ctx.stroke();

        // Big red alcohol-flushed bulbous nose
        ctx.fillStyle = "#E63946";
        ctx.beginPath();
        ctx.ellipse(0, headY + 2, 4, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Slack, open drunken mouth
        ctx.fillStyle = "#49111C";
        ctx.beginPath();
        ctx.ellipse(0, headY + 8, 4, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#FFFEE4";
        ctx.fillRect(-2, headY + 6.5, 2, 2);
      }
    }

    // 6. HAIR & HEADWEAR
    if (variant === 0) {
      // Slick Pompadour Haircut with Volume & Sideburns
      ctx.fillStyle = "#111116";
      ctx.beginPath();
      ctx.fillRect(-14, headY - 5, 2.5, 8);
      ctx.fillRect(11.5, headY - 5, 2.5, 8);
      ctx.moveTo(-14, headY - 5);
      ctx.quadraticCurveTo(-16, headY - 18, -4, headY - 21);
      ctx.quadraticCurveTo(6, headY - 23, 15, headY - 16);
      ctx.quadraticCurveTo(16, headY - 7, 13, headY - 4);
      ctx.quadraticCurveTo(0, headY - 12, -14, headY - 5);
      ctx.closePath();
      ctx.fill();

      // Hair sheen highlight
      ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(-2, headY - 16, 7, 1.1 * Math.PI, 1.8 * Math.PI);
      ctx.stroke();
    } else {
      // Messy disheveled locks falling across brow
      ctx.fillStyle = "#22223B";
      ctx.beginPath();
      ctx.arc(0, headY - 6, 15, Math.PI, 2 * Math.PI);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-14, headY - 6); ctx.lineTo(-17, headY - 2); ctx.lineTo(-12, headY - 2);
      ctx.moveTo(14, headY - 6); ctx.lineTo(17, headY - 2); ctx.lineTo(12, headY - 2);
      ctx.moveTo(-6, headY - 9); ctx.lineTo(-3, headY - 4); ctx.lineTo(-1, headY - 8);
      ctx.moveTo(4, headY - 9); ctx.lineTo(7, headY - 4); ctx.lineTo(9, headY - 8);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawUncleObstacle(ctx, npc, walkBob, animTime) {
    const isSilenced = npc.isSilenced;
    const variant = npc.variant || 0; // 0: Traditional Rishta Uncle (Nehru Jacket), 1: Modern Family Elder (Bush Shirt)

    ctx.save();

    // 1. LEGS & FOOTWEAR
    if (variant === 0) {
      // Cream Churidar Pajama with natural gather folds
      ctx.fillStyle = "#F4F1DE";
      roundRect(ctx, -14, -28, 11, 26, 3, true, true);
      roundRect(ctx, 3, -28, 11, 26, 3, true, true);
      // Churidar gathers (folds) near ankles
      ctx.strokeStyle = "#E07A5F";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-13, -10); ctx.lineTo(-4, -9);
      ctx.moveTo(-13, -7); ctx.lineTo(-5, -6);
      ctx.moveTo(4, -10); ctx.lineTo(13, -9);
      ctx.moveTo(5, -7); ctx.lineTo(13, -6);
      ctx.stroke();

      // Traditional Indian Kolhapuri / Mojari leather footwear
      ctx.fillStyle = "#582F0E";
      roundRect(ctx, -15, -4, 13, 5, 2, true, true);
      roundRect(ctx, 2, -4, 13, 5, 2, true, true);
      ctx.fillStyle = "#7F4F24";
      ctx.fillRect(-15, -1, 13, 2);
      ctx.fillRect(2, -1, 13, 2);
    } else {
      // Pleated Formal Khaki/Grey Trousers
      ctx.fillStyle = "#4A4E69";
      roundRect(ctx, -14, -28, 12, 26, 3, true, true);
      roundRect(ctx, 2, -28, 12, 26, 3, true, true);
      // Center trouser creases
      ctx.strokeStyle = "#22223B";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-8, -26); ctx.lineTo(-8, -4);
      ctx.moveTo(8, -26); ctx.lineTo(8, -4);
      ctx.stroke();

      // Black formal office slip-ons
      ctx.fillStyle = "#111116";
      roundRect(ctx, -16, -5, 14, 6, 2, true, true);
      roundRect(ctx, 2, -5, 14, 6, 2, true, true);
      ctx.fillStyle = "#495057";
      ctx.fillRect(-14, -4, 6, 2);
      ctx.fillRect(4, -4, 6, 2);
    }

    // 2. TORSO & ATTIRE
    const torsoY = -64 + walkBob;

    if (variant === 0) {
      // Off-White Kurta underneath
      ctx.fillStyle = "#FAF0CA";
      roundRect(ctx, -15, torsoY + 2, 30, 38, 5, true, false);

      // Deep Burgundy / Maroon Nehru Jacket (Bundi)
      ctx.fillStyle = "#590D22";
      ctx.strokeStyle = "#38040E";
      ctx.lineWidth = 1.4;
      roundRect(ctx, -18, torsoY, 36, 40, 6, true, true);

      // Mandarin collar
      ctx.fillStyle = "#800F2F";
      roundRect(ctx, -9, torsoY - 4, 18, 6, 2, true, true);

      // Gold/Brass buttons down the center
      ctx.fillStyle = "#FFD700";
      for (let b = 0; b < 5; b++) {
        ctx.beginPath();
        ctx.arc(0, torsoY + 6 + b * 7, 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Breast pocket with gold-bordered Shaadi / Rishta biodata envelope
      ctx.fillStyle = "#800F2F";
      ctx.fillRect(6, torsoY + 7, 10, 8);
      ctx.fillStyle = "#D90429"; // Red card
      roundRect(ctx, 7, torsoY + 3, 8, 6, 1, true, false);
      ctx.fillStyle = "#FFD700"; // Gold seal
      ctx.beginPath();
      ctx.arc(11, torsoY + 6, 1.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Modern Family Elder: Checked Half-Sleeve Bush-Shirt (Light Sky Blue)
      ctx.fillStyle = "#A8DADC";
      roundRect(ctx, -17, torsoY, 34, 38, 5, true, true);
      // Check grid
      ctx.strokeStyle = "#457B9D";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-17, torsoY + 12); ctx.lineTo(17, torsoY + 12);
      ctx.moveTo(-17, torsoY + 24); ctx.lineTo(17, torsoY + 24);
      ctx.moveTo(-6, torsoY); ctx.lineTo(-6, torsoY + 38);
      ctx.moveTo(6, torsoY); ctx.lineTo(6, torsoY + 38);
      ctx.stroke();

      // Shirt collar
      ctx.fillStyle = "#F1FAEE";
      ctx.beginPath();
      ctx.moveTo(-10, torsoY); ctx.lineTo(0, torsoY + 8); ctx.lineTo(10, torsoY);
      ctx.lineTo(6, torsoY - 3); ctx.lineTo(-6, torsoY - 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Dark leather belt & metallic buckle
      ctx.fillStyle = "#1D3557";
      ctx.fillRect(-15, torsoY + 35, 30, 4);
      ctx.fillStyle = "#FFD166";
      ctx.strokeRect(-4, torsoY + 34, 8, 6);
    }

    // 3. ARMS & PROPS (Biodata file / Shaadi invite / lecturing finger)
    // Left arm
    ctx.save();
    ctx.translate(-16, torsoY + 6);
    if (variant === 0) {
      // Left arm holding thick leather-bound Matrimonial Biodata folder
      ctx.fillStyle = "#800F2F";
      roundRect(ctx, -4, 0, 7, 24, 3, true, true);
      // Hand holding file
      ctx.fillStyle = "#E0A96D";
      ctx.beginPath();
      ctx.arc(0, 24, 4, 0, Math.PI * 2);
      ctx.fill();

      // Thick brown biodata portfolio folder
      ctx.fillStyle = "#6F1D1B";
      roundRect(ctx, -18, 12, 18, 24, 3, true, true);
      // White biodata resume paper sheets inside
      ctx.fillStyle = "#FFFFFF";
      roundRect(ctx, -16, 14, 14, 18, 2, true, false);
      // "BIODATA" red header lines
      ctx.fillStyle = "#D90429";
      ctx.fillRect(-14, 17, 10, 2);
      ctx.fillStyle = "#999";
      ctx.fillRect(-14, 21, 10, 1.5);
      ctx.fillRect(-14, 24, 8, 1.5);
      ctx.fillRect(-14, 27, 9, 1.5);
    } else {
      // Elder left arm with Gold Watch and authoritative gesturing
      ctx.fillStyle = "#A8DADC";
      roundRect(ctx, -4, 0, 7, 16, 3, true, true);
      // Forearm
      ctx.fillStyle = "#E0A96D";
      roundRect(ctx, -4, 15, 6, 12, 2, true, false);
      // Gold wrist watch
      ctx.fillStyle = "#FFD700";
      ctx.fillRect(-5, 20, 8, 3);
      // Hand
      ctx.beginPath();
      ctx.arc(-1, 28, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Right arm
    ctx.save();
    ctx.translate(16, torsoY + 6);
    if (variant === 0) {
      // Right arm raised with open palm pressing forward
      ctx.fillStyle = "#800F2F";
      const armTilt = isSilenced ? 0.6 : 0.1 + Math.sin(animTime * 5) * 0.15;
      ctx.rotate(armTilt);
      roundRect(ctx, -2, 0, 7, 22, 3, true, true);
      // Hand
      ctx.fillStyle = "#E0A96D";
      ctx.beginPath();
      ctx.arc(2, 23, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Right arm holding Red & Gold Wedding Invite and wagging finger
      ctx.fillStyle = "#A8DADC";
      ctx.rotate(isSilenced ? 0.5 : 0.15);
      roundRect(ctx, -2, 0, 7, 16, 3, true, true);
      // Forearm & Hand
      ctx.fillStyle = "#E0A96D";
      roundRect(ctx, -2, 15, 6, 10, 2, true, false);

      // Shaadi Card in hand
      ctx.fillStyle = "#D90429"; // Royal red card
      roundRect(ctx, 2, 10, 14, 20, 2, true, true);
      // Gold ornate border on card
      ctx.fillStyle = "#FFD700";
      ctx.strokeRect(4, 12, 10, 16);
      ctx.beginPath();
      ctx.arc(9, 17, 2, 0, Math.PI * 2);
      ctx.fill();

      // Wagging index finger lecturing about marriage age
      const fingerWag = isSilenced ? 0 : Math.sin(animTime * 10) * 3;
      ctx.strokeStyle = "#E0A96D";
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(2, 24);
      ctx.lineTo(8 + fingerWag, 28);
      ctx.stroke();
    }
    ctx.restore();

    // 4. NECK & MATURE HEAD
    const headY = torsoY - 14;

    // Defined neck with collar line
    ctx.fillStyle = "#CB997E";
    roundRect(ctx, -5, headY + 7, 10, 10, 2, true, false);

    // Ears with fleshy earlobes
    ctx.fillStyle = "#E0A96D";
    ctx.strokeStyle = "#9C6644";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(-14, headY, 3.5, 5, 0, 0, Math.PI * 2);
    ctx.ellipse(14, headY, 3.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Head oval with mature fuller jaw & double-chin fold
    ctx.beginPath();
    ctx.ellipse(0, headY, 13.5, 15.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Subtle double chin fold
    ctx.strokeStyle = "rgba(107, 77, 60, 0.4)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, headY + 8, 6, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();

    // 5. FACIAL FEATURES: Eyes, Eyebrows, Spectacles, Mustache, Mouth
    if (isSilenced) {
      // Stunned disbelief: Eyebrows high up, mouth agape, glasses askew
      ctx.fillStyle = "#FFF";
      ctx.beginPath();
      ctx.arc(-5, headY - 1, 3.5, 0, Math.PI * 2);
      ctx.arc(5, headY - 1, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#111";
      ctx.beginPath();
      ctx.arc(-5, headY - 1, 1.4, 0, Math.PI * 2);
      ctx.arc(5, headY - 1, 1.4, 0, Math.PI * 2);
      ctx.fill();

      // High eyebrows of disbelief
      ctx.strokeStyle = "#495057";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(-5, headY - 8, 4.5, 1.1 * Math.PI, 1.9 * Math.PI);
      ctx.arc(5, headY - 8, 4.5, 1.1 * Math.PI, 1.9 * Math.PI);
      ctx.stroke();

      // Askew Spectacles
      ctx.strokeStyle = "#222";
      ctx.lineWidth = 2;
      ctx.strokeRect(-11, headY - 6, 9, 8);
      ctx.strokeRect(2, headY - 4, 9, 8);
      ctx.beginPath(); ctx.moveTo(-2, headY - 2); ctx.lineTo(2, headY - 1); ctx.stroke();

      // Big bushy grey mustache
      ctx.fillStyle = "#495057";
      roundRect(ctx, -8, headY + 4, 16, 5, 2, true, false);

      // Open flabbergasted mouth
      ctx.fillStyle = "#49111C";
      ctx.beginPath();
      ctx.ellipse(0, headY + 10, 4, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Shrewd, judgmental marriage advice expressions
      ctx.fillStyle = "#FFF";
      ctx.beginPath();
      ctx.ellipse(-5, headY - 1, 3.2, 2, 0, 0, Math.PI * 2);
      ctx.ellipse(5, headY - 1, 3.2, 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#264653";
      ctx.beginPath();
      ctx.arc(-5, headY - 1, 1.4, 0, Math.PI * 2);
      ctx.arc(5, headY - 1, 1.4, 0, Math.PI * 2);
      ctx.fill();

      // Thick judgmental eyebrows drawn down in middle
      ctx.strokeStyle = (variant === 0) ? "#343A40" : "#6C757D";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-9, headY - 7); ctx.lineTo(-2, headY - 5);
      ctx.moveTo(2, headY - 5); ctx.lineTo(9, headY - 7);
      ctx.stroke();

      // Reading Spectacles with subtle glass glare
      ctx.strokeStyle = (variant === 0) ? "#111116" : "#B8860B"; // Black or Gold wireframe
      ctx.lineWidth = 2.2;
      ctx.strokeRect(-10, headY - 5, 9, 7);
      ctx.strokeRect(1, headY - 5, 9, 7);
      // Bridge over nose
      ctx.beginPath();
      ctx.moveTo(-1, headY - 2); ctx.lineTo(1, headY - 2);
      ctx.stroke();
      // Glare reflection on glass
      ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-8, headY - 4); ctx.lineTo(-4, headY);
      ctx.moveTo(3, headY - 4); ctx.lineTo(7, headY);
      ctx.stroke();

      // Defined nose bridge & nostrils
      ctx.strokeStyle = "#9C6644";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, headY - 2); ctx.lineTo(1, headY + 3); ctx.lineTo(-2, headY + 4);
      ctx.stroke();

      // Full Indian Uncle Mustache
      if (variant === 0) {
        // Classic thick salt-and-pepper Walrus/Chevron mustache
        ctx.fillStyle = "#2B2D42";
        roundRect(ctx, -9, headY + 4, 18, 5, 2, true, false);
        // Salt-and-pepper streaks
        ctx.fillStyle = "#ADB5BD";
        ctx.fillRect(-7, headY + 5, 3, 2);
        ctx.fillRect(4, headY + 5, 3, 2);
      } else {
        // Trimmed grey French beard & mustache
        ctx.fillStyle = "#495057";
        roundRect(ctx, -8, headY + 4, 16, 4, 2, true, false);
        // Chin goatee beard
        ctx.beginPath();
        ctx.arc(0, headY + 11, 3.5, 0, Math.PI);
        ctx.fill();
      }

      // Stern pursed or lecturing mouth
      ctx.strokeStyle = "#5C1D24";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-4, headY + 10);
      ctx.lineTo(4, headY + 10);
      ctx.stroke();
    }

    // 6. MATURE GREYING HAIR
    if (variant === 0) {
      // Receding hairline with salt-and-pepper parted hair
      ctx.fillStyle = "#495057";
      ctx.beginPath();
      ctx.arc(0, headY - 6, 14.5, Math.PI * 0.9, Math.PI * 2.1);
      ctx.fill();
      // Sideburns
      ctx.fillRect(-14, headY - 5, 2.5, 8);
      ctx.fillRect(11.5, headY - 5, 2.5, 8);
      // Silver hair streaks
      ctx.fillStyle = "#CED4DA";
      ctx.beginPath();
      ctx.arc(-5, headY - 12, 5, 1.2 * Math.PI, 1.8 * Math.PI);
      ctx.fill();
    } else {
      // Elder with bald crown & neat silver/grey side ring
      ctx.fillStyle = "#6C757D";
      ctx.beginPath();
      ctx.ellipse(-12, headY - 2, 4, 9, -0.2, 0, Math.PI * 2);
      ctx.ellipse(12, headY - 2, 4, 9, 0.2, 0, Math.PI * 2);
      ctx.fill();
      // Back fringe
      ctx.beginPath();
      ctx.arc(0, headY - 6, 14, 0.9 * Math.PI, 0.1 * Math.PI);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawGossipAunty(ctx, centerX, walkBob, animTime, variant, isSilenced) {
    const faceDirection = variant === 0 ? 1 : -1;
    const sari = variant === 0 ? "#9b287b" : "#d77a18";
    const pallu = variant === 0 ? "#e34c91" : "#f0c64b";
    const blouse = variant === 0 ? "#53204f" : "#8b3e16";
    const skin = variant === 0 ? "#c9825d" : "#e0a06d";
    const bob = walkBob * (variant === 0 ? 1 : -1);
    const lean = isSilenced ? -faceDirection * 0.14 : faceDirection * 0.1;
    const whisper = Math.sin(animTime * 7 + variant) * 1.5;

    ctx.save();
    ctx.translate(centerX, 0);
    ctx.rotate(lean);

    // Rounded sari silhouette and blouse
    ctx.fillStyle = sari;
    ctx.beginPath();
    ctx.moveTo(-12, -58 + bob);
    ctx.quadraticCurveTo(0, -62 + bob, 12, -57 + bob);
    ctx.lineTo(15, -5);
    ctx.quadraticCurveTo(0, 1, -15, -5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = blouse;
    roundRect(ctx, -13, -60 + bob, 26, 19, 7, true, false);

    // Arms, bangles, and a hand near the mouth while they whisper
    ctx.strokeStyle = skin;
    ctx.lineCap = "round";
    ctx.lineWidth = 6;
    ctx.beginPath();
    if (isSilenced) {
      ctx.moveTo(-10, -48 + bob); ctx.lineTo(-21, -35 + bob);
      ctx.moveTo(10, -48 + bob); ctx.lineTo(21, -35 + bob);
    } else if (variant === 0) {
      ctx.moveTo(10, -49 + bob); ctx.lineTo(17, -57 + bob); ctx.lineTo(11 + whisper, -66 + bob);
      ctx.moveTo(-10, -48 + bob); ctx.lineTo(-16, -29 + bob); ctx.lineTo(-9, -24 + bob);
    } else {
      ctx.moveTo(-10, -49 + bob); ctx.lineTo(-17, -57 + bob); ctx.lineTo(-11 - whisper, -66 + bob);
      ctx.moveTo(10, -48 + bob); ctx.lineTo(16, -29 + bob); ctx.lineTo(9, -24 + bob);
    }
    ctx.stroke();
    ctx.lineCap = "butt";
    ctx.strokeStyle = "#f5c15c";
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (variant === 0) {
      ctx.arc(14, -49 + bob, 5, 0.2, 1.3);
      ctx.arc(-14, -33 + bob, 5, 0.1, 1.4);
    } else {
      ctx.arc(-14, -49 + bob, 5, 1.8, 2.9);
      ctx.arc(14, -33 + bob, 5, 1.7, 3.0);
    }
    ctx.stroke();

    // Contrasting pallu, gold border, and sari pleats
    ctx.fillStyle = pallu;
    ctx.beginPath();
    if (variant === 0) {
      ctx.moveTo(-11, -58 + bob); ctx.quadraticCurveTo(1, -51 + bob, 12, -44 + bob);
      ctx.lineTo(9, -14); ctx.lineTo(3, -13); ctx.lineTo(5, -43 + bob);
    } else {
      ctx.moveTo(11, -58 + bob); ctx.quadraticCurveTo(-1, -51 + bob, -12, -44 + bob);
      ctx.lineTo(-9, -14); ctx.lineTo(-3, -13); ctx.lineTo(-5, -43 + bob);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#f5d47a";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.strokeStyle = "rgba(255, 220, 145, 0.7)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-6, -34); ctx.lineTo(-7, -8);
    ctx.moveTo(0, -35); ctx.lineTo(0, -7);
    ctx.moveTo(6, -34); ctx.lineTo(7, -8);
    ctx.stroke();
    ctx.strokeStyle = "#f5d47a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, -7); ctx.quadraticCurveTo(0, -3, 14, -7);
    ctx.stroke();

    // Neck, hair bun, face, and expressive features
    ctx.fillStyle = skin;
    roundRect(ctx, -4, -65 + bob, 8, 12, 3, true, false);
    ctx.fillStyle = "#28202a";
    ctx.beginPath();
    ctx.arc(-faceDirection * 9, -75 + bob, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.ellipse(0, -70 + bob, 11, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#28202a";
    ctx.beginPath();
    ctx.moveTo(-11, -71 + bob);
    ctx.quadraticCurveTo(-10, -86 + bob, 1, -84 + bob);
    ctx.quadraticCurveTo(11, -83 + bob, 11, -74 + bob);
    ctx.quadraticCurveTo(4, -78 + bob, -2, -79 + bob);
    ctx.quadraticCurveTo(-6, -73 + bob, -11, -71 + bob);
    ctx.fill();
    ctx.strokeStyle = "#3a2830";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-5, -72 + bob); ctx.lineTo(-2, -73 + bob);
    ctx.moveTo(3, -73 + bob); ctx.lineTo(6, -72 + bob);
    ctx.stroke();
    ctx.fillStyle = "#fff5e8";
    ctx.beginPath();
    ctx.ellipse(-3, -69 + bob, 2.4, 1.6, 0, 0, Math.PI * 2);
    ctx.ellipse(5, -69 + bob, 2.4, 1.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#30202a";
    ctx.beginPath();
    ctx.arc(-3 + faceDirection * 0.8, -69 + bob, 1.2, 0, Math.PI * 2);
    ctx.arc(5 + faceDirection * 0.8, -69 + bob, 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#39232a";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-6, -73 + bob); ctx.lineTo(-1, -74 + bob);
    ctx.moveTo(2, -74 + bob); ctx.lineTo(7, -73 + bob);
    ctx.stroke();
    ctx.fillStyle = "#b7253a";
    ctx.beginPath();
    ctx.arc(1, -65 + bob, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#6a3438";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    if (isSilenced) {
      ctx.ellipse(1, -61 + bob, 2.5, 3.2, 0, 0, Math.PI * 2);
    } else {
      ctx.moveTo(-2, -61 + bob); ctx.quadraticCurveTo(1, -59 + bob, 4, -61 + bob);
    }
    ctx.stroke();
    ctx.fillStyle = "#f2c36b";
    ctx.beginPath();
    ctx.arc(-11, -67 + bob, 2, 0, Math.PI * 2);
    ctx.arc(11, -67 + bob, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // --- 5. THE FOUR PERSON-OBSTACLES DRAWING ---
  function drawPersonObstacle(ctx, npc, scale, animTime) {
    ctx.save();
    ctx.scale(scale, scale);

    // Ground shadow
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.ellipse(0, 4, 30, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    const isSilenced = npc.isSilenced;
    const walkBob = Math.sin(animTime * 8) * 3;

    switch(npc.personType) {
      case 'drunk':
        drawGundaObstacle(ctx, npc, walkBob, animTime);
        break;

      case 'aunties':
        // Two expressive neighbors leaning together to gossip
        drawGossipAunty(ctx, -16, walkBob, animTime, 0, isSilenced);
        drawGossipAunty(ctx, 16, walkBob, animTime, 1, isSilenced);

        // Whispering heads animation or tell "..."
        if (npc.whisperTimer !== undefined && npc.whisperTimer < 1.0) {
          // Tell animation: "..." bubble
          ctx.fillStyle = "#FFF";
          roundRect(ctx, -18, -106, 36, 20, 6, true, false);
          ctx.fillStyle = "#333";
          ctx.beginPath();
          ctx.arc(-8, -96, 2.5, 0, Math.PI * 2);
          ctx.arc(0, -96, 2.5, 0, Math.PI * 2);
          ctx.arc(8, -96, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        break;

      case 'uncle':
        drawUncleObstacle(ctx, npc, walkBob, animTime);
        break;

      case 'dress_aunty':
        // 4. THE DRESS-CODE AUNTY
        // Big Saree + flowing red/orange dupatta swept across lane
        ctx.fillStyle = "#1D3557"; // Blouse/Saree
        roundRect(ctx, -18, -62 + walkBob, 36, 62, 8, true, false);
        ctx.strokeStyle = "#d6ae58";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-14, -7); ctx.lineTo(-11, -56 + walkBob);
        ctx.moveTo(14, -7); ctx.lineTo(11, -56 + walkBob);
        ctx.moveTo(-17, -8); ctx.quadraticCurveTo(0, -3, 17, -8);
        ctx.stroke();
        ctx.strokeStyle = "rgba(190, 209, 230, 0.55)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-6, -48 + walkBob); ctx.lineTo(-7, -13);
        ctx.moveTo(0, -47 + walkBob); ctx.lineTo(0, -11);
        ctx.moveTo(6, -48 + walkBob); ctx.lineTo(7, -13);
        ctx.stroke();

        // Stern hands on hips pose
        ctx.fillStyle = "#E0A96D";
        ctx.beginPath();
        ctx.ellipse(-20, -42 + walkBob, 6, 12, 0.4, 0, Math.PI * 2);
        ctx.ellipse(20, -42 + walkBob, 6, 12, -0.4, 0, Math.PI * 2);
        ctx.fill();

        // Wagging finger on right hand!
        const wag = isSilenced ? 0 : Math.sin(animTime * 14) * 6;
        ctx.strokeStyle = "#E0A96D";
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(22, -42 + walkBob);
        ctx.lineTo(isSilenced ? 29 : 28 + wag, (isSilenced ? -40 : -56) + walkBob);
        ctx.stroke();

        // Long billowing Dupatta
        ctx.fillStyle = "#E63946";
        ctx.beginPath();
        ctx.moveTo(-14, -58 + walkBob);
        ctx.quadraticCurveTo(-45, -50 + Math.sin(animTime * 6) * 8, -65, -45);
        ctx.lineTo(-65, -28);
        ctx.quadraticCurveTo(-40, -35, -14, -40);
        ctx.closePath();
        ctx.fill();

        // Hair bun behind a readable, expressive face
        ctx.fillStyle = "#2B2D42";
        ctx.beginPath();
        ctx.arc(-10, -73 + walkBob, 6, 0, Math.PI * 2);
        ctx.fill();
        // Head
        ctx.fillStyle = "#E0A96D";
        ctx.beginPath();
        ctx.ellipse(0, -72 + walkBob, 12, 14, 0, 0, Math.PI * 2);
        ctx.fill();

        // Hairline and expression
        ctx.fillStyle = "#2B2D42";
        ctx.beginPath();
        ctx.moveTo(-12, -72 + walkBob);
        ctx.quadraticCurveTo(-13, -88 + walkBob, 0, -87 + walkBob);
        ctx.quadraticCurveTo(13, -87 + walkBob, 12, -74 + walkBob);
        ctx.quadraticCurveTo(4, -79 + walkBob, -2, -81 + walkBob);
        ctx.quadraticCurveTo(-6, -75 + walkBob, -12, -72 + walkBob);
        ctx.fill();
        ctx.strokeStyle = "#412b2a";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        if (isSilenced) {
          ctx.moveTo(-7, -75 + walkBob); ctx.quadraticCurveTo(-4, -79 + walkBob, -1, -75 + walkBob);
          ctx.moveTo(1, -75 + walkBob); ctx.quadraticCurveTo(4, -79 + walkBob, 7, -75 + walkBob);
        } else {
          ctx.moveTo(-7, -73 + walkBob); ctx.lineTo(-2, -71 + walkBob);
          ctx.moveTo(2, -71 + walkBob); ctx.lineTo(7, -73 + walkBob);
        }
        ctx.stroke();
        ctx.fillStyle = "#fff1df";
        ctx.beginPath();
        ctx.ellipse(-4, -69 + walkBob, 2.2, isSilenced ? 2.2 : 1.5, 0, 0, Math.PI * 2);
        ctx.ellipse(4, -69 + walkBob, 2.2, isSilenced ? 2.2 : 1.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#30202a";
        ctx.beginPath();
        ctx.arc(-4, -69 + walkBob, 1.1, 0, Math.PI * 2);
        ctx.arc(4, -69 + walkBob, 1.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#704a3e";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, -68 + walkBob); ctx.lineTo(-1, -64 + walkBob);
        if (isSilenced) {
          ctx.ellipse(0, -60 + walkBob, 2.5, 3.5, 0, 0, Math.PI * 2);
        } else {
          ctx.moveTo(-4, -60 + walkBob); ctx.quadraticCurveTo(0, -62 + walkBob, 4, -60 + walkBob);
        }
        ctx.stroke();

        // Red bindi
        ctx.fillStyle = "#D90429";
        ctx.beginPath();
        ctx.arc(0, -73 + walkBob, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#f4c267";
        ctx.beginPath();
        ctx.arc(-12, -68 + walkBob, 2, 0, Math.PI * 2);
        ctx.arc(12, -68 + walkBob, 2, 0, Math.PI * 2);
        ctx.fill();
        break;
    }

    ctx.restore();
  }

  // --- 6. SPEECH BUBBLE DRAWING ---
  function drawSpeechBubble(ctx, x, y, text, speakerName, scale, typewriterProgress, personType) {
    if (!text) return;
    const displayedText = text.substring(0, Math.floor(text.length * typewriterProgress));

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    const fontSize = 13;
    ctx.font = `600 ${fontSize}px system-ui, sans-serif`;

    // Calculate wrapped text lines
    const maxBubbleWidth = 260;
    const words = displayedText.split(' ');
    const lines = [];
    let curLine = words[0] || '';

    for (let i = 1; i < words.length; i++) {
      const testLine = curLine + ' ' + words[i];
      if (ctx.measureText(testLine).width > maxBubbleWidth - 24) {
        lines.push(curLine);
        curLine = words[i];
      } else {
        curLine = testLine;
      }
    }
    lines.push(curLine);

    const bubbleWidth = Math.min(maxBubbleWidth, Math.max(130, ctx.measureText(displayedText).width + 30));
    const bubbleHeight = 24 + lines.length * (fontSize + 5);

    // Bubble body (clean frosted white/cream with dark border)
    ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
    ctx.strokeStyle = "#1E1E24";
    ctx.lineWidth = 2.5;

    roundRect(ctx, -bubbleWidth / 2, -bubbleHeight, bubbleWidth, bubbleHeight, 10, true, true);

    // Attached Problem-Tag Chip (Icon + Title)
    const probData = window.GT_DIALOGUES && window.GT_DIALOGUES.problems && window.GT_DIALOGUES.problems[personType];
    if (probData) {
      const chipText = `${probData.icon} ${probData.title}`;
      ctx.font = "bold 9px system-ui, sans-serif";
      const chipW = ctx.measureText(chipText).width + 12;
      const chipH = 16;
      ctx.fillStyle = (personType === 'drunk') ? "#E63946" : (personType === 'aunties' ? "#E76F51" : (personType === 'uncle' ? "#457B9D" : "#9B5DE5"));
      roundRect(ctx, -bubbleWidth / 2 + 10, -bubbleHeight - 9, chipW, chipH, 8, true, false);
      ctx.fillStyle = "#FFF";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(chipText, -bubbleWidth / 2 + 16, -bubbleHeight - 1);
      ctx.textBaseline = "alphabetic";
    }

    // Tail pointing down to NPC head
    ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(0, 10);
    ctx.lineTo(8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(0, 10);
    ctx.lineTo(8, 0);
    ctx.stroke();

    // Speaker Name Tag
    if (speakerName) {
      ctx.fillStyle = "#E76F51";
      ctx.font = "bold 10px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(speakerName.toUpperCase(), -bubbleWidth / 2 + 12, -bubbleHeight + 14);
    }

    // Typewriter Text lines
    ctx.fillStyle = "#111827";
    ctx.font = `600 ${fontSize}px system-ui, sans-serif`;
    ctx.textAlign = "left";
    for (let l = 0; l < lines.length; l++) {
      ctx.fillText(lines[l], -bubbleWidth / 2 + 12, -bubbleHeight + 30 + l * (fontSize + 5));
    }

    ctx.restore();
  }

  // --- 7. SPECIAL EFFECTS (Soundwave, Near Miss, Glitch) ---
  function drawSpeakUpWave(ctx, x, y, radius, alpha) {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 209, 102, ${alpha})`;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(72, 202, 228, ${alpha * 0.7})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.85, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawNearMissText(ctx, x, y, alpha) {
    ctx.save();
    ctx.fillStyle = `rgba(255, 215, 0, ${alpha})`;
    ctx.strokeStyle = `rgba(0, 0, 0, ${alpha})`;
    ctx.lineWidth = 3;
    ctx.font = "900 20px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.strokeText("NEAR MISS! +150", x, y);
    ctx.fillText("NEAR MISS! +150", x, y);
    ctx.restore();
  }

  function drawVignette(ctx, width, height, intensity) {
    if (intensity <= 0) return;
    const vigGrad = ctx.createRadialGradient(width / 2, height / 2, width * 0.35, width / 2, height / 2, width * 0.85);
    vigGrad.addColorStop(0, "rgba(0, 0, 0, 0)");
    vigGrad.addColorStop(1, `rgba(180, 0, 0, ${Math.min(0.8, intensity)})`);
    ctx.fillStyle = vigGrad;
    ctx.fillRect(0, 0, width, height);
  }

  function drawGlitchWipe(ctx, width, height, progress, softFade) {
    ctx.save();
    if (softFade) {
      // Soft gentle crossfade without flashing or RGB slices
      const fadeAlpha = Math.sin(progress * Math.PI) * 0.85;
      ctx.fillStyle = `rgba(18, 14, 28, ${fadeAlpha})`;
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = `rgba(255, 209, 102, ${fadeAlpha})`;
      ctx.font = "bold 24px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("DAY PROGRESSION", width / 2, height / 2);
    } else {
      // VHS scanlines and RGB slice split
      const sliceCount = 18;
      const sliceH = height / sliceCount;
      for (let s = 0; s < sliceCount; s++) {
        const offset = (Math.sin(s * 3.4 + progress * 20) * 28) * Math.sin(progress * Math.PI);
        ctx.fillStyle = `rgba(${s % 2 === 0 ? '255, 0, 100' : '0, 255, 200'}, 0.25)`;
        ctx.fillRect(offset, s * sliceH, width, sliceH);
      }
      // Rewind bar
      ctx.fillStyle = `rgba(0, 0, 0, ${Math.sin(progress * Math.PI) * 0.85})`;
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = "#FFF";
      ctx.font = "bold 28px monospace";
      ctx.textAlign = "center";
      ctx.fillText("<< REWIND <<", width / 2, height / 2);
    }
    ctx.restore();
  }

  return {
    drawSky: drawSky,
    drawRoad: drawRoad,
    drawRoadsideProps: drawRoadsideProps,
    drawPlayer: drawPlayer,
    drawStreetObstacle: drawStreetObstacle,
    drawPickup: drawPickup,
    drawPersonObstacle: drawPersonObstacle,
    drawSpeechBubble: drawSpeechBubble,
    drawSpeakUpWave: drawSpeakUpWave,
    drawNearMissText: drawNearMissText,
    drawVignette: drawVignette,
    drawGlitchWipe: drawGlitchWipe,
    drawBoostHUDTimer: drawBoostHUDTimer
  };
})();
