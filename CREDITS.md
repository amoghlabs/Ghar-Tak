# Credits & Attributions

## GHAR TAK (Loop Broken)
A 2D HTML5 Canvas endless runner where a college girl walks home through a crowded Indian street.  
Created for the game jam theme: **LOOP**

---

## Game Engine & Code

| Asset | Details | Licence |
|---|---|---|
| Game Engine | JavaScript and the HTML Canvas 2D API. No game framework is used. | Original work — All rights reserved by the development team. |
| Web Audio | Music and sound effects use the browser's Web Audio API. | Original work — No third-party audio library used. |
| Voice & Dialogue | Bundled Hindi WAV clips generated with DviTTS-Nano. Browser speech and synthesized tones remain as fallbacks. | DviTTS-Nano — Apache 2.0; see audio credits below. |

---

## Art & Graphics

| Asset | Details | Licence |
|---|---|---|
| Sprites & Characters | Characters, obstacles, pickups, and effects are drawn in Canvas. No external image files are used. | Original work — All rights reserved by the development team. |
| UI Icons | Unicode emoji rendered by the user's OS or browser. No custom emoji images are bundled. | Unicode Standard. Emoji artwork is provided by the OS/browser font. |
| Background / Environment Art | The street, shops, lights, and roadside props are drawn in Canvas. Shop signs use fictional Hinglish. | Original work — All rights reserved by the development team. |

---

## Fonts & Typography

| Asset | Details | Licence |
|---|---|---|
| UI & Body Font | System font stack. No external font files are loaded. | System fonts provided by the user's device. |
| Canvas Text | In-game labels, scores, and dialogue use the system font stack on Canvas. | No external font files. |

---

## Audio & Sound

| Asset | Details | Licence |
|---|---|---|
| Music | A Web Audio step sequencer creates the music in the browser. Tempo and instruments change with the game. | Original work — All rights reserved by the development team. |
| Sound Effects | Footsteps, heartbeat, pickups, jumps, slides, and impacts are synthesized in the browser with Web Audio. | Original work — No external SFX library used. |
| Dialogue Voice Lines | 29 Hindi WAV clips generated from the game's existing dialogue using DviTTS-Nano's Ananya, Kavya, Arjun, and Rohan presets. Clips retain the model's AudioSeal provenance mark. | [DviTTS-Nano — Apache 2.0](https://huggingface.co/prakharkhatri/dvitts-nano). Preset source voices are from [Rasa](https://huggingface.co/datasets/ai4bharat/Rasa) and [IndicVoices-R](https://huggingface.co/datasets/ai4bharat/indicvoices_r), under CC BY 4.0. |
| `assets/audio/` directory | Contains the bundled dialogue clips. Set `VOICE_MODE` to `system` in `src/config.js` to restore browser speech synthesis. | Generated output; see DviTTS-Nano attribution above. |

---

## Libraries & Tools

| Asset | Details | Licence |
|---|---|---|
| Third-party JavaScript libraries | None. The game uses no external JS dependencies or CDN links. | N/A |
| Build Tools | `tools/make-zip.py` packages the game. `tools/verify-package.py` checks the package. | Python Standard Library — PSF License. |

---

## Development Team

| Role | Name |
|---|---|
| Concept, Design & Narrative | By Team Diet Coke |
| Game Development | Amogh Mani Tripathi|

---

## Special Thanks & Public Interest

- **Emergency Helpline (India):** 112
- **Women Helpline (India):** 181

---

> The game includes no third-party image files or JavaScript libraries. Dialogue clips are generated with DviTTS-Nano; music and sound effects are created by the game in the browser.
