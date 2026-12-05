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
  DeathParticle,
  DefenseTowerEntity,
  EnemyEntity,
  EnemyType,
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

function getEnemyHalfExtents(type: EnemyType): { hw: number; hh: number; yOff: number } {
  switch (type) {
    case 'monster':
      return { hw: 18, hh: 18, yOff: 0 };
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
  }
}

export class ArcticGameEngine {
  private nextId = 1;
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
    const dt = Math.min(rawDt, 0.05);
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
    p.weaponFireAnimTimer = 0.085;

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

    if (this.survivalTimeSeconds >= 120.0 && !hasTank && Math.random() < 0.01) {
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

    const offsetX = Math.random() * sp.regionW * Math.sign(sp.dirX);
    const offsetY = Math.random() * sp.regionH * Math.sign(sp.dirY);
    this.spawnEnemy(type, sp.x + offsetX, sp.y + offsetY);
  }

  private spawnEnemy(type: EnemyType, x: number, y: number): void {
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
      animTime: Math.random() * 2,
      hitFlashTimer: 0,
      wallAttackTimer: 0,
      behaviorState: 'approach',
      shotsRemaining: 0,
      shotTimer: 0,
      repositionTimer: 0,
      repositionSide: 1,
      eggTimer: 5.0,
      cannonTimer: 0,
      cannonAnimTimer: 0,
      deploymentTimer: 2.0,
      deploymentSpawnTimer: 0,
      deployedDroids: 0,
      isDeploying: false,
      deployAnimTime: 0,
      fireTimer: 0,
      shootAnimTimer: 0,
    };

    switch (type) {
      case 'monster':
        base.hp = 30;
        base.maxHp = 30;
        base.speed = 75;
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
        base.hp = 300;
        base.maxHp = 300;
        base.speed = 12;
        base.deploymentTimer = 2.0;
        break;
      case 'droid':
        base.hp = 10;
        base.maxHp = 10;
        base.speed = 45;
        break;
    }

    this.enemies.push(base);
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
    const spawnQueue: { type: EnemyType; x: number; y: number }[] = [];

