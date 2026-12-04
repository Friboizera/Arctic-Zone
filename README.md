# Arctic Zone

> Protect the generator. Hold through the blizzard.

![Arctic Zone project key art](CAPA.jpg)

**Arctic Zone** is a work-in-progress 2D survival and base-defense game built with Godot and GDScript. Survive the frozen wasteland, gather crystals, build defenses, and protect the generator from increasingly dangerous enemies.

## Features

- Top-down combat with keyboard/mouse and multitouch controls.
- A generator that provides heat and must be defended.
- Buildable perimeter walls, gates, and defensive towers.
- Enemy waves featuring monsters, robots, ranged cyborgs, spider brood, tanks, and deployed droids.
- Collectible weapons, crystals, healing supplies, and a portable heat source.
- A blizzard effect, mobile-friendly layout, and survival-run statistics.

Gameplay values and progression are still being balanced. The cover image is project key art, not a gameplay screenshot.

## Getting started

1. Install **Godot Engine 4.7.2**.
2. Clone or download this repository.
3. In Godot, choose **Import** and open the repository's `project.godot`.
4. Run the project with **F6** or press **F5** to launch the configured main menu.

### Controls

| Platform | Controls |
| --- | --- |
| Desktop | `WASD` / arrow keys to move; mouse to aim; left mouse button to shoot |
| Touch | Left side to move; hold the right side with a second finger to aim and shoot |

### Web export

The project includes a Web export preset in `export_presets.cfg`. In Godot, open **Project > Export**, select **Web**, and export the project. Install the matching export templates if Godot requests them. Exported files are generated locally and are not committed to this source repository.

## Project structure

```text
Assets/     Art, effects, and other game resources
Docs/       Design, architecture, and development status
Scenes/     Gameplay entities and reusable components
Scripts/    GDScript gameplay logic
UI/         Menus and interface scenes
project.godot
```

See [Docs/01_Game_Design.md](Docs/01_Game_Design.md), [Docs/02_Architecture.md](Docs/02_Architecture.md), and [Docs/03_Task_Tracker.md](Docs/03_Task_Tracker.md) for more detail.

## Development status

This is an actively developed project, not a finished or officially released game. The repository currently has no automated test suite; open the project in Godot and playtest changes on the target platforms.

## License and asset permissions

There is currently no `LICENSE` file, so reuse and redistribution permissions have not been defined. Do not assume the source code or bundled artwork is available for reuse; contact the project owner for permission.

---

## Português

**Arctic Zone** é um jogo 2D de sobrevivência e defesa de base, ainda em desenvolvimento, feito com Godot e GDScript. Sobreviva ao frio, colete cristais, construa defesas e proteja o gerador contra ondas de inimigos.

### Como executar

1. Instale o **Godot Engine 4.7.2**.
2. Clone ou baixe este repositório.
3. No Godot, selecione **Importar** e abra o arquivo `project.godot`.
4. Pressione **F5** para iniciar pelo menu principal.

### Controles

- **Computador:** `WASD` ou setas para mover, mouse para mirar e botão esquerdo para atirar.
- **Tela touch:** lado esquerdo para mover; mantenha um segundo dedo no lado direito para mirar e atirar.

Os valores de jogo e o balanceamento ainda estão em andamento. A imagem de capa é uma arte de divulgação, não uma captura de gameplay. Para exportar para Web, use o preset **Web** em **Project > Export**; os arquivos exportados são gerados localmente e não fazem parte do repositório-fonte.
