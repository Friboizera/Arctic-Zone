import { AssetKey, Rect } from './types';

export const ASSET_URLS: Record<AssetKey, string> = {
  background: './assets/fundo_mobile.jpg',
  player: './assets/player_walk_sheet.png',
  generator: './assets/nucleo_sheetclean.png',
  buildZone: './assets/BuildZone.png',
  wall: './assets/wall_clean.png',
  door: './assets/door_sprite.png',
  tower: './assets/tower_sheet_new.png',
  pistol: './assets/pistol.png',
  shotgun: './assets/shotgun.png',
  smg: './assets/smg.png',
  machinegun: './assets/machinigun.png',
  projectile: './assets/projetil.png',
  monster: './assets/monster2_clean.png',
  robot: './assets/ciborgue_clean.png',
  cyborgRanged: './assets/Ciborgue2_clean.png',
  tank: './assets/Tank_sheet_clean.png',
  droid: './assets/droid_sheet_clean.png',
  spiderMother: './assets/spider1_clean.png',
  spiderBaby: './assets/spider2_clean.png',
  healing: './assets/Cura_sheet_clean.png',
  torch: './assets/tocha_sheet_clean.png',
};

export type LoadedAssets = Partial<Record<AssetKey, HTMLImageElement>>;

export function loadAllAssets(onUpdate?: (assets: LoadedAssets) => void): Promise<LoadedAssets> {
  const assets: LoadedAssets = {};
  const entries = Object.entries(ASSET_URLS) as [AssetKey, string][];

  return Promise.all(
    entries.map(
      ([key, url]) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => {
            assets[key] = img;
            onUpdate?.({ ...assets });
            resolve();
          };
          img.onerror = () => {
            resolve();
          };
          img.src = url;
        }),
    ),
  ).then(() => assets);
}

// Exact AtlasTexture regions extracted from the Godot .tscn files
export const PLAYER_FRAMES: Rect[] = [
  { x: 0, y: 0, w: 256, h: 512 },
  { x: 256, y: 0, w: 256, h: 512 },
  { x: 512, y: 0, w: 256, h: 512 },
  { x: 768, y: 0, w: 256, h: 512 },
  { x: 0, y: 512, w: 256, h: 512 },
  { x: 256, y: 512, w: 256, h: 512 },
  { x: 512, y: 512, w: 256, h: 512 },
  { x: 768, y: 512, w: 256, h: 512 },
];

export const GENERATOR_HOT_FRAMES: Rect[] = [
  { x: 0, y: 0, w: 300, h: 448 },
  { x: 300, y: 0, w: 300, h: 448 },
  { x: 600, y: 0, w: 300, h: 448 },
  { x: 900, y: 0, w: 300, h: 448 },
];

export const GENERATOR_FREEZING_FRAMES: Rect[] = [
  { x: 0, y: 448, w: 300, h: 448 },
  { x: 300, y: 448, w: 300, h: 448 },
  { x: 600, y: 448, w: 300, h: 448 },
  { x: 900, y: 448, w: 300, h: 448 },
];

export const MONSTER_WALK_FRAMES: Rect[] = [
  { x: 0, y: 0, w: 160, h: 213 },
  { x: 160, y: 0, w: 160, h: 213 },
  { x: 320, y: 0, w: 160, h: 213 },
  { x: 480, y: 0, w: 160, h: 213 },
  { x: 0, y: 213, w: 160, h: 213 },
  { x: 160, y: 213, w: 160, h: 213 },
  { x: 320, y: 213, w: 160, h: 213 },
  { x: 480, y: 213, w: 160, h: 213 },
  { x: 0, y: 426, w: 160, h: 213 },
  { x: 160, y: 426, w: 160, h: 213 },
  { x: 320, y: 426, w: 160, h: 213 },
  { x: 480, y: 426, w: 160, h: 213 },
];

