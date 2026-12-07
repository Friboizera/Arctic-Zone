import { AssetKey, Rect } from './types';

export const ASSET_URLS: Record<AssetKey, string> = {
  background: './assets/fundo_arctic.png',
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
  monster2: './assets/monster_ice2_clean.png',
  robot: './assets/ciborgue_clean.png',
  cyborgRanged: './assets/Ciborgue2_clean.png',
  tank: './assets/Tank_sheet_clean.png',
  droid: './assets/droid_sheet_clean.png',
  droidJr: './assets/tank_ciborgue_jr.png',
  spiderMother: './assets/spider1_clean.png',
  spiderBaby: './assets/spider2_clean.png',
  spaceship1: './assets/spaceship1_clean.png',
  spaceship2: './assets/spaceship2_clean.png',
  airCyborg: './assets/air_cyborg_clean.png',
  scorpion1: './assets/scorpion1_clean.png',
  scorpion2: './assets/scorpion2_clean.png',
  simpleDrone: './assets/simple_drone_clean.png',
  healing: './assets/Cura_sheet_clean.png',
  torch: './assets/tocha_sheet_clean.png',
  weaponIcons: './assets/weapon_icons.png',
  pickupIcons: './assets/pickup_icons.png',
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

function buildRowFromXCuts(y: number, h: number, xCuts: number[], count?: number): Rect[] {
  const cols = count ?? xCuts.length - 1;
  const frames: Rect[] = [];
  for (let c = 0; c < cols; c++) {
    frames.push({ x: xCuts[c], y, w: xCuts[c + 1] - xCuts[c], h });
  }
  return frames;
}

// Player: 4 lines x 4 columns (1200x896) with exact non-overlapping row bands
const PLAYER_X = [0, 300, 600, 900, 1200];
export const PLAYER_DIR_FRAMES = {
  down: buildRowFromXCuts(19, 228, PLAYER_X),
  right: buildRowFromXCuts(247, 204, PLAYER_X),
  up: buildRowFromXCuts(451, 221, PLAYER_X),
  left: buildRowFromXCuts(672, 224, PLAYER_X),
};

export interface WeaponSpriteFrame extends Rect {
  pivotX: number;
  pivotY: number;
}

export interface WeaponAtlas {
  idle: WeaponSpriteFrame;
  fire: WeaponSpriteFrame[];
}

// 5 lines x 4 columns armored-arm weapon sheets with exact shoulder pivots
export const WEAPON_ATLAS: Record<'pistol' | 'shotgun' | 'smg' | 'machinegun', WeaponAtlas> = {
  pistol: {
    idle: { x: 34, y: 20, w: 266, h: 160, pivotX: 46, pivotY: 80 },
    fire: [
      { x: 611, y: 20, w: 306, h: 160, pivotX: 46, pivotY: 80 },
      { x: 924, y: 20, w: 266, h: 160, pivotX: 46, pivotY: 80 },
      { x: 926, y: 190, w: 266, h: 160, pivotX: 46, pivotY: 80 },
    ],
  },
  shotgun: {
    idle: { x: 35, y: 20, w: 268, h: 160, pivotX: 46, pivotY: 82 },
    fire: [
      { x: 612, y: 20, w: 318, h: 160, pivotX: 46, pivotY: 82 },
      { x: 327, y: 190, w: 268, h: 160, pivotX: 46, pivotY: 82 },
      { x: 631, y: 354, w: 294, h: 152, pivotX: 46, pivotY: 74 },
    ],
  },
  smg: {
    idle: { x: 51, y: 715, w: 264, h: 180, pivotX: 46, pivotY: 71 },
    fire: [
      { x: 327, y: 20, w: 290, h: 166, pivotX: 46, pivotY: 82 },
      { x: 612, y: 20, w: 315, h: 166, pivotX: 46, pivotY: 82 },
      { x: 324, y: 190, w: 300, h: 166, pivotX: 46, pivotY: 82 },
    ],
  },
  machinegun: {
    idle: { x: 28, y: 318, w: 295, h: 134, pivotX: 40, pivotY: 52 },
    fire: [
      { x: 375, y: 10, w: 334, h: 144, pivotX: 40, pivotY: 68 },
      { x: 706, y: 4, w: 349, h: 150, pivotX: 40, pivotY: 74 },
      { x: 27, y: 155, w: 350, h: 158, pivotX: 40, pivotY: 69 },
    ],
  },
};

// Weapon drop icons on ground (weapon_icons.png 900x320, 1x3: Shotgun, SMG, Machine Gun)
export const WEAPON_DROP_ICONS: Record<'shotgun' | 'smg' | 'machinegun', Rect> = {
  shotgun: { x: 0, y: 0, w: 308, h: 320 },
  smg: { x: 308, y: 0, w: 278, h: 320 },
  machinegun: { x: 586, y: 0, w: 314, h: 320 },
};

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

// Wall & Gate sprite sheet (wall_clean.png 688x384 tight crop + door_sprite.png 1200x900, 5x4)
export const WALL_FRAME: Rect = { x: 136, y: 60, w: 419, h: 269 };
export const WALL_DAMAGED_FRAME: Rect = { x: 623, y: 31, w: 247, h: 145 };
export const DOOR_OPEN_FRAMES: Rect[] = buildRowFromXCuts(188, 180, [0, 310, 600, 889, 1200]);
export const WALL_DESTROY_FRAMES: Rect[] = buildRowFromXCuts(541, 170, [0, 313, 601, 898, 1200]);
export const GATE_DESTROY_FRAMES: Rect[] = buildRowFromXCuts(711, 189, [0, 314, 606, 902, 1200]);

// Defense Tower (tower_sheet_new.png 1200x900, 4x4)
export const TOWER_IDLE_FRAME: Rect = { x: 313, y: 660, w: 288, h: 240 };
export const TOWER_FIRE_DOWN_RIGHT: Rect[] = buildRowFromXCuts(0, 237, [0, 335, 576, 924, 1200]);
export const TOWER_FIRE_RIGHT: Rect[] = buildRowFromXCuts(237, 206, [0, 310, 612, 916, 1200]);
export const TOWER_FIRE_UP_RIGHT: Rect[] = buildRowFromXCuts(443, 217, [0, 305, 597, 891, 1200]);
export const TOWER_DESTROY_FRAMES: Rect[] = [
  { x: 601, y: 660, w: 289, h: 240 },
  { x: 890, y: 660, w: 310, h: 240 },
];

// Monster 1: 5 lines x 4 columns (1200x900)
const MONSTER_X_STD = [0, 300, 600, 900, 1200];
const MONSTER_X_R3 = [0, 300, 600, 882, 1200];
const MONSTER_X_R4 = [0, 300, 602, 892, 1200];
export const MONSTER_DIR_WALK = {
  down: buildRowFromXCuts(0, 185, MONSTER_X_STD, 3),
  right: buildRowFromXCuts(185, 180, MONSTER_X_STD, 3),
  up: buildRowFromXCuts(365, 175, MONSTER_X_STD, 3),
  left: buildRowFromXCuts(540, 180, MONSTER_X_R3, 3),
};
export const MONSTER_DIR_ATTACK = {
  down: { x: 900, y: 0, w: 300, h: 185 },
  right: { x: 900, y: 185, w: 300, h: 180 },
  up: { x: 897, y: 365, w: 303, h: 175 },
  left: { x: 882, y: 540, w: 318, h: 180 },
};
export const MONSTER_DEATH_FRAMES: Rect[] = buildRowFromXCuts(720, 180, MONSTER_X_R4, 4);

// Droid 1 / Ciborgue 1 (droid_sheet_clean.png from droid1.jfif: 1200x1608, 8x4)
export const DROID_DIR_WALK = {
  down: [
    { x: 54, y: 38, w: 196, h: 198 },
    { x: 359, y: 38, w: 196, h: 198 },
    { x: 667, y: 38, w: 196, h: 198 },
    { x: 961, y: 38, w: 196, h: 198 },
  ],
  right: [
    { x: 67, y: 249, w: 176, h: 177 },
    { x: 366, y: 249, w: 176, h: 177 },
    { x: 684, y: 249, w: 176, h: 177 },
    { x: 979, y: 249, w: 176, h: 177 },
  ],
  up: [
    { x: 63, y: 440, w: 160, h: 175 },
    { x: 364, y: 440, w: 160, h: 175 },
    { x: 675, y: 440, w: 160, h: 175 },
    { x: 969, y: 440, w: 160, h: 175 },
  ],
  left: [
    { x: 67, y: 623, w: 140, h: 177 },
    { x: 372, y: 623, w: 140, h: 177 },
    { x: 677, y: 623, w: 140, h: 177 },
    { x: 976, y: 623, w: 140, h: 177 },
  ],
};
export const DROID_DIR_SHOOT = {
  down: { x: 54, y: 38, w: 196, h: 198 },
  right: { x: 672, y: 812, w: 236, h: 184 },
  up: { x: 68, y: 998, w: 182, h: 184 },
  left: { x: 10, y: 1198, w: 238, h: 182 },
};
export const DROID_SHOOT_RIGHT_FRAMES: Rect[] = [
  { x: 375, y: 812, w: 234, h: 184 },
  { x: 672, y: 812, w: 236, h: 184 },
  { x: 976, y: 812, w: 224, h: 184 },
];
export const DROID_SHOOT_LEFT_FRAMES: Rect[] = [
  { x: 10, y: 1198, w: 238, h: 182 },
  { x: 598, y: 1198, w: 264, h: 182 },
];
export const DROID_DEATH_FRAMES: Rect[] = [
  { x: 42, y: 1378, w: 230, h: 222 },
  { x: 342, y: 1378, w: 242, h: 222 },
  { x: 646, y: 1378, w: 214, h: 222 },
  { x: 938, y: 1378, w: 226, h: 222 },
];

// Ciborgue 2 (Ciborgue2_clean.png 1200x900, 5x4)
export const CYBORG_RANGED_IDLE_FRAME: Rect = { x: 302, y: 203, w: 292, h: 160 };
export const CYBORG_RANGED_WALK_SIDE: Rect[] = [
  { x: 0, y: 0, w: 300, h: 203 },
  { x: 300, y: 0, w: 300, h: 203 },
  { x: 0, y: 203, w: 302, h: 160 },
  { x: 302, y: 203, w: 292, h: 160 },
];
export const CYBORG_RANGED_WALK_UP: Rect[] = buildRowFromXCuts(363, 176, [0, 300, 600, 900, 1200]);
export const CYBORG_RANGED_AIM_DOWN: Rect = { x: 900, y: 539, w: 300, h: 168 };
export const CYBORG_RANGED_AIM_UP: Rect = { x: 600, y: 363, w: 300, h: 176 };
export const CYBORG_RANGED_SHOOT_FRAMES: Rect[] = [
  { x: 594, y: 203, w: 313, h: 160 },
  { x: 907, y: 203, w: 293, h: 160 },
];
export const CYBORG_RANGED_DEATH_FRAMES: Rect[] = buildRowFromXCuts(707, 193, [0, 296, 623, 885, 1200]);

// Tank (Tank_sheet_clean.png 1200x900, 4x4)
export const TANK_MOVE_FRAMES: Rect[] = buildRowFromXCuts(0, 238, [0, 310, 599, 889, 1200]);
export const TANK_FIRE_FRAMES: Rect[] = buildRowFromXCuts(238, 218, [0, 310, 600, 901, 1200]);
export const TANK_DEPLOY_FRAMES: Rect[] = buildRowFromXCuts(456, 206, [0, 317, 603, 892, 1200]);
export const TANK_DEATH_FRAMES: Rect[] = buildRowFromXCuts(662, 238, [0, 319, 614, 901, 1200]);

// Tank Ciborgue JR (tank_ciborgue_jr.png 1200x900, 6 rows - tightly centered per frame)
export const DROID_JR_EMERGE_FRAMES: Rect[] = [
  { x: 672, y: 44, w: 142, h: 130 },
  { x: 962, y: 44, w: 142, h: 130 },
];
export const DROID_JR_WALK_SIDE: Rect[] = [
  { x: 93, y: 600, w: 120, h: 126 },
  { x: 415, y: 600, w: 120, h: 126 },
  { x: 678, y: 600, w: 120, h: 126 },
  { x: 986, y: 600, w: 120, h: 126 },
];
export const DROID_JR_WALK_UP: Rect[] = [
  { x: 93, y: 454, w: 92, h: 136 },
  { x: 411, y: 454, w: 92, h: 136 },
  { x: 681, y: 454, w: 92, h: 136 },
  { x: 986, y: 454, w: 92, h: 136 },
];
export const DROID_JR_AIM_DOWN: Rect = { x: 112, y: 185, w: 102, h: 128 };
export const DROID_JR_SHOOT_FRAMES: Rect[] = [
  { x: 104, y: 319, w: 150, h: 120 },
  { x: 416, y: 319, w: 150, h: 120 },
  { x: 693, y: 319, w: 150, h: 120 },
  { x: 984, y: 319, w: 160, h: 120 },
];
export const DROID_JR_DEATH_FRAMES: Rect[] = buildRowFromXCuts(
  728,
  172,
  [0, 217, 405, 599, 796, 976, 1200],
);

// Spider Mother (spider1_clean.png 1200x900, 6x4)
export const SPIDER_MOTHER_WALK_SIDE: Rect[] = buildRowFromXCuts(0, 175, [0, 310, 602, 886], 3);
export const SPIDER_MOTHER_WALK_UP: Rect[] = buildRowFromXCuts(325, 122, [0, 304, 600, 893, 1200]);
export const SPIDER_MOTHER_ATTACK_FRAMES: Rect[] = [
  { x: 602, y: 175, w: 290, h: 150 },
  { x: 892, y: 175, w: 308, h: 150 },
  { x: 877, y: 447, w: 323, h: 153 },
];
export const SPIDER_MOTHER_EGG_FRAMES: Rect[] = buildRowFromXCuts(600, 138, [0, 305, 600, 890, 1200]);
export const SPIDER_MOTHER_DEATH_FRAMES: Rect[] = buildRowFromXCuts(738, 162, [0, 312, 596, 893, 1200]);

// Spider Baby (spider2_clean.png 1200x900, 6x6)
export const SPIDER_BABY_HATCH_FRAMES: Rect[] = buildRowFromXCuts(
  0,
  186,
  [0, 232, 415, 607, 807, 987, 1200],
);
export const SPIDER_BABY_WALK_SIDE: Rect[] = buildRowFromXCuts(330, 146, [0, 223, 416, 601, 783], 4);
export const SPIDER_BABY_WALK_UP: Rect[] = buildRowFromXCuts(476, 126, [222, 414, 604, 787, 982, 1200]);
export const SPIDER_BABY_ATTACK_FRAMES: Rect[] = [
  { x: 783, y: 330, w: 194, h: 146 },
  { x: 977, y: 330, w: 223, h: 146 },
];
export const SPIDER_BABY_DEATH_FRAMES: Rect[] = buildRowFromXCuts(
  739,
  161,
  [0, 231, 416, 604, 783, 985, 1200],
);

// Pickup Icons (pickup_icons.png 1000x748, 3x4: L1 Medkit, L2 Torch, L3 Crystal)
export const HEALING_FRAMES: Rect[] = buildRowFromXCuts(0, 253, [0, 253, 497, 747, 1000]);
export const TORCH_FRAMES: Rect[] = buildRowFromXCuts(253, 246, [0, 265, 509, 756, 1000]);
export const CRYSTAL_FRAMES: Rect[] = buildRowFromXCuts(499, 249, [0, 248, 498, 746, 1000]);

export const BULLET_FRAME: Rect = { x: 20, y: 436, w: 140, h: 150 };

// Monster 2 (monster_ice2_clean.png 1200x896, 5x5)
export const MONSTER2_WALK_SIDE: Rect[] = buildRowFromXCuts(194, 159, [0, 211, 447, 680, 920, 1200]);
export const MONSTER2_WALK_UP: Rect[] = buildRowFromXCuts(353, 170, [0, 203, 440, 680, 920, 1200]);
export const MONSTER2_WALK_DOWN: Rect[] = buildRowFromXCuts(720, 176, [0, 200, 440, 680], 3);
export const MONSTER2_LEAP_AIR: Rect[] = [
  { x: 0, y: 0, w: 223, h: 194 },
  { x: 0, y: 523, w: 239, h: 197 },
  { x: 239, y: 523, w: 219, h: 197 },
  { x: 458, y: 523, w: 222, h: 197 },
];
export const MONSTER2_SLAM_FRAMES: Rect[] = [
  { x: 934, y: 0, w: 266, h: 194 },
  { x: 680, y: 523, w: 250, h: 197 },
  { x: 930, y: 523, w: 270, h: 197 },
];
export const MONSTER2_DEATH_FRAMES: Rect[] = [
  { x: 440, y: 720, w: 240, h: 176 },
  { x: 680, y: 720, w: 240, h: 176 },
  { x: 920, y: 720, w: 280, h: 176 },
];

// Spaceship Sheet 1 (spaceship1_clean.png 1200x896, 4x4)
export const SHIP1_DIAG_FRAMES: Rect[] = buildRowFromXCuts(0, 227, [0, 293, 587, 882, 1200]);
export const SHIP1_SIDE_FRAMES: Rect[] = buildRowFromXCuts(227, 186, [0, 292, 588, 883, 1200]);
export const SHIP1_UP_FRAMES: Rect[] = buildRowFromXCuts(413, 224, [0, 292, 588, 884, 1200]);
export const SHIP1_DOWN_FRAMES: Rect[] = buildRowFromXCuts(637, 259, [0, 291, 587, 883, 1200]);

// Spaceship Sheet 2 (spaceship2_clean.png 1200x896, 4x4)
export const SHIP2_FIRE_DIAG: Rect[] = [
  { x: 0, y: 226, w: 327, h: 221 },
  { x: 327, y: 226, w: 284, h: 221 },
];
export const SHIP2_FIRE_SIDE: Rect[] = [
  { x: 611, y: 226, w: 292, h: 221 },
  { x: 903, y: 226, w: 297, h: 221 },
];
export const SHIP2_DEPLOY_BAY: Rect[] = buildRowFromXCuts(447, 223, [0, 302, 595, 887, 1200]);
export const SHIP2_DEPLOY_MAIN: Rect[] = buildRowFromXCuts(670, 226, [0, 302, 595, 886, 1200]);

// Air Cyborg (air_cyborg_clean.png 1376x768, 5x7 - tightly centered per frame to eliminate jitter)
export const AIR_CYBORG_LAND_FRAMES: Rect[] = [
  { x: 25, y: 12, w: 148, h: 152 },
  { x: 211, y: 12, w: 148, h: 152 },
  { x: 405, y: 12, w: 148, h: 152 },
];
export const AIR_CYBORG_FLY_SIDE: Rect[] = [
  { x: 18, y: 173, w: 156, h: 144 },
  { x: 395, y: 173, w: 156, h: 144 },
  { x: 802, y: 173, w: 156, h: 144 },
  { x: 991, y: 173, w: 156, h: 144 },
  { x: 1179, y: 173, w: 156, h: 144 },
];
// 4 smooth, pixel-centered back-view hover/flight frames (Row 0 cols 3..6)
export const AIR_CYBORG_FLY_UP: Rect[] = [
  { x: 625, y: 25, w: 128, h: 138 },
  { x: 822, y: 25, w: 128, h: 138 },
  { x: 1023, y: 25, w: 128, h: 138 },
  { x: 1212, y: 25, w: 128, h: 138 },
];
export const AIR_CYBORG_AIM_DOWN: Rect = { x: 25, y: 12, w: 148, h: 152 };
export const AIR_CYBORG_AIM_UP: Rect = { x: 1023, y: 25, w: 128, h: 138 };
export const AIR_CYBORG_SHOOT_SIDE: Rect[] = [
  { x: 24, y: 328, w: 188, h: 144 },
  { x: 402, y: 328, w: 188, h: 144 },
  { x: 604, y: 328, w: 192, h: 144 },
  { x: 812, y: 328, w: 190, h: 144 },
  { x: 1005, y: 328, w: 188, h: 144 },
  { x: 1188, y: 328, w: 188, h: 144 },
];
export const AIR_CYBORG_SHOOT_UP: Rect = { x: 1023, y: 25, w: 128, h: 138 };
export const AIR_CYBORG_MISSILE_FRAMES: Rect[] = [
  { x: 35, y: 474, w: 194, h: 148 },
  { x: 224, y: 474, w: 194, h: 148 },
  { x: 420, y: 474, w: 194, h: 148 },
  { x: 615, y: 474, w: 194, h: 148 },
  { x: 809, y: 474, w: 194, h: 148 },
  { x: 1008, y: 474, w: 194, h: 148 },
  { x: 1182, y: 474, w: 194, h: 148 },
];
export const AIR_CYBORG_DEATH_FRAMES: Rect[] = [
  { x: 22, y: 632, w: 164, h: 136 },
  { x: 210, y: 632, w: 164, h: 136 },
  { x: 405, y: 632, w: 164, h: 136 },
  { x: 600, y: 632, w: 164, h: 136 },
  { x: 802, y: 632, w: 164, h: 136 },
  { x: 1000, y: 632, w: 168, h: 136 },
];

// Scorpion Drone Sheet 1 (scorpion1_clean.png 1200x896, 4x4)
export const SCORPION_BALL_FRAME: Rect = { x: 0, y: 0, w: 260, h: 231 };
export const SCORPION_UNFOLD_FRAMES: Rect[] = buildRowFromXCuts(0, 231, [0, 260, 560, 860, 1200]);
export const SCORPION_WALK_SIDE: Rect[] = buildRowFromXCuts(231, 210, [0, 279, 581, 883, 1200]);
export const SCORPION_WALK_UP: Rect[] = buildRowFromXCuts(441, 216, [0, 260, 583, 860, 1200]);
export const SCORPION_WALK_DOWN: Rect[] = buildRowFromXCuts(657, 239, [0, 283, 580, 882, 1200]);

// Scorpion Drone Sheet 2 (scorpion2_clean.png 1200x896, 4x4)
export const SCORPION_CLAW_DIAG: Rect[] = buildRowFromXCuts(0, 252, [0, 300, 590, 908, 1200]);
export const SCORPION_CLAW_SIDE: Rect[] = buildRowFromXCuts(252, 186, [0, 290, 578, 910, 1200]);
export const SCORPION_TAIL_LASER: Rect[] = buildRowFromXCuts(438, 234, [0, 301, 626, 872, 1200]);
export const SCORPION_DEATH_FRAMES: Rect[] = buildRowFromXCuts(672, 224, [0, 301, 580, 893, 1200]);

// Simple Flying Drone (simple_drone_clean.png 1200x896, 5x4)
export const SIMPLE_DRONE_FLY_RIGHT: Rect[] = buildRowFromXCuts(0, 201, [0, 268, 560, 860, 1200]);
export const SIMPLE_DRONE_FLY_LEFT: Rect[] = [
  { x: 0, y: 201, w: 268, h: 155 },
  { x: 268, y: 201, w: 295, h: 155 },
];
export const SIMPLE_DRONE_FLY_UP: Rect[] = [
  { x: 563, y: 201, w: 297, h: 155 },
  { x: 860, y: 201, w: 340, h: 155 },
];
export const SIMPLE_DRONE_SHOOT_RIGHT: Rect[] = buildRowFromXCuts(356, 180, [0, 267, 608, 912, 1200]);
export const SIMPLE_DRONE_SHOOT_LEFT: Rect[] = buildRowFromXCuts(536, 146, [0, 264, 562, 860, 1200]);
export const SIMPLE_DRONE_DEATH_FRAMES: Rect[] = buildRowFromXCuts(682, 214, [0, 266, 562, 860, 1200]);
