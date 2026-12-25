
## Ground, road and sky (core)
- Map data: (c) OpenStreetMap contributors, ODbL.
- ambientCG (CC0): Asphalt025C (road), Concrete034 (kerbs, walls), Ground037 (grass), Leather026 (gloves, seat).
- Poly Haven (CC0): sandy_gravel_02 (earth). Files in public/tex/core are made from these by tools/core/textures.py.
- Pavement tiles and road wear are drawn by the same script. The sky follows the shader of the owner's Godot game.
City (src/city, public/tex/city):
- PaintedPlaster017, Concrete034, Bark014 by ambientCG (ambientcg.com), CC0. Shrunk, calmed and packed into walls_c.webp and walls_n.webp. All other layers are drawn by src/city/dev/make_textures.py.
- Noto Nastaliq Urdu and Noto Sans by Google, SIL Open Font License 1.1. Used to draw the lettering in signs.webp; the font files are not included.
- Shop names from OpenStreetMap contributors, ODbL.

Models (src/models, public/tex/models):
- Concrete Wall 004 by Poly Haven, CC0, https://polyhaven.com/a/concrete_wall_004. 512 px WebP colour, roughness and normals.

Sound (public/audio). All CC0 1.0 from freesound.org:
- "Jerry Honda 125 slow follow & ride off" by 3bagbrew, https://freesound.org/s/574325/. Single engine strokes for riding, in strokes.bin.
- "honda motorcycle engine" by joao44, https://freesound.org/s/715247/. Single engine strokes for the idle, in strokes.bin.
- "Islamabad soundscapes(1)" by Fatima1_., https://freesound.org/s/786369/. The street in street.mp3.
- tools/audio/strokes.py and tools/audio/street.py make both files. All other sounds are made in the browser.
