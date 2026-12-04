# Arctic Zone — development status

The project is in active development. This file summarizes implemented systems and the next validation priorities; gameplay values remain subject to balancing.

## Implemented systems

- Survival loop centered on protecting the generator, managing player health and temperature, and collecting crystals.
- Build zones for perimeter defenses and corner towers, with visible crystal costs linked to each zone's `build_cost`.
- Walls and gates with health, collision, gate behavior, and heat-radius effects from the generator.
- Player combat with a starting pistol and collectible shotgun, SMG, and machine gun.
- Enemy roster includes monsters, robots, ranged cyborgs, spider mothers and babies, tanks, and tank-deployed droids.
- Enemy drops include crystals, weapon crates, healing pickups, and a torch; uncollected drops expire after 10 seconds.
- Desktop and multitouch controls, HUD and run statistics, animated sprites, icy backgrounds, and snowfall effects.

## Next validation priorities

- Playtest on desktop and a range of portrait/touchscreen devices; adjust UI and controls based on observed issues.
- Balance enemy pacing, weapon progression, drop rates, structure costs, and survival difficulty through repeated runs.
- Verify the Web export on a web server and confirm touch controls on mobile browsers.
- Capture genuine gameplay screenshots and record asset sources/permissions before publishing a release.

## Repository notes

- The project is configured for Godot 4.7 and was last validated with Godot 4.7.2.
- No automated test suite or release build is currently maintained.
- Exported builds and Godot's `.godot/` editor cache are generated locally and excluded from version control.
