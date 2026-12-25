# Screens and controls

While riding, the screen shows the road. The only words are the names of places, for 4.5 seconds each.

## Files
- `index.html`: all words, shapes and colours of the screens. The loading script in it belongs to loading, not to the screens.
- `src/ui/index.js`: riding, pause, full screen, back gesture, calls, sound level. `main.js` calls `ui.playing`, `ui.read(dt)`, `ui.update(dt)`.
- `src/ui/menu.js`: the start and pause screens, all choices. A new choice is one line in `G`.
- `src/ui/thumbs.js`: the two thumbs, pure maths. All numbers are in `T`.
- `src/ui/look.js`: looking around, pure maths. It calls `rig.glance(x, y)`, -1 to 1, only when the wish changes. The camera makes it smooth.
- `src/ui/hints.js`, `camera.js`, `store.js`: first-ride hints, the slow camera behind the screens, saved choices.
- `src/ride/input.js`: joins thumbs, looking, tilt, keys and gamepad into `{ steer, throttle, brake, wheelie }`.

## Touch
- Left half: the thumb lands anywhere. 58 pixels (about 9 mm) to a side is full steer. Past that the middle follows the thumb.
- Right half: landing keeps the speed. Up asks for more (0.2 m/s per pixel, up to 21.5 m/s), down brakes. Still keeps the speed. Letting go rolls off softly.
- A change of direction counts from the speed the bike has, so a small pull down slows it at once.
- A still press on a standing bike sets off at walking speed after 0.35 s.
- Quick pull down and up of the right thumb: wheelie, at 12 to 50 km/h. Held still, the front floats near 25 degrees: `floating()` in `src/ride/input.js` gives the throttle of a calm hand. Up to 30 pixels up or down moves it gently, 45 up falls back after about 3 seconds, 45 down lands it. Letting go lands it. If the wheel does not come up in 0.6 s, the thumb is the speed again.
- Right thumb sideways: look left or right. It starts after 28 pixels, 90 is a full look. The slide must go clearly sideways. The speed stays; more than 26 pixels up or down during a look sets the speed again. No look while the front wheel is up. Letting go looks ahead.
- Each thumb keeps its job when it slides over the middle.
- Top right corner: pause. The faint mark shows for 2 seconds after a touch near the top.

## Hints
Each shows one time: steer and speed (or the key line), then the look, then the wheelie. The wheelie hint shows only at a speed where the wheel comes up.
They stand clear of the bike seen from the saddle. Sideways, the mirrors of the CD 70 begin at 63% of the height and end 0.45 of the height from the middle. Upright they begin at 58%. If the bike or the lens changes, measure again and change `parts` in `tools/ui/touch.mjs` and the `.hint` places in `index.html`.

## Keys and gamepad
Arrows or WASD ride, Space (or Shift) wheelie, down arrow or S brake, Q and E look left and right, C view, N night, M sound, H horn, Esc or P pause. In the screens: arrows or Tab, Enter, Esc.
Mouse: hold any button and drag to look; 260 pixels is a full look.
Gamepad: left stick, right stick to look, triggers (or A and B), right shoulder wheelie, Y view, X horn, Start pause. It also moves through the screens.

A key or thumb that is held before the ride goes on counts as soon as it does.

With the wheel up on Space or Shift the bike keeps the balance by itself (`keys: true`, in `src/ride/wheelie.js`); the up arrow floats it higher, the down arrow lowers it. Space alone lifts a rolling bike at 12 to 50 km/h. During a ride Space presses no button and scrolls nothing.

## Sound
M, the speaker mark on the start and pause screens (top left, not on the settings page), and Settings all change `pindi-sound`. While it is `off` the sound never starts, so its files do not load. After M in a ride, "Silent" or "Sound on" shows for one second.

## Pause
Esc, the corner, the back gesture, leaving full screen, a call or another app. No sound in the pause or while the page is hidden.

## Choices that other parts read
`pindi-motion` = `less` and `pindi-buzz` = `off` in the browser store. No entry means full motion and vibration on. Read them at the start of each ride: the rider can change them in the pause.

## Tests
- `node tools/ui/thumbs.mjs`: the thumb maths with the real handling. A second.
- `node tools/ui/wheelie.mjs`: the wheelie by thumb and keys, as numbers. A second. `tools/ui/wheelie_live.mjs`: the same in the real game with real input.
- `node tools/ui/touch.mjs --only=hints`: all hints against the bike at nine sizes. Seconds.
- `node tools/ui/touch.mjs`: real touches, keys and all screens at six sizes, with a notch and with text twice as large, on an empty road. No graphics card, under a minute.
- `node tools/ui/screens.mjs --size=390x844`: pictures of the real game.
