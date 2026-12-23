# Pearlfin homepage companion

The homepage uses the owner's original Pearlfin animation artwork. These are pre-rendered animation frames, not a freely rotatable real-time 3D model.

## Files

- `pet-sprite.js`: small timed-frame Canvas2D controller, with no library or WebGL dependency.
- `music.js`: the season's song, played by NetEase Cloud Music's own player in Pearlfin's speech bubble, and only after the note beside the pet is pressed. The songs are listed as `SONGS` in `script.js`; a season without one has no note.
- `pet.css`: restrained profile-column placement, switching to the empty page margin on wide screens.
- `assets/pearlfin/neutral.webp`: 8 KB, static fallback that also works without JavaScript.
- `assets/pearlfin/idle.webp`: six-frame breathing/blink strip, loaded after the rest of the page, when motion is allowed and the pet is visible.
- `assets/pearlfin/wave.webp`, `jump.webp`: greetings and playful jumps, loaded on demand.
- `assets/pearlfin/look-up.webp`, `look-down.webp`: sixteen directional poses, loaded only on pointer interaction.

The strips served here are WebP at quality 90 with the original transparency, a quarter of the size of the lossless ones. The lossless strips, whose decoded RGBA pixels match the final source sheet exactly, are in the Git history: `git show f9b158b:assets/pearlfin/idle.webp > idle.webp`, and likewise for the others. Make any new version from those. The source cells are 192 × 208 pixels. `assets/pearlfin/manifest.json` records dimensions and hashes of both.

No visible caption is placed beneath the pet. Pause and hide remain small, labeled icons. The original sparse frames use timed action sequences plus at most 1.5 px of compositor-only idle floating; no frame blending or generated in-between artwork is used.

Click, Enter, or Space says hello. Click again during the greeting to jump. Moving the mouse over the companion selects its original directional poses. Pause and hide controls are explicit; the hide preference lasts for the browser session. Reduced-motion starts static. Animation stops offscreen and in background tabs, and pending image loads cannot restart it after pause or hide.

Only the neutral image and, when allowed, the idle strip are requested without interaction (about 57 KB total). Other strips are loaded lazily. No external CDN, tracking, or account connection is used. The former experimental 3D model has been removed; it is in the history as well.
