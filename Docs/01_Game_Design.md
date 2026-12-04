# Game Design Document

- **Genre:** 2D Top-Down Survival / Tower Defense.
- **Pacing:** Frantic and urgent gameplay.
- **Theme:** Frozen wasteland. Clean 2D art with bold outlines and readable silhouettes (inspired by SNES/Zelda top-down clarity and Kingdom Rush readability).
- **Core Heat System:** Central Generator provides heat. Each fully completed perimeter wall increases the heat radius by 10%; completing all four adds a further 20% bonus, for a 60% maximum increase. Destroying any segment of a completed wall removes that wall's bonus.
- **The Frantic Loop:** Player must risk freezing by leaving the safe zone to collect crystals, build external defenses, fetch repair kits for the Generator, and heal themselves.
- **Enemy AI (Dual-Threat):** Monsters hunt the Player. Robots and cyborgs focus on the Generator and player-built structures; the tank prioritizes built gates, other structures, and then the Generator.
- **Tank and Droids:** A slow, durable tank advances on player-built structures, fires a high-damage cannon infrequently, and deploys five droids every eight seconds around its target structure. Droids hunt the Player with low health, firing pistol-damage shots at the pistol's fire interval.
- **Enemy Spawning:** Four corner spawners choose randomized positions within their respective regions rather than spawning from a single fixed point.
- **Spider Brood:** Spider mothers unlock after 90 seconds, slowly pursue the Player at 8 speed, pass through built walls, and lay three babies every five seconds. Babies also pursue the Player, deal little damage, and are easy to kill. These values are exposed for later balancing.
- **Weapon Drops:** SMG drops begin after 30 seconds; machine gun drops begin after two minutes.

## Art, Camera & Technical Rules
- **Perspective & Movement:** Top-down or 3/4 top-down perspective compatible with smooth 8-way movement and clear aim/weapon attachment.
- **Character & Weapon Rigging:** Base character sprites must be generated weaponless with empty hands so weapons can be dynamically equipped, aimed, and swapped via code.
- **Sprite Sheets & Animation:** Characters, enemies, and interactive elements use `AnimatedSprite2D` fed by clean sprite sheets with transparent backgrounds (no leftover solid color backdrops).
- **Texture Filtering & Scale:** Keep consistent sprite scale across entities and set Godot's default texture filter (`Rendering > Textures > Default Texture Filter`) to `Nearest` so sprites stay crisp without unwanted blur.
- **Contact Zones:** Use 2.25x the original contact size for player bullets and loot pickup areas; crystal magnet range is 2.25x its original radius.
- **UI & Readability:** Use high-contrast HUD indicators (heat/temperature, crystal count, generator integrity, and active weapon) with crisp, legible styling and hard edges.