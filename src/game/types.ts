export type WeaponId = 'pistol' | 'shotgun' | 'smg' | 'machinegun' | 'tower';

export type EnemyType =
  | 'monster'
  | 'robot'
  | 'cyborg_ranged'
  | 'spider_mother'
  | 'spider_baby'
  | 'tank'
  | 'droid';

export type LootType = 'crystal' | 'weapon_crate' | 'healing' | 'torch';

export type PerimeterGroupId = '' | 'left' | 'top' | 'right' | 'bottom';

export interface Vec2 {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface WeaponConfig {
  id: WeaponId;
  name: string;
  fireRate: number;
  bulletDamage: number;
  bulletSpeed: number;
  bulletLifetime: number;
  projectileCount: number;
  spreadAngleDegrees: number;
  muzzleOffset: Vec2;
  spriteKey: AssetKey | null;
  spriteScale: number;
  spriteOffset: Vec2;
}

export type AssetKey =
  | 'background'
  | 'player'
  | 'generator'
  | 'buildZone'
  | 'wall'
  | 'door'
  | 'tower'
  | 'pistol'
  | 'shotgun'
  | 'smg'
  | 'machinegun'
  | 'projectile'
  | 'monster'
  | 'robot'
  | 'cyborgRanged'
  | 'tank'
  | 'droid'
  | 'spiderMother'
  | 'spiderBaby'
  | 'healing'
  | 'torch';

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  health: number;
  maxHealth: number;
  temp: number;
  maxTemp: number;
  crystals: number;
  weaponId: WeaponId;
  shootCooldown: number;
  weaponFireAnimTimer: number;
  aimAngle: number;
  flipH: boolean;
  isWalking: boolean;
  walkAnimTime: number;
  isInHeatZone: boolean;
  freezeDamageTimer: number;
  damageFlashTimer: number;
  backstepDir: Vec2;
  backstepTimer: number;
  clearanceBodyId: number | null;
  clearanceTimeout: number;
}

export interface GeneratorState {
  x: number;
  y: number;
  health: number;
  maxHealth: number;
  baseHeatRadius: number;
  currentHeatRadius: number;
  completedWalls: number;
  animTime: number;
  flashTimer: number;
  flashColor: string;
}

export interface BuildZoneEntity {
  id: number;
  x: number;
  y: number;
  rotation: number;
  buildCost: number;
  buildDuration: number;
  buildProgress: number;
  isBuilt: boolean;
  isGate: boolean;
  isGateOpen: boolean;
  doorFrame: number;
  doorAnimTimer: number;
  doorAnimQueue: number[];
  hp: number;
  maxHp: number;
  spawnPerimeterGroup: boolean;
  perimeterGroupId: PerimeterGroupId;
  perimeterDirection: Vec2;
  perimeterSpacing: number;
  perimeterSegmentCount: number;
  buildsTower: boolean;
  hitFlashTimer: number;
}

export interface DefenseTowerEntity {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  detectionRange: number;
  rebuildCost: number;
  rebuildDuration: number;
  shootCooldown: number;
  aimAngle: number;
  isFiring: boolean;
  animTime: number;
  hitFlashTimer: number;
}

export type CyborgBehaviorState = 'approach' | 'burst' | 'reposition';

export interface EnemyEntity {
  id: number;
  type: EnemyType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  hp: number;
  maxHp: number;
  speed: number;
  flipH: boolean;
  animTime: number;
  hitFlashTimer: number;
  // Monster & Robot
  wallAttackTimer: number;
  // Ranged Cyborg
  behaviorState: CyborgBehaviorState;
  shotsRemaining: number;
  shotTimer: number;
  repositionTimer: number;
  repositionSide: number;
  // Spider Mother
  eggTimer: number;
  // Tank
  cannonTimer: number;
  cannonAnimTimer: number;
  deploymentTimer: number;
  deploymentSpawnTimer: number;
  deployedDroids: number;
  isDeploying: boolean;
  deployAnimTime: number;
  // Droid
  fireTimer: number;
  shootAnimTimer: number;
}

export interface ProjectileEntity {
  id: number;
  owner: 'player' | 'tower' | 'cyborg' | 'tank' | 'droid';
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  damage: number;
  lifetime: number;
  radius: number;
}

export interface LootEntity {
  id: number;
  type: LootType;
  x: number;
  y: number;
  lifetime: number;
  animTime: number;
  magnetized: boolean;
  weaponId?: WeaponId;
}

export interface DeathParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
}

export interface SnowParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  layer: 'far' | 'near';
}

export interface SpawnerState {
  x: number;
  y: number;
  regionW: number;
  regionH: number;
  dirX: number;
  dirY: number;
  interval: number;
  timer: number;
}

export interface HudSnapshot {
  playerHp: number;
  playerMaxHp: number;
  generatorHp: number;
  generatorMaxHp: number;
  temperature: number;
  crystals: number;
  weaponName: string;
  survivalTimeSeconds: number;
  enemiesKilled: number;
  completedWalls: number;
  touchModeActive: boolean;
  gameOver: boolean;
  gameOverMessage: string;
}

export interface RunStats {
  survivalTimeSeconds: number;
  enemiesKilled: number;
}
