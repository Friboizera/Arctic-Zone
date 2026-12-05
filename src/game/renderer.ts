import {
  BULLET_FRAME,
  CYBORG_RANGED_IDLE_FRAME,
  CYBORG_RANGED_SHOOT_FRAME,
  CYBORG_RANGED_SHOT_FRAME,
  CYBORG_RANGED_WALK_FRAMES,
  DROID_SHOOT_FRAME,
  DROID_WALK_FRAMES,
  GENERATOR_FREEZING_FRAMES,
  GENERATOR_HOT_FRAMES,
  HEALING_FRAMES,
  LoadedAssets,
  MONSTER_WALK_FRAMES,
  PLAYER_FRAMES,
  ROBOT_FRAMES,
  SPIDER_BABY_FRAMES,
  SPIDER_MOTHER_FRAMES,
  TANK_DEPLOY_FRAMES,
  TANK_FIRE_FRAME,
  TANK_MOVE_FRAME,
  TORCH_FRAMES,
  TOWER_FIRE_FRAMES,
  TOWER_IDLE_FRAME,
} from './assets';
import {
  BACKGROUND_POS,
  BACKGROUND_SCALE,
  CAMERA_ZOOM,
  PLAYER_WEAPON_MOUNT_OFFSET,
  WALK_FRAME_OFFSETS,
  WEAPON_WALK_BOB,
  WEAPONS,
} from './constants';
import {
  BuildZoneEntity,
  DeathParticle,
  DefenseTowerEntity,
  EnemyEntity,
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

  ctx.imageSmoothingEnabled = false;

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

  // 4. Built Walls & Gates
  for (const bz of state.buildZones) {
    if (bz.isBuilt) {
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

  // 8. Enemies (sorted by y for clean top-down overlap)
  const sortedEnemies = [...state.enemies].sort((a, b) => a.y - b.y);
  for (const enemy of sortedEnemies) {
    drawEnemy(ctx, enemy, assets);
  }

  // 9. Player + equipped Weapon
  drawPlayer(ctx, state.player, assets);

  // 10. Projectiles
  for (const proj of state.projectiles) {
    drawProjectile(ctx, proj, assets);
  }

  // 11. Death Particles
  for (const p of state.deathParticles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = `rgba(204, 230, 255, ${alpha.toFixed(2)})`;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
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
  const frameIdx = Math.floor(gen.animTime * 6) % frames.length;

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
  ctx.save();
  ctx.translate(bz.x, bz.y);
  ctx.rotate(bz.rotation);

  if (bz.isGate) {
    const img = assets.door;
    if (img) {
      const fw = img.width / 4;
      const fh = img.height;
      const dw = fw * 0.125;
      const dh = fh * 0.055555;
      const frame = Math.max(0, Math.min(3, bz.doorFrame));
      ctx.drawImage(img, frame * fw, 0, fw, fh, -dw / 2, -dh / 2, dw, dh);
    } else {
      ctx.fillStyle = bz.isGateOpen ? 'rgba(56, 198, 235, 0.35)' : '#4c7c96';
      ctx.fillRect(-24, -12, 48, 24);
    }
  } else {
    const img = assets.wall;
    if (img) {
      const dw = img.width * 0.0546875;
      const dh = img.height * 0.0546875;
      ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
    } else {
      ctx.fillStyle = '#5c728a';
      ctx.fillRect(-24, -24, 48, 48);
    }
  }

  if (bz.hitFlashTimer > 0) {
    ctx.fillStyle = 'rgba(255, 80, 80, 0.45)';
    ctx.fillRect(-22, -22, 44, 44);
  }

  ctx.restore();

  if (bz.hp < bz.maxHp) {
    drawMiniHealthBar(ctx, bz.x, bz.y - 28, 36, 4, bz.hp / bz.maxHp, '#38bdf8');
  }
}

function drawTower(
  ctx: CanvasRenderingContext2D,
  tower: DefenseTowerEntity,
  assets: LoadedAssets,
): void {
  const img = assets.tower;
  const frame = tower.isFiring
    ? TOWER_FIRE_FRAMES[Math.floor(tower.animTime * 20) % TOWER_FIRE_FRAMES.length]
    : TOWER_IDLE_FRAME;

  if (img) {
    drawAtlasFrame(ctx, img, frame, tower.x, tower.y, 0.15, 0.15);
  } else {
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(tower.x - 16, tower.y - 16, 32, 32);
  }

  if (tower.hitFlashTimer > 0) {
    ctx.fillStyle = 'rgba(255, 80, 80, 0.45)';
    ctx.fillRect(tower.x - 16, tower.y - 16, 32, 32);
  }

  if (tower.hp < tower.maxHp) {
    drawMiniHealthBar(ctx, tower.x, tower.y - 34, 38, 4, tower.hp / tower.maxHp, '#22d3ee');
  }
}

function drawPlayer(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  assets: LoadedAssets,
): void {
  const img = assets.player;
  const frameIdx = player.isWalking
    ? Math.floor(player.walkAnimTime * 8) % PLAYER_FRAMES.length
    : 0;
  const scale = 0.25;
  const rawOffset = player.isWalking ? WALK_FRAME_OFFSETS[frameIdx] : { x: 0, y: 0 };
  const offsetX = rawOffset.x * scale;
  const offsetY = rawOffset.y * scale;

  if (img) {
    drawAtlasFrame(ctx, img, PLAYER_FRAMES[frameIdx], player.x, player.y, scale, scale, {
      flipH: player.flipH,
      offsetX,
      offsetY,
    });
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

  // Draw equipped weapon
  const weaponCfg = WEAPONS[player.weaponId];
  if (weaponCfg.spriteKey) {
    const weaponImg = assets[weaponCfg.spriteKey];
    const bobY = player.isWalking ? WEAPON_WALK_BOB[frameIdx] : 0;
    const mountX = player.x + PLAYER_WEAPON_MOUNT_OFFSET.x;
    const mountY = player.y + PLAYER_WEAPON_MOUNT_OFFSET.y + bobY;
    const flipV = Math.cos(player.aimAngle) < 0;

    if (weaponImg) {
      const fw = weaponImg.width / 4;
      const fh = weaponImg.height;
      let wFrame = 0;
      if (player.weaponFireAnimTimer > 0) {
        wFrame = player.weaponFireAnimTimer > 0.042 ? 1 : 2;
      }
      ctx.save();
      ctx.translate(mountX, mountY);
      ctx.rotate(player.aimAngle);
      ctx.translate(weaponCfg.spriteOffset.x, weaponCfg.spriteOffset.y);
      ctx.scale(1, flipV ? -1 : 1);
      const dw = fw * weaponCfg.spriteScale;
      const dh = fh * weaponCfg.spriteScale;
      ctx.drawImage(weaponImg, wFrame * fw, 0, fw, fh, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();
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
      const idx = Math.floor(enemy.animTime * 12) % MONSTER_WALK_FRAMES.length;
      if (img) {
        drawAtlasFrame(ctx, img, MONSTER_WALK_FRAMES[idx], enemy.x, enemy.y, 0.5, 0.5, {
          flipH: enemy.flipH,
        });
      } else {
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(enemy.x - 16, enemy.y - 16, 32, 32);
      }
      break;
    }
    case 'robot': {
      const img = assets.robot;
      const idx = Math.floor(enemy.animTime * 7) % ROBOT_FRAMES.length;
      if (img) {
        drawAtlasFrame(ctx, img, ROBOT_FRAMES[idx], enemy.x, enemy.y, 0.2, 0.2, {
          flipH: enemy.flipH,
        });
      } else {
        ctx.fillStyle = '#f97316';
        ctx.fillRect(enemy.x - 18, enemy.y - 22, 36, 44);
      }
      break;
    }
    case 'cyborg_ranged': {
      const img = assets.cyborgRanged;
      let frame = CYBORG_RANGED_IDLE_FRAME;
      if (enemy.behaviorState === 'burst') {
        frame = CYBORG_RANGED_SHOOT_FRAME;
      } else if (enemy.vx !== 0 || enemy.vy !== 0) {
        const idx = Math.floor(enemy.animTime * 6) % CYBORG_RANGED_WALK_FRAMES.length;
        frame = CYBORG_RANGED_WALK_FRAMES[idx];
      }
      if (img) {
        drawAtlasFrame(ctx, img, frame, enemy.x, enemy.y + 2, 0.17, 0.17, {
          flipH: enemy.flipH,
        });
      } else {
        ctx.fillStyle = '#e11d48';
        ctx.fillRect(enemy.x - 14, enemy.y - 16, 28, 32);
      }
      break;
    }
    case 'tank': {
      const img = assets.tank;
      let frame = TANK_MOVE_FRAME;
      if (enemy.isDeploying) {
        const idx = Math.min(
          TANK_DEPLOY_FRAMES.length - 1,
          Math.floor(enemy.deployAnimTime * 4),
        );
        frame = TANK_DEPLOY_FRAMES[idx];
      } else if (enemy.cannonAnimTimer > 0) {
        frame = TANK_FIRE_FRAME;
      }
      if (img) {
        drawAtlasFrame(ctx, img, frame, enemy.x, enemy.y, 0.25, 0.25, {
          rotation: enemy.rotation,
        });
      } else {
        ctx.fillStyle = '#7f1d1d';
        ctx.fillRect(enemy.x - 30, enemy.y - 22, 60, 44);
      }
      drawMiniHealthBar(ctx, enemy.x, enemy.y - 42, 54, 5, enemy.hp / enemy.maxHp, '#ef4444');
      break;
    }
    case 'droid': {
      const img = assets.droid;
      let frame = DROID_WALK_FRAMES[0];
      if (enemy.shootAnimTimer > 0) {
        frame = DROID_SHOOT_FRAME;
      } else if (enemy.vx !== 0 || enemy.vy !== 0) {
        frame = DROID_WALK_FRAMES[Math.floor(enemy.animTime * 6) % DROID_WALK_FRAMES.length];
      }
      if (img) {
        drawAtlasFrame(ctx, img, frame, enemy.x, enemy.y, 0.15, 0.15, {
          flipH: enemy.flipH,
        });
      } else {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(enemy.x - 7, enemy.y - 7, 14, 14);
      }
      break;
    }
    case 'spider_mother': {
      const img = assets.spiderMother;
      const idx = Math.floor(enemy.animTime * 5) % SPIDER_MOTHER_FRAMES.length;
      if (img) {
        drawAtlasFrame(ctx, img, SPIDER_MOTHER_FRAMES[idx], enemy.x, enemy.y, 0.16, 0.16, {
          flipH: enemy.flipH,
        });
      } else {
        ctx.fillStyle = '#a855f7';
        ctx.beginPath();
        ctx.arc(enemy.x, enemy.y, 21, 0, Math.PI * 2);
        ctx.fill();
      }
      if (enemy.hp < enemy.maxHp) {
        drawMiniHealthBar(ctx, enemy.x, enemy.y - 34, 42, 4, enemy.hp / enemy.maxHp, '#c084fc');
      }
      break;
    }
    case 'spider_baby': {
      const img = assets.spiderBaby;
      const idx = Math.floor(enemy.animTime * 8) % SPIDER_BABY_FRAMES.length;
      if (img) {
        drawAtlasFrame(ctx, img, SPIDER_BABY_FRAMES[idx], enemy.x, enemy.y, 0.12, 0.12, {
          flipH: enemy.flipH,
        });
      } else {
        ctx.fillStyle = '#d8b4fe';
        ctx.beginPath();
        ctx.arc(enemy.x, enemy.y, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
  }

  if (enemy.hitFlashTimer > 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, enemy.type === 'tank' ? 30 : 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawProjectile(
  ctx: CanvasRenderingContext2D,
  proj: ProjectileEntity,
  assets: LoadedAssets,
): void {
  if (proj.owner === 'player' || proj.owner === 'tower') {
    const img = assets.projectile;
    if (img) {
      drawAtlasFrame(ctx, img, BULLET_FRAME, proj.x, proj.y, 0.15, 0.15, {
        rotation: proj.rotation,
      });
    } else {
      ctx.fillStyle = '#fde047';
      ctx.fillRect(proj.x - 4, proj.y - 4, 8, 8);
    }
  } else if (proj.owner === 'cyborg' || proj.owner === 'tank') {
    const img = assets.cyborgRanged;
    const scale = proj.owner === 'tank' ? 0.13 : 0.08;
    if (img) {
      drawAtlasFrame(ctx, img, CYBORG_RANGED_SHOT_FRAME, proj.x, proj.y, scale, scale, {
        rotation: proj.rotation,
      });
    } else {
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(proj.x, proj.y, proj.owner === 'tank' ? 7 : 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // EnemyDroidProjectile: cyan 6x6 square (Color(0.25, 0.85, 1, 1))
    ctx.fillStyle = '#40d9ff';
    ctx.fillRect(proj.x - 3, proj.y - 3, 6, 6);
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
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(loot.x, loot.y + Math.sin(time * 5 + loot.id) * 1.5);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#00ffff';
    ctx.fillRect(-4.5, -4.5, 9, 9);
    ctx.strokeStyle = '#cffafe';
    ctx.lineWidth = 1;
    ctx.strokeRect(-4.5, -4.5, 9, 9);
    ctx.restore();
    return;
  }

  if (loot.type === 'healing') {
    const img = assets.healing;
    const idx = Math.floor(loot.animTime * 6) % HEALING_FRAMES.length;
    if (img) {
      drawAtlasFrame(ctx, img, HEALING_FRAMES[idx], loot.x, loot.y, 0.12, 0.12, { alpha });
    } else {
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(loot.x - 8, loot.y - 8, 16, 16);
    }
    return;
  }

  if (loot.type === 'torch') {
    const img = assets.torch;
    const idx = Math.floor(loot.animTime * 8) % TORCH_FRAMES.length;
    if (img) {
      drawAtlasFrame(ctx, img, TORCH_FRAMES[idx], loot.x, loot.y, 0.12, 0.12, { alpha });
    } else {
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(loot.x - 7, loot.y - 10, 14, 20);
    }
    return;
  }

  if (loot.type === 'weapon_crate' && loot.weaponId) {
    const cfg = WEAPONS[loot.weaponId];
    const img = cfg.spriteKey ? assets[cfg.spriteKey] : undefined;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(loot.x, loot.y + Math.sin(time * 4 + loot.id) * 2);

    // Glow halo so dropped weapons stand out on snow
    ctx.fillStyle = 'rgba(56, 198, 235, 0.22)';
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();

    if (img) {
      const fw = img.width / 4;
      const fh = img.height;
      const dw = fw * 0.08;
      const dh = fh * 0.12;
      ctx.drawImage(img, 0, 0, fw, fh, -dw / 2 - 1, -dh / 2 - 3, dw, dh);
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
