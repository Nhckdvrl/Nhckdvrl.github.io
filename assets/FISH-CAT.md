# Pearlfin homepage companion

The homepage uses the owner's original Pearlfin animation artwork. These are pre-rendered animation frames, not a freely rotatable real-time 3D model.

## Files

- `pet-sprite.js`: Pearlfin as a soft puppet, in WebGL, with no library. Each original frame hangs on 23 points listed in the file; moving the points bends the frame. That gives the breathing, the swimming tail, the trailing ribbon, the wave and the hop. Turning bends one original frame towards the next and changes over where the two agree. At rest the picture is the original one.
- `music.js`: the season's song, played by NetEase Cloud Music's own player in Pearlfin's speech bubble, and only after the note beside the pet is pressed. The songs are listed as `SONGS` in `script.js`; a season without one has no note.
- `pet.css`: restrained profile-column placement, switching to the empty page margin on wide screens.
- `assets/pearlfin/neutral.webp`: 8 KB, static fallback that also works without JavaScript.
- `assets/pearlfin/act.webp`: the raised paw, the feet in the air, the paw half up and the closed eyes; loaded after the rest of the page.
- `assets/pearlfin/mood.webp`: smiling (also with the paw up), singing and picked up, each a whole frame on the body it belongs to; loaded right after.
- `assets/pearlfin/idle.webp`, `wave.webp`, `jump.webp`: the original strips those came from; kept as sources, not loaded by the page.
- `assets/pearlfin/look-up.webp`, `look-down.webp`: sixteen directional poses, loaded only on pointer interaction.
- `assets/pearlfin/turn.webp`: five later frames between the original ones (half and a quarter to the left, half to the right, head half up and half down) and the closed eyes for front, left and right; loaded with the directions.

The strips served here are WebP at quality 90 with the original transparency, a quarter of the size of the lossless ones. The lossless strips, whose decoded RGBA pixels match the final source sheet exactly, are in the Git history: `git show f9b158b:assets/pearlfin/idle.webp > idle.webp`, and likewise for the others. Make any new version from those. The source cells are 192 × 208 pixels. `assets/pearlfin/manifest.json` records dimensions and hashes of both.

No visible caption is placed beneath the pet. Pause and hide remain small, labeled icons.

Another face is always the whole face of a drawing made for that pose, never eyes laid over another one; the body stays that of the open-eyed frame, so that nothing flashes. She blinks in the four poses that have one (neutral, front, left, right), and settles into the nearest of them when what she looks at rests for a while. She smiles when greeted, stroked or set down, opens her eyes wide when picked up, and sings while music is on. Click, Enter, or Space says hello with a wave; again during the wave, she hops. Her eyes and then her body follow the mouse without stops, also to places between two original directions; the three frames in full profile and the one looking straight down are not used. She turns back when the mouse has been still for a while. While music is on she sways. The hide preference lasts for the browser session. Reduced motion starts with the still picture. Animation stops offscreen and in background tabs. Without WebGL the still picture floats a little and hops.

She can be dragged anywhere in the window with the mouse or a finger, or moved with the arrow keys when focused, and stays there for the visit. Let go near her seat, or press Home, and she sits down again.

To add a frame: put it in a strip, add its points to `FRAMES` and its place to `SHEETS`, and give it its angle in `RING` (or its neighbours in `SIDE`). To add a face: name it in `BLINK`, `SMILE`, `SING` or `PICKED` with the frame it was drawn on.

Only the neutral image, `act.webp` and `mood.webp` are requested without interaction (about 78 KB). The look strips are loaded when a mouse first moves. No external CDN, tracking, or account connection is used. The former experimental 3D model and the frame-by-frame controller are in the history.
