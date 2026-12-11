# GHAR TAK (घर तक) — Loop Broken

> **Theme:** LOOP  
> **Tagline:** *Same street. Same words. Every day.*  
> Walk a college student home through a crowded Indian street. Dodge harassment and social pressure, collect Courage, and speak up. Unlock all four Voices, then reach home to break the loop.

---

## 🎮 How to Play

### Controls
| Action | Keyboard | Touch / Mobile |
| :--- | :--- | :--- |
| **Change Lane** | `Left` / `Right` or `A` / `D` | Swipe Left / Right or On-screen `◀` / `▶` buttons |
| **Jump** | `Up` or `W` | Swipe Up or On-screen `▲` button |
| **Slide / Fast-Fall** | `Down` or `S` | Swipe Down or On-screen `▼` button |
| **SPEAK UP!** | `SPACE` | Tap the glowing **SPEAK UP** button |
| **Pause** | `P` or `Esc` | Tap `⏸️` button |
| **Mute Audio** | `M` | Tap `🔊` button |

### Gameplay Mechanics
1. **Confidence:** Starts at 100%. Each hit costs 50%; the second hit ends the run. Hits trigger a stumble and 1.5s of invincibility. If you dodge cleanly for 8 seconds, Confidence regenerates (+1%/s). Below 30%, a dark vignette and heartbeat begin. A Friend Call shield prevents hits from counting.
2. **Courage & SPEAK UP:** Collect golden **Courage Orbs** to fill the meter. At 100%, press **SPEAK UP** to send out a shockwave, silence nearby people, and unlock their Voices.
3. **Friend Call:** Pickup the ringing smartphone for a 5-second protective shield where obstacles bounce off you.
4. **Cutting Chai:** Drink steaming chai to restore +15% Confidence.
5. **The Daily Loop:** Speed rises gradually during each walk and increases again each day, up to a cap.
   - One run is her walk home from **College Gate -> Market Street -> Colony Lane -> Home Gate** (~40s on Day 1).
   - Reaching home starts the next day with the card *"Safe... for today"* and a rewind effect.
   - With each Day, the speed ramps up and the sky shifts: **Afternoon (Day 1) -> Sunset (Day 2) -> Dusk (Day 3) -> Neon Night (Day 4+)** with streetlights turning on.
   - Dialogue escalates across 3 tiers, gaining echoes and overlapping.
6. **Breaking the Loop:**
   - Silence all 4 person obstacles at least once using Speak Up to unlock their **4 Voices** (Drunk Man, Gossip Aunties, Marriage Uncle, Dress-Code Aunty).
   - Unlocked Voices are saved in this browser.
   - Once all 4 are unlocked, reaching Home Gate triggers the **"LOOP BROKEN"** ending.

---

## 🛠️ Tech Stack & Offline Standalone Design

- **Pure HTML5 + CSS + Vanilla JS**: No frameworks, no ES modules, no CDNs, no external web fonts or dependencies.
- Runs offline via `file:///` protocol (just double click `index.html`) or inside an iframe embed on itch.io.
- **Canvas 2D Pseudo-3D Engine**: 3 lanes, vanishing point perspective math ($scale = 0.25 + 0.75 \times t$, $y = \text{lerp}(horizonY, playerY, t^{1.4})$).
- **Web Audio API**: Generates the sound effects, street ambience, and four-layer music track in the browser.
- **Dialogue**: Bundled Hindi WAV clips generated with DviTTS-Nano play by default. Browser SpeechSynthesis remains as the backup; set `VOICE_MODE` to `system` in `src/config.js` to restore it, or set it back to `clips` to use the new voices.

---

## 📦 Packaging

To package the game into a standalone distribution zip ready for itch.io or web export, run:

```bash
python tools/make-zip.py
```

This builds `dist/GharTak.zip` with `index.html` at the zip root and all paths using standard forward slashes.

To verify the package structure, letter-casing, and asset links:
```bash
python tools/verify-package.py
```

### itch.io Upload Instructions
1. Upload `dist/GharTak.zip`.
2. On itch.io, choose **HTML** as project kind.
3. Check **"This file will be played in the browser"**.
4. Set viewport dimensions: **540 x 960** (or check *Fullscreen button* enabled).

---

## 🧪 Debug Mode & Hotkeys

Launch with query parameter `?debug=1` (e.g. `index.html?debug=1`) or press backquote (`` ` ``) to toggle debug info:
- `1`, `2`, `3`, `4`: Instantly jump to Day 1, 2, 3, or 4 (adjusts lighting, speed, music layers, and dialogue tiers)
- `O`: Instantly fill Courage meter to 100% (ready for Speak Up)
- `V`: Instantly unlock all 4 Voices
- `H`: Toggle cheat invincibility and restore 100% Confidence
- `C`: Fast-forward route to the Home Gate
