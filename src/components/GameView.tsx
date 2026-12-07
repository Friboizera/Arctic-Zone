import { useEffect, useRef, useState } from 'react';
import { LoadedAssets } from '../game/assets';
import { formatElapsedTime } from '../game/constants';
import { ArcticGameEngine } from '../game/engine';
import { HudSnapshot } from '../game/types';

interface GameViewProps {
  assets: LoadedAssets;
  onReturnToMenu: () => void;
}

const INITIAL_HUD: HudSnapshot = {
  playerHp: 300,
  playerMaxHp: 300,
  generatorHp: 500,
  generatorMaxHp: 500,
  temperature: 100,
  crystals: 0,
  weaponName: 'Pistol',
  survivalTimeSeconds: 0,
  enemiesKilled: 0,
  completedWalls: 0,
  touchModeActive: false,
  gameOver: false,
  gameOverMessage: '',
};

export function GameView({ assets, onReturnToMenu }: GameViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ArcticGameEngine | null>(null);
  const assetsRef = useRef<LoadedAssets>(assets);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);

  useEffect(() => {
    const engine = new ArcticGameEngine((snapshot) => {
      setHud(snapshot);
    });
    engine.setAssets(assetsRef.current);
    engineRef.current = engine;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const handleResize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      engine.resize(w, h);
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      engine.handleKeyDown(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => engine.handleKeyUp(e.code);
    const onBlur = () => engine.clearInputs();

    const onMouseMove = (e: MouseEvent) => {
      engine.handleMouseMove(e.clientX, e.clientY, canvas.getBoundingClientRect());
    };
    const onMouseDown = (e: MouseEvent) => {
      engine.handleMouseMove(e.clientX, e.clientY, canvas.getBoundingClientRect());
      engine.handleMouseDown(e.button);
    };
    const onMouseUp = (e: MouseEvent) => engine.handleMouseUp(e.button);

    const onTouchStart = (e: TouchEvent) => {
      if ((e.target as HTMLElement)?.closest('button')) return;
      e.preventDefault();
      engine.handleTouchStart(e.changedTouches, canvas.getBoundingClientRect());
    };
    const onTouchMove = (e: TouchEvent) => {
      if ((e.target as HTMLElement)?.closest('button')) return;
      e.preventDefault();
      engine.handleTouchMove(e.changedTouches, canvas.getBoundingClientRect());
    };
    const onTouchEnd = (e: TouchEvent) => {
      engine.handleTouchEnd(e.changedTouches);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    canvas.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    canvas.addEventListener('touchstart', onTouchStart, { passive: false });
    canvas.addEventListener('touchmove', onTouchMove, { passive: false });
    canvas.addEventListener('touchend', onTouchEnd);
    canvas.addEventListener('touchcancel', onTouchEnd);

    let rafId = 0;
    let lastTime: number | null = null;

    const loop = (now: number) => {
      const dt = lastTime === null ? 0 : Math.max(0, (now - lastTime) / 1000);
      lastTime = now;

      engine.update(dt);
      engine.render(ctx);

      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      canvas.removeEventListener('touchstart', onTouchStart);
      canvas.removeEventListener('touchmove', onTouchMove);
      canvas.removeEventListener('touchend', onTouchEnd);
      canvas.removeEventListener('touchcancel', onTouchEnd);
    };
  }, []);

  useEffect(() => {
    assetsRef.current = assets;
    engineRef.current?.setAssets(assets);
  }, [assets]);

  const handleRestart = () => {
    engineRef.current?.reset();
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#1a1f2e]">
      <canvas ref={canvasRef} className="block h-full w-full cursor-crosshair" />

      {/* HUD matching UI/HUD.tscn */}
      <div className="pointer-events-none absolute top-0 left-0 p-4 text-[15px] leading-snug font-medium text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.95)]">
        <div className="flex flex-col gap-0.5">
          <div>
            Player HP: {hud.playerHp} / {hud.playerMaxHp}
          </div>
          <div>
            Generator HP: {hud.generatorHp} / {hud.generatorMaxHp}
          </div>
          <div className={hud.temperature <= 30 ? 'text-[#7dd3fc]' : ''}>
            Temperature: {hud.temperature}%
          </div>
          <div className="text-[#67e8f9]">Crystals: {hud.crystals}</div>
          <div>Weapon: {hud.weaponName}</div>
          <div>Survival time: {formatElapsedTime(hud.survivalTimeSeconds)}</div>
          <div>Enemies killed: {hud.enemiesKilled}</div>
          <div className="mt-2 whitespace-pre-line text-[13px] text-white/90">
            {hud.touchModeActive
              ? 'CONTROLS\nLeft stick: Move\nSecond finger: Hold right side to aim and shoot'
              : 'CONTROLS\nWASD / Arrows: Move\nMouse: Aim\nLeft Click: Shoot'}
          </div>
        </div>
      </div>

      {/* Game Over Panel matching UI/HUD.tscn */}
      {hud.gameOver && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-[420px] rounded-[16px] border border-[#2eb8d4] bg-[#09131f]/98 px-8 py-7 shadow-[0_12px_36px_rgba(0,0,0,0.45)]">
            <div className="flex flex-col items-center gap-4 text-center">
              <h2 className="text-[26px] leading-tight font-bold text-[#ebf7ff]">
                {hud.gameOverMessage}
              </h2>
              <p className="text-[18px] text-[#b8d9e8]">
                Survival time: {formatElapsedTime(hud.survivalTimeSeconds)}
              </p>
              <p className="text-[18px] text-[#b8d9e8]">
                Enemies killed: {hud.enemiesKilled}
              </p>
              <button
                type="button"
                onClick={handleRestart}
                className="mt-1 h-[48px] w-full cursor-pointer rounded-[8px] bg-[#0f7896] text-[20px] font-semibold text-[#f5ffff] transition-colors hover:bg-[#149cb8]"
              >
                PLAY AGAIN
              </button>
              <button
                type="button"
                onClick={onReturnToMenu}
                className="h-[40px] w-full cursor-pointer rounded-[8px] border border-[#2eb8d4]/60 bg-transparent text-[15px] font-medium text-[#b8d9e8] transition-colors hover:bg-[#0f7896]/25"
              >
                MAIN MENU
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
