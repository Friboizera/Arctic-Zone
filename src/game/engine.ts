import { LoadedAssets } from './assets';
import {
  CAMERA_ZOOM,
  CRYSTAL_SPEED,
  GATE_CLOSE_DISTANCE,
  GATE_MAX_HP,
  GATE_OPEN_DISTANCE,
  GENERATOR_ALL_WALLS_BONUS,
  GENERATOR_BASE_HEAT_RADIUS,
  GENERATOR_MAX_HEALTH,
  GENERATOR_POS,
  GENERATOR_WALL_BONUS,
  HEALING_AMOUNT,
  HEALING_SHARE_OF_NON_WEAPON,
  INITIAL_BUILD_ZONES,
  INITIAL_SPAWNERS,
  LOOT_LIFETIME_SECONDS,
  MACHINEGUN_UNLOCK_TIME,
  PLAYER_BACKSTEP_DURATION,
  PLAYER_BACKSTEP_SPEED,
  PLAYER_COLD_SPEED,
  PLAYER_FREEZE_DAMAGE,
  PLAYER_FREEZE_INTERVAL,
  PLAYER_MAGNET_RADIUS,
  PLAYER_MAX_HEALTH,
  PLAYER_MAX_SPEED,
  PLAYER_MAX_TEMP,
  PLAYER_START_POS,
  PLAYER_TEMP_DRAIN_PER_SEC,
  PLAYER_TEMP_REGEN_PER_SEC,
  PLAYER_WEAPON_MOUNT_OFFSET,
  SMG_DROP_END_TIME,
  SMG_UNLOCK_TIME,
  SPECIAL_LOOT_CHANCE,
  TORCH_HEAT_AMOUNT,
  TOWER_DETECTION_RANGE,
  TOWER_MAX_HP,
  TOWER_REBUILD_COST,
  TOWER_REBUILD_DURATION,
  WALL_MAX_HP,
  WEAPON_SHARE_OF_SPECIAL,
  WEAPONS,
  saveLastRunStats,
} from './constants';
import { renderGame } from './renderer';
import {
  BuildZoneEntity,
  DeathAnimEntity,
  DeathParticle,
  DefenseTowerEntity,
  EnemyEntity,
  EnemyType,
  FacingDir,
  GeneratorState,
  HudSnapshot,
  LootEntity,
  PerimeterGroupId,
  PlayerState,
  ProjectileEntity,
  SnowParticle,
  SpawnerState,
  Vec2,
  WeaponId,
} from './types';

interface SolidBox {
  id: number;
  kind: 'generator' | 'tower' | 'build_zone';
  x: number;
  y: number;
  hw: number;
  hh: number;
  ref?: BuildZoneEntity | DefenseTowerEntity;
}

const PERIMETER_GROUP_IDS: PerimeterGroupId[] = ['left', 'top', 'right', 'bottom'];
const TOUCH_DEADZONE = 0.16;

function aabbOverlap(
  ax: number,
  ay: number,
  ahw: number,
  ahh: number,
  bx: number,
  by: number,
  bhw: number,
  bhh: number,
): boolean {
  return Math.abs(ax - bx) < ahw + bhw && Math.abs(ay - by) < ahh + bhh;
}

function vectorToFacingDir(dx: number, dy: number): FacingDir {
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0 ? 'right' : 'left';
  }
  return dy >= 0 ? 'down' : 'up';
}

function vectorToFacingDirStable(current: FacingDir, dx: number, dy: number): FacingDir {
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  // Require a 28% directional margin before switching between horizontal and vertical facing
  if (current === 'up' || current === 'down') {
    if (ax > ay * 1.28) {
      return dx >= 0 ? 'right' : 'left';
    }
    return dy >= 0 ? 'down' : 'up';
  }
  if (ay > ax * 1.28) {
    return dy >= 0 ? 'down' : 'up';
  }
  return dx >= 0 ? 'right' : 'left';
}

function getEnemyHalfExtents(type: EnemyType): { hw: number; hh: number; yOff: number } {
  switch (type) {
    case 'monster':
      return { hw: 18, hh: 18, yOff: 0 };
    case 'monster2':
      return { hw: 19, hh: 19, yOff: 0 };
    case 'robot':
      return { hw: 20, hh: 24, yOff: 0 };
    case 'cyborg_ranged':
      return { hw: 13.5, hh: 15, yOff: 8 };
    case 'tank':
      return { hw: 32, hh: 24, yOff: 0 };
    case 'droid':
      return { hw: 7, hh: 7, yOff: 0 };
    case 'spider_mother':
      return { hw: 21, hh: 21, yOff: 0 };
    case 'spider_baby':
      return { hw: 9, hh: 9, yOff: 0 };
    case 'spaceship':
      return { hw: 52, hh: 36, yOff: 0 };
    case 'air_cyborg':
      return { hw: 18, hh: 20, yOff: 0 };
    case 'scorpion_drone':
      return { hw: 13, hh: 11, yOff: 0 };
    case 'simple_drone':
      return { hw: 10, hh: 10, yOff: 0 };
  }
}

export class ArcticGameEngine {
  private nextId = 1;
  private monsterSpawnCounter = 0;
  private width = 1280;
  private height = 720;

  public assets: LoadedAssets = {};
  private keys = new Set<string>();
  private mouseScreenX = 0;
  private mouseScreenY = 0;
  private mouseDown = false;

  // Touch state (matching MobileControls.gd)
  private touchModeActive = false;
  private movementFingerId: number | null = null;
  private aimFingerId: number | null = null;
  private movementHomeCenter: Vec2 = { x: 120, y: 580 };
  private movementCenter: Vec2 = { x: 120, y: 580 };
  private movementVector: Vec2 = { x: 0, y: 0 };
  private aimTouchPos: Vec2 = { x: 0, y: 0 };
  private stickRadius = 72;
  private knobRadius = 30;

  // Camera shake
  private shakeIntensity = 0;
  private shakeTimer = 0;
  private shakeOffsetX = 0;
  private shakeOffsetY = 0;

  // Run state
  private survivalTimeSeconds = 0;
  private enemiesKilled = 0;
  private gameOver = false;
  private gameOverMessage = '';
  private gameOverRecorded = false;
  private elapsedTime = 0;

  // Entities
  private player!: PlayerState;
  private generator!: GeneratorState;
  private buildZones: BuildZoneEntity[] = [];
  private towers: DefenseTowerEntity[] = [];
  private enemies: EnemyEntity[] = [];
  private projectiles: ProjectileEntity[] = [];
  private loots: LootEntity[] = [];
  private deathAnims: DeathAnimEntity[] = [];
  private deathParticles: DeathParticle[] = [];
  private snowParticles: SnowParticle[] = [];
  private spawners: SpawnerState[] = [];

  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private hudThrottleTimer = 0;

