import {
  AIR_CYBORG_AIM_DOWN,
  AIR_CYBORG_DEATH_FRAMES,
  AIR_CYBORG_FLY_SIDE,
  AIR_CYBORG_FLY_UP,
  AIR_CYBORG_LAND_FRAMES,
  AIR_CYBORG_MISSILE_FRAMES,
  AIR_CYBORG_SHOOT_SIDE,
  AIR_CYBORG_SHOOT_UP,
  BULLET_FRAME,
  CRYSTAL_FRAMES,
  CYBORG_RANGED_AIM_DOWN,
  CYBORG_RANGED_AIM_UP,
  CYBORG_RANGED_DEATH_FRAMES,
  CYBORG_RANGED_IDLE_FRAME,
  CYBORG_RANGED_SHOOT_FRAMES,
  CYBORG_RANGED_WALK_SIDE,
  CYBORG_RANGED_WALK_UP,
  DOOR_OPEN_FRAMES,
  DROID_DEATH_FRAMES,
  DROID_DIR_SHOOT,
  DROID_DIR_WALK,
  DROID_JR_AIM_DOWN,
  DROID_JR_DEATH_FRAMES,
  DROID_JR_EMERGE_FRAMES,
  DROID_JR_SHOOT_FRAMES,
  DROID_JR_WALK_SIDE,
  DROID_JR_WALK_UP,
  DROID_SHOOT_LEFT_FRAMES,
  DROID_SHOOT_RIGHT_FRAMES,
  GATE_DESTROY_FRAMES,
  GENERATOR_FREEZING_FRAMES,
  GENERATOR_HOT_FRAMES,
  HEALING_FRAMES,
  LoadedAssets,
  MONSTER2_DEATH_FRAMES,
  MONSTER2_LEAP_AIR,
  MONSTER2_SLAM_FRAMES,
  MONSTER2_WALK_DOWN,
  MONSTER2_WALK_SIDE,
  MONSTER2_WALK_UP,
  MONSTER_DEATH_FRAMES,
  MONSTER_DIR_ATTACK,
  MONSTER_DIR_WALK,
  PLAYER_DIR_FRAMES,
  SCORPION_BALL_FRAME,
  SCORPION_CLAW_DIAG,
  SCORPION_CLAW_SIDE,
  SCORPION_DEATH_FRAMES,
  SCORPION_TAIL_LASER,
  SCORPION_UNFOLD_FRAMES,
  SCORPION_WALK_DOWN,
  SCORPION_WALK_SIDE,
  SCORPION_WALK_UP,
  SHIP1_DIAG_FRAMES,
  SHIP1_DOWN_FRAMES,
  SHIP1_SIDE_FRAMES,
  SHIP1_UP_FRAMES,
  SHIP2_DEPLOY_BAY,
  SHIP2_DEPLOY_MAIN,
  SHIP2_FIRE_DIAG,
  SHIP2_FIRE_SIDE,
  SIMPLE_DRONE_DEATH_FRAMES,
  SIMPLE_DRONE_FLY_LEFT,
  SIMPLE_DRONE_FLY_RIGHT,
  SIMPLE_DRONE_FLY_UP,
  SIMPLE_DRONE_SHOOT_LEFT,
  SIMPLE_DRONE_SHOOT_RIGHT,
  SPIDER_BABY_ATTACK_FRAMES,
  SPIDER_BABY_DEATH_FRAMES,
  SPIDER_BABY_HATCH_FRAMES,
  SPIDER_BABY_WALK_SIDE,
  SPIDER_BABY_WALK_UP,
  SPIDER_MOTHER_ATTACK_FRAMES,
  SPIDER_MOTHER_DEATH_FRAMES,
  SPIDER_MOTHER_EGG_FRAMES,
  SPIDER_MOTHER_WALK_SIDE,
  SPIDER_MOTHER_WALK_UP,
  TANK_DEATH_FRAMES,
  TANK_DEPLOY_FRAMES,
  TANK_FIRE_FRAMES,
  TANK_MOVE_FRAMES,
  TORCH_FRAMES,
  TOWER_DESTROY_FRAMES,
  TOWER_FIRE_DOWN_RIGHT,
  TOWER_FIRE_RIGHT,
  TOWER_FIRE_UP_RIGHT,
  TOWER_IDLE_FRAME,
  WALL_DAMAGED_FRAME,
  WALL_DESTROY_FRAMES,
  WALL_FRAME,
  WEAPON_ATLAS,
  WEAPON_DROP_ICONS,
} from './assets';
import {
  BACKGROUND_POS,
  BACKGROUND_SCALE,
  CAMERA_ZOOM,
  PLAYER_WEAPON_MOUNT_OFFSET,
  WEAPON_WALK_BOB,
  WEAPONS,
} from './constants';
import {
  BuildZoneEntity,
  DeathAnimEntity,
  DeathParticle,
  DefenseTowerEntity,
  EnemyEntity,
  FacingDir,
  GeneratorState,
  LootEntity,
  PlayerState,
  ProjectileEntity,
  Rect,
  SnowParticle,
  Vec2,
} from './types';

export interface RenderTouchOverlay {
  active: boolean;
  movementCenter: Vec2;
  movementVector: Vec2;
  movementFingerActive: boolean;
  stickRadius: number;
  knobRadius: number;
  aimFingerActive: boolean;
  aimTouchPos: Vec2;
}

export interface RenderState {
  width: number;
  height: number;
  cameraX: number;
  cameraY: number;
  shakeOffsetX: number;
  shakeOffsetY: number;
  player: PlayerState;
  generator: GeneratorState;
  buildZones: BuildZoneEntity[];
  towers: DefenseTowerEntity[];
  enemies: EnemyEntity[];
  projectiles: ProjectileEntity[];
  loots: LootEntity[];
  deathAnims: DeathAnimEntity[];
  deathParticles: DeathParticle[];
  snowParticles: SnowParticle[];
  touchOverlay: RenderTouchOverlay;
  assets: LoadedAssets;
  time: number;
}

function drawAtlasFrame(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  rect: Rect,
  x: number,
  y: number,
  scaleX: number,
  scaleY: number,
  options?: {
    flipH?: boolean;
    flipV?: boolean;
    rotation?: number;
    offsetX?: number;
    offsetY?: number;
    tint?: string;
    alpha?: number;
  },
): void {
  if (!rect) return;
  const dw = rect.w * scaleX;
  const dh = rect.h * scaleY;
  const flipH = options?.flipH ?? false;
  const flipV = options?.flipV ?? false;
  const rotation = options?.rotation ?? 0;
  const offsetX = options?.offsetX ?? 0;
  const offsetY = options?.offsetY ?? 0;

  ctx.save();
  if (options?.alpha !== undefined) {
    ctx.globalAlpha = options.alpha;
  }
  ctx.translate(x, y);
  if (rotation !== 0) {
    ctx.rotate(rotation);
  }
  ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
  ctx.drawImage(
    img,
    rect.x,
    rect.y,
    rect.w,
    rect.h,
    -dw / 2 + offsetX,
    -dh / 2 + offsetY,
    dw,
    dh,
  );
  if (options?.tint) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = options.tint;
    ctx.fillRect(-dw / 2 + offsetX, -dh / 2 + offsetY, dw, dh);
  }
  ctx.restore();
}

