# Architecture

## Technology

- **Engine:** Godot Engine 4.7.2
- **Language:** GDScript
- **Rendering target:** Godot's Mobile renderer, with desktop and touch input support
- **Main entry point:** `UI/MainMenu.tscn` (configured in `project.godot`)

## Directory layout

- `Scenes/` — gameplay entities and reusable scene components.
- `Scripts/` — gameplay, AI, input, and interface logic.
- `Assets/` — source artwork, textures, and visual effects.
- `UI/` — main menu and HUD scenes.
- `Docs/` — design and project documentation.

## Gameplay structure

- Moving actors use `CharacterBody2D`; interactable areas, pickups, and projectiles use `Area2D` where appropriate.
- The player, generator, enemies, weapons, projectiles, build zones, and HUD are separate scenes/scripts.
- Weapons and projectiles are reusable components rather than being implemented as one monolithic player action.
- Tunable gameplay values are exposed as exported properties where practical, so balancing can be performed in the Godot Inspector.
- The main scene coordinates enemy drops, survival statistics, and the gameplay world. The HUD reads current player and generator state and presents run results.

## Development workflow

Open the repository's `project.godot` in Godot 4.7.2. Godot creates `.godot/` as a local editor/import cache; this generated directory and exported builds are excluded from version control. Preserve the source assets and their Godot import metadata (`*.import`) in commits.

There is no automated test suite at this stage. Validate changes by importing the project, checking the Output/Debugger panels, and playtesting the affected scene and platform controls.