  constructor(onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.onHudUpdate = onHudUpdate;
    this.touchModeActive =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0);
    this.reset();
  }

  public setAssets(assets: LoadedAssets): void {
    this.assets = assets;
  }

  public resize(width: number, height: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    const shortest = Math.min(this.width, this.height);
    this.stickRadius = Math.max(44, shortest * 0.12);
    this.knobRadius = this.stickRadius * 0.42;
    const inset = this.stickRadius * 1.55;
    this.movementHomeCenter = { x: inset, y: this.height - inset };
    if (this.movementFingerId === null) {
      this.movementCenter = { ...this.movementHomeCenter };
    }
  }

  public reset(): void {
    this.nextId = 1;
    this.monsterSpawnCounter = 0;
    this.survivalTimeSeconds = 0;
    this.enemiesKilled = 0;
    this.gameOver = false;
    this.gameOverMessage = '';
    this.gameOverRecorded = false;
    this.elapsedTime = 0;
    this.shakeIntensity = 0;
    this.shakeTimer = 0;
    this.shakeOffsetX = 0;
    this.shakeOffsetY = 0;

    this.player = {
      x: PLAYER_START_POS.x,
      y: PLAYER_START_POS.y,
      vx: 0,
      vy: 0,
      health: PLAYER_MAX_HEALTH,
      maxHealth: PLAYER_MAX_HEALTH,
      temp: PLAYER_MAX_TEMP,
      maxTemp: PLAYER_MAX_TEMP,
      crystals: 0,
      weaponId: 'pistol',
      shootCooldown: 0,
      weaponFireAnimTimer: 0,
      aimAngle: 0,
      flipH: false,
      isWalking: false,
      walkAnimTime: 0,
      isInHeatZone: false,
      freezeDamageTimer: 0,
      damageFlashTimer: 0,
      backstepDir: { x: 0, y: 0 },
      backstepTimer: 0,
      clearanceBodyId: null,
      clearanceTimeout: 0,
    };

    this.generator = {
      x: GENERATOR_POS.x,
      y: GENERATOR_POS.y,
      health: GENERATOR_MAX_HEALTH,
      maxHealth: GENERATOR_MAX_HEALTH,
      baseHeatRadius: GENERATOR_BASE_HEAT_RADIUS,
      currentHeatRadius: GENERATOR_BASE_HEAT_RADIUS,
      completedWalls: 0,
      animTime: 0,
      flashTimer: 0,
      flashColor: '#ef4444',
    };

    this.buildZones = INITIAL_BUILD_ZONES.map((cfg) => ({
      id: this.nextId++,
      x: cfg.x,
      y: cfg.y,
      rotation: 0,
      buildCost: cfg.buildCost,
      buildDuration: cfg.buildDuration,
      buildProgress: 0,
      isBuilt: false,
      isGate: false,
      isGateOpen: false,
      doorFrame: 0,
      doorAnimTimer: 0,
      doorAnimQueue: [],
      hp: WALL_MAX_HP,
      maxHp: WALL_MAX_HP,
      spawnPerimeterGroup: cfg.spawnPerimeterGroup,
      perimeterGroupId: cfg.perimeterGroupId,
      perimeterDirection: { ...cfg.perimeterDirection },
      perimeterSpacing: 48,
      perimeterSegmentCount: 9,
      buildsTower: cfg.buildsTower,
      hitFlashTimer: 0,
    }));

    this.towers = [];
    this.enemies = [];
    this.projectiles = [];
    this.loots = [];
    this.deathAnims = [];
    this.deathParticles = [];

    this.spawners = INITIAL_SPAWNERS.map((s) => ({
      x: s.x,
      y: s.y,
      regionW: 220,
      regionH: 180,
      dirX: s.dirX,
      dirY: s.dirY,
      interval: 6.0,
      timer: 6.0,
    }));

    this.initSnowParticles();
    this.emitHudSnapshot();
  }

  private initSnowParticles(): void {
    this.snowParticles = [];
    // SnowfallFar: 160 particles
    for (let i = 0; i < 160; i++) {
      this.snowParticles.push(this.createSnowParticle('far', true));
    }
    // SnowfallNear: 60 particles
    for (let i = 0; i < 60; i++) {
      this.snowParticles.push(this.createSnowParticle('near', true));
    }
  }

  private createSnowParticle(layer: 'far' | 'near', randomY: boolean): SnowParticle {
    const camX = this.player ? this.player.x : PLAYER_START_POS.x;
    const camY = this.player ? this.player.y : PLAYER_START_POS.y;
    const spreadX = 620;
    const spreadY = 440;
    const x = camX + (Math.random() * 2 - 1) * spreadX;
    const y = randomY
      ? camY + (Math.random() * 2 - 1) * spreadY
      : camY - spreadY - Math.random() * 80;

    if (layer === 'far') {
      return {
        x,
        y,
        vx: 15 + Math.random() * 24,
        vy: 45 + Math.random() * 45,
        size: 1.2 + Math.random() * 1.2,
        alpha: 0.55 + Math.random() * 0.25,
        layer,
      };
    }
    return {
      x,
      y,
      vx: 35 + Math.random() * 45,
      vy: 105 + Math.random() * 65,
      size: 2.5 + Math.random() * 1.6,
      alpha: 0.72 + Math.random() * 0.2,
      layer,
    };
  }

  // Input handlers
  public handleKeyDown(code: string): void {
    this.keys.add(code);
  }

  public handleKeyUp(code: string): void {
    this.keys.delete(code);
  }

  public clearInputs(): void {
    this.keys.clear();
    this.mouseDown = false;
    this.movementFingerId = null;
    this.aimFingerId = null;
    this.movementVector = { x: 0, y: 0 };
    this.movementCenter = { ...this.movementHomeCenter };
  }

  public handleMouseMove(clientX: number, clientY: number, rect: DOMRect): void {
    this.mouseScreenX = clientX - rect.left;
    this.mouseScreenY = clientY - rect.top;
  }

  public handleMouseDown(button: number): void {
    if (button === 0) {
      this.touchModeActive = false;
      this.mouseDown = true;
    }
  }

  public handleMouseUp(button: number): void {
    if (button === 0) {
      this.mouseDown = false;
    }
  }

  public handleTouchStart(touches: TouchList, rect: DOMRect): void {
    this.touchModeActive = true;
    for (let i = 0; i < touches.length; i++) {
      const t = touches[i];
      const lx = t.clientX - rect.left;
      const ly = t.clientY - rect.top;
      if (this.movementFingerId === null && lx < this.width * 0.5) {
        this.movementFingerId = t.identifier;
        this.movementCenter = { x: lx, y: ly };
        this.updateTouchMovement(lx, ly);
      } else if (this.aimFingerId === null && lx >= this.width * 0.5) {
        this.aimFingerId = t.identifier;
        this.aimTouchPos = { x: lx, y: ly };
      }
    }
  }

  public handleTouchMove(touches: TouchList, rect: DOMRect): void {
    this.touchModeActive = true;
    for (let i = 0; i < touches.length; i++) {
      const t = touches[i];
      const lx = t.clientX - rect.left;
      const ly = t.clientY - rect.top;
      if (t.identifier === this.movementFingerId) {
        this.updateTouchMovement(lx, ly);
      } else if (t.identifier === this.aimFingerId) {
        this.aimTouchPos = { x: lx, y: ly };
      }
    }
  }

  public handleTouchEnd(changedTouches: TouchList): void {
    for (let i = 0; i < changedTouches.length; i++) {
      const t = changedTouches[i];
      if (t.identifier === this.movementFingerId) {
        this.movementFingerId = null;
        this.movementVector = { x: 0, y: 0 };
        this.movementCenter = { ...this.movementHomeCenter };
      } else if (t.identifier === this.aimFingerId) {
        this.aimFingerId = null;
      }
    }
  }

  private updateTouchMovement(lx: number, ly: number): void {
    let dx = lx - this.movementCenter.x;
    let dy = ly - this.movementCenter.y;
    const dist = Math.hypot(dx, dy);
    if (dist > this.stickRadius) {
      dx = (dx / dist) * this.stickRadius;
      dy = (dy / dist) * this.stickRadius;
    }
    const strength = Math.min(1, dist / this.stickRadius);
    if (strength < TOUCH_DEADZONE) {
      this.movementVector = { x: 0, y: 0 };
    } else {
      this.movementVector = { x: dx / this.stickRadius, y: dy / this.stickRadius };
    }
  }

  private screenToWorld(sx: number, sy: number): Vec2 {
    return {
      x: (sx - this.width / 2) / CAMERA_ZOOM + this.player.x,
      y: (sy - this.height / 2) / CAMERA_ZOOM + this.player.y,
    };
  }

  public update(rawDt: number): void {
    const dt = Number.isFinite(rawDt) ? Math.max(0, Math.min(rawDt, 0.05)) : 0;
    this.elapsedTime += dt;

    if (this.gameOver) {
      return;
    }

    this.survivalTimeSeconds += dt;

    this.updateCameraShake(dt);
    this.updateGenerator(dt);
    this.updatePlayer(dt);
    this.updateBuildZones(dt);
    this.updateTowers(dt);
    this.updateSpawners(dt);
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updateLoots(dt);
    this.updateDeathAnims(dt);
    this.updateDeathParticles(dt);
    this.updateSnowParticles(dt);

    this.hudThrottleTimer += dt;
    if (this.hudThrottleTimer >= 0.08) {
      this.hudThrottleTimer = 0;
      this.emitHudSnapshot();
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    renderGame(ctx, {
      width: this.width,
      height: this.height,
      cameraX: this.player.x,
      cameraY: this.player.y,
      shakeOffsetX: this.shakeOffsetX,
      shakeOffsetY: this.shakeOffsetY,
      player: this.player,
      generator: this.generator,
      buildZones: this.buildZones,
      towers: this.towers,
      enemies: this.enemies,
      projectiles: this.projectiles,
      loots: this.loots,
      deathAnims: this.deathAnims,
      deathParticles: this.deathParticles,
      snowParticles: this.snowParticles,
      touchOverlay: {
        active: this.touchModeActive,
        movementCenter: this.movementCenter,
        movementVector: this.movementVector,
        movementFingerActive: this.movementFingerId !== null,
        stickRadius: this.stickRadius,
        knobRadius: this.knobRadius,
        aimFingerActive: this.aimFingerId !== null,
        aimTouchPos: this.aimTouchPos,
      },
      assets: this.assets,
      time: this.elapsedTime,
    });
  }

  private triggerShake(intensity: number, duration: number): void {
    this.shakeIntensity = intensity;
    this.shakeTimer = duration;
  }

  private updateCameraShake(dt: number): void {
    if (this.shakeTimer > 0) {
      this.shakeTimer -= dt;
      this.shakeOffsetX = (Math.random() * 2 - 1) * this.shakeIntensity;
      this.shakeOffsetY = (Math.random() * 2 - 1) * this.shakeIntensity;
      if (this.shakeTimer <= 0) {
        this.shakeOffsetX = 0;
        this.shakeOffsetY = 0;
      }
    }
  }

  private updateGenerator(dt: number): void {
    this.generator.animTime += dt;
    if (this.generator.flashTimer > 0) {
      this.generator.flashTimer = Math.max(0, this.generator.flashTimer - dt);
    }

    // Count completed perimeter walls (exact match to Generator.gd)
    const builtCounts: Record<string, number> = {};
    const expectedCounts: Record<string, number> = {};
    for (const bz of this.buildZones) {
      if (!bz.perimeterGroupId) continue;
      expectedCounts[bz.perimeterGroupId] = bz.perimeterSegmentCount;
      if (bz.isBuilt) {
        builtCounts[bz.perimeterGroupId] = (builtCounts[bz.perimeterGroupId] ?? 0) + 1;
      }
    }

    let completed = 0;
    for (const gid of PERIMETER_GROUP_IDS) {
      const expected = expectedCounts[gid] ?? 0;
      const built = builtCounts[gid] ?? 0;
      if (expected > 0 && built >= expected) {
        completed++;
      }
    }

    this.generator.completedWalls = completed;
    let multiplier = 1.0 + completed * GENERATOR_WALL_BONUS;
    if (completed === PERIMETER_GROUP_IDS.length) {
      multiplier += GENERATOR_ALL_WALLS_BONUS;
    }
    this.generator.currentHeatRadius = this.generator.baseHeatRadius * multiplier;

    // Check if player is inside generator heat zone
    const distToPlayer = Math.hypot(
      this.player.x - this.generator.x,
      this.player.y - this.generator.y,
    );
    this.player.isInHeatZone = distToPlayer <= this.generator.currentHeatRadius;
  }

  private getSolidBoxes(options?: {
    ignoreBuildZones?: boolean;
    ignoreBodyId?: number | null;
  }): SolidBox[] {
    const boxes: SolidBox[] = [
      {
        id: -1,
        kind: 'generator',
        x: this.generator.x,
        y: this.generator.y,
        hw: 16,
        hh: 16,
      },
    ];

    for (const tower of this.towers) {
      if (options?.ignoreBodyId === tower.id) continue;
      boxes.push({
        id: tower.id,
        kind: 'tower',
        x: tower.x,
        y: tower.y,
        hw: 16,
        hh: 16,
        ref: tower,
      });
    }

    if (!options?.ignoreBuildZones) {
      for (const bz of this.buildZones) {
        if (!bz.isBuilt) continue;
        if (bz.isGate && bz.isGateOpen) continue;
        if (options?.ignoreBodyId === bz.id) continue;
        boxes.push({
          id: bz.id,
          kind: 'build_zone',
          x: bz.x,
          y: bz.y,
          hw: 24,
          hh: 24,
          ref: bz,
        });
      }
    }

    return boxes;
  }

  private moveWithCollision(
    x: number,
    y: number,
    vx: number,
    vy: number,
    dt: number,
    hw: number,
    hh: number,
    yOff: number,
    solids: SolidBox[],
  ): { x: number; y: number; collided: SolidBox[] } {
    const collided: SolidBox[] = [];
    let nx = x + vx * dt;
    let ny = y;

    for (const s of solids) {
      if (aabbOverlap(nx, ny + yOff, hw, hh, s.x, s.y, s.hw, s.hh)) {
        collided.push(s);
        if (vx > 0) {
          nx = s.x - s.hw - hw;
        } else if (vx < 0) {
          nx = s.x + s.hw + hw;
        }
      }
    }

    ny = y + vy * dt;
    for (const s of solids) {
      if (aabbOverlap(nx, ny + yOff, hw, hh, s.x, s.y, s.hw, s.hh)) {
        if (!collided.includes(s)) collided.push(s);
        if (vy > 0) {
          ny = s.y - s.hh - hh - yOff;
        } else if (vy < 0) {
          ny = s.y + s.hh + hh - yOff;
        }
      }
    }

    return { x: nx, y: ny, collided };
  }

  private updatePlayer(dt: number): void {
    const p = this.player;

    if (p.damageFlashTimer > 0) {
      p.damageFlashTimer = Math.max(0, p.damageFlashTimer - dt);
    }
    if (p.shootCooldown > 0) {
      p.shootCooldown = Math.max(0, p.shootCooldown - dt);
    }
    if (p.weaponFireAnimTimer > 0) {
      p.weaponFireAnimTimer = Math.max(0, p.weaponFireAnimTimer - dt);
    }

    // Temperature & freezing logic (exact match to Player.gd)
    if (p.isInHeatZone) {
      p.temp = Math.min(p.maxTemp, p.temp + PLAYER_TEMP_REGEN_PER_SEC * dt);
    } else {
      p.temp = Math.max(0, p.temp - PLAYER_TEMP_DRAIN_PER_SEC * dt);
    }

    let activeSpeed = PLAYER_MAX_SPEED;
    if (p.temp <= 0) {
      p.temp = 0;
      activeSpeed = PLAYER_COLD_SPEED;
      p.freezeDamageTimer += dt;
      if (p.freezeDamageTimer >= PLAYER_FREEZE_INTERVAL) {
        p.freezeDamageTimer = 0;
        this.damagePlayer(PLAYER_FREEZE_DAMAGE);
        if (this.gameOver) return;
      }
    } else if (p.temp <= 50) {
      activeSpeed = PLAYER_COLD_SPEED;
    } else {
      p.freezeDamageTimer = 0;
    }

    // Aiming & shooting
    let aimWorld: Vec2;
    let wantsShoot = false;

    if (this.touchModeActive) {
      if (this.aimFingerId !== null) {
        aimWorld = this.screenToWorld(this.aimTouchPos.x, this.aimTouchPos.y);
        wantsShoot = true;
      } else {
        aimWorld = {
          x: p.x + Math.cos(p.aimAngle) * 1000,
          y: p.y + Math.sin(p.aimAngle) * 1000,
        };
      }
    } else {
      aimWorld = this.screenToWorld(this.mouseScreenX, this.mouseScreenY);
      wantsShoot = this.mouseDown;
    }

    const aimDx = aimWorld.x - p.x;
    const aimDy = aimWorld.y - (p.y + PLAYER_WEAPON_MOUNT_OFFSET.y);
    if (Math.abs(aimDx) > 0.01) {
      p.flipH = aimDx < 0;
    }
    p.aimAngle = Math.atan2(aimDy, aimDx);

    if (wantsShoot && p.shootCooldown <= 0) {
      this.firePlayerWeapon();
    }

    // Movement or construction backstep
    const solids = this.getSolidBoxes({ ignoreBodyId: p.clearanceBodyId });

    if (p.backstepTimer > 0) {
      p.backstepTimer = Math.max(0, p.backstepTimer - dt);
      const strength = p.backstepTimer / PLAYER_BACKSTEP_DURATION;
      p.vx = p.backstepDir.x * PLAYER_BACKSTEP_SPEED * strength;
      p.vy = p.backstepDir.y * PLAYER_BACKSTEP_SPEED * strength;
      p.isWalking = true;
      p.walkAnimTime += dt;
      const moved = this.moveWithCollision(p.x, p.y, p.vx, p.vy, dt, 8, 8, 8, solids);
      p.x = moved.x;
      p.y = moved.y;
      this.updateConstructionClearance(dt);
      return;
    }

    let dx = 0;
    let dy = 0;
    if (this.movementVector.x !== 0 || this.movementVector.y !== 0) {
      dx = this.movementVector.x;
      dy = this.movementVector.y;
    } else {
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) dx += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) dx -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) dy += 1;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) dy -= 1;
      const len = Math.hypot(dx, dy);
      if (len > 0) {
        dx /= len;
        dy /= len;
      }
    }

    if (dx !== 0 || dy !== 0) {
      p.vx = dx * activeSpeed;
      p.vy = dy * activeSpeed;
      p.isWalking = true;
      p.walkAnimTime += dt;
    } else {
      p.vx = 0;
      p.vy = 0;
      p.isWalking = false;
    }

    const moved = this.moveWithCollision(p.x, p.y, p.vx, p.vy, dt, 8, 8, 8, solids);
    p.x = moved.x;
    p.y = moved.y;

    this.updateConstructionClearance(dt);
  }

  private requestPlayerBackstep(
    originX: number,
    originY: number,
    preferredDir: Vec2 = { x: 0, y: 0 },
    clearanceBodyId: number | null = null,
  ): void {
    const p = this.player;
    let dirX = preferredDir.x;
    let dirY = preferredDir.y;

    if (dirX * dirX + dirY * dirY < 0.01) {
      dirX = p.x - originX;
      dirY = p.y - originY;
    }
    if (dirX * dirX + dirY * dirY < 16) {
      dirX = -p.vx;
      dirY = -p.vy;
    }
    if (dirX * dirX + dirY * dirY < 16) {
      dirX = -Math.cos(p.aimAngle);
      dirY = -Math.sin(p.aimAngle);
    }

    if (Math.abs(dirX) > Math.abs(dirY)) {
      p.backstepDir = { x: dirX >= 0 ? 1 : -1, y: 0 };
    } else {
      p.backstepDir = { x: 0, y: dirY >= 0 ? 1 : -1 };
    }
    p.backstepTimer = PLAYER_BACKSTEP_DURATION;
    p.clearanceBodyId = clearanceBodyId;
    p.clearanceTimeout = clearanceBodyId !== null ? 1.5 : 0;
  }

  private updateConstructionClearance(dt: number): void {
    const p = this.player;
    if (p.clearanceBodyId === null) return;

    const bz = this.buildZones.find((b) => b.id === p.clearanceBodyId);
    const tower = this.towers.find((t) => t.id === p.clearanceBodyId);
    const target = bz
      ? { x: bz.x, y: bz.y, hw: 24, hh: 24 }
      : tower
        ? { x: tower.x, y: tower.y, hw: 16, hh: 16 }
        : null;

    if (!target) {
      p.clearanceBodyId = null;
      p.clearanceTimeout = 0;
      return;
    }

    if (!aabbOverlap(p.x, p.y + 8, 8, 8, target.x, target.y, target.hw + 1, target.hh + 1)) {
      p.clearanceBodyId = null;
      p.clearanceTimeout = 0;
      return;
    }

    p.clearanceTimeout -= dt;
    if (p.clearanceTimeout <= 0) {
      p.x += p.backstepDir.x * 40;
      p.y += p.backstepDir.y * 40;
      p.clearanceBodyId = null;
      p.clearanceTimeout = 0;
    }
  }

  private firePlayerWeapon(): void {
    const p = this.player;
    const cfg = WEAPONS[p.weaponId];
    p.shootCooldown = cfg.fireRate;
    p.weaponFireAnimTimer =
      p.weaponId === 'shotgun'
        ? 0.36
        : p.weaponId === 'pistol'
          ? 0.16
          : 0.11;

    const mountX = p.x + PLAYER_WEAPON_MOUNT_OFFSET.x;
    const mountY = p.y + PLAYER_WEAPON_MOUNT_OFFSET.y;
    const cos = Math.cos(p.aimAngle);
    const sin = Math.sin(p.aimAngle);
    const spawnX = mountX + cfg.muzzleOffset.x * cos - cfg.muzzleOffset.y * sin;
    const spawnY = mountY + cfg.muzzleOffset.x * sin + cfg.muzzleOffset.y * cos;

    const shots = Math.max(1, cfg.projectileCount);
    const spreadRad = (cfg.spreadAngleDegrees * Math.PI) / 180;

    for (let i = 0; i < shots; i++) {
      let spread = 0;
      if (shots > 1) {
        const progress = i / (shots - 1);
        spread = spreadRad * (progress - 0.5);
      }
      const angle = p.aimAngle + spread;
      this.projectiles.push({
        id: this.nextId++,
        owner: 'player',
        x: spawnX,
        y: spawnY,
        vx: Math.cos(angle) * cfg.bulletSpeed,
        vy: Math.sin(angle) * cfg.bulletSpeed,
        rotation: angle,
        damage: cfg.bulletDamage,
        lifetime: cfg.bulletLifetime,
        radius: 9,
      });
    }
  }

  private damagePlayer(amount: number): void {
    if (this.gameOver || amount <= 0) return;
    this.player.health -= amount;
    this.player.damageFlashTimer = 0.15;
    this.triggerShake(2.0, 0.12);

    if (this.player.health <= 0) {
      this.player.health = 0;
      const reason =
        this.player.temp <= 0
          ? 'GAME OVER - PLAYER FROZE!'
          : 'GAME OVER - PLAYER DIED!';
      this.triggerGameOver(reason);
    }
  }

  private damageGenerator(amount: number): void {
    if (this.gameOver || amount <= 0) return;
    this.generator.health -= amount;
    this.generator.flashTimer = 0.15;
    this.generator.flashColor = '#ef4444';

    if (this.generator.health <= 0) {
      this.generator.health = 0;
      this.triggerGameOver('GAME OVER - GENERATOR DESTROYED!');
    }
  }

  private triggerGameOver(message: string): void {
    if (this.gameOver) return;
    this.gameOver = true;
    this.gameOverMessage = message;
    if (!this.gameOverRecorded) {
      saveLastRunStats({
        survivalTimeSeconds: this.survivalTimeSeconds,
        enemiesKilled: this.enemiesKilled,
      });
      this.gameOverRecorded = true;
    }
    this.emitHudSnapshot();
  }

  private updateBuildZones(dt: number): void {
    const p = this.player;
    const toRemove = new Set<number>();
    const toAdd: BuildZoneEntity[] = [];

    for (const bz of this.buildZones) {
      if (bz.hitFlashTimer > 0) {
        bz.hitFlashTimer = Math.max(0, bz.hitFlashTimer - dt);
      }

      if (!bz.isBuilt) {
        const overlapping = aabbOverlap(p.x, p.y + 8, 8, 8, bz.x, bz.y, 24, 24);
        if (overlapping && p.crystals >= bz.buildCost) {
          bz.buildProgress += dt;
          if (bz.buildProgress >= bz.buildDuration) {
            this.completeBuildZone(bz, toRemove, toAdd);
          }
        } else {
          bz.buildProgress = 0;
        }
      } else if (bz.isGate) {
        // Gate hysteresis (exact match to BuildZone.gd)
        const dist = Math.hypot(bz.x - p.x, bz.y - p.y);
        if (!bz.isGateOpen && dist < GATE_OPEN_DISTANCE) {
          bz.isGateOpen = true;
          bz.doorAnimQueue = [1, 3, 2];
          bz.doorAnimTimer = 0.08;
        } else if (bz.isGateOpen && dist > GATE_CLOSE_DISTANCE) {
          bz.isGateOpen = false;
          bz.doorAnimQueue = [3, 1, 0];
          bz.doorAnimTimer = 0.08;
        }

        if (bz.doorAnimQueue.length > 0) {
          bz.doorAnimTimer -= dt;
          if (bz.doorAnimTimer <= 0) {
            bz.doorFrame = bz.doorAnimQueue.shift() ?? bz.doorFrame;
            bz.doorAnimTimer = 0.08;
          }
        }
      }
    }

    if (toRemove.size > 0) {
      this.buildZones = this.buildZones.filter((b) => !toRemove.has(b.id));
    }
    if (toAdd.length > 0) {
      this.buildZones.push(...toAdd);
    }
  }

  private completeBuildZone(
    bz: BuildZoneEntity,
    toRemove: Set<number>,
    toAdd: BuildZoneEntity[],
  ): void {
    this.player.crystals -= bz.buildCost;

    if (bz.buildsTower) {
      const towerId = this.nextId++;
      this.towers.push({
        id: towerId,
        x: bz.x,
        y: bz.y,
        hp: TOWER_MAX_HP,
        maxHp: TOWER_MAX_HP,
        detectionRange: TOWER_DETECTION_RANGE,
        rebuildCost: TOWER_REBUILD_COST,
        rebuildDuration: TOWER_REBUILD_DURATION,
        shootCooldown: 0,
        aimAngle: 0,
        isFiring: false,
        animTime: 0,
        hitFlashTimer: 0,
      });
      this.requestPlayerBackstep(bz.x, bz.y, { x: 0, y: 0 }, towerId);
      toRemove.add(bz.id);
      return;
    }

    if (bz.spawnPerimeterGroup) {
      const len = Math.hypot(bz.perimeterDirection.x, bz.perimeterDirection.y) || 1;
      const dx = bz.perimeterDirection.x / len;
      const dy = bz.perimeterDirection.y / len;

      let escX = -dy;
      let escY = dx;
      if (escX * (bz.x - this.generator.x) + escY * (bz.y - this.generator.y) < 0) {
        escX = -escX;
        escY = -escY;
      }
      this.requestPlayerBackstep(bz.x, bz.y, { x: escX, y: escY }, null);

      const centerIndex = Math.floor(bz.perimeterSegmentCount / 2);
      const segRotation = Math.abs(dy) > Math.abs(dx) ? Math.PI / 2 : 0;

      for (let i = 0; i < bz.perimeterSegmentCount; i++) {
        const isGate = i === centerIndex;
        const sx = bz.x + dx * (i - centerIndex) * bz.perimeterSpacing;
        const sy = bz.y + dy * (i - centerIndex) * bz.perimeterSpacing;
        const nearGate =
          isGate && Math.hypot(sx - this.player.x, sy - this.player.y) <= GATE_OPEN_DISTANCE;
        toAdd.push({
          id: this.nextId++,
          x: sx,
          y: sy,
          rotation: segRotation,
          buildCost: 5,
          buildDuration: 1.5,
          buildProgress: 1.5,
          isBuilt: true,
          isGate,
          isGateOpen: nearGate,
          doorFrame: nearGate ? 2 : 0,
          doorAnimTimer: 0,
          doorAnimQueue: [],
          hp: isGate ? GATE_MAX_HP : WALL_MAX_HP,
          maxHp: isGate ? GATE_MAX_HP : WALL_MAX_HP,
          spawnPerimeterGroup: false,
          perimeterGroupId: bz.perimeterGroupId,
          perimeterDirection: { x: dx, y: dy },
          perimeterSpacing: bz.perimeterSpacing,
          perimeterSegmentCount: bz.perimeterSegmentCount,
          buildsTower: false,
          hitFlashTimer: 0,
        });
      }

      toRemove.add(bz.id);
      return;
    }

    // Rebuilding single wall/gate segment
    bz.isBuilt = true;
    bz.isGateOpen =
      bz.isGate && Math.hypot(bz.x - this.player.x, bz.y - this.player.y) <= GATE_OPEN_DISTANCE;
    bz.doorFrame = bz.isGateOpen ? 2 : 0;
    bz.hp = bz.isGate ? GATE_MAX_HP : WALL_MAX_HP;
    bz.maxHp = bz.hp;
    bz.buildProgress = 0;
    this.requestPlayerBackstep(bz.x, bz.y, { x: 0, y: 0 }, bz.id);
  }

  private damageBuildZone(bz: BuildZoneEntity, amount: number): void {
    if (!bz.isBuilt || amount <= 0) return;
    bz.hp -= amount;
    bz.hitFlashTimer = 0.12;
    if (bz.hp <= 0) {
      const animType = bz.isGate ? 'gate' : 'wall';
      this.deathAnims.push({
        type: animType,
        x: bz.x,
        y: bz.y,
        timer: 0.56,
        duration: 0.56,
        rotation: bz.rotation,
      });
      bz.isBuilt = false;
      bz.isGateOpen = false;
      bz.doorFrame = 0;
      bz.doorAnimQueue = [];
      bz.buildProgress = 0;
      bz.hp = bz.isGate ? GATE_MAX_HP : WALL_MAX_HP;
    }
  }

  private damageTower(tower: DefenseTowerEntity, amount: number): void {
    if (amount <= 0 || tower.hp <= 0) return;
    tower.hp = Math.max(0, tower.hp - amount);
    tower.hitFlashTimer = 0.12;
    if (tower.hp <= 0) {
      this.deathAnims.push({
        type: 'tower',
        x: tower.x,
        y: tower.y,
        timer: 0.6,
        duration: 0.6,
      });
      this.towers = this.towers.filter((t) => t.id !== tower.id);
      // Spawn rebuild zone for destroyed tower (exact match to DefenseTower.gd)
      this.buildZones.push({
        id: this.nextId++,
        x: tower.x,
        y: tower.y,
        rotation: 0,
        buildCost: tower.rebuildCost,
        buildDuration: tower.rebuildDuration,
        buildProgress: 0,
        isBuilt: false,
        isGate: false,
        isGateOpen: false,
        doorFrame: 0,
        doorAnimTimer: 0,
        doorAnimQueue: [],
        hp: WALL_MAX_HP,
        maxHp: WALL_MAX_HP,
        spawnPerimeterGroup: false,
        perimeterGroupId: '',
        perimeterDirection: { x: 0, y: 1 },
        perimeterSpacing: 48,
        perimeterSegmentCount: 9,
        buildsTower: true,
        hitFlashTimer: 0,
      });
    }
  }

  private updateTowers(dt: number): void {
    const towerWeapon = WEAPONS.tower;

    for (const tower of this.towers) {
      if (tower.hitFlashTimer > 0) {
        tower.hitFlashTimer = Math.max(0, tower.hitFlashTimer - dt);
      }
      if (tower.shootCooldown > 0) {
        tower.shootCooldown = Math.max(0, tower.shootCooldown - dt);
      }

      let nearest: EnemyEntity | null = null;
      let nearestDist = tower.detectionRange;
      for (const enemy of this.enemies) {
        const d = Math.hypot(enemy.x - tower.x, enemy.y - tower.y);
        if (d <= nearestDist) {
          nearestDist = d;
          nearest = enemy;
        }
      }

      if (!nearest) {
        tower.isFiring = false;
        continue;
      }

      tower.isFiring = true;
      tower.animTime += dt;
      tower.aimAngle = Math.atan2(nearest.y - tower.y, nearest.x - tower.x);

      if (tower.shootCooldown <= 0) {
        tower.shootCooldown = towerWeapon.fireRate;
        this.projectiles.push({
          id: this.nextId++,
          owner: 'tower',
          x: tower.x + Math.cos(tower.aimAngle) * 12,
          y: tower.y + Math.sin(tower.aimAngle) * 12,
          vx: Math.cos(tower.aimAngle) * towerWeapon.bulletSpeed,
          vy: Math.sin(tower.aimAngle) * towerWeapon.bulletSpeed,
          rotation: tower.aimAngle,
          damage: towerWeapon.bulletDamage,
          lifetime: towerWeapon.bulletLifetime,
          radius: 9,
        });
      }
    }
  }

  private updateSpawners(dt: number): void {
    for (const sp of this.spawners) {
      sp.timer -= dt;
      if (sp.timer <= 0) {
        this.spawnFromSpawner(sp);
        if (sp.interval > 1.5) {
          sp.interval = Math.max(1.5, sp.interval - 0.05);
        }
        sp.timer = sp.interval;
      }
    }
  }

  private spawnFromSpawner(sp: SpawnerState): void {
    let type: EnemyType = 'monster';
    const hasTank = this.enemies.some((e) => e.type === 'tank');
    const hasSpaceship = this.enemies.some((e) => e.type === 'spaceship');

    if (this.survivalTimeSeconds >= 150.0 && !hasSpaceship && Math.random() < 0.02) {
      type = 'spaceship';
    } else if (this.survivalTimeSeconds >= 120.0 && !hasTank && Math.random() < 0.01) {
      type = 'tank';
    } else if (this.survivalTimeSeconds >= 90.0 && Math.random() < 0.12) {
      type = 'spider_mother';
    } else if (this.survivalTimeSeconds > 30.0 && Math.random() < 0.4) {
      if (this.survivalTimeSeconds >= 60.0 && Math.random() < 1 / 6) {
        type = 'cyborg_ranged';
      } else {
        type = 'robot';
      }
    }

    // Every 4th Monster 1 spawns as Monster 2 (20% faster, same strength)
    if (type === 'monster') {
      this.monsterSpawnCounter += 1;
      if (this.monsterSpawnCounter % 4 === 0) {
        type = 'monster2';
      }
    }

    const offsetX = Math.random() * sp.regionW * Math.sign(sp.dirX);
    const offsetY = Math.random() * sp.regionH * Math.sign(sp.dirY);
    this.spawnEnemy(type, sp.x + offsetX, sp.y + offsetY);
  }

  private spawnEnemy(
    type: EnemyType,
    x: number,
    y: number,
    dropFrom?: { x: number; y: number; duration: number },
  ): void {
    const base: EnemyEntity = {
      id: this.nextId++,
      type,
      x,
      y,
      vx: 0,
      vy: 0,
      rotation: 0,
      hp: 30,
      maxHp: 30,
      speed: 75,
      flipH: false,
      facingDir: 'down',
      animTime: Math.random() * 2,
      hitFlashTimer: 0,
      wallAttackTimer: 0,
      attackAnimTimer: 0,
      behaviorState: 'approach',
      shotsRemaining: 0,
      shotTimer: 0,
      repositionTimer: 0,
      repositionSide: 1,
      eggTimer: 5.0,
      eggAnimTimer: 0,
      spawnAnimTimer: type === 'spider_baby' ? 0.42 : type === 'droid' ? 0.45 : 0,
      cannonTimer: 0,
      cannonAnimTimer: 0,
      deploymentTimer: 2.0,
      deploymentSpawnTimer: 0,
      deployedDroids: 0,
      isDeploying: false,
      deployAnimTime: 0,
      fireTimer: 0,
      shootAnimTimer: 0,
      leapCooldown: 0.6,
      leapTimer: 0,
      leapDuration: 0.42,
      leapStartX: x,
      leapStartY: y,
      leapTargetX: x,
      leapTargetY: y,
      slamAnimTimer: 0,
      shipPhase: type === 'spaceship' ? 'deploy' : 'move',
      shipPhaseTimer: type === 'spaceship' ? 1.65 : 2.0,
      shipOrbitAngle: Math.atan2(y - this.generator.y, x - this.generator.x),
      shipOrbitDir: Math.random() < 0.5 ? 1 : -1,
      shipCycleCount: 0,
      shipHatchMode: 'bay',
      shadowDropTimer: dropFrom ? dropFrom.duration : 0,
      shadowDropDuration: dropFrom ? dropFrom.duration : 0,
      dropStartX: dropFrom ? dropFrom.x : x,
      dropStartY: dropFrom ? dropFrom.y : y,
      missileAnimTimer: 0,
      missileCooldown: 1.0,
      scorpionForm: type === 'scorpion_drone' ? 'ball' : 'scorpion',
      formTimer: type === 'scorpion_drone' ? 0.75 : 0,
      clawAnimTimer: 0,
    };

    switch (type) {
      case 'monster':
        base.hp = 30;
        base.maxHp = 30;
        base.speed = 75;
        break;
      case 'monster2':
        // 20% faster than Monster 1, same strength & durability
        base.hp = 30;
        base.maxHp = 30;
        base.speed = 90;
        break;
      case 'robot':
        base.hp = 50;
        base.maxHp = 50;
        base.speed = 40;
        break;
      case 'cyborg_ranged':
        base.hp = 50;
        base.maxHp = 50;
        base.speed = 42;
        break;
      case 'spider_mother':
        base.hp = 150;
        base.maxHp = 150;
        base.speed = 8;
        base.eggTimer = 5.0;
        break;
      case 'spider_baby':
        base.hp = 5;
        base.maxHp = 5;
        base.speed = 100;
        break;
      case 'tank':
        // Heavy armored war tank with high HP & armor damage resistance
        base.hp = 750;
        base.maxHp = 750;
        base.speed = 12;
        base.deploymentTimer = 2.0;
        break;
      case 'droid':
        base.hp = 10;
        base.maxHp = 10;
        base.speed = 45;
        break;
      case 'spaceship':
        // Heavy high-resistance boss airship
        base.hp = 1400;
        base.maxHp = 1400;
        base.speed = 38;
        break;
      case 'air_cyborg':
        base.hp = 60;
        base.maxHp = 60;
        base.speed = 88;
        break;
      case 'scorpion_drone':
        base.hp = 45;
        base.maxHp = 45;
        base.speed = 68;
        break;
      case 'simple_drone':
        // Very weak flying drone: dies in 1 shot
        base.hp = 1;
        base.maxHp = 1;
        base.speed = 82;
        break;
    }

    this.enemies.push(base);
  }

  private findSpaceshipTarget(fromX: number, fromY: number): {
    x: number;
    y: number;
    kind: 'tower' | 'wall' | 'generator';
  } {
    // Priority 1: Defense Towers
    if (this.towers.length > 0) {
      let best = this.towers[0];
      let bestD = Infinity;
      for (const t of this.towers) {
        const d = Math.hypot(t.x - fromX, t.y - fromY);
        if (d < bestD) {
          bestD = d;
          best = t;
        }
      }
      return { x: best.x, y: best.y, kind: 'tower' };
    }

    // Priority 2: First built wall/gate in the ship's direction toward the generator
    const gx = this.generator.x - fromX;
    const gy = this.generator.y - fromY;
    const gLen = Math.hypot(gx, gy) || 1;
    const dirX = gx / gLen;
    const dirY = gy / gLen;

    let bestWall: BuildZoneEntity | null = null;
    let bestWallDist = Infinity;
    let fallbackWall: BuildZoneEntity | null = null;
    let fallbackDist = Infinity;

    for (const bz of this.buildZones) {
      if (!bz.isBuilt) continue;
      const wx = bz.x - fromX;
      const wy = bz.y - fromY;
      const d = Math.hypot(wx, wy) || 1;
      if (d < fallbackDist) {
        fallbackDist = d;
        fallbackWall = bz;
      }
      const dot = (wx / d) * dirX + (wy / d) * dirY;
      if (dot > 0.35 && d < bestWallDist) {
        bestWallDist = d;
        bestWall = bz;
      }
    }
    const chosenWall = bestWall ?? fallbackWall;
    if (chosenWall) {
      return { x: chosenWall.x, y: chosenWall.y, kind: 'wall' };
    }

    // Priority 3: Generator Core
    return { x: this.generator.x, y: this.generator.y, kind: 'generator' };
  }

  private findAirCyborgTarget(fromX: number, fromY: number, enemyId?: number): {
    x: number;
    y: number;
    kind: 'tower' | 'generator';
  } {
    // Priority 1: Focus across the 4 Defense Towers (distribute pairs across towers when multiple exist)
    if (this.towers.length > 0) {
      const sorted = [...this.towers].sort(
        (a, b) => Math.hypot(a.x - fromX, a.y - fromY) - Math.hypot(b.x - fromX, b.y - fromY),
      );
      const pickIdx =
        enemyId !== undefined && sorted.length > 1 ? enemyId % Math.min(2, sorted.length) : 0;
      const chosen = sorted[pickIdx];
      return { x: chosen.x, y: chosen.y, kind: 'tower' };
    }
    // Priority 2: Generator Core
    return { x: this.generator.x, y: this.generator.y, kind: 'generator' };
  }

  private findScorpionTarget(fromX: number, fromY: number): {
    x: number;
    y: number;
    kind: 'tower' | 'wall' | 'player' | 'generator';
    ref?: BuildZoneEntity | DefenseTowerEntity;
  } {
    // Priority 1: Defense Towers & Built Walls/Gates
    let bestStruct: {
      x: number;
      y: number;
      kind: 'tower' | 'wall';
      ref: BuildZoneEntity | DefenseTowerEntity;
    } | null = null;
    let bestD = Infinity;

    for (const t of this.towers) {
      const d = Math.hypot(t.x - fromX, t.y - fromY);
      if (d < bestD) {
        bestD = d;
        bestStruct = { x: t.x, y: t.y, kind: 'tower', ref: t };
      }
    }
    for (const bz of this.buildZones) {
      if (!bz.isBuilt) continue;
      const d = Math.hypot(bz.x - fromX, bz.y - fromY);
      if (d < bestD) {
        bestD = d;
        bestStruct = { x: bz.x, y: bz.y, kind: 'wall', ref: bz };
      }
    }
    if (bestStruct) return bestStruct;

    // Priority 2: Anything nearby (Player or Generator Core)
    const dPlayer = Math.hypot(this.player.x - fromX, this.player.y - fromY);
    const dGen = Math.hypot(this.generator.x - fromX, this.generator.y - fromY);
    if (dPlayer <= dGen) {
      return { x: this.player.x, y: this.player.y, kind: 'player' };
    }
    return { x: this.generator.x, y: this.generator.y, kind: 'generator' };
  }

  private findSimpleDroneTarget(fromX: number, fromY: number): { x: number; y: number } {
    // Targets nearest among Generator Core or Defense Towers
    let bestX = this.generator.x;
    let bestY = this.generator.y;
    let bestD = Math.hypot(bestX - fromX, bestY - fromY);

    for (const t of this.towers) {
      const d = Math.hypot(t.x - fromX, t.y - fromY);
      if (d < bestD) {
        bestD = d;
        bestX = t.x;
        bestY = t.y;
      }
    }
    return { x: bestX, y: bestY };
  }

  private findStructureTarget(fromX: number, fromY: number): {
    x: number;
    y: number;
    kind: 'gate' | 'wall' | 'tower' | 'generator';
  } {
    // Priority 1: built gates
    const gates = this.buildZones.filter((b) => b.isBuilt && b.isGate);
    if (gates.length > 0) {
      let nearest = gates[0];
      let best = Infinity;
      for (const g of gates) {
        const d = Math.hypot(g.x - fromX, g.y - fromY);
        if (d < best) {
          best = d;
          nearest = g;
        }
      }
      return { x: nearest.x, y: nearest.y, kind: 'gate' };
    }

    // Priority 2: built walls & defense towers
    let bestTarget: { x: number; y: number; kind: 'wall' | 'tower' } | null = null;
    let bestDist = Infinity;

    for (const b of this.buildZones) {
      if (b.isBuilt && !b.isGate) {
        const d = Math.hypot(b.x - fromX, b.y - fromY);
        if (d < bestDist) {
          bestDist = d;
          bestTarget = { x: b.x, y: b.y, kind: 'wall' };
        }
      }
    }
    for (const t of this.towers) {
      const d = Math.hypot(t.x - fromX, t.y - fromY);
      if (d < bestDist) {
        bestDist = d;
        bestTarget = { x: t.x, y: t.y, kind: 'tower' };
      }
    }

    if (bestTarget) return bestTarget;

    // Priority 3: Generator
    return { x: this.generator.x, y: this.generator.y, kind: 'generator' };
  }

  private updateEnemies(dt: number): void {
    const solidsAll = this.getSolidBoxes();
    const solidsNoWalls = this.getSolidBoxes({ ignoreBuildZones: true });
    const deadEnemyIds = new Set<number>();
    const spawnQueue: {
      type: EnemyType;
      x: number;
      y: number;
      dropFrom?: { x: number; y: number; duration: number };
    }[] = [];

    for (const e of this.enemies) {
      if (deadEnemyIds.has(e.id)) continue;

      e.animTime += dt;
      if (e.hitFlashTimer > 0) {
        e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
      }

      const ext = getEnemyHalfExtents(e.type);

      if (e.type === 'monster') {
        e.wallAttackTimer = Math.max(0, e.wallAttackTimer - dt);
        e.attackAnimTimer = Math.max(0, e.attackAnimTimer - dt);
        const dx = this.player.x - e.x;
        const dy = this.player.y - e.y;
        const dist = Math.hypot(dx, dy) || 1;
        e.vx = (dx / dist) * e.speed;
        e.vy = (dy / dist) * e.speed;
        if (Math.abs(dx) > 0.1) e.flipH = dx < 0;
        e.facingDir = vectorToFacingDir(dx, dy);

        const moved = this.moveWithCollision(
          e.x,
          e.y,
          e.vx,
          e.vy,
          dt,
          ext.hw,
          ext.hh,
          ext.yOff,
          solidsAll,
        );
        e.x = moved.x;
        e.y = moved.y;

        // Wind up frost-slash animation as Monster 1 closes in on Player
        if (dist <= 44 && e.wallAttackTimer <= 0.15) {
          e.attackAnimTimer = Math.max(e.attackAnimTimer, 0.24);
        }

        // Melee frost-slash attack on Player contact
        if (aabbOverlap(e.x, e.y, ext.hw + 4, ext.hh + 4, this.player.x, this.player.y + 6, 10, 10)) {
          if (e.wallAttackTimer <= 0) {
            this.damagePlayer(15);
            e.wallAttackTimer = 0.8;
            e.attackAnimTimer = 0.36;
            this.spawnFrostAttackParticles(
              (e.x + this.player.x) * 0.5,
              (e.y + this.player.y) * 0.5,
            );
            // Slight recoil nudge so the attack strike stays visible
            e.x -= (dx / dist) * 10;
            e.y -= (dy / dist) * 10;
          }
        }

        // Attack blocking wall
        for (const col of moved.collided) {
          if (col.kind === 'build_zone' && col.ref && e.wallAttackTimer <= 0) {
            const bz = col.ref as BuildZoneEntity;
            this.damageBuildZone(bz, 15);
            e.wallAttackTimer = 0.8;
            e.attackAnimTimer = 0.34;
            this.spawnFrostAttackParticles((e.x + bz.x) * 0.5, (e.y + bz.y) * 0.5);
            break;
          }
        }
      } else if (e.type === 'robot') {
        // Droid 1 (Ciborgue 1): approaches target and shoots with pistol fire rate (0.4s) & damage (15)
        e.wallAttackTimer = Math.max(0, e.wallAttackTimer - dt);
        e.attackAnimTimer = Math.max(0, e.attackAnimTimer - dt);
        e.fireTimer = Math.max(0, e.fireTimer - dt);

        const target = this.findStructureTarget(e.x, e.y);
        const dx = target.x - e.x;
        const dy = target.y - e.y;
        const dist = Math.hypot(dx, dy) || 1;
        const dirX = dx / dist;
        const dirY = dy / dist;

        if (Math.abs(dx) > 0.1) e.flipH = dx < 0;
        e.facingDir = vectorToFacingDir(dx, dy);
        e.rotation = Math.atan2(dirY, dirX);

        if (dist > 175) {
          e.vx = dirX * e.speed;
          e.vy = dirY * e.speed;
        } else {
          e.vx = 0;
          e.vy = 0;
          if (e.fireTimer <= 0) {
            this.projectiles.push({
              id: this.nextId++,
              owner: 'robot',
              x: e.x + dirX * 20,
              y: e.y + dirY * 20,
              vx: dirX * WEAPONS.pistol.bulletSpeed,
              vy: dirY * WEAPONS.pistol.bulletSpeed,
              rotation: e.rotation,
              damage: WEAPONS.pistol.bulletDamage,
              lifetime: WEAPONS.pistol.bulletLifetime,
              radius: 4,
            });
            e.fireTimer = WEAPONS.pistol.fireRate;
            e.attackAnimTimer = 0.18;
          }
        }

        const moved = this.moveWithCollision(
          e.x,
          e.y,
          e.vx,
          e.vy,
          dt,
          ext.hw,
          ext.hh,
          ext.yOff,
          solidsAll,
        );
        e.x = moved.x;
        e.y = moved.y;
      } else if (e.type === 'cyborg_ranged') {
        e.attackAnimTimer = Math.max(0, e.attackAnimTimer - dt);
        const target = this.findStructureTarget(e.x, e.y);
        const toX = target.x - e.x;
        const toY = target.y - e.y;
        const dist = Math.hypot(toX, toY) || 1;
        const dirX = toX / dist;
        const dirY = toY / dist;
        e.facingDir = vectorToFacingDir(toX, toY);
        e.rotation = Math.atan2(dirY, dirX);

        if (e.behaviorState === 'approach') {
          if (dist < 160) {
            e.behaviorState = 'reposition';
            e.repositionTimer = 0.8;
          } else if (dist <= 260) {
            e.behaviorState = 'burst';
            e.shotsRemaining = 5;
            e.shotTimer = 0;
            e.vx = 0;
            e.vy = 0;
          } else {
            e.vx = dirX * e.speed;
            e.vy = dirY * e.speed;
          }
        } else if (e.behaviorState === 'burst') {
          e.vx = 0;
          e.vy = 0;
          e.shotTimer = Math.max(0, e.shotTimer - dt);
          if (e.shotTimer <= 0) {
            const angle = e.rotation;
            this.projectiles.push({
              id: this.nextId++,
              owner: 'cyborg',
              x: e.x + dirX * 18,
              y: e.y + dirY * 18,
              vx: dirX * 360,
              vy: dirY * 360,
              rotation: angle,
              damage: 4,
              lifetime: 1.2,
              radius: 4,
            });
            e.attackAnimTimer = 0.095;
            e.shotsRemaining -= 1;
            if (e.shotsRemaining <= 0) {
              e.behaviorState = 'reposition';
              e.repositionTimer = 0.8;
              e.repositionSide *= -1;
            } else {
              e.shotTimer = 0.11;
            }
          }
        } else {
          // reposition
          e.repositionTimer = Math.max(0, e.repositionTimer - dt);
          let mx = dirX;
          let my = dirY;
          if (dist < 160) {
            mx = -dirX;
            my = -dirY;
          } else if (dist <= 190) {
            mx = -dirY * e.repositionSide;
            my = dirX * e.repositionSide;
          }
          e.vx = mx * e.speed;
          e.vy = my * e.speed;
          if (e.repositionTimer <= 0) {
            e.behaviorState = 'approach';
          }
        }

        const moved = this.moveWithCollision(
          e.x,
          e.y,
          e.vx,
          e.vy,
          dt,
          ext.hw,
          ext.hh,
          ext.yOff,
          solidsAll,
        );
        e.x = moved.x;
        e.y = moved.y;

        if (Math.abs(dirX) > 0.01) {
          e.flipH = dirX < 0;
        }
      } else if (e.type === 'spider_mother') {
        e.eggTimer -= dt;
        e.eggAnimTimer = Math.max(0, e.eggAnimTimer - dt);
        e.attackAnimTimer = Math.max(0, e.attackAnimTimer - dt);
        if (e.eggTimer <= 0) {
          e.eggTimer = 5.0;
          e.eggAnimTimer = 0.7;
          for (let i = 0; i < 3; i++) {
            const a = Math.random() * Math.PI * 2;
            spawnQueue.push({
              type: 'spider_baby',
              x: e.x + Math.cos(a) * 24,
              y: e.y + Math.sin(a) * 24,
            });
          }
        }

        const dx = this.player.x - e.x;
        const dy = this.player.y - e.y;
        const dist = Math.hypot(dx, dy) || 1;
        e.vx = (dx / dist) * e.speed;
        e.vy = (dy / dist) * e.speed;
        if (Math.abs(dx) > 0.05) e.flipH = dx < 0;
        e.facingDir = vectorToFacingDir(dx, dy);

        if (dist < 56) {
          e.attackAnimTimer = Math.max(e.attackAnimTimer, 0.25);
        }

        // Passes through built walls!
        const moved = this.moveWithCollision(
          e.x,
          e.y,
          e.vx,
          e.vy,
          dt,
          ext.hw,
          ext.hh,
          ext.yOff,
          solidsNoWalls,
        );
        e.x = moved.x;
        e.y = moved.y;

        if (Math.hypot(e.x - this.player.x, e.y - (this.player.y + 8)) < 29) {
          this.damagePlayer(15);
          this.spawnFrostAttackParticles((e.x + this.player.x) * 0.5, (e.y + this.player.y) * 0.5);
          this.killEnemy(e, deadEnemyIds, true);
        }
      } else if (e.type === 'spider_baby') {
        e.spawnAnimTimer = Math.max(0, e.spawnAnimTimer - dt);
        e.attackAnimTimer = Math.max(0, e.attackAnimTimer - dt);
        const dx = this.player.x - e.x;
        const dy = this.player.y - e.y;
        const dist = Math.hypot(dx, dy) || 1;
        e.vx = (dx / dist) * e.speed;
        e.vy = (dy / dist) * e.speed;
        if (Math.abs(dx) > 0.05) e.flipH = dx < 0;
        e.facingDir = vectorToFacingDir(dx, dy);

        if (dist < 38) {
          e.attackAnimTimer = Math.max(e.attackAnimTimer, 0.2);
        }

        // Passes through built walls!
        const moved = this.moveWithCollision(
          e.x,
          e.y,
          e.vx,
          e.vy,
          dt,
          ext.hw,
          ext.hh,
          ext.yOff,
          solidsNoWalls,
        );
        e.x = moved.x;
        e.y = moved.y;

        if (Math.hypot(e.x - this.player.x, e.y - (this.player.y + 8)) < 17) {
          this.damagePlayer(3);
          this.spawnFrostAttackParticles((e.x + this.player.x) * 0.5, (e.y + this.player.y) * 0.5);
          this.killEnemy(e, deadEnemyIds, true);
        }
      } else if (e.type === 'tank') {
        e.cannonTimer = Math.max(0, e.cannonTimer - dt);
        e.cannonAnimTimer = Math.max(0, e.cannonAnimTimer - dt);

        const target = this.findStructureTarget(e.x, e.y);
        const dx = target.x - e.x;
        const dy = target.y - e.y;
        const dist = Math.hypot(dx, dy) || 1;
        const dirX = dx / dist;
        const dirY = dy / dist;
        e.rotation = Math.atan2(dirY, dirX);
        if (Math.abs(dirX) > 0.05) e.flipH = dirX < 0;

        if (dist > 280) {
          e.vx = dirX * e.speed;
          e.vy = dirY * e.speed;
        } else {
          e.vx = 0;
          e.vy = 0;
          if (e.cannonTimer <= 0) {
            this.projectiles.push({
              id: this.nextId++,
              owner: 'tank',
              x: e.x + dirX * 34,
              y: e.y + dirY * 34,
              vx: dirX * 300,
              vy: dirY * 300,
              rotation: e.rotation,
              damage: 80,
              lifetime: 2.0,
              radius: 7,
            });
            e.cannonTimer = 4.5;
            e.cannonAnimTimer = 0.48;
          }
        }

        const moved = this.moveWithCollision(
          e.x,
          e.y,
          e.vx,
          e.vy,
          dt,
          ext.hw,
          ext.hh,
          ext.yOff,
          solidsAll,
        );
        e.x = moved.x;
        e.y = moved.y;

        // Droid deployment visibly emerging from the Tank's front ramp
        if (e.isDeploying) {
          e.deployAnimTime += dt;
          e.deploymentSpawnTimer -= dt;
          if (e.deploymentSpawnTimer <= 0) {
            const perpX = -dirY;
            const perpY = dirX;
            const spread = (e.deployedDroids - 2) * 14;
            spawnQueue.push({
              type: 'droid',
              x: e.x + dirX * 36 + perpX * spread,
              y: e.y + dirY * 36 + perpY * spread,
            });
            e.deployedDroids += 1;
            if (e.deployedDroids >= 5) {
              e.deployedDroids = 0;
              e.isDeploying = false;
              e.deploymentTimer = 8.0;
            } else {
              e.deploymentSpawnTimer = 0.25;
            }
          }
        } else {
          e.deploymentTimer -= dt;
          if (e.deploymentTimer <= 0) {
            e.isDeploying = true;
            e.deployedDroids = 0;
            e.deploymentSpawnTimer = 0.25;
            e.deployAnimTime = 0;
          }
        }
      } else if (e.type === 'droid') {
        e.spawnAnimTimer = Math.max(0, e.spawnAnimTimer - dt);
        e.fireTimer = Math.max(0, e.fireTimer - dt);
        e.shootAnimTimer = Math.max(0, e.shootAnimTimer - dt);

        const dx = this.player.x - e.x;
        const dy = this.player.y - e.y;
        const dist = Math.hypot(dx, dy) || 1;
        const dirX = dx / dist;
        const dirY = dy / dist;
        e.rotation = Math.atan2(dirY, dirX);

        if (dist > 240) {
          e.vx = dirX * e.speed;
          e.vy = dirY * e.speed;
        } else {
          e.vx = 0;
          e.vy = 0;
          if (e.fireTimer <= 0) {
            this.projectiles.push({
              id: this.nextId++,
              owner: 'droid',
              x: e.x + dirX * 16,
              y: e.y + dirY * 16,
              vx: dirX * 600,
              vy: dirY * 600,
              rotation: e.rotation,
              damage: 15,
              lifetime: 0.9,
              radius: 4,
            });
            e.fireTimer = 0.4;
            e.shootAnimTimer = 0.2;
          }
        }

        const moved = this.moveWithCollision(
          e.x,
          e.y,
          e.vx,
          e.vy,
          dt,
          ext.hw,
          ext.hh,
          ext.yOff,
          solidsAll,
        );
        e.x = moved.x;
        e.y = moved.y;

        if (Math.abs(dirX) > 0.01) e.flipH = dirX < 0;
        e.facingDir = vectorToFacingDir(dx, dy);
      } else if (e.type === 'monster2') {
        // Monster 2: 20% faster than Monster 1, focuses player, leaps and slams with AoE ice burst
        e.wallAttackTimer = Math.max(0, e.wallAttackTimer - dt);
        e.leapCooldown = Math.max(0, e.leapCooldown - dt);
        e.slamAnimTimer = Math.max(0, e.slamAnimTimer - dt);

        const dx = this.player.x - e.x;
        const dy = this.player.y - e.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (Math.abs(dx) > 0.1) e.flipH = dx < 0;
        e.facingDir = vectorToFacingDir(dx, dy);

        if (e.leapTimer > 0) {
          e.leapTimer = Math.max(0, e.leapTimer - dt);
          const t = 1 - e.leapTimer / Math.max(0.01, e.leapDuration);
          e.x = e.leapStartX + (e.leapTargetX - e.leapStartX) * t;
          e.y = e.leapStartY + (e.leapTargetY - e.leapStartY) * t;
          e.vx = (e.leapTargetX - e.leapStartX) / Math.max(0.01, e.leapDuration);
          e.vy = (e.leapTargetY - e.leapStartY) / Math.max(0.01, e.leapDuration);

          if (e.leapTimer <= 0) {
            // Landed! Trigger ice AoE shockwave slam
            e.slamAnimTimer = 0.44;
            e.leapCooldown = 2.1;
            this.spawnIceSlamParticles(e.x, e.y);
            this.triggerShake(3.2, 0.14);

            const slamRadius = 56;
            if (Math.hypot(this.player.x - e.x, this.player.y + 6 - e.y) <= slamRadius) {
              this.damagePlayer(15);
            }
            for (const bz of this.buildZones) {
              if (!bz.isBuilt || (bz.isGate && bz.isGateOpen)) continue;
              if (Math.hypot(bz.x - e.x, bz.y - e.y) <= slamRadius + 16) {
                this.damageBuildZone(bz, 15);
              }
            }
          }
        } else if (e.slamAnimTimer > 0) {
          e.vx = 0;
          e.vy = 0;
        } else {
          if (dist <= 115 && dist > 32 && e.leapCooldown <= 0) {
            e.leapStartX = e.x;
            e.leapStartY = e.y;
            e.leapTargetX = this.player.x;
            e.leapTargetY = this.player.y;
            e.leapDuration = 0.42;
            e.leapTimer = 0.42;
          } else {
            e.vx = (dx / dist) * e.speed;
            e.vy = (dy / dist) * e.speed;
            const moved = this.moveWithCollision(
              e.x,
              e.y,
              e.vx,
              e.vy,
              dt,
              ext.hw,
              ext.hh,
              ext.yOff,
              solidsAll,
            );
            e.x = moved.x;
            e.y = moved.y;

            // Contact melee fallback when leap is on cooldown
            if (
              aabbOverlap(e.x, e.y, ext.hw + 4, ext.hh + 4, this.player.x, this.player.y + 6, 10, 10) &&
              e.wallAttackTimer <= 0
            ) {
              this.damagePlayer(15);
              e.wallAttackTimer = 0.8;
              e.slamAnimTimer = 0.34;
              this.spawnIceSlamParticles(e.x, e.y);
              e.x -= (dx / dist) * 10;
              e.y -= (dy / dist) * 10;
            }

            // Attack blocking walls
            for (const col of moved.collided) {
              if (col.kind === 'build_zone' && col.ref && e.wallAttackTimer <= 0) {
                const bz = col.ref as BuildZoneEntity;
                this.damageBuildZone(bz, 15);
                e.wallAttackTimer = 0.8;
                e.slamAnimTimer = 0.34;
                this.spawnIceSlamParticles((e.x + bz.x) * 0.5, (e.y + bz.y) * 0.5);
                break;
              }
            }
          }
        }
      } else if (e.type === 'spaceship') {
        // Spaceship Airship: slow orbiting dreadnought alternating move -> shoot -> deploy
        e.fireTimer = Math.max(0, e.fireTimer - dt);
        e.attackAnimTimer = Math.max(0, e.attackAnimTimer - dt);
        e.shipPhaseTimer = Math.max(0, e.shipPhaseTimer - dt);

        const target = this.findSpaceshipTarget(e.x, e.y);
        const tdx = target.x - e.x;
        const tdy = target.y - e.y;
        const tDist = Math.hypot(tdx, tdy) || 1;
        e.rotation = Math.atan2(tdy, tdx);

        if (e.shipPhase === 'move') {
          // Orbit smoothly around the arena at ~330px radius (flies over all walls)
          const orbitRadius = 330;
          const desiredAngle = e.shipOrbitAngle + e.shipOrbitDir * 0.3 * dt;
          e.shipOrbitAngle = desiredAngle;
          const goalX = this.generator.x + Math.cos(desiredAngle) * orbitRadius;
          const goalY = this.generator.y + Math.sin(desiredAngle) * orbitRadius;
          const mx = goalX - e.x;
          const my = goalY - e.y;
          const mDist = Math.hypot(mx, my) || 1;
          const moveSpd = Math.min(e.speed, mDist / Math.max(0.016, dt));
          e.vx = (mx / mDist) * moveSpd;
          e.vy = (my / mDist) * moveSpd;
          e.x += e.vx * dt;
          e.y += e.vy * dt;

          if (Math.abs(e.vx) > 1) e.flipH = e.vx < 0;
          e.facingDir = vectorToFacingDir(e.vx, e.vy);

          if (e.shipPhaseTimer <= 0) {
            // Choreographed cycle:
            // 0 (on spawn): Bay deploy (4 Simple Drones + 2 Scorpions) -> Move 2s
            // 1: Main hatch deploy (2 Air Cyborgs focusing the 4 towers) -> Shoot -> Move 2s
            // 2: Shoot -> Move 2s -> repeat Bay deploy!
            const step = e.shipCycleCount % 3;
            e.shipCycleCount += 1;
            if (step === 0) {
              e.shipPhase = 'deploy';
              e.shipHatchMode = 'main';
              e.shipPhaseTimer = 1.65;
              e.deployAnimTime = 0;
              e.deployedDroids = 0;
            } else if (step === 1) {
              e.shipPhase = 'shoot';
              e.shipPhaseTimer = 2.2;
              e.fireTimer = 0.15;
            } else {
              e.shipPhase = 'deploy';
              e.shipHatchMode = 'bay';
              e.shipPhaseTimer = 1.65;
              e.deployAnimTime = 0;
              e.deployedDroids = 0;
            }
          }
        } else if (e.shipPhase === 'shoot') {
          // Hover while firing high-damage long-range twin plasma cannons focusing the 4 towers
          e.vx *= 0.85;
          e.vy *= 0.85;
          e.x += e.vx * dt;
          e.y += e.vy * dt;
          if (Math.abs(tdx) > 1) e.flipH = tdx < 0;
          e.facingDir = vectorToFacingDir(tdx, tdy);

          if (e.fireTimer <= 0) {
            const dirX = tdx / tDist;
            const dirY = tdy / tDist;
            const perpX = -dirY * 11;
            const perpY = dirX * 11;
            for (const side of [-1, 1]) {
              this.projectiles.push({
                id: this.nextId++,
                owner: 'spaceship',
                x: e.x + dirX * 28 + perpX * side,
                y: e.y + dirY * 28 + perpY * side,
                vx: dirX * 460,
                vy: dirY * 460,
                rotation: e.rotation,
                damage: 28,
                lifetime: 2.2,
                radius: 6,
              });
            }
            e.fireTimer = 0.42;
            e.attackAnimTimer = 0.24;
          }

          if (e.shipPhaseTimer <= 0) {
            e.shipPhase = 'move';
            e.shipPhaseTimer = 2.0;
          }
        } else {
          // Deploy phase: open hatch from long range & drop sub-enemies with shadow silhouette effect
          e.vx = 0;
          e.vy = 0;
          e.deployAnimTime += dt;
          const activeSubs = this.enemies.filter(
            (sub) =>
              sub.type === 'air_cyborg' ||
              sub.type === 'scorpion_drone' ||
              sub.type === 'simple_drone',
          ).length;

          if (e.deployedDroids === 0 && e.deployAnimTime >= 0.72) {
            e.deployedDroids = 1;
            if (activeSubs < 26) {
              // Always deploy 4 small escort Simple Drones alongside every drop (both Air Cyborgs and Scorpions)
              for (const ox of [-46, -16, 16, 46]) {
                spawnQueue.push({
                  type: 'simple_drone',
                  x: e.x + ox,
                  y: e.y + 32,
                  dropFrom: { x: e.x + ox * 0.35, y: e.y + 6, duration: 0.4 },
                });
              }

              if (e.shipHatchMode === 'main') {
                // Main hatch: release a PAIR of Air Cyborgs escorted by the 4 Simple Drones
                for (const ox of [-26, 26]) {
                  spawnQueue.push({
                    type: 'air_cyborg',
                    x: e.x + ox,
                    y: e.y + 44,
                    dropFrom: { x: e.x + ox * 0.4, y: e.y + 8, duration: 0.65 },
                  });
                }
              } else {
                // Bay hatch: release 2 small Scorpion Drones escorted by the 4 Simple Drones
                for (const ox of [-28, 28]) {
                  spawnQueue.push({
                    type: 'scorpion_drone',
                    x: e.x + ox,
                    y: e.y + 46,
                    dropFrom: { x: e.x + ox * 0.4, y: e.y + 8, duration: 0.45 },
                  });
                }
              }
            }
          }

          if (e.shipPhaseTimer <= 0) {
            if (e.shipHatchMode === 'main') {
              // After releasing Air Cyborgs, unleash high-damage cannon barrage
              e.shipPhase = 'shoot';
              e.shipPhaseTimer = 2.2;
              e.fireTimer = 0.2;
            } else {
              // After releasing 4 drones + 2 scorpions, move for 2 seconds before releasing Air Cyborgs
              e.shipPhase = 'move';
              e.shipPhaseTimer = 2.0;
            }
          }
        }
      } else if (e.type === 'air_cyborg') {
        // Sub-enemy 1: Air Cyborg — shadow drop, fast jetpack flight, machine gun bursts + AoE missiles when anyone is close
        e.missileAnimTimer = Math.max(0, e.missileAnimTimer - dt);
        e.missileCooldown = Math.max(0, e.missileCooldown - dt);
        e.attackAnimTimer = Math.max(0, e.attackAnimTimer - dt);

        if (e.shadowDropTimer > 0) {
          e.shadowDropTimer = Math.max(0, e.shadowDropTimer - dt);
          e.vx = 0;
          e.vy = 0;
          continue;
        }

        const target = this.findAirCyborgTarget(e.x, e.y, e.id);
        const dx = target.x - e.x;
        const dy = target.y - e.y;
        const dist = Math.hypot(dx, dy) || 1;
        const dirX = dx / dist;
        const dirY = dy / dist;
        e.rotation = Math.atan2(dy, dx);
        if (Math.abs(dx) > 6) e.flipH = dx < 0;
        e.facingDir = vectorToFacingDirStable(e.facingDir, dx, dy);

        if (e.missileAnimTimer > 0) {
          e.vx = 0;
          e.vy = 0;
        } else if (e.behaviorState === 'approach') {
          if (dist <= 205) {
            e.vx = 0;
            e.vy = 0;
            // Check if ANY target (player, wall, tower, or another enemy) is nearby when stopping
            let anyNearby = Math.hypot(this.player.x - e.x, this.player.y - e.y) <= 125;
            if (!anyNearby) {
              for (const t of this.towers) {
                if (Math.hypot(t.x - e.x, t.y - e.y) <= 125) {
                  anyNearby = true;
                  break;
                }
              }
            }
            if (!anyNearby) {
              for (const bz of this.buildZones) {
                if (bz.isBuilt && Math.hypot(bz.x - e.x, bz.y - e.y) <= 125) {
                  anyNearby = true;
                  break;
                }
              }
            }
            if (!anyNearby) {
              for (const other of this.enemies) {
                if (
                  other.id !== e.id &&
                  other.type !== 'spaceship' &&
                  Math.hypot(other.x - e.x, other.y - e.y) <= 125
                ) {
                  anyNearby = true;
                  break;
                }
              }
            }

            if (anyNearby && e.missileCooldown <= 0) {
              // Launch 4 radial AoE missiles hitting everything around
              e.missileAnimTimer = 0.82;
              e.missileCooldown = 4.2;
              for (let m = 0; m < 4; m++) {
                const mAngle = e.rotation + (m * Math.PI) / 2 + 0.35;
                this.projectiles.push({
                  id: this.nextId++,
                  owner: 'air_missile',
                  x: e.x + Math.cos(mAngle) * 14,
                  y: e.y + Math.sin(mAngle) * 14,
                  vx: Math.cos(mAngle) * 230,
                  vy: Math.sin(mAngle) * 230,
                  rotation: mAngle,
                  damage: 18,
                  lifetime: 0.45,
                  radius: 6,
                  aoeRadius: 68,
                  sourceEnemyId: e.id,
                });
              }
              e.behaviorState = 'burst';
              e.shotsRemaining = 8;
              e.shotTimer = 0.85;
            } else {
              e.behaviorState = 'burst';
              e.shotsRemaining = 10;
              e.shotTimer = 0;
            }
          } else {
            // Flies quickly with jetpack (glides smoothly over walls)
            e.vx = dirX * e.speed;
            e.vy = dirY * e.speed;
            e.x += e.vx * dt;
            e.y += e.vy * dt;
          }
        } else if (e.behaviorState === 'burst') {
          e.vx = 0;
          e.vy = 0;
          e.shotTimer = Math.max(0, e.shotTimer - dt);
          if (e.shotTimer <= 0) {
            this.projectiles.push({
              id: this.nextId++,
              owner: 'air_cyborg',
              x: e.x + dirX * 18,
              y: e.y + dirY * 18,
              vx: dirX * 540,
              vy: dirY * 540,
              rotation: e.rotation,
              damage: 5,
              lifetime: 0.9,
              radius: 4,
            });
            e.attackAnimTimer = 0.08;
            e.shotsRemaining -= 1;
            if (e.shotsRemaining <= 0) {
              e.behaviorState = 'reposition';
              e.repositionTimer = 1.2;
              e.repositionSide *= -1;
            } else {
              // Machine gun fire rate!
              e.shotTimer = WEAPONS.machinegun.fireRate;
            }
          }
        } else {
          // Reposition / strafe
          e.repositionTimer = Math.max(0, e.repositionTimer - dt);
          const strafeX = -dirY * e.repositionSide;
          const strafeY = dirX * e.repositionSide;
          e.vx = strafeX * e.speed * 0.85;
          e.vy = strafeY * e.speed * 0.85;
          e.x += e.vx * dt;
          e.y += e.vy * dt;
          if (e.repositionTimer <= 0) {
            e.behaviorState = 'approach';
          }
        }
      } else if (e.type === 'scorpion_drone') {
        // Sub-enemy 2: Scorpion Drone — rolls as ball, transforms into scorpion, claws close + tail laser at pistol cadence
        e.fireTimer = Math.max(0, e.fireTimer - dt);
        e.shootAnimTimer = Math.max(0, e.shootAnimTimer - dt);
        e.clawAnimTimer = Math.max(0, e.clawAnimTimer - dt);
        e.wallAttackTimer = Math.max(0, e.wallAttackTimer - dt);

        if (e.shadowDropTimer > 0) {
          e.shadowDropTimer = Math.max(0, e.shadowDropTimer - dt);
          continue;
        }

        const target = this.findScorpionTarget(e.x, e.y);
        const dx = target.x - e.x;
        const dy = target.y - e.y;
        const dist = Math.hypot(dx, dy) || 1;
        const dirX = dx / dist;
        const dirY = dy / dist;
        e.rotation = Math.atan2(dy, dx);
        if (Math.abs(dx) > 0.1) e.flipH = dx < 0;
        e.facingDir = vectorToFacingDir(dx, dy);

        if (e.scorpionForm === 'ball') {
          e.formTimer -= dt;
          e.vx = dirX * 115;
          e.vy = dirY * 115;
          const moved = this.moveWithCollision(
            e.x,
            e.y,
            e.vx,
            e.vy,
            dt,
            ext.hw,
            ext.hh,
            ext.yOff,
            solidsAll,
          );
          e.x = moved.x;
          e.y = moved.y;
          if (e.formTimer <= 0 || moved.collided.length > 0 || dist <= 130) {
            e.scorpionForm = 'unfold';
            e.formTimer = 0.55;
            e.vx = 0;
            e.vy = 0;
          }
        } else if (e.scorpionForm === 'unfold') {
          e.formTimer -= dt;
          e.vx = 0;
          e.vy = 0;
          if (e.formTimer <= 0) {
            e.scorpionForm = 'scorpion';
          }
        } else {
          // Active Scorpion form
          if (dist > 175) {
            e.vx = dirX * e.speed;
            e.vy = dirY * e.speed;
          } else if (dist > 44) {
            // Advance slowly while firing tail lasers at pistol cadence
            e.vx = dirX * e.speed * 0.5;
            e.vy = dirY * e.speed * 0.5;
            if (e.fireTimer <= 0) {
              this.projectiles.push({
                id: this.nextId++,
                owner: 'scorpion_laser',
                x: e.x + dirX * 16,
                y: e.y + dirY * 16 - 4,
                vx: dirX * 520,
                vy: dirY * 520,
                rotation: e.rotation,
                damage: 12,
                lifetime: 0.9,
                radius: 4,
              });
              e.fireTimer = WEAPONS.pistol.fireRate;
              e.shootAnimTimer = 0.24;
            }
          } else {
            e.vx = 0;
            e.vy = 0;
            // Melee claw attack up close
            if (e.wallAttackTimer <= 0) {
              e.wallAttackTimer = 0.7;
              e.clawAnimTimer = 0.36;
              if (target.kind === 'tower' && target.ref) {
                this.damageTower(target.ref as DefenseTowerEntity, 12);
              } else if (target.kind === 'wall' && target.ref) {
                this.damageBuildZone(target.ref as BuildZoneEntity, 12);
              } else if (target.kind === 'player') {
                this.damagePlayer(12);
              } else {
                this.damageGenerator(12);
              }
            }
          }

          const moved = this.moveWithCollision(
            e.x,
            e.y,
            e.vx,
            e.vy,
            dt,
            ext.hw,
            ext.hh,
            ext.yOff,
            solidsAll,
          );
          e.x = moved.x;
          e.y = moved.y;

          // Claw attack on any blocking wall
          for (const col of moved.collided) {
            if (col.kind === 'build_zone' && col.ref && e.wallAttackTimer <= 0) {
              this.damageBuildZone(col.ref as BuildZoneEntity, 12);
              e.wallAttackTimer = 0.7;
              e.clawAnimTimer = 0.36;
              break;
            }
          }
        }
      } else if (e.type === 'simple_drone') {
        // Sub-enemy 3: Simple Flying Drone — 1 HP, ignores wall collisions, targets Core/Towers, shoots at pistol cadence
        e.fireTimer = Math.max(0, e.fireTimer - dt);
        e.shootAnimTimer = Math.max(0, e.shootAnimTimer - dt);

        if (e.shadowDropTimer > 0) {
          e.shadowDropTimer = Math.max(0, e.shadowDropTimer - dt);
          continue;
        }

        const target = this.findSimpleDroneTarget(e.x, e.y);
        const dx = target.x - e.x;
        const dy = target.y - e.y;
        const dist = Math.hypot(dx, dy) || 1;
        const dirX = dx / dist;
        const dirY = dy / dist;
        e.rotation = Math.atan2(dy, dx);
        if (Math.abs(dx) > 0.1) e.flipH = dx < 0;
        e.facingDir = vectorToFacingDir(dx, dy);

        if (dist > 175) {
          // Flies straight over walls without collision
          e.vx = dirX * e.speed;
          e.vy = dirY * e.speed;
          e.x += e.vx * dt;
          e.y += e.vy * dt;
        } else {
          e.vx = 0;
          e.vy = 0;
          if (e.fireTimer <= 0) {
            this.projectiles.push({
              id: this.nextId++,
              owner: 'simple_drone',
              x: e.x + dirX * 14,
              y: e.y + dirY * 14,
              vx: dirX * 520,
              vy: dirY * 520,
              rotation: e.rotation,
              damage: 8,
              lifetime: 0.9,
              radius: 4,
            });
            e.fireTimer = WEAPONS.pistol.fireRate;
            e.shootAnimTimer = 0.22;
          }
        }
      }
    }

    if (deadEnemyIds.size > 0) {
      this.enemies = this.enemies.filter((e) => !deadEnemyIds.has(e.id));
    }

    for (const s of spawnQueue) {
      this.spawnEnemy(s.type, s.x, s.y, s.dropFrom);
    }
  }

  private killEnemy(
    enemy: EnemyEntity,
    deadIds: Set<number>,
    dropLootAndParticles: boolean,
  ): void {
    if (deadIds.has(enemy.id)) return;
    deadIds.add(enemy.id);
    this.enemiesKilled += 1;

    const deathConfig: Record<
      EnemyType,
      { type: DeathAnimEntity['type']; duration: number }
    > = {
      monster: { type: 'monster', duration: 0.48 },
      monster2: { type: 'monster2', duration: 0.52 },
      robot: { type: 'droid', duration: 0.52 },
      droid: { type: 'droid_jr', duration: 0.58 },
      cyborg_ranged: { type: 'cyborg_ranged', duration: 0.56 },
      tank: { type: 'tank', duration: 0.72 },
      spider_mother: { type: 'spider_mother', duration: 0.56 },
      spider_baby: { type: 'spider_baby', duration: 0.46 },
      spaceship: { type: 'spaceship', duration: 0.9 },
      air_cyborg: { type: 'air_cyborg', duration: 0.65 },
      scorpion_drone: { type: 'scorpion_drone', duration: 0.56 },
      simple_drone: { type: 'simple_drone', duration: 0.48 },
    };
    const cfg = deathConfig[enemy.type];
    this.deathAnims.push({
      type: cfg.type,
      x: enemy.x,
      y: enemy.y,
      timer: cfg.duration,
      duration: cfg.duration,
      flipH: enemy.flipH,
    });

    if (enemy.type === 'spaceship') {
      this.triggerShake(9, 0.45);
      for (let i = 0; i < 4; i++) {
        this.spawnExplosionParticles(
          enemy.x + (Math.random() - 0.5) * 60,
          enemy.y + (Math.random() - 0.5) * 40,
        );
      }
    } else if (enemy.type === 'tank') {
      this.triggerShake(5, 0.3);
      for (let i = 0; i < 2; i++) {
        this.spawnExplosionParticles(
          enemy.x + (Math.random() - 0.5) * 36,
          enemy.y + (Math.random() - 0.5) * 28,
        );
      }
    }

    if (dropLootAndParticles) {
      this.spawnDeathParticles(enemy.x, enemy.y);
      const dropCount = enemy.type === 'spaceship' ? 5 : enemy.type === 'tank' ? 3 : 1;
      if (dropCount === 1) {
        this.spawnEnemyDrop(enemy.x, enemy.y);
      } else {
        const guaranteedSpecials = enemy.type === 'spaceship' ? 2 : 1;
        const spreadRadius = enemy.type === 'spaceship' ? 34 : 24;
        const baseAngle = Math.random() * Math.PI * 2;
        for (let i = 0; i < dropCount; i++) {
          const angle = baseAngle + (Math.PI * 2 * i) / dropCount;
          const dist = spreadRadius * (0.75 + Math.random() * 0.45);
          this.spawnEnemyDrop(
            enemy.x + Math.cos(angle) * dist,
            enemy.y + Math.sin(angle) * dist,
            i < guaranteedSpecials,
          );
        }
      }
    }
  }

  private spawnFrostAttackParticles(x: number, y: number): void {
    for (let i = 0; i < 12; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 55 + Math.random() * 85;
      const life = 0.2 + Math.random() * 0.2;
      this.deathParticles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 2.5 + Math.random() * 2.5,
        life,
        maxLife: life,
        color: i % 2 === 0 ? '#7dd3fc' : '#e0f2fe',
      });
    }
  }

  private spawnIceSlamParticles(x: number, y: number): void {
    for (let i = 0; i < 20; i++) {
      const angle = (i / 20) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
      const speed = 75 + Math.random() * 95;
      const life = 0.26 + Math.random() * 0.22;
      this.deathParticles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 3 + Math.random() * 3.5,
        life,
        maxLife: life,
        color: i % 3 === 0 ? '#38bdf8' : i % 3 === 1 ? '#bae6fd' : '#ffffff',
      });
    }
  }

  private spawnExplosionParticles(x: number, y: number): void {
    for (let i = 0; i < 18; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 45 + Math.random() * 110;
      const life = 0.25 + Math.random() * 0.3;
      this.deathParticles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 3.5 + Math.random() * 4,
        life,
        maxLife: life,
        color: i % 3 === 0 ? '#f97316' : i % 3 === 1 ? '#fde047' : '#ef4444',
      });
    }
  }

  private detonateAirMissile(
    proj: ProjectileEntity,
    deadEnemyIds: Set<number>,
  ): void {
    const r = proj.aoeRadius ?? 68;
    this.spawnExplosionParticles(proj.x, proj.y);
    this.triggerShake(2.8, 0.12);

    // Hits Player
    if (Math.hypot(this.player.x - proj.x, this.player.y + 6 - proj.y) <= r) {
      this.damagePlayer(proj.damage);
    }
    // Hits Generator Core
    if (Math.hypot(this.generator.x - proj.x, this.generator.y - proj.y) <= r + 14) {
      this.damageGenerator(proj.damage);
    }
    // Hits Defense Towers
    for (const tower of this.towers) {
      if (Math.hypot(tower.x - proj.x, tower.y - proj.y) <= r + 14) {
        this.damageTower(tower, proj.damage);
      }
    }
    // Hits Built Walls & Gates
    for (const bz of this.buildZones) {
      if (!bz.isBuilt || (bz.isGate && bz.isGateOpen)) continue;
      if (Math.hypot(bz.x - proj.x, bz.y - proj.y) <= r + 18) {
        this.damageBuildZone(bz, proj.damage);
      }
    }
    // Hits other nearby enemies in the blast area
    for (const other of this.enemies) {
      if (
        deadEnemyIds.has(other.id) ||
        other.id === proj.sourceEnemyId ||
        other.type === 'spaceship'
      ) {
        continue;
      }
      if (Math.hypot(other.x - proj.x, other.y - proj.y) <= r) {
        const appliedDamage =
          other.type === 'tank' ? Math.max(1, proj.damage * 0.75) : proj.damage;
        other.hp -= appliedDamage;
        other.hitFlashTimer = 0.08;
        if (other.hp <= 0) {
          this.killEnemy(other, deadEnemyIds, true);
        }
      }
    }
  }

  private updateDeathAnims(dt: number): void {
    const surviving: DeathAnimEntity[] = [];
    for (const da of this.deathAnims) {
      da.timer -= dt;
      if (da.timer > 0) {
        surviving.push(da);
      }
    }
    this.deathAnims = surviving;
  }

  private spawnDeathParticles(x: number, y: number): void {
    for (let i = 0; i < 20; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 50 + Math.random() * 70;
      const life = 0.35 + Math.random() * 0.35;
      this.deathParticles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 4 + Math.random() * 4,
        life,
        maxLife: life,
      });
    }
  }

  private spawnEnemyDrop(x: number, y: number, forceSpecial = false): void {
    if (forceSpecial || Math.random() < SPECIAL_LOOT_CHANCE) {
      if (Math.random() < WEAPON_SHARE_OF_SPECIAL) {
        this.loots.push({
          id: this.nextId++,
          type: 'weapon_crate',
          x,
          y,
          lifetime: LOOT_LIFETIME_SECONDS,
          animTime: 0,
          magnetized: false,
          weaponId: this.getWeaponDropId(),
        });
      } else if (Math.random() < HEALING_SHARE_OF_NON_WEAPON) {
        this.loots.push({
          id: this.nextId++,
          type: 'healing',
          x,
          y,
          lifetime: LOOT_LIFETIME_SECONDS,
          animTime: 0,
          magnetized: false,
        });
      } else {
        this.loots.push({
          id: this.nextId++,
          type: 'torch',
          x,
          y,
          lifetime: LOOT_LIFETIME_SECONDS,
          animTime: 0,
          magnetized: false,
        });
      }
      return;
    }

    this.loots.push({
      id: this.nextId++,
      type: 'crystal',
      x,
      y,
      lifetime: LOOT_LIFETIME_SECONDS,
      animTime: 0,
      magnetized: false,
    });
  }

  private getWeaponDropId(): WeaponId {
    if (this.survivalTimeSeconds < SMG_UNLOCK_TIME) {
      return 'shotgun';
    }
    if (this.survivalTimeSeconds < MACHINEGUN_UNLOCK_TIME) {
      return Math.random() < 0.5 ? 'shotgun' : 'smg';
    }
    if (this.survivalTimeSeconds < SMG_DROP_END_TIME) {
      return Math.random() < 0.5 ? 'smg' : 'machinegun';
    }
    return 'machinegun';
  }

  private updateProjectiles(dt: number): void {
    const surviving: ProjectileEntity[] = [];
    const deadEnemyIds = new Set<number>();

    for (const proj of this.projectiles) {
      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;
      proj.lifetime -= dt;
      if (proj.lifetime <= 0) {
        if (proj.owner === 'air_missile') {
          this.detonateAirMissile(proj, deadEnemyIds);
        }
        continue;
      }

      let consumed = false;

      if (proj.owner === 'player' || proj.owner === 'tower') {
        for (const e of this.enemies) {
          if (deadEnemyIds.has(e.id) || e.shadowDropTimer > 0) continue;
          const ext = getEnemyHalfExtents(e.type);
          if (
            aabbOverlap(
              proj.x,
              proj.y,
              proj.radius,
              proj.radius,
              e.x,
              e.y + ext.yOff,
              ext.hw,
              ext.hh,
            )
          ) {
            const appliedDamage =
              e.type === 'spaceship'
                ? Math.max(1, proj.damage * 0.65)
                : e.type === 'tank'
                  ? Math.max(1, proj.damage * 0.75)
                  : proj.damage;
            e.hp -= appliedDamage;
            e.hitFlashTimer = 0.08;
            consumed = true;
            if (e.hp <= 0) {
              this.killEnemy(e, deadEnemyIds, true);
            }
            break;
          }
        }
      } else if (proj.owner === 'air_missile') {
        // Detonates on contact with Player, Generator, Tower, Wall, or any other Enemy
        let hit =
          aabbOverlap(proj.x, proj.y, proj.radius, proj.radius, this.player.x, this.player.y + 8, 10, 10) ||
          aabbOverlap(proj.x, proj.y, proj.radius, proj.radius, this.generator.x, this.generator.y, 18, 18);
        if (!hit) {
          for (const tower of this.towers) {
            if (aabbOverlap(proj.x, proj.y, proj.radius, proj.radius, tower.x, tower.y, 18, 18)) {
              hit = true;
              break;
            }
          }
        }
        if (!hit) {
          for (const bz of this.buildZones) {
            if (!bz.isBuilt || (bz.isGate && bz.isGateOpen)) continue;
            if (aabbOverlap(proj.x, proj.y, proj.radius, proj.radius, bz.x, bz.y, 24, 24)) {
              hit = true;
              break;
            }
          }
        }
        if (!hit) {
          for (const other of this.enemies) {
            if (
              deadEnemyIds.has(other.id) ||
              other.id === proj.sourceEnemyId ||
              other.type === 'spaceship'
            ) {
              continue;
            }
            const ext = getEnemyHalfExtents(other.type);
            if (aabbOverlap(proj.x, proj.y, proj.radius, proj.radius, other.x, other.y, ext.hw, ext.hh)) {
              hit = true;
              break;
            }
          }
        }
        if (hit) {
          this.detonateAirMissile(proj, deadEnemyIds);
          consumed = true;
        }
      } else if (
        proj.owner === 'robot' ||
        proj.owner === 'cyborg' ||
        proj.owner === 'tank' ||
        proj.owner === 'spaceship' ||
        proj.owner === 'air_cyborg' ||
        proj.owner === 'scorpion_laser'
      ) {
        // Hits built walls/gates, defense towers, generator, and (for scorpion/air_cyborg/spaceship) player
        if (
          (proj.owner === 'scorpion_laser' ||
            proj.owner === 'air_cyborg' ||
            proj.owner === 'spaceship') &&
          aabbOverlap(
            proj.x,
            proj.y,
            proj.radius,
            proj.radius,
            this.player.x,
            this.player.y + 8,
            9,
            9,
          )
        ) {
          this.damagePlayer(proj.damage);
          consumed = true;
        }

        if (
          !consumed &&
          aabbOverlap(
            proj.x,
            proj.y,
            proj.radius,
            proj.radius,
            this.generator.x,
            this.generator.y,
            16,
            16,
          )
        ) {
          this.damageGenerator(proj.damage);
          consumed = true;
        }

        if (!consumed) {
          for (const tower of this.towers) {
            if (aabbOverlap(proj.x, proj.y, proj.radius, proj.radius, tower.x, tower.y, 16, 16)) {
              this.damageTower(tower, proj.damage);
              consumed = true;
              break;
            }
          }
        }

        if (!consumed && proj.owner !== 'air_cyborg') {
          for (const bz of this.buildZones) {
            if (!bz.isBuilt || (bz.isGate && bz.isGateOpen)) continue;
            if (aabbOverlap(proj.x, proj.y, proj.radius, proj.radius, bz.x, bz.y, 24, 24)) {
              this.damageBuildZone(bz, proj.damage);
              consumed = true;
              break;
            }
          }
        }
      } else if (proj.owner === 'simple_drone') {
        // Flying drone bullets bypass walls and hit Generator Core, Defense Towers, or Player
        if (
          aabbOverlap(proj.x, proj.y, proj.radius, proj.radius, this.generator.x, this.generator.y, 16, 16)
        ) {
          this.damageGenerator(proj.damage);
          consumed = true;
        }
        if (!consumed) {
          for (const tower of this.towers) {
            if (aabbOverlap(proj.x, proj.y, proj.radius, proj.radius, tower.x, tower.y, 16, 16)) {
              this.damageTower(tower, proj.damage);
              consumed = true;
              break;
            }
          }
        }
        if (
          !consumed &&
          aabbOverlap(proj.x, proj.y, proj.radius, proj.radius, this.player.x, this.player.y + 8, 8, 8)
        ) {
          this.damagePlayer(proj.damage);
          consumed = true;
        }
      } else if (proj.owner === 'droid') {
        // Hits Player; blocked by walls/towers/generator
        if (
          aabbOverlap(
            proj.x,
            proj.y,
            proj.radius,
            proj.radius,
            this.player.x,
            this.player.y + 8,
            8,
            8,
          )
        ) {
          this.damagePlayer(proj.damage);
          consumed = true;
        } else {
          const solids = this.getSolidBoxes();
          for (const s of solids) {
            if (aabbOverlap(proj.x, proj.y, proj.radius, proj.radius, s.x, s.y, s.hw, s.hh)) {
              consumed = true;
              break;
            }
          }
        }
      }

      if (!consumed) {
        surviving.push(proj);
      }
    }

    this.projectiles = surviving;
    if (deadEnemyIds.size > 0) {
      this.enemies = this.enemies.filter((e) => !deadEnemyIds.has(e.id));
    }
  }

  private updateLoots(dt: number): void {
    const p = this.player;
    const surviving: LootEntity[] = [];

    for (const loot of this.loots) {
      loot.lifetime -= dt;
      loot.animTime += dt;
      if (loot.lifetime <= 0) continue;

      if (loot.type === 'crystal') {
        const dist = Math.hypot(p.x - loot.x, p.y - loot.y);
        if (dist <= PLAYER_MAGNET_RADIUS) {
          loot.magnetized = true;
        }
        if (loot.magnetized) {
          const dx = p.x - loot.x;
          const dy = p.y - loot.y;
          const d = Math.hypot(dx, dy);
          if (d <= CRYSTAL_SPEED * dt + 14) {
            p.crystals += 1;
            continue;
          }
          loot.x += (dx / d) * CRYSTAL_SPEED * dt;
          loot.y += (dy / d) * CRYSTAL_SPEED * dt;
        }
        if (aabbOverlap(loot.x, loot.y, 9, 9, p.x, p.y + 8, 8, 8)) {
          p.crystals += 1;
          continue;
        }
      } else if (loot.type === 'healing') {
        const dist = Math.hypot(p.x - loot.x, p.y + 8 - loot.y);
        if (dist <= 30 && p.health < p.maxHealth) {
          p.health = Math.min(p.maxHealth, p.health + HEALING_AMOUNT);
          continue;
        }
      } else if (loot.type === 'torch') {
        const dist = Math.hypot(p.x - loot.x, p.y + 8 - loot.y);
        if (dist <= 30) {
          p.temp = Math.min(p.maxTemp, p.temp + TORCH_HEAT_AMOUNT);
          continue;
        }
      } else if (loot.type === 'weapon_crate' && loot.weaponId) {
        const dist = Math.hypot(p.x - loot.x, p.y + 8 - loot.y);
        if (dist <= 28) {
          p.weaponId = loot.weaponId;
          p.shootCooldown = 0;
          continue;
        }
      }

      surviving.push(loot);
    }

    this.loots = surviving;
  }

  private updateDeathParticles(dt: number): void {
    const surviving: DeathParticle[] = [];
    for (const p of this.deathParticles) {
      p.life -= dt;
      if (p.life <= 0) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      surviving.push(p);
    }
    this.deathParticles = surviving;
  }

  private updateSnowParticles(dt: number): void {
    const camX = this.player.x;
    const camY = this.player.y;
    const boundX = 640;
    const boundY = 460;

    for (let i = 0; i < this.snowParticles.length; i++) {
      const s = this.snowParticles[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;

      if (s.y > camY + boundY || s.x > camX + boundX || s.x < camX - boundX) {
        this.snowParticles[i] = this.createSnowParticle(s.layer, false);
      }
    }
  }

  private emitHudSnapshot(): void {
    this.onHudUpdate({
      playerHp: Math.floor(this.player.health),
      playerMaxHp: Math.floor(this.player.maxHealth),
      generatorHp: Math.floor(this.generator.health),
      generatorMaxHp: Math.floor(this.generator.maxHealth),
      temperature: Math.floor(this.player.temp),
      crystals: this.player.crystals,
      weaponName: WEAPONS[this.player.weaponId].name,
      survivalTimeSeconds: this.survivalTimeSeconds,
      enemiesKilled: this.enemiesKilled,
      completedWalls: this.generator.completedWalls,
      touchModeActive: this.touchModeActive,
      gameOver: this.gameOver,
      gameOverMessage: this.gameOverMessage,
    });
  }
}