export function renderGame(ctx: CanvasRenderingContext2D, state: RenderState): void {
  const { width, height, assets } = state;

  // Base deep arctic void backdrop (Color(0.1, 0.12, 0.18, 1))
  ctx.fillStyle = '#1a1f2e';
  ctx.fillRect(0, 0, width, height);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // World-space transform (Camera2D centered on Player with 1.5x zoom)
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.scale(CAMERA_ZOOM, CAMERA_ZOOM);
  ctx.translate(
    -(state.cameraX + state.shakeOffsetX),
    -(state.cameraY + state.shakeOffsetY),
  );

  // 1. Background Floor
  const bgImg = assets.background;
  if (bgImg) {
    const bw = bgImg.width * BACKGROUND_SCALE;
    const bh = bgImg.height * BACKGROUND_SCALE;
    ctx.drawImage(
      bgImg,
      BACKGROUND_POS.x - bw / 2,
      BACKGROUND_POS.y - bh / 2,
      bw,
      bh,
    );
  }

  // 2. Generator Heat Zone visual indicator (warm glow & perimeter ring)
  drawHeatZone(ctx, state.generator, state.time);

  // 3. Unbuilt Build Zones (ground markers)
  for (const bz of state.buildZones) {
    if (!bz.isBuilt) {
      drawBuildZone(ctx, bz, assets, state.player.crystals);
    }
  }

  // 4. Built Walls first, then Gates on top so gate pillars cleanly overlap wall ends
  for (const bz of state.buildZones) {
    if (bz.isBuilt && !bz.isGate) {
      drawBuiltStructure(ctx, bz, assets);
    }
  }
  for (const bz of state.buildZones) {
    if (bz.isBuilt && bz.isGate) {
      drawBuiltStructure(ctx, bz, assets);
    }
  }

  // 5. Loot drops (crystals, weapon crates, healing, torches)
  for (const loot of state.loots) {
    drawLoot(ctx, loot, assets, state.time);
  }

  // 6. Generator
  drawGenerator(ctx, state.generator, assets);

  // 7. Defense Towers
  for (const tower of state.towers) {
    drawTower(ctx, tower, assets);
  }

  // 7.5 Death Animations (Monster 1 shatter / Droid 1 explosion)
  for (const da of state.deathAnims) {
    drawDeathAnim(ctx, da, assets);
  }

  // 8. Ground & low-altitude Enemies (sorted by y for clean top-down overlap)
  const groundEnemies = state.enemies
    .filter((e) => e.type !== 'spaceship')
    .sort((a, b) => a.y - b.y);
  for (const enemy of groundEnemies) {
    drawEnemy(ctx, enemy, assets);
  }

  // 9. Player + equipped Weapon
  drawPlayer(ctx, state.player, assets, state.time);

  // 10. Projectiles
  for (const proj of state.projectiles) {
    drawProjectile(ctx, proj, assets);
  }

  // 10.5 High-altitude Spaceships flying overhead
  for (const enemy of state.enemies) {
    if (enemy.type === 'spaceship') {
      drawEnemy(ctx, enemy, assets);
    }
  }

  // 11. Death & Attack Particles
  for (const p of state.deathParticles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    if (p.color) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      ctx.restore();
    } else {
      ctx.fillStyle = `rgba(204, 230, 255, ${alpha.toFixed(2)})`;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
  }

  // 12. Blizzard Snowfall (attached to camera space in world scale)
  for (const s of state.snowParticles) {
    ctx.fillStyle =
      s.layer === 'near'
        ? `rgba(230, 250, 255, ${s.alpha.toFixed(2)})`
        : `rgba(204, 235, 255, ${s.alpha.toFixed(2)})`;
    ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
  }

  ctx.restore();

  // 13. Subtle cold vignette when freezing (< 50% temp)
  if (state.player.temp < 50) {
    const intensity = Math.min(1, (50 - state.player.temp) / 50);
    const grad = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.3,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.72,
    );
    grad.addColorStop(0, 'rgba(100, 210, 255, 0)');
    grad.addColorStop(1, `rgba(110, 215, 255, ${(intensity * 0.38).toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  // 14. Touch Controls Overlay (screen space, exact match to MobileControls.gd)
  if (state.touchOverlay.active) {
    drawTouchControls(ctx, state.touchOverlay);
  }
}

function drawHeatZone(
  ctx: CanvasRenderingContext2D,
  gen: GeneratorState,
  time: number,
): void {
  const pulse = 1 + Math.sin(time * 2.4) * 0.015;
  const r = gen.currentHeatRadius * pulse;

  const grad = ctx.createRadialGradient(gen.x, gen.y, 12, gen.x, gen.y, r);
  const isHot = gen.health > gen.maxHealth * 0.5;
  if (isHot) {
    grad.addColorStop(0, 'rgba(255, 165, 65, 0.20)');
    grad.addColorStop(0.7, 'rgba(255, 140, 50, 0.07)');
    grad.addColorStop(1, 'rgba(255, 140, 50, 0)');
  } else {
    grad.addColorStop(0, 'rgba(110, 200, 255, 0.16)');
    grad.addColorStop(0.7, 'rgba(90, 180, 240, 0.05)');
    grad.addColorStop(1, 'rgba(90, 180, 240, 0)');
  }

  ctx.save();
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(gen.x, gen.y, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = isHot
    ? 'rgba(255, 180, 90, 0.34)'
    : 'rgba(130, 215, 255, 0.32)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([7, 5]);
  ctx.beginPath();
  ctx.arc(gen.x, gen.y, gen.currentHeatRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawGenerator(
  ctx: CanvasRenderingContext2D,
  gen: GeneratorState,
  assets: LoadedAssets,
): void {
  const img = assets.generator;
  const frames =
    gen.health > gen.maxHealth * 0.5
      ? GENERATOR_HOT_FRAMES
      : GENERATOR_FREEZING_FRAMES;
  const frameIdx =
    Math.max(0, Math.floor(gen.animTime * 6)) % frames.length;

  if (img) {
    drawAtlasFrame(ctx, img, frames[frameIdx], gen.x, gen.y, 0.4, 0.4);
  } else {
    ctx.fillStyle = gen.health > gen.maxHealth * 0.5 ? '#ff9933' : '#66ccff';
    ctx.fillRect(gen.x - 16, gen.y - 16, 32, 32);
  }

  if (gen.flashTimer > 0) {
    ctx.save();
    ctx.fillStyle = gen.flashColor;
    ctx.globalAlpha = Math.min(0.65, gen.flashTimer * 4);
    ctx.beginPath();
    ctx.arc(gen.x, gen.y, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Health bar above generator when damaged
  if (gen.health < gen.maxHealth) {
    drawMiniHealthBar(ctx, gen.x, gen.y - 46, 56, 6, gen.health / gen.maxHealth, '#f59e0b');
  }
}

function drawBuildZone(
  ctx: CanvasRenderingContext2D,
  bz: BuildZoneEntity,
  assets: LoadedAssets,
  playerCrystals: number,
): void {
  const img = assets.buildZone;
  ctx.save();
  ctx.translate(bz.x, bz.y);

  if (img) {
    const dw = img.width * 0.1;
    const dh = img.height * 0.1;
    ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
  } else {
    ctx.strokeStyle = '#38c6eb';
    ctx.lineWidth = 2;
    ctx.strokeRect(-22, -22, 44, 44);
  }

  // Cost panel below zone (exact match to BuildZone.tscn)
  const canAfford = playerCrystals >= bz.buildCost;
  const label = `${bz.buildCost} cristais`;
  ctx.font = 'bold 11px system-ui, sans-serif';
  const textW = ctx.measureText(label).width;
  const panelW = Math.max(74, textW + 14);
  const panelH = 20;
  const px = -panelW / 2;
  const py = 26;

  ctx.fillStyle = 'rgba(9, 20, 31, 0.92)';
  ctx.strokeStyle = canAfford ? '#38c6eb' : 'rgba(100, 140, 165, 0.7)';
  ctx.lineWidth = 1;
  roundRect(ctx, px, py, panelW, panelH, 5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = canAfford ? '#c7f0ff' : '#8aa8b8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, py + panelH / 2 + 0.5);

  // Build progress bar above zone
  if (bz.buildProgress > 0) {
    const ratio = Math.min(1, bz.buildProgress / bz.buildDuration);
    ctx.fillStyle = 'rgba(9, 20, 31, 0.9)';
    ctx.fillRect(-24, -32, 48, 8);
    ctx.fillStyle = '#38c6eb';
    ctx.fillRect(-23, -31, 46 * ratio, 6);
  }

  ctx.restore();
}

function drawBuiltStructure(
  ctx: CanvasRenderingContext2D,
  bz: BuildZoneEntity,
  assets: LoadedAssets,
): void {
  // Subtle counter-rotation (+0.085 rad) levels the ~5deg isometric angle of the wall/gate art
  const WALL_ISO_LEVEL = 0.085;

  ctx.save();
  ctx.translate(bz.x, bz.y);
  ctx.rotate(bz.rotation);

  if (bz.isGate) {
    const img = assets.door;
    if (img) {
      const idx = Math.max(0, Math.min(DOOR_OPEN_FRAMES.length - 1, bz.doorFrame));
      const rect = DOOR_OPEN_FRAMES[idx];
      const dw = 66;
      const dh = 40;
      ctx.save();
      ctx.rotate(WALL_ISO_LEVEL);
      ctx.drawImage(img, rect.x, rect.y, rect.w, rect.h, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();
    } else {
      ctx.fillStyle = bz.isGateOpen ? 'rgba(56, 198, 235, 0.35)' : '#4c7c96';
      ctx.fillRect(-26, -12, 52, 24);
    }
  } else {
    // Duplicate two overlapping tight-cropped wall blocks per 48px segment (at x = -12 and +12)
    // so adjacent wall segments interlock into one continuous, gapless fortress wall.
    const isDamaged = bz.hp < bz.maxHp * 0.5;
    const tileOffsets = [-12, 12];
    const dw = 38;
    const dh = 26;

    if (isDamaged && assets.door) {
      const rect = WALL_DAMAGED_FRAME;
      for (const ox of tileOffsets) {
        ctx.save();
        ctx.translate(ox, 0);
        ctx.rotate(WALL_ISO_LEVEL);
        ctx.drawImage(assets.door, rect.x, rect.y, rect.w, rect.h, -dw / 2, -dh / 2, dw, dh);
        ctx.restore();
      }
    } else if (assets.wall) {
      const rect = WALL_FRAME;
      for (const ox of tileOffsets) {
        ctx.save();
        ctx.translate(ox, 0);
        ctx.rotate(WALL_ISO_LEVEL);
        ctx.drawImage(assets.wall, rect.x, rect.y, rect.w, rect.h, -dw / 2, -dh / 2, dw, dh);
        ctx.restore();
      }
    } else {
      ctx.fillStyle = '#5c728a';
      ctx.fillRect(-26, -14, 52, 28);
    }
  }

  if (bz.hitFlashTimer > 0) {
    ctx.fillStyle = 'rgba(255, 80, 80, 0.42)';
    ctx.fillRect(-28, -14, 56, 28);
  }

  ctx.restore();

  if (bz.hp < bz.maxHp) {
    drawMiniHealthBar(ctx, bz.x, bz.y - 26, 36, 4, bz.hp / bz.maxHp, '#38bdf8');
  }
}

function drawTower(
  ctx: CanvasRenderingContext2D,
  tower: DefenseTowerEntity,
  assets: LoadedAssets,
): void {
  const img = assets.tower;
  const aimCos = Math.cos(tower.aimAngle);
  const aimSin = Math.sin(tower.aimAngle);

  let frame = TOWER_IDLE_FRAME;
  let flipH = aimCos > 0;
  if (tower.isFiring) {
    const seq =
      aimSin < -0.35
        ? TOWER_FIRE_UP_RIGHT
        : aimSin > 0.35
          ? TOWER_FIRE_DOWN_RIGHT
          : TOWER_FIRE_RIGHT;
    frame = seq[Math.max(0, Math.floor(tower.animTime * 20)) % seq.length];
    flipH = aimCos < 0;
  }

  if (img) {
    drawAtlasFrame(ctx, img, frame, tower.x, tower.y, 0.24, 0.24, { flipH });
  } else {
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(tower.x - 16, tower.y - 16, 32, 32);
  }

  if (tower.hitFlashTimer > 0) {
    ctx.fillStyle = 'rgba(255, 80, 80, 0.45)';
    ctx.fillRect(tower.x - 18, tower.y - 18, 36, 36);
  }

  if (tower.hp < tower.maxHp) {
    drawMiniHealthBar(ctx, tower.x, tower.y - 34, 38, 4, tower.hp / tower.maxHp, '#22d3ee');
  }
}

function angleToFacingDir(angle: number): FacingDir {
  if (angle >= -Math.PI * 0.75 && angle < -Math.PI * 0.25) return 'up';
  if (angle >= -Math.PI * 0.25 && angle < Math.PI * 0.25) return 'right';
  if (angle >= Math.PI * 0.25 && angle < Math.PI * 0.75) return 'down';
  return 'left';
}

function drawPlayerWeapon(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  assets: LoadedAssets,
  frameIdx: number,
  time: number,
): void {
  const weaponCfg = WEAPONS[player.weaponId];
  if (!weaponCfg.spriteKey) return;
  const weaponImg = assets[weaponCfg.spriteKey];
  if (!weaponImg) return;

  const atlas =
    player.weaponId === 'pistol' ||
    player.weaponId === 'shotgun' ||
    player.weaponId === 'smg' ||
    player.weaponId === 'machinegun'
      ? WEAPON_ATLAS[player.weaponId]
      : null;
  if (!atlas) return;

  const bobY = player.isWalking ? WEAPON_WALK_BOB[frameIdx % WEAPON_WALK_BOB.length] : 0;
  const mountX = player.x + PLAYER_WEAPON_MOUNT_OFFSET.x;
  const mountY = player.y + PLAYER_WEAPON_MOUNT_OFFSET.y + bobY;
  const flipV = Math.cos(player.aimAngle) < 0;

  let rect = atlas.idle;
  if (player.weaponFireAnimTimer > 0) {
    if (player.weaponId === 'pistol') {
      if (player.weaponFireAnimTimer > 0.1) {
        rect = atlas.fire[0];
      } else if (player.weaponFireAnimTimer > 0.05) {
        rect = atlas.fire[1];
      } else {
        rect = atlas.fire[2];
      }
    } else if (player.weaponId === 'shotgun') {
      if (player.weaponFireAnimTimer > 0.24) {
        rect = atlas.fire[0];
      } else if (player.weaponFireAnimTimer > 0.12) {
        rect = atlas.fire[1];
      } else {
        rect = atlas.fire[2];
      }
    } else {
      // Rapid-fire cycling for SMG and Machine Gun
      const speed = player.weaponId === 'machinegun' ? 28 : 20;
      const idx = Math.floor(time * speed) % atlas.fire.length;
      rect = atlas.fire[idx];
    }
  }

  const scale = weaponCfg.spriteScale;
  const dw = rect.w * scale;
  const dh = rect.h * scale;

  ctx.save();
  ctx.translate(mountX, mountY);
  ctx.rotate(player.aimAngle);
  ctx.scale(1, flipV ? -1 : 1);
  ctx.drawImage(
    weaponImg,
    rect.x,
    rect.y,
    rect.w,
    rect.h,
    -rect.pivotX * scale + weaponCfg.spriteOffset.x,
    -rect.pivotY * scale + weaponCfg.spriteOffset.y,
    dw,
    dh,
  );
  ctx.restore();
}

function drawPlayer(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  assets: LoadedAssets,
  time: number,
): void {
  const img = assets.player;
  const dir = angleToFacingDir(player.aimAngle);
  const frames = PLAYER_DIR_FRAMES[dir];
  const frameIdx = player.isWalking ? Math.floor(player.walkAnimTime * 8) % frames.length : 0;
  const scale = 0.34;

  // Draw weapon behind player when aiming up (back view)
  if (dir === 'up') {
    drawPlayerWeapon(ctx, player, assets, frameIdx, time);
  }

  if (img) {
    drawAtlasFrame(ctx, img, frames[frameIdx], player.x, player.y, scale, scale);
  } else {
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(player.x - 10, player.y - 16, 20, 32);
  }

  if (player.damageFlashTimer > 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 45, 45, 0.5)';
    ctx.beginPath();
    ctx.arc(player.x, player.y + 4, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (dir !== 'up') {
    drawPlayerWeapon(ctx, player, assets, frameIdx, time);
  }
}

function drawDeathAnim(
  ctx: CanvasRenderingContext2D,
  da: DeathAnimEntity,
  assets: LoadedAssets,
): void {
  const progress = Math.max(0, Math.min(0.999, 1 - da.timer / da.duration));
  const alpha = da.timer < 0.14 ? Math.max(0, da.timer / 0.14) : 1;

  switch (da.type) {
    case 'monster': {
      const img = assets.monster;
      if (!img) return;
      const idx = Math.floor(progress * MONSTER_DEATH_FRAMES.length);
      drawAtlasFrame(ctx, img, MONSTER_DEATH_FRAMES[idx], da.x, da.y, 0.4, 0.4, { alpha });
      break;
    }
    case 'droid': {
      const img = assets.droid;
      if (!img) return;
      const idx = Math.floor(progress * DROID_DEATH_FRAMES.length);
      drawAtlasFrame(ctx, img, DROID_DEATH_FRAMES[idx], da.x, da.y, 0.33, 0.33, { alpha });
      break;
    }
    case 'droid_jr': {
      const img = assets.droidJr;
      if (!img) return;
      const idx = Math.floor(progress * DROID_JR_DEATH_FRAMES.length);
      drawAtlasFrame(ctx, img, DROID_JR_DEATH_FRAMES[idx], da.x, da.y, 0.38, 0.38, {
        alpha,
        flipH: da.flipH,
      });
      break;
    }
    case 'cyborg_ranged': {
      const img = assets.cyborgRanged;
      if (!img) return;
      const idx = Math.floor(progress * CYBORG_RANGED_DEATH_FRAMES.length);
      drawAtlasFrame(ctx, img, CYBORG_RANGED_DEATH_FRAMES[idx], da.x, da.y, 0.36, 0.36, {
        alpha,
        flipH: da.flipH,
      });
      break;
    }
    case 'tank': {
      const img = assets.tank;
      if (!img) return;
      const idx = Math.floor(progress * TANK_DEATH_FRAMES.length);
      drawAtlasFrame(ctx, img, TANK_DEATH_FRAMES[idx], da.x, da.y, 0.36, 0.36, {
        alpha,
        flipH: da.flipH,
      });
      break;
    }
    case 'spider_mother': {
      const img = assets.spiderMother;
      if (!img) return;
      const idx = Math.floor(progress * SPIDER_MOTHER_DEATH_FRAMES.length);
      drawAtlasFrame(ctx, img, SPIDER_MOTHER_DEATH_FRAMES[idx], da.x, da.y, 0.38, 0.38, {
        alpha,
        flipH: da.flipH,
      });
      break;
    }
    case 'spider_baby': {
      const img = assets.spiderBaby;
      if (!img) return;
      const idx = Math.floor(progress * SPIDER_BABY_DEATH_FRAMES.length);
      drawAtlasFrame(ctx, img, SPIDER_BABY_DEATH_FRAMES[idx], da.x, da.y, 0.24, 0.24, {
        alpha,
        flipH: da.flipH,
      });
      break;
    }
    case 'wall': {
      const img = assets.door;
      if (!img) return;
      const idx = Math.floor(progress * WALL_DESTROY_FRAMES.length);
      const rect = WALL_DESTROY_FRAMES[idx];
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(da.x, da.y);
      ctx.rotate((da.rotation ?? 0) + 0.085);
      ctx.drawImage(img, rect.x, rect.y, rect.w, rect.h, -32, -21, 64, 42);
      ctx.restore();
      break;
    }
    case 'gate': {
      const img = assets.door;
      if (!img) return;
      const idx = Math.floor(progress * GATE_DESTROY_FRAMES.length);
      const rect = GATE_DESTROY_FRAMES[idx];
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(da.x, da.y);
      ctx.rotate((da.rotation ?? 0) + 0.085);
      ctx.drawImage(img, rect.x, rect.y, rect.w, rect.h, -33, -21, 66, 42);
      ctx.restore();
      break;
    }
    case 'tower': {
      const img = assets.tower;
      if (!img) return;
      const idx = Math.floor(progress * TOWER_DESTROY_FRAMES.length);
      drawAtlasFrame(ctx, img, TOWER_DESTROY_FRAMES[idx], da.x, da.y, 0.24, 0.24, { alpha });
      break;
    }
    case 'monster2': {
      const img = assets.monster2;
      if (!img) return;
      const idx = Math.floor(progress * MONSTER2_DEATH_FRAMES.length);
      drawAtlasFrame(ctx, img, MONSTER2_DEATH_FRAMES[idx], da.x, da.y, 0.38, 0.38, {
        alpha,
        flipH: da.flipH,
      });
      break;
    }
    case 'air_cyborg': {
      const img = assets.airCyborg;
      if (!img) return;
      const idx = Math.floor(progress * AIR_CYBORG_DEATH_FRAMES.length);
      drawAtlasFrame(ctx, img, AIR_CYBORG_DEATH_FRAMES[idx], da.x, da.y, 0.38, 0.38, {
        alpha,
        flipH: da.flipH,
      });
      break;
    }
    case 'scorpion_drone': {
      const img = assets.scorpion2;
      if (!img) return;
      const idx = Math.floor(progress * SCORPION_DEATH_FRAMES.length);
      drawAtlasFrame(ctx, img, SCORPION_DEATH_FRAMES[idx], da.x, da.y, 0.195, 0.195, {
        alpha,
        flipH: da.flipH,
      });
      break;
    }
    case 'simple_drone': {
      const img = assets.simpleDrone;
      if (!img) return;
      const idx = Math.floor(progress * SIMPLE_DRONE_DEATH_FRAMES.length);
      drawAtlasFrame(ctx, img, SIMPLE_DRONE_DEATH_FRAMES[idx], da.x, da.y, 0.165, 0.165, {
        alpha,
        flipH: da.flipH,
      });
      break;
    }
    case 'spaceship': {
      // Dramatic boss airship explosion shockwave
      ctx.save();
      ctx.globalAlpha = alpha;
      const r1 = 24 + progress * 72;
      const r2 = 12 + progress * 48;
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.85)';
      ctx.lineWidth = 4 * (1 - progress) + 1;
      ctx.beginPath();
      ctx.arc(da.x, da.y, r1, 0, Math.PI * 2);
      ctx.stroke();

      const grad = ctx.createRadialGradient(da.x, da.y, 4, da.x, da.y, r2);
      grad.addColorStop(0, 'rgba(255, 255, 224, 0.95)');
      grad.addColorStop(0.5, 'rgba(249, 115, 22, 0.78)');
      grad.addColorStop(1, 'rgba(127, 29, 29, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(da.x, da.y, r2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }
  }
}

function drawEnemy(
  ctx: CanvasRenderingContext2D,
  enemy: EnemyEntity,
  assets: LoadedAssets,
): void {
  switch (enemy.type) {
    case 'monster': {
      const img = assets.monster;
      const walkFrames = MONSTER_DIR_WALK[enemy.facingDir];
      const frame =
        enemy.attackAnimTimer > 0
          ? MONSTER_DIR_ATTACK[enemy.facingDir]
          : walkFrames[Math.max(0, Math.floor(enemy.animTime * 8)) % walkFrames.length];
      if (img) {
        drawAtlasFrame(ctx, img, frame, enemy.x, enemy.y, 0.4, 0.4);
      } else {
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(enemy.x - 16, enemy.y - 16, 32, 32);
      }
      break;
    }
    case 'robot': {
      // Droid 1 (Ciborgue 1) - new 8x4 droid1.jfif sheet with dedicated 4-way walk & directional shoot frames
      const img = assets.droid;
      const walkFrames = DROID_DIR_WALK[enemy.facingDir];
      const isMoving = Math.abs(enemy.vx) > 0.5 || Math.abs(enemy.vy) > 0.5;
      const isShooting = enemy.attackAnimTimer > 0;
      const aimAngle = enemy.rotation;
      const stepIdx = Math.max(0, Math.floor(enemy.animTime * 8.5)) % walkFrames.length;

      let frame = isMoving ? walkFrames[stepIdx] : walkFrames[0];
      const baseScale = 0.33;
      let bobY = 0;
      let tilt = 0;
      let sx = baseScale;
      let sy = baseScale;

      if (isShooting) {
        const recoil = Math.min(1, enemy.attackAnimTimer / 0.18);
        if (enemy.facingDir === 'right') {
          const sIdx = Math.max(0, Math.floor((1 - recoil) * DROID_SHOOT_RIGHT_FRAMES.length)) % DROID_SHOOT_RIGHT_FRAMES.length;
          frame = DROID_SHOOT_RIGHT_FRAMES[sIdx];
          tilt = Math.max(-0.22, Math.min(0.22, aimAngle * 0.45));
        } else if (enemy.facingDir === 'left') {
          const sIdx = Math.max(0, Math.floor((1 - recoil) * DROID_SHOOT_LEFT_FRAMES.length)) % DROID_SHOOT_LEFT_FRAMES.length;
          frame = DROID_SHOOT_LEFT_FRAMES[sIdx];
          const leftAim = Math.atan2(-Math.sin(aimAngle), -Math.cos(aimAngle));
          tilt = Math.max(-0.22, Math.min(0.22, -leftAim * 0.45));
        } else if (enemy.facingDir === 'up') {
          frame = DROID_DIR_SHOOT.up;
        } else {
          // Front/down facing uses clean front pose + exact downward directional muzzle flash
          frame = walkFrames[0];
        }
        sx = baseScale * (1 + recoil * 0.04);
        sy = baseScale * (1 - recoil * 0.035);
        bobY = -Math.sin(aimAngle) * recoil * 2.0;
      } else if (isMoving) {
        const phase = enemy.animTime * 8.5 + enemy.id * 1.7;
        bobY = -Math.abs(Math.sin(phase)) * 2.2;
        tilt = Math.sin(phase) * 0.045;
      } else {
        bobY = Math.sin(enemy.animTime * 4 + enemy.id) * 0.7;
      }

      if (img) {
        drawAtlasFrame(ctx, img, frame, enemy.x, enemy.y + bobY, sx, sy, {
          rotation: tilt,
        });
      } else {
        ctx.fillStyle = '#f97316';
        ctx.fillRect(enemy.x - 18, enemy.y - 22, 36, 44);
      }

      if (isShooting && enemy.facingDir === 'down') {
        const flashIntensity = Math.min(1, enemy.attackAnimTimer / 0.18);
        drawDirectionalMuzzleFlash(
          ctx,
          enemy.x + Math.cos(aimAngle) * 18,
          enemy.y + Math.sin(aimAngle) * 18,
          aimAngle,
          flashIntensity,
          'fire',
        );
      }
      break;
    }
    case 'cyborg_ranged': {
      // Ciborgue 2 - new 5x4 sheet with exact 360-degree muzzle alignment
      const img = assets.cyborgRanged;
      const aimAngle = enemy.rotation;
      const isBursting = enemy.behaviorState === 'burst';
      const isVerticalAim = enemy.facingDir === 'down' || enemy.facingDir === 'up';
      let frame = CYBORG_RANGED_IDLE_FRAME;
      let flipH = enemy.flipH;
      let tilt = 0;

      if (isBursting) {
        if (enemy.facingDir === 'down') {
          frame = CYBORG_RANGED_AIM_DOWN;
          flipH = Math.cos(aimAngle) < 0;
        } else if (enemy.facingDir === 'up') {
          frame = CYBORG_RANGED_AIM_UP;
          flipH = Math.cos(aimAngle) < 0;
        } else {
          const idx = Math.max(0, Math.floor(enemy.animTime * 14)) % CYBORG_RANGED_SHOOT_FRAMES.length;
          frame = CYBORG_RANGED_SHOOT_FRAMES[idx];
          flipH = Math.cos(aimAngle) < 0;
          const horizAim = flipH ? Math.atan2(-Math.sin(aimAngle), -Math.cos(aimAngle)) : aimAngle;
          tilt = Math.max(-0.24, Math.min(0.24, horizAim * 0.5));
        }
      } else if (enemy.facingDir === 'up' && (enemy.vx !== 0 || enemy.vy !== 0)) {
        const idx = Math.max(0, Math.floor(enemy.animTime * 7)) % CYBORG_RANGED_WALK_UP.length;
        frame = CYBORG_RANGED_WALK_UP[idx];
        flipH = false;
      } else if (enemy.vx !== 0 || enemy.vy !== 0) {
        const idx = Math.max(0, Math.floor(enemy.animTime * 7)) % CYBORG_RANGED_WALK_SIDE.length;
        frame = CYBORG_RANGED_WALK_SIDE[idx];
      }

      const showVerticalFlash = isBursting && isVerticalAim && enemy.attackAnimTimer > 0;
      const flashIntensity = showVerticalFlash ? Math.min(1, enemy.attackAnimTimer / 0.095) : 0;

      if (showVerticalFlash && enemy.facingDir === 'up') {
        drawDirectionalMuzzleFlash(
          ctx,
          enemy.x + Math.cos(aimAngle) * 17,
          enemy.y + Math.sin(aimAngle) * 17,
          aimAngle,
          flashIntensity,
          'fire',
        );
      }

      if (img) {
        drawAtlasFrame(ctx, img, frame, enemy.x, enemy.y, 0.36, 0.36, { flipH, rotation: tilt });
      } else {
        ctx.fillStyle = '#e11d48';
        ctx.fillRect(enemy.x - 14, enemy.y - 16, 28, 32);
      }

      if (showVerticalFlash && enemy.facingDir === 'down') {
        drawDirectionalMuzzleFlash(
          ctx,
          enemy.x + Math.cos(aimAngle) * 17,
          enemy.y + Math.sin(aimAngle) * 17,
          aimAngle,
          flashIntensity,
          'fire',
        );
      }
      break;
    }
    case 'tank': {
      const img = assets.tank;
      let frame = TANK_MOVE_FRAMES[Math.max(0, Math.floor(enemy.animTime * 6)) % TANK_MOVE_FRAMES.length];
      if (enemy.isDeploying) {
        const idx = Math.min(
          TANK_DEPLOY_FRAMES.length - 1,
          Math.max(0, Math.floor(enemy.deployAnimTime * 4)),
        );
        frame = TANK_DEPLOY_FRAMES[idx];
      } else if (enemy.cannonAnimTimer > 0) {
        const p = Math.max(0, Math.min(0.999, 1 - enemy.cannonAnimTimer / 0.48));
        const idx = Math.floor(p * TANK_FIRE_FRAMES.length);
        frame = TANK_FIRE_FRAMES[idx];
      }
      if (img) {
        drawAtlasFrame(ctx, img, frame, enemy.x, enemy.y, 0.36, 0.36, {
          flipH: enemy.flipH,
        });
      } else {
        ctx.fillStyle = '#7f1d1d';
        ctx.fillRect(enemy.x - 30, enemy.y - 22, 60, 44);
      }
      drawMiniHealthBar(ctx, enemy.x, enemy.y - 44, 54, 5, enemy.hp / enemy.maxHp, '#ef4444');
      break;
    }
    case 'droid': {
      // Tank Ciborgue JR (tank_ciborgueJR) emerging visibly from the Tank with full walk/shoot frames
      const img = assets.droidJr;
      const aimAngle = enemy.rotation;
      const isShooting = enemy.shootAnimTimer > 0;
      const isVerticalAim = enemy.facingDir === 'down' || enemy.facingDir === 'up';
      const isMoving = Math.abs(enemy.vx) > 0.2 || Math.abs(enemy.vy) > 0.2;
      let frame = DROID_JR_WALK_SIDE[0];
      let flipH = enemy.flipH;
      let tilt = 0;

      // Ground contact shadow so the unit stands out clearly while walking across snow
      ctx.save();
      ctx.fillStyle = 'rgba(8, 14, 24, 0.34)';
      ctx.beginPath();
      ctx.ellipse(enemy.x, enemy.y + 18, 13, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (enemy.spawnAnimTimer > 0) {
        const idx = Math.max(0, Math.floor(enemy.animTime * 10)) % DROID_JR_EMERGE_FRAMES.length;
        frame = DROID_JR_EMERGE_FRAMES[idx];
      } else if (isShooting) {
        if (enemy.facingDir === 'down') {
          frame = DROID_JR_AIM_DOWN;
          flipH = Math.cos(aimAngle) < 0;
        } else if (enemy.facingDir === 'up') {
          frame = DROID_JR_WALK_UP[0];
          flipH = false;
        } else {
          const idx = Math.max(0, Math.floor(enemy.animTime * 14)) % DROID_JR_SHOOT_FRAMES.length;
          frame = DROID_JR_SHOOT_FRAMES[idx];
          flipH = Math.cos(aimAngle) < 0;
          const horizAim = flipH ? Math.atan2(-Math.sin(aimAngle), -Math.cos(aimAngle)) : aimAngle;
          tilt = Math.max(-0.24, Math.min(0.24, horizAim * 0.5));
        }
      } else if (enemy.facingDir === 'up' && isMoving) {
        const idx = Math.max(0, Math.floor(enemy.animTime * 8)) % DROID_JR_WALK_UP.length;
        frame = DROID_JR_WALK_UP[idx];
        flipH = false;
      } else if (isMoving) {
        const idx = Math.max(0, Math.floor(enemy.animTime * 8)) % DROID_JR_WALK_SIDE.length;
        frame = DROID_JR_WALK_SIDE[idx];
      } else if (enemy.facingDir === 'up') {
        frame = DROID_JR_WALK_UP[0];
        flipH = false;
      }

      const showVerticalFlash = isShooting && isVerticalAim;
      const flashIntensity = showVerticalFlash ? Math.min(1, enemy.shootAnimTimer / 0.2) : 0;

      if (showVerticalFlash && enemy.facingDir === 'up') {
        drawDirectionalMuzzleFlash(
          ctx,
          enemy.x + Math.cos(aimAngle) * 16,
          enemy.y + Math.sin(aimAngle) * 16,
          aimAngle,
          flashIntensity,
          'plasma',
        );
      }

      if (img) {
        drawAtlasFrame(ctx, img, frame, enemy.x, enemy.y, 0.38, 0.38, { flipH, rotation: tilt });
      } else {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(enemy.x - 9, enemy.y - 12, 18, 24);
      }

      if (showVerticalFlash && enemy.facingDir === 'down') {
        drawDirectionalMuzzleFlash(
          ctx,
          enemy.x + Math.cos(aimAngle) * 16,
          enemy.y + Math.sin(aimAngle) * 16,
          aimAngle,
          flashIntensity,
          'plasma',
        );
      }
      break;
    }
    case 'spider_mother': {
      const img = assets.spiderMother;
      let frame =
        SPIDER_MOTHER_WALK_SIDE[Math.max(0, Math.floor(enemy.animTime * 6)) % SPIDER_MOTHER_WALK_SIDE.length];
      let flipH = enemy.flipH;
      if (enemy.attackAnimTimer > 0) {
        const idx = Math.max(0, Math.floor(enemy.animTime * 12)) % SPIDER_MOTHER_ATTACK_FRAMES.length;
        frame = SPIDER_MOTHER_ATTACK_FRAMES[idx];
      } else if (enemy.eggAnimTimer > 0) {
        const p = Math.max(0, Math.min(0.999, 1 - enemy.eggAnimTimer / 0.7));
        frame = SPIDER_MOTHER_EGG_FRAMES[Math.floor(p * SPIDER_MOTHER_EGG_FRAMES.length)];
      } else if (enemy.facingDir === 'up') {
        const idx = Math.max(0, Math.floor(enemy.animTime * 6)) % SPIDER_MOTHER_WALK_UP.length;
        frame = SPIDER_MOTHER_WALK_UP[idx];
        flipH = false;
      }
      if (img) {
        drawAtlasFrame(ctx, img, frame, enemy.x, enemy.y, 0.38, 0.38, { flipH });
      } else {
        ctx.fillStyle = '#a855f7';
        ctx.beginPath();
        ctx.arc(enemy.x, enemy.y, 21, 0, Math.PI * 2);
        ctx.fill();
      }
      if (enemy.hp < enemy.maxHp) {
        drawMiniHealthBar(ctx, enemy.x, enemy.y - 36, 44, 4, enemy.hp / enemy.maxHp, '#c084fc');
      }
      break;
    }
    case 'spider_baby': {
      const img = assets.spiderBaby;
      let frame =
        SPIDER_BABY_WALK_SIDE[Math.max(0, Math.floor(enemy.animTime * 10)) % SPIDER_BABY_WALK_SIDE.length];
      let flipH = enemy.flipH;
      if (enemy.spawnAnimTimer > 0) {
        const p = Math.max(0, Math.min(0.999, 1 - enemy.spawnAnimTimer / 0.42));
        frame = SPIDER_BABY_HATCH_FRAMES[Math.floor(p * SPIDER_BABY_HATCH_FRAMES.length)];
        flipH = false;
      } else if (enemy.attackAnimTimer > 0) {
        const idx = Math.max(0, Math.floor(enemy.animTime * 14)) % SPIDER_BABY_ATTACK_FRAMES.length;
        frame = SPIDER_BABY_ATTACK_FRAMES[idx];
      } else if (enemy.facingDir === 'up') {
        const idx = Math.max(0, Math.floor(enemy.animTime * 10)) % SPIDER_BABY_WALK_UP.length;
        frame = SPIDER_BABY_WALK_UP[idx];
        flipH = false;
      }
      if (img) {
        drawAtlasFrame(ctx, img, frame, enemy.x, enemy.y, 0.24, 0.24, { flipH });
      } else {
        ctx.fillStyle = '#d8b4fe';
        ctx.beginPath();
        ctx.arc(enemy.x, enemy.y, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'monster2': {
      // Monster 2: fast ice-crystal beast with parabolic leap + AoE frost slam
      const img = assets.monster2;
      let frame = MONSTER2_WALK_SIDE[Math.max(0, Math.floor(enemy.animTime * 11)) % MONSTER2_WALK_SIDE.length];
      let arcLift = 0;

      if (enemy.leapTimer > 0) {
        const p = Math.max(0, Math.min(0.999, 1 - enemy.leapTimer / Math.max(0.01, enemy.leapDuration)));
        arcLift = Math.sin(p * Math.PI) * 34;
        frame = MONSTER2_LEAP_AIR[Math.floor(p * MONSTER2_LEAP_AIR.length)];
        // Ground shadow ring under leaping monster
        ctx.save();
        ctx.fillStyle = 'rgba(14, 165, 233, 0.22)';
        ctx.beginPath();
        ctx.ellipse(enemy.x, enemy.y + 8, 18 - arcLift * 0.2, 9 - arcLift * 0.1, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (enemy.slamAnimTimer > 0) {
        const p = Math.max(0, Math.min(0.999, 1 - enemy.slamAnimTimer / 0.44));
        frame = MONSTER2_SLAM_FRAMES[Math.floor(p * MONSTER2_SLAM_FRAMES.length)];
        // Expanding cyan AoE frost slam shockwave ring
        ctx.save();
        ctx.strokeStyle = `rgba(125, 211, 252, ${(1 - p) * 0.85})`;
        ctx.lineWidth = 3 * (1 - p) + 1;
        ctx.beginPath();
        ctx.arc(enemy.x, enemy.y + 4, 14 + p * 46, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (enemy.facingDir === 'up') {
        frame = MONSTER2_WALK_UP[Math.max(0, Math.floor(enemy.animTime * 11)) % MONSTER2_WALK_UP.length];
      } else if (enemy.facingDir === 'down') {
        frame = MONSTER2_WALK_DOWN[Math.max(0, Math.floor(enemy.animTime * 10)) % MONSTER2_WALK_DOWN.length];
      }

      if (img) {
        drawAtlasFrame(ctx, img, frame, enemy.x, enemy.y - arcLift, 0.38, 0.38, {
          flipH: enemy.flipH,
        });
      } else {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(enemy.x - 16, enemy.y - 16 - arcLift, 32, 32);
      }
      break;
    }
    case 'spaceship': {
      // High-altitude orbiting boss Airship (ship1 = flight, ship2 = firing & hatch deploys)
      const hoverY = Math.sin(enemy.animTime * 2.4) * 3.5;
      const aimAngle = enemy.rotation;

      // Ground altitude shadow beneath the airship
      ctx.save();
      ctx.fillStyle = 'rgba(7, 15, 28, 0.36)';
      ctx.beginPath();
      ctx.ellipse(enemy.x, enemy.y + 46, 54, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      let img = assets.spaceship1;
      let frame = SHIP1_DIAG_FRAMES[Math.max(0, Math.floor(enemy.animTime * 7)) % SHIP1_DIAG_FRAMES.length];
      let flipH = enemy.flipH;
      let showVerticalFlash = false;

      if (enemy.shipPhase === 'deploy') {
        img = assets.spaceship2;
        const seq = enemy.shipHatchMode === 'main' ? SHIP2_DEPLOY_MAIN : SHIP2_DEPLOY_BAY;
        const p = Math.max(0, Math.min(0.999, enemy.deployAnimTime / 1.65));
        frame = seq[Math.floor(p * seq.length)];
        flipH = false;
      } else if (enemy.shipPhase === 'shoot') {
        const isVerticalAim = enemy.facingDir === 'up' || enemy.facingDir === 'down';
        if (isVerticalAim) {
          img = assets.spaceship1;
          const seq = enemy.facingDir === 'up' ? SHIP1_UP_FRAMES : SHIP1_DOWN_FRAMES;
          frame = seq[Math.max(0, Math.floor(enemy.animTime * 8)) % seq.length];
          flipH = false;
          showVerticalFlash = enemy.attackAnimTimer > 0;
        } else if (enemy.attackAnimTimer > 0) {
          img = assets.spaceship2;
          const seq = Math.abs(Math.sin(aimAngle)) < 0.38 ? SHIP2_FIRE_SIDE : SHIP2_FIRE_DIAG;
          frame = seq[Math.max(0, Math.floor(enemy.animTime * 14)) % seq.length];
          flipH = Math.cos(aimAngle) < 0;
        } else {
          img = assets.spaceship1;
          const seq = Math.abs(Math.sin(aimAngle)) < 0.38 ? SHIP1_SIDE_FRAMES : SHIP1_DIAG_FRAMES;
          frame = seq[Math.max(0, Math.floor(enemy.animTime * 7)) % seq.length];
          flipH = Math.cos(aimAngle) < 0;
        }
      } else {
        // Cruising flight directions from ship1
        img = assets.spaceship1;
        if (enemy.facingDir === 'up') {
          frame = SHIP1_UP_FRAMES[Math.max(0, Math.floor(enemy.animTime * 7)) % SHIP1_UP_FRAMES.length];
          flipH = false;
        } else if (enemy.facingDir === 'down') {
          frame = SHIP1_DOWN_FRAMES[Math.max(0, Math.floor(enemy.animTime * 7)) % SHIP1_DOWN_FRAMES.length];
          flipH = false;
        } else if (Math.abs(enemy.vy) < Math.abs(enemy.vx) * 0.45) {
          frame = SHIP1_SIDE_FRAMES[Math.max(0, Math.floor(enemy.animTime * 7)) % SHIP1_SIDE_FRAMES.length];
          flipH = enemy.vx < 0;
        } else {
          frame = SHIP1_DIAG_FRAMES[Math.max(0, Math.floor(enemy.animTime * 7)) % SHIP1_DIAG_FRAMES.length];
          flipH = enemy.vx < 0;
        }
      }

      if (showVerticalFlash && enemy.facingDir === 'up') {
        const fi = Math.min(1, enemy.attackAnimTimer / 0.24);
        drawDirectionalMuzzleFlash(ctx, enemy.x - 12, enemy.y - 26 + hoverY, aimAngle, fi, 'fire');
        drawDirectionalMuzzleFlash(ctx, enemy.x + 12, enemy.y - 26 + hoverY, aimAngle, fi, 'fire');
      }

      if (img) {
        drawAtlasFrame(ctx, img, frame, enemy.x, enemy.y + hoverY, 0.54, 0.54, { flipH });
      } else {
        ctx.fillStyle = '#475569';
        ctx.fillRect(enemy.x - 50, enemy.y - 30 + hoverY, 100, 60);
      }

      if (showVerticalFlash && enemy.facingDir === 'down') {
        const fi = Math.min(1, enemy.attackAnimTimer / 0.24);
        drawDirectionalMuzzleFlash(ctx, enemy.x - 14, enemy.y + 24 + hoverY, aimAngle, fi, 'fire');
        drawDirectionalMuzzleFlash(ctx, enemy.x + 14, enemy.y + 24 + hoverY, aimAngle, fi, 'fire');
      }

      drawMiniHealthBar(ctx, enemy.x, enemy.y - 56 + hoverY, 92, 6, enemy.hp / enemy.maxHp, '#f97316');
      break;
    }
    case 'air_cyborg': {
      // Sub-enemy 1: Air Cyborg (shadow hatch drop, jetpack flight, machine gun bursts & AoE missiles)
      const img = assets.airCyborg;
      if (enemy.shadowDropTimer > 0) {
        const p = Math.max(0, Math.min(1, 1 - enemy.shadowDropTimer / Math.max(0.01, enemy.shadowDropDuration)));
        const sx = enemy.dropStartX + (enemy.x - enemy.dropStartX) * p;
        const sy = enemy.dropStartY + (enemy.y - enemy.dropStartY) * p;
        // Shadow drop silhouette descending from the Spaceship hatch
        ctx.save();
        ctx.fillStyle = `rgba(8, 12, 20, ${(0.85 - p * 0.2).toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(enemy.x, enemy.y + 10, 6 + p * 12, 3 + p * 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(12, 16, 24, 0.9)';
        ctx.beginPath();
        ctx.ellipse(sx, sy, 10 + p * 5, 13 + p * 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        if (p > 0.72 && img) {
          const landIdx = Math.min(
            AIR_CYBORG_LAND_FRAMES.length - 1,
            Math.floor(((p - 0.72) / 0.28) * AIR_CYBORG_LAND_FRAMES.length),
          );
          drawAtlasFrame(ctx, img, AIR_CYBORG_LAND_FRAMES[landIdx], sx, sy, 0.36, 0.36, {
            alpha: (p - 0.72) / 0.28,
            flipH: enemy.flipH,
          });
        }
        break;
      }

      const aimAngle = enemy.rotation;
      const isBursting = enemy.behaviorState === 'burst' && enemy.missileAnimTimer <= 0;
      const isVerticalAim = enemy.facingDir === 'down' || enemy.facingDir === 'up';
      const hoverY = Math.sin(enemy.animTime * 6 + enemy.id) * 2.5;
      let frame = AIR_CYBORG_FLY_SIDE[Math.max(0, Math.floor(enemy.animTime * 8)) % AIR_CYBORG_FLY_SIDE.length];
      let flipH = enemy.flipH;
      let tilt = 0;

      if (enemy.missileAnimTimer > 0) {
        const p = Math.max(0, Math.min(0.999, 1 - enemy.missileAnimTimer / 0.82));
        frame = AIR_CYBORG_MISSILE_FRAMES[Math.floor(p * AIR_CYBORG_MISSILE_FRAMES.length)];
        flipH = Math.cos(aimAngle) < 0;
      } else if (isBursting) {
        if (enemy.facingDir === 'down') {
          frame = AIR_CYBORG_AIM_DOWN;
          flipH = Math.cos(aimAngle) < 0;
        } else if (enemy.facingDir === 'up') {
          frame = AIR_CYBORG_SHOOT_UP;
          flipH = false;
        } else {
          const idx = Math.max(0, Math.floor(enemy.animTime * 12)) % AIR_CYBORG_SHOOT_SIDE.length;
          frame = AIR_CYBORG_SHOOT_SIDE[idx];
          flipH = Math.cos(aimAngle) < 0;
          const horizAim = flipH ? Math.atan2(-Math.sin(aimAngle), -Math.cos(aimAngle)) : aimAngle;
          tilt = Math.max(-0.22, Math.min(0.22, horizAim * 0.5));
        }
      } else if (enemy.facingDir === 'up') {
        frame = AIR_CYBORG_FLY_UP[Math.max(0, Math.floor(enemy.animTime * 5)) % AIR_CYBORG_FLY_UP.length];
        flipH = false;
      }

      const showVerticalFlash = isBursting && isVerticalAim && enemy.attackAnimTimer > 0;
      const flashIntensity = showVerticalFlash ? Math.min(1, enemy.attackAnimTimer / 0.08) : 0;

      if (showVerticalFlash && enemy.facingDir === 'up') {
        drawDirectionalMuzzleFlash(
          ctx,
          enemy.x + Math.cos(aimAngle) * 18,
          enemy.y + Math.sin(aimAngle) * 18 + hoverY,
          aimAngle,
          flashIntensity,
          'fire',
        );
      }

      if (img) {
        drawAtlasFrame(ctx, img, frame, enemy.x, enemy.y + hoverY, 0.38, 0.38, {
          flipH,
          rotation: tilt,
        });
      } else {
        ctx.fillStyle = '#fb923c';
        ctx.fillRect(enemy.x - 14, enemy.y - 18, 28, 36);
      }

      if (showVerticalFlash && enemy.facingDir === 'down') {
        drawDirectionalMuzzleFlash(
          ctx,
          enemy.x + Math.cos(aimAngle) * 18,
          enemy.y + Math.sin(aimAngle) * 18 + hoverY,
          aimAngle,
          flashIntensity,
          'fire',
        );
      }

      if (enemy.hp < enemy.maxHp) {
        drawMiniHealthBar(ctx, enemy.x, enemy.y - 32 + hoverY, 34, 4, enemy.hp / enemy.maxHp, '#fb923c');
      }
      break;
    }
    case 'scorpion_drone': {
      // Sub-enemy 2: Scorpion Drone (ball -> unfold -> scorpion with claw slash & tail laser)
      if (enemy.shadowDropTimer > 0) {
        const p = Math.max(0, Math.min(1, 1 - enemy.shadowDropTimer / Math.max(0.01, enemy.shadowDropDuration)));
        const sx = enemy.dropStartX + (enemy.x - enemy.dropStartX) * p;
        const sy = enemy.dropStartY + (enemy.y - enemy.dropStartY) * p;
        ctx.save();
        ctx.fillStyle = 'rgba(10, 14, 22, 0.85)';
        ctx.beginPath();
        ctx.arc(sx, sy, 8 + p * 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        break;
      }

      const aimAngle = enemy.rotation;
      let img = assets.scorpion1;
      let frame = SCORPION_WALK_SIDE[Math.max(0, Math.floor(enemy.animTime * 9)) % SCORPION_WALK_SIDE.length];
      let flipH = enemy.flipH;
      let rot = 0;

      if (enemy.scorpionForm === 'ball') {
        img = assets.scorpion1;
        frame = SCORPION_BALL_FRAME;
        rot = enemy.animTime * 14 * (enemy.flipH ? -1 : 1);
      } else if (enemy.scorpionForm === 'unfold') {
        img = assets.scorpion1;
        const p = Math.max(0, Math.min(0.999, 1 - enemy.formTimer / 0.55));
        frame = SCORPION_UNFOLD_FRAMES[Math.floor(p * SCORPION_UNFOLD_FRAMES.length)];
      } else if (enemy.clawAnimTimer > 0) {
        img = assets.scorpion2;
        const seq = enemy.facingDir === 'down' ? SCORPION_CLAW_DIAG : SCORPION_CLAW_SIDE;
        const p = Math.max(0, Math.min(0.999, 1 - enemy.clawAnimTimer / 0.36));
        frame = seq[Math.floor(p * seq.length)];
      } else if (enemy.shootAnimTimer > 0) {
        img = assets.scorpion2;
        const p = Math.max(0, Math.min(0.999, 1 - enemy.shootAnimTimer / 0.24));
        frame = SCORPION_TAIL_LASER[Math.floor(p * SCORPION_TAIL_LASER.length)];
        flipH = Math.cos(aimAngle) < 0;
      } else if (enemy.facingDir === 'up') {
        img = assets.scorpion1;
        frame = SCORPION_WALK_UP[Math.max(0, Math.floor(enemy.animTime * 9)) % SCORPION_WALK_UP.length];
        flipH = false;
      } else if (enemy.facingDir === 'down') {
        img = assets.scorpion1;
        frame = SCORPION_WALK_DOWN[Math.max(0, Math.floor(enemy.animTime * 9)) % SCORPION_WALK_DOWN.length];
      }

      if (img) {
        drawAtlasFrame(ctx, img, frame, enemy.x, enemy.y, 0.185, 0.185, { flipH, rotation: rot });
      } else {
        ctx.fillStyle = '#64748b';
        ctx.beginPath();
        ctx.arc(enemy.x, enemy.y, 10, 0, Math.PI * 2);
        ctx.fill();
      }

      if (enemy.shootAnimTimer > 0 && (enemy.facingDir === 'up' || enemy.facingDir === 'down')) {
        drawDirectionalMuzzleFlash(
          ctx,
          enemy.x + Math.cos(aimAngle) * 12,
          enemy.y + Math.sin(aimAngle) * 12 - 3,
          aimAngle,
          Math.min(1, enemy.shootAnimTimer / 0.24),
          'plasma',
        );
      }

      if (enemy.hp < enemy.maxHp) {
        drawMiniHealthBar(ctx, enemy.x, enemy.y - 20, 24, 3.5, enemy.hp / enemy.maxHp, '#22d3ee');
      }
      break;
    }
    case 'simple_drone': {
      // Sub-enemy 3: Simple Flying Drone (1 HP, compact flying sprite, flies over walls, pistol cadence)
      if (enemy.shadowDropTimer > 0) {
        const p = Math.max(0, Math.min(1, 1 - enemy.shadowDropTimer / Math.max(0.01, enemy.shadowDropDuration)));
        const sx = enemy.dropStartX + (enemy.x - enemy.dropStartX) * p;
        const sy = enemy.dropStartY + (enemy.y - enemy.dropStartY) * p;
        ctx.save();
        ctx.fillStyle = 'rgba(10, 14, 22, 0.8)';
        ctx.beginPath();
        ctx.arc(sx, sy, 4 + p * 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        break;
      }

      const img = assets.simpleDrone;
      const aimAngle = enemy.rotation;
      const hoverY = Math.sin(enemy.animTime * 7 + enemy.id) * 2.2 - 5;

      // Compact ground hover shadow
      ctx.save();
      ctx.fillStyle = 'rgba(9, 16, 28, 0.26)';
      ctx.beginPath();
      ctx.ellipse(enemy.x, enemy.y + 8, 7, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const isShooting = enemy.shootAnimTimer > 0;
      let frame = SIMPLE_DRONE_FLY_RIGHT[Math.max(0, Math.floor(enemy.animTime * 10)) % SIMPLE_DRONE_FLY_RIGHT.length];

      if (isShooting && enemy.facingDir === 'right') {
        const p = Math.max(0, Math.min(0.999, 1 - enemy.shootAnimTimer / 0.22));
        frame = SIMPLE_DRONE_SHOOT_RIGHT[Math.floor(p * SIMPLE_DRONE_SHOOT_RIGHT.length)];
      } else if (isShooting && enemy.facingDir === 'left') {
        const p = Math.max(0, Math.min(0.999, 1 - enemy.shootAnimTimer / 0.22));
        frame = SIMPLE_DRONE_SHOOT_LEFT[Math.floor(p * SIMPLE_DRONE_SHOOT_LEFT.length)];
      } else if (enemy.facingDir === 'up') {
        frame = SIMPLE_DRONE_FLY_UP[Math.max(0, Math.floor(enemy.animTime * 8)) % SIMPLE_DRONE_FLY_UP.length];
      } else if (enemy.facingDir === 'left') {
        frame = SIMPLE_DRONE_FLY_LEFT[Math.max(0, Math.floor(enemy.animTime * 8)) % SIMPLE_DRONE_FLY_LEFT.length];
      }

      if (img) {
        drawAtlasFrame(ctx, img, frame, enemy.x, enemy.y + hoverY, 0.175, 0.175);
      } else {
        ctx.fillStyle = '#22d3ee';
        ctx.beginPath();
        ctx.arc(enemy.x, enemy.y + hoverY, 7, 0, Math.PI * 2);
        ctx.fill();
      }

      if (isShooting && (enemy.facingDir === 'up' || enemy.facingDir === 'down')) {
        drawDirectionalMuzzleFlash(
          ctx,
          enemy.x + Math.cos(aimAngle) * 10,
          enemy.y + Math.sin(aimAngle) * 10 + hoverY,
          aimAngle,
          Math.min(1, enemy.shootAnimTimer / 0.22),
          'plasma',
        );
      }
      break;
    }
  }

  if (enemy.hitFlashTimer > 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    const hitR = enemy.type === 'spaceship' ? 46 : enemy.type === 'tank' ? 30 : 14;
    ctx.arc(enemy.x, enemy.y, hitR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawDirectionalMuzzleFlash(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  intensity: number,
  style: 'fire' | 'plasma',
): void {
  if (intensity <= 0.02) return;
  const s = 0.65 + intensity * 0.5;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(s, s);
  ctx.globalAlpha = Math.min(1, 0.45 + intensity * 0.65);

  const outerStroke = style === 'fire' ? '#7c2d12' : '#0c4a6e';
  const outerFill = style === 'fire' ? '#f97316' : '#0ea5e9';
  const midFill = style === 'fire' ? '#fde047' : '#7dd3fc';

  // Spiky directional muzzle burst aligned strictly along +X (projectile angle)
  ctx.beginPath();
  ctx.moveTo(-2, -3);
  ctx.lineTo(6, -8);
  ctx.lineTo(8, -3.5);
  ctx.lineTo(20, 0);
  ctx.lineTo(8, 3.5);
  ctx.lineTo(6, 8);
  ctx.lineTo(-2, 3);
  ctx.closePath();
  ctx.fillStyle = outerFill;
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = outerStroke;
  ctx.stroke();

  // Inner bright flame spike
  ctx.beginPath();
  ctx.moveTo(0, -2);
  ctx.lineTo(5, -4.5);
  ctx.lineTo(14, 0);
  ctx.lineTo(5, 4.5);
  ctx.lineTo(0, 2);
  ctx.closePath();
  ctx.fillStyle = midFill;
  ctx.fill();

  // White hot core
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(4, 0, 4.5, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Forward spark flecks
  ctx.fillStyle = midFill;
  ctx.fillRect(19, -3.5, 3, 1.5);
  ctx.fillRect(18, 2.5, 3, 1.5);

  ctx.restore();
}

function drawProjectile(
  ctx: CanvasRenderingContext2D,
  proj: ProjectileEntity,
  assets: LoadedAssets,
): void {
  if (proj.owner === 'player' || proj.owner === 'tower' || proj.owner === 'robot') {
    const img = assets.projectile;
    if (img) {
      drawAtlasFrame(ctx, img, BULLET_FRAME, proj.x, proj.y, 0.15, 0.15, {
        rotation: proj.rotation,
      });
    } else {
      ctx.fillStyle = '#fde047';
      ctx.fillRect(proj.x - 4, proj.y - 4, 8, 8);
    }
  } else if (proj.owner === 'tank') {
    // Heavy cyan/yellow plasma cannon blast matching new Tank plasma muzzle
    ctx.save();
    ctx.translate(proj.x, proj.y);
    ctx.rotate(proj.rotation);
    ctx.fillStyle = 'rgba(56, 224, 255, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.ellipse(1, 0, 9, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (proj.owner === 'spaceship') {
    // Heavy Spaceship blazing orange-gold twin plasma cannon bolt
    ctx.save();
    ctx.translate(proj.x, proj.y);
    ctx.rotate(proj.rotation);
    ctx.fillStyle = 'rgba(249, 115, 22, 0.5)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.ellipse(1, 0, 7.5, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (proj.owner === 'air_missile') {
    // Air Cyborg AoE shoulder missile with fiery exhaust plume
    ctx.save();
    ctx.translate(proj.x, proj.y);
    ctx.rotate(proj.rotation);
    // Exhaust flame
    ctx.fillStyle = 'rgba(249, 115, 22, 0.8)';
    ctx.beginPath();
    ctx.moveTo(-5, -2.5);
    ctx.lineTo(-14, 0);
    ctx.lineTo(-5, 2.5);
    ctx.closePath();
    ctx.fill();
    // Missile body
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(-5, -2.5, 10, 5);
    // Red warhead nose
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(5, -2.5);
    ctx.lineTo(10, 0);
    ctx.lineTo(5, 2.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (proj.owner === 'cyborg' || proj.owner === 'air_cyborg') {
    // Glowing amber rifle / machine-gun bolt
    ctx.save();
    ctx.translate(proj.x, proj.y);
    ctx.rotate(proj.rotation);
    ctx.fillStyle = 'rgba(251, 146, 60, 0.45)';
    ctx.fillRect(-8, -3.5, 16, 7);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-5, -1.8, 11, 3.6);
    ctx.restore();
  } else if (proj.owner === 'scorpion_laser' || proj.owner === 'simple_drone') {
    // Electric cyan laser bolt
    ctx.save();
    ctx.translate(proj.x, proj.y);
    ctx.rotate(proj.rotation);
    ctx.fillStyle = 'rgba(34, 211, 238, 0.5)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ecfeff';
    ctx.beginPath();
    ctx.ellipse(1, 0, 7, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    // Tank Ciborgue JR cyan plasma bolt
    ctx.save();
    ctx.translate(proj.x, proj.y);
    ctx.rotate(proj.rotation);
    ctx.fillStyle = 'rgba(56, 224, 255, 0.45)';
    ctx.fillRect(-7, -3.5, 14, 7);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(-4, -1.6, 9, 3.2);
    ctx.restore();
  }
}

function drawLoot(
  ctx: CanvasRenderingContext2D,
  loot: LootEntity,
  assets: LoadedAssets,
  time: number,
): void {
  // Subtle blink in final 2 seconds of loot lifetime
  const alpha =
    loot.lifetime < 2.0 ? (Math.sin(time * 24) > 0 ? 1.0 : 0.35) : 1.0;

  if (loot.type === 'crystal') {
    const img = assets.pickupIcons;
    const bobY = Math.sin(time * 5 + loot.id) * 1.5;
    if (img) {
      const idx = Math.max(0, Math.floor(loot.animTime * 6)) % CRYSTAL_FRAMES.length;
      drawAtlasFrame(ctx, img, CRYSTAL_FRAMES[idx], loot.x, loot.y + bobY, 0.11, 0.11, { alpha });
    } else {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(loot.x, loot.y + bobY);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#00ffff';
      ctx.fillRect(-4.5, -4.5, 9, 9);
      ctx.restore();
    }
    return;
  }

  if (loot.type === 'healing') {
    const img = assets.pickupIcons;
    const idx = Math.max(0, Math.floor(loot.animTime * 5)) % HEALING_FRAMES.length;
    if (img) {
      drawAtlasFrame(ctx, img, HEALING_FRAMES[idx], loot.x, loot.y, 0.13, 0.13, { alpha });
    } else {
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(loot.x - 8, loot.y - 8, 16, 16);
    }
    return;
  }

  if (loot.type === 'torch') {
    const img = assets.pickupIcons;
    const idx = Math.max(0, Math.floor(loot.animTime * 7)) % TORCH_FRAMES.length;
    if (img) {
      drawAtlasFrame(ctx, img, TORCH_FRAMES[idx], loot.x, loot.y, 0.13, 0.13, { alpha });
    } else {
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(loot.x - 7, loot.y - 10, 14, 20);
    }
    return;
  }

  if (loot.type === 'weapon_crate' && loot.weaponId) {
    const iconImg = assets.weaponIcons;
    const iconRect =
      loot.weaponId === 'shotgun' ||
      loot.weaponId === 'smg' ||
      loot.weaponId === 'machinegun'
        ? WEAPON_DROP_ICONS[loot.weaponId]
        : null;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(loot.x, loot.y + Math.sin(time * 4 + loot.id) * 2);

    // Subtle cyan glow halo so dropped weapon badges pop on snow
    ctx.fillStyle = 'rgba(56, 198, 235, 0.22)';
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, Math.PI * 2);
    ctx.fill();

    if (iconImg && iconRect) {
      const scale = 0.115;
      const dw = iconRect.w * scale;
      const dh = iconRect.h * scale;
      ctx.drawImage(iconImg, iconRect.x, iconRect.y, iconRect.w, iconRect.h, -dw / 2, -dh / 2, dw, dh);
    } else {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-10, -6, 20, 12);
    }
    ctx.restore();
  }
}

function drawMiniHealthBar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  w: number,
  h: number,
  ratio: number,
  fill: string,
): void {
  const clamped = Math.max(0, Math.min(1, ratio));
  ctx.fillStyle = 'rgba(9, 20, 31, 0.85)';
  ctx.fillRect(cx - w / 2, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(cx - w / 2 + 1, y + 1, (w - 2) * clamped, h - 2);
}

function drawTouchControls(
  ctx: CanvasRenderingContext2D,
  touch: RenderTouchOverlay,
): void {
  const { movementCenter, movementVector, movementFingerActive, stickRadius, knobRadius } = touch;
  const baseAlpha = movementFingerActive ? 0.3 : 0.18;

  ctx.save();
  // Stick base
  ctx.fillStyle = `rgba(10, 31, 48, ${baseAlpha})`;
  ctx.beginPath();
  ctx.arc(movementCenter.x, movementCenter.y, stickRadius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(184, 232, 255, 0.58)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(movementCenter.x, movementCenter.y, stickRadius, 0, Math.PI * 2);
  ctx.stroke();

  // Stick knob
  const knobX = movementCenter.x + movementVector.x * stickRadius;
  const knobY = movementCenter.y + movementVector.y * stickRadius;
  ctx.fillStyle = movementFingerActive
    ? 'rgba(64, 199, 230, 0.75)'
    : 'rgba(64, 199, 230, 0.48)';
  ctx.beginPath();
  ctx.arc(knobX, knobY, knobRadius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(219, 247, 255, 0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(knobX, knobY, knobRadius, 0, Math.PI * 2);
  ctx.stroke();

  // Aim reticle
  if (touch.aimFingerActive) {
    const ax = touch.aimTouchPos.x;
    const ay = touch.aimTouchPos.y;
    ctx.strokeStyle = 'rgba(255, 214, 97, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ax, ay, 20, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(ax - 28, ay);
    ctx.lineTo(ax - 12, ay);
    ctx.moveTo(ax + 12, ay);
    ctx.lineTo(ax + 28, ay);
    ctx.moveTo(ax, ay - 28);
    ctx.lineTo(ax, ay - 12);
    ctx.moveTo(ax, ay + 12);
    ctx.lineTo(ax, ay + 28);
    ctx.stroke();
  }
  ctx.restore();
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
