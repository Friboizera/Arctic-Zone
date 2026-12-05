import { PerimeterGroupId, RunStats, Vec2, WeaponConfig, WeaponId } from './types';

export const CAMERA_ZOOM = 1.5;

export const GENERATOR_POS: Vec2 = { x: 576, y: 324 };
export const PLAYER_START_POS: Vec2 = { x: 576, y: 120 };
export const BACKGROUND_POS: Vec2 = { x: 576, y: 324 };
export const BACKGROUND_SCALE = 1.3;

export const PLAYER_MAX_SPEED = 180;
export const PLAYER_COLD_SPEED = 80;
export const PLAYER_MAX_HEALTH = 300;
export const PLAYER_MAX_TEMP = 100;
export const PLAYER_TEMP_REGEN_PER_SEC = 15;
export const PLAYER_TEMP_DRAIN_PER_SEC = 5;
export const PLAYER_FREEZE_DAMAGE = 5;
export const PLAYER_FREEZE_INTERVAL = 1.0;
export const PLAYER_MAGNET_RADIUS = 225;
export const PLAYER_WEAPON_MOUNT_OFFSET: Vec2 = { x: 0, y: 28 };
export const PLAYER_BACKSTEP_SPEED = 300;
export const PLAYER_BACKSTEP_DURATION = 0.32;

export const WALK_FRAME_OFFSETS: Vec2[] = [
  { x: 0, y: 0 },
  { x: 20, y: 0 },
  { x: 39, y: 0 },
  { x: 69, y: 0 },
  { x: 13, y: 160 },
  { x: 33, y: 160 },
  { x: 9, y: 160 },
  { x: 74, y: 160 },
];

export const WEAPON_WALK_BOB: number[] = [0.0, 1.2, 0.0, -1.2, 0.0, -1.2, 0.0, 1.2];

export const GENERATOR_MAX_HEALTH = 500;
export const GENERATOR_BASE_HEAT_RADIUS = 150;
export const GENERATOR_WALL_BONUS = 0.1;
export const GENERATOR_ALL_WALLS_BONUS = 0.2;

export const LOOT_LIFETIME_SECONDS = 10.0;
export const SMG_UNLOCK_TIME = 30.0;
export const MACHINEGUN_UNLOCK_TIME = 120.0;
export const SMG_DROP_END_TIME = 300.0;
export const SPECIAL_LOOT_CHANCE = 0.25;
export const WEAPON_SHARE_OF_SPECIAL = 0.5;
export const HEALING_SHARE_OF_NON_WEAPON = 0.5;

export const CRYSTAL_SPEED = 400;
export const HEALING_AMOUNT = 25;
export const TORCH_HEAT_AMOUNT = 20;

export const GATE_OPEN_DISTANCE = 60;
export const GATE_CLOSE_DISTANCE = 90;
export const WALL_MAX_HP = 200;
export const GATE_MAX_HP = 500;
export const TOWER_MAX_HP = 500;
export const TOWER_DETECTION_RANGE = 250;
export const TOWER_REBUILD_COST = 20;
export const TOWER_REBUILD_DURATION = 1.0;

export const WEAPONS: Record<WeaponId, WeaponConfig> = {
  pistol: {
    id: 'pistol',
    name: 'Pistol',
    fireRate: 0.4,
    bulletDamage: 15,
    bulletSpeed: 600,
    bulletLifetime: 0.9,
    projectileCount: 1,
    spreadAngleDegrees: 0,
    muzzleOffset: { x: 18, y: 0 },
    spriteKey: 'pistol',
    spriteScale: 0.12,
    spriteOffset: { x: -3, y: -6 },
  },
  shotgun: {
    id: 'shotgun',
    name: 'Shotgun',
    fireRate: 0.75,
    bulletDamage: 8,
    bulletSpeed: 420,
    bulletLifetime: 0.35,
    projectileCount: 9,
    spreadAngleDegrees: 8,
    muzzleOffset: { x: 30, y: 0 },
    spriteKey: 'shotgun',
    spriteScale: 0.16,
    spriteOffset: { x: -3, y: 0 },
  },
  smg: {
    id: 'smg',
    name: 'SMG',
    fireRate: 0.11,
    bulletDamage: 9,
    bulletSpeed: 600,
    bulletLifetime: 0.9,
    projectileCount: 1,
    spreadAngleDegrees: 0,
    muzzleOffset: { x: 32, y: 0 },
    spriteKey: 'smg',
    spriteScale: 0.16,
    spriteOffset: { x: -2, y: -5 },
  },
  machinegun: {
    id: 'machinegun',
    name: 'Machine Gun',
    fireRate: 0.055,
    bulletDamage: 7,
    bulletSpeed: 600,
    bulletLifetime: 0.9,
    projectileCount: 1,
    spreadAngleDegrees: 0,
    muzzleOffset: { x: 33, y: 0 },
    spriteKey: 'machinegun',
    spriteScale: 0.16,
    spriteOffset: { x: -2, y: -4 },
  },
  tower: {
    id: 'tower',
    name: 'Defense weapon',
    fireRate: 0.05,
    bulletDamage: 15,
    bulletSpeed: 600,
    bulletLifetime: 2.0,
    projectileCount: 1,
    spreadAngleDegrees: 0,
    muzzleOffset: { x: 12, y: 0 },
    spriteKey: null,
    spriteScale: 0.16,
    spriteOffset: { x: 0, y: 0 },
  },
};