export const ROBOT_FRAMES: Rect[] = [
  { x: 0, y: 0, w: 256, h: 512 },
  { x: 256, y: 0, w: 256, h: 512 },
  { x: 512, y: 0, w: 256, h: 512 },
  { x: 0, y: 512, w: 256, h: 512 },
  { x: 768, y: 0, w: 256, h: 512 },
  { x: 256, y: 512, w: 256, h: 512 },
  { x: 512, y: 512, w: 256, h: 512 },
  { x: 768, y: 512, w: 256, h: 512 },
];

export const CYBORG_RANGED_IDLE_FRAME: Rect = { x: 0, y: 512, w: 256, h: 512 };
export const CYBORG_RANGED_SHOOT_FRAME: Rect = { x: 768, y: 0, w: 256, h: 512 };
export const CYBORG_RANGED_SHOT_FRAME: Rect = { x: 512, y: 0, w: 256, h: 512 };
export const CYBORG_RANGED_WALK_FRAMES: Rect[] = [
  { x: 0, y: 0, w: 256, h: 512 },
  { x: 256, y: 0, w: 256, h: 512 },
  { x: 0, y: 512, w: 256, h: 512 },
  { x: 256, y: 512, w: 256, h: 512 },
  { x: 512, y: 512, w: 256, h: 512 },
  { x: 768, y: 512, w: 256, h: 512 },
];

export const TANK_MOVE_FRAME: Rect = { x: 0, y: 0, w: 512, h: 341 };
export const TANK_FIRE_FRAME: Rect = { x: 512, y: 0, w: 512, h: 341 };
export const TANK_DEPLOY_FRAMES: Rect[] = [
  { x: 0, y: 341, w: 512, h: 341 },
  { x: 512, y: 341, w: 512, h: 341 },
  { x: 0, y: 682, w: 512, h: 341 },
  { x: 512, y: 682, w: 512, h: 341 },
];

export const DROID_WALK_FRAMES: Rect[] = [
  { x: 0, y: 0, w: 344, h: 768 },
  { x: 344, y: 0, w: 344, h: 768 },
];
export const DROID_SHOOT_FRAME: Rect = { x: 688, y: 0, w: 344, h: 768 };

export const SPIDER_MOTHER_FRAMES: Rect[] = [
  { x: 0, y: 0, w: 512, h: 512 },
  { x: 512, y: 0, w: 512, h: 512 },
  { x: 0, y: 512, w: 512, h: 512 },
  { x: 512, y: 512, w: 512, h: 512 },
];

export const SPIDER_BABY_FRAMES: Rect[] = [
  { x: 0, y: 0, w: 344, h: 768 },
  { x: 344, y: 0, w: 344, h: 768 },
  { x: 688, y: 0, w: 344, h: 768 },
  { x: 1032, y: 0, w: 344, h: 768 },
];

export const TOWER_IDLE_FRAME: Rect = { x: 0, y: 0, w: 344, h: 768 };
export const TOWER_FIRE_FRAMES: Rect[] = [
  { x: 344, y: 0, w: 344, h: 768 },
  { x: 688, y: 0, w: 344, h: 768 },
  { x: 1032, y: 0, w: 344, h: 768 },
];

export const HEALING_FRAMES: Rect[] = [
  { x: 0, y: 380, w: 171, h: 220 },
  { x: 171, y: 380, w: 170, h: 220 },
  { x: 341, y: 380, w: 171, h: 220 },
  { x: 512, y: 380, w: 171, h: 220 },
  { x: 683, y: 380, w: 170, h: 220 },
  { x: 853, y: 380, w: 171, h: 220 },
];

export const TORCH_FRAMES: Rect[] = [
  { x: 0, y: 380, w: 171, h: 200 },
  { x: 171, y: 380, w: 170, h: 200 },
  { x: 341, y: 380, w: 171, h: 200 },
  { x: 512, y: 380, w: 171, h: 200 },
  { x: 683, y: 380, w: 170, h: 200 },
  { x: 853, y: 380, w: 171, h: 200 },
];

export const BULLET_FRAME: Rect = { x: 20, y: 436, w: 140, h: 150 };