    for (const e of this.enemies) {
      if (deadEnemyIds.has(e.id)) continue;

      e.animTime += dt;
      if (e.hitFlashTimer > 0) {
        e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
      }

      const ext = getEnemyHalfExtents(e.type);

      if (e.type === 'monster') {
        e.wallAttackTimer = Math.max(0, e.wallAttackTimer - dt);
        const dx = this.player.x - e.x;
        const dy = this.player.y - e.y;
        const dist = Math.hypot(dx, dy) || 1;
        e.vx = (dx / dist) * e.speed;
        e.vy = (dy / dist) * e.speed;
        if (Math.abs(dx) > 0.1) e.flipH = dx < 0;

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

        // Kamikaze on Player
        if (aabbOverlap(e.x, e.y, ext.hw, ext.hh, this.player.x, this.player.y + 8, 8, 8)) {
          this.damagePlayer(15);
          this.killEnemy(e, deadEnemyIds, true);
          continue;
        }

        // Attack blocking wall
        for (const col of moved.collided) {
          if (col.kind === 'build_zone' && col.ref && e.wallAttackTimer <= 0) {
            this.damageBuildZone(col.ref as BuildZoneEntity, 15);
            e.wallAttackTimer = 0.8;
            break;
          }
        }
      } else if (e.type === 'robot') {
        e.wallAttackTimer = Math.max(0, e.wallAttackTimer - dt);
        const target = this.findStructureTarget(e.x, e.y);
        const dx = target.x - e.x;
        const dy = target.y - e.y;
        const dist = Math.hypot(dx, dy) || 1;
        e.vx = (dx / dist) * e.speed;
        e.vy = (dy / dist) * e.speed;
        if (Math.abs(dx) > 0.1) e.flipH = dx < 0;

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

        for (const col of moved.collided) {
          if (e.wallAttackTimer <= 0) {
            if (col.kind === 'generator') {
              this.damageGenerator(25);
              this.killEnemy(e, deadEnemyIds, true);
              break;
            } else if (col.kind === 'tower' && col.ref) {
              this.damageTower(col.ref as DefenseTowerEntity, 25);
              this.killEnemy(e, deadEnemyIds, true);
              break;
            } else if (col.kind === 'build_zone' && col.ref) {
              this.damageBuildZone(col.ref as BuildZoneEntity, 25);
              this.killEnemy(e, deadEnemyIds, true);
              break;
            }
          }
        }
      } else if (e.type === 'cyborg_ranged') {
        const target = this.findStructureTarget(e.x, e.y);
        const toX = target.x - e.x;
        const toY = target.y - e.y;
        const dist = Math.hypot(toX, toY) || 1;
        const dirX = toX / dist;
        const dirY = toY / dist;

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
            const angle = Math.atan2(dirY, dirX);
            this.projectiles.push({
              id: this.nextId++,
              owner: 'cyborg',
              x: e.x + dirX * 14,
              y: e.y + dirY * 14,
              vx: dirX * 360,
              vy: dirY * 360,
              rotation: angle,
              damage: 4,
              lifetime: 1.2,
              radius: 4,
            });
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
          e.flipH = e.behaviorState === 'burst' ? dirX > 0 : dirX < 0;
        }
      } else if (e.type === 'spider_mother') {
        e.eggTimer -= dt;
        if (e.eggTimer <= 0) {
          e.eggTimer = 5.0;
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
          this.killEnemy(e, deadEnemyIds, true);
        }
      } else if (e.type === 'spider_baby') {
        const dx = this.player.x - e.x;
        const dy = this.player.y - e.y;
        const dist = Math.hypot(dx, dy) || 1;
        e.vx = (dx / dist) * e.speed;
        e.vy = (dy / dist) * e.speed;
        if (Math.abs(dx) > 0.05) e.flipH = dx < 0;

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
          this.killEnemy(e, deadEnemyIds, false);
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
            e.cannonAnimTimer = 0.35;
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

        // Droid deployment around target structure (exact match to EnemyTank.gd)
        if (e.isDeploying) {
          e.deployAnimTime += dt;
          e.deploymentSpawnTimer -= dt;
          if (e.deploymentSpawnTimer <= 0) {
            const angle = (Math.PI * 2 * e.deployedDroids) / 5;
            spawnQueue.push({
              type: 'droid',
              x: target.x + Math.cos(angle) * 64,
              y: target.y + Math.sin(angle) * 64,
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
        e.fireTimer = Math.max(0, e.fireTimer - dt);
        e.shootAnimTimer = Math.max(0, e.shootAnimTimer - dt);

        const dx = this.player.x - e.x;
        const dy = this.player.y - e.y;
        const dist = Math.hypot(dx, dy) || 1;
        const dirX = dx / dist;
        const dirY = dy / dist;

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
              x: e.x + dirX * 14,
              y: e.y + dirY * 14,
              vx: dirX * 600,
              vy: dirY * 600,
              rotation: Math.atan2(dirY, dirX),
              damage: 15,
              lifetime: 0.9,
              radius: 4,
            });
            e.fireTimer = 0.4;
            e.shootAnimTimer = 0.15;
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
      }
    }

    if (deadEnemyIds.size > 0) {
      this.enemies = this.enemies.filter((e) => !deadEnemyIds.has(e.id));
    }

    for (const s of spawnQueue) {
      this.spawnEnemy(s.type, s.x, s.y);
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

    if (dropLootAndParticles) {
      this.spawnDeathParticles(enemy.x, enemy.y);
      this.spawnEnemyDrop(enemy.x, enemy.y);
    }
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

  private spawnEnemyDrop(x: number, y: number): void {
    if (Math.random() < SPECIAL_LOOT_CHANCE) {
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
      if (proj.lifetime <= 0) continue;

      let consumed = false;

      if (proj.owner === 'player' || proj.owner === 'tower') {
        for (const e of this.enemies) {
          if (deadEnemyIds.has(e.id)) continue;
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
            e.hp -= proj.damage;
            e.hitFlashTimer = 0.08;
            consumed = true;
            if (e.hp <= 0) {
              const drops = e.type !== 'spider_baby' && e.type !== 'droid';
              this.killEnemy(e, deadEnemyIds, drops);
            }
            break;
          }
        }
      } else if (proj.owner === 'cyborg' || proj.owner === 'tank') {
        // Hits built walls/gates, defense towers, and generator
        if (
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

        if (!consumed) {
          for (const bz of this.buildZones) {
            if (!bz.isBuilt || (bz.isGate && bz.isGateOpen)) continue;
            if (aabbOverlap(proj.x, proj.y, proj.radius, proj.radius, bz.x, bz.y, 24, 24)) {
              this.damageBuildZone(bz, proj.damage);
              consumed = true;
              break;
            }
          }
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