export interface InitialSpawnerConfig {
  x: number;
  y: number;
  dirX: number;
  dirY: number;
}

export const INITIAL_SPAWNERS: InitialSpawnerConfig[] = [
  { x: -100, y: -150, dirX: 1, dirY: 1 },
  { x: 1252, y: -150, dirX: -1, dirY: 1 },
  { x: -100, y: 798, dirX: 1, dirY: -1 },
  { x: 1252, y: 798, dirX: -1, dirY: -1 },
  { x: 576, y: -350, dirX: 0, dirY: 1 },
  { x: 576, y: 998, dirX: 0, dirY: -1 },
];

export interface InitialBuildZoneConfig {
  x: number;
  y: number;
  buildCost: number;
  buildDuration: number;
  spawnPerimeterGroup: boolean;
  perimeterGroupId: PerimeterGroupId;
  perimeterDirection: Vec2;
  buildsTower: boolean;
}

export const INITIAL_BUILD_ZONES: InitialBuildZoneConfig[] = [
  {
    x: 370,
    y: 324,
    buildCost: 25,
    buildDuration: 1.0,
    spawnPerimeterGroup: true,
    perimeterGroupId: 'left',
    perimeterDirection: { x: 0, y: 1 },
    buildsTower: false,
  },
  {
    x: 576,
    y: 115,
    buildCost: 25,
    buildDuration: 1.0,
    spawnPerimeterGroup: true,
    perimeterGroupId: 'top',
    perimeterDirection: { x: 1, y: 0 },
    buildsTower: false,
  },
  {
    x: 780,
    y: 326,
    buildCost: 25,
    buildDuration: 1.0,
    spawnPerimeterGroup: true,
    perimeterGroupId: 'right',
    perimeterDirection: { x: 0, y: 1 },
    buildsTower: false,
  },
  {
    x: 576,
    y: 530,
    buildCost: 25,
    buildDuration: 1.0,
    spawnPerimeterGroup: true,
    perimeterGroupId: 'bottom',
    perimeterDirection: { x: 1, y: 0 },
    buildsTower: false,
  },
  {
    x: 326,
    y: 70,
    buildCost: 20,
    buildDuration: 1.0,
    spawnPerimeterGroup: false,
    perimeterGroupId: '',
    perimeterDirection: { x: 0, y: 1 },
    buildsTower: true,
  },
  {
    x: 824,
    y: 70,
    buildCost: 20,
    buildDuration: 1.0,
    spawnPerimeterGroup: false,
    perimeterGroupId: '',
    perimeterDirection: { x: 0, y: 1 },
    buildsTower: true,
  },
  {
    x: 326,
    y: 576,
    buildCost: 20,
    buildDuration: 1.0,
    spawnPerimeterGroup: false,
    perimeterGroupId: '',
    perimeterDirection: { x: 0, y: 1 },
    buildsTower: true,
  },
  {
    x: 824,
    y: 576,
    buildCost: 20,
    buildDuration: 1.0,
    spawnPerimeterGroup: false,
    perimeterGroupId: '',
    perimeterDirection: { x: 0, y: 1 },
    buildsTower: true,
  },
];

const LAST_RUN_STORAGE_KEY = 'arctic_zone_last_run';

export function loadLastRunStats(): RunStats | null {
  try {
    const raw = window.localStorage.getItem(LAST_RUN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<RunStats>;
    if (
      typeof parsed.survivalTimeSeconds === 'number' &&
      typeof parsed.enemiesKilled === 'number'
    ) {
      return {
        survivalTimeSeconds: Math.max(0, parsed.survivalTimeSeconds),
        enemiesKilled: Math.max(0, Math.floor(parsed.enemiesKilled)),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveLastRunStats(stats: RunStats): void {
  try {
    window.localStorage.setItem(LAST_RUN_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota or iframe restrictions
  }
}

export function formatElapsedTime(seconds: number): string {
  const totalSeconds = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
