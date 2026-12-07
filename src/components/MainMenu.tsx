import { useEffect, useState } from 'react';
import { formatElapsedTime, loadLastRunStats } from '../game/constants';
import { RunStats } from '../game/types';

interface MainMenuProps {
  onStart: () => void;
}

export function MainMenu({ onStart }: MainMenuProps) {
  const [lastRun, setLastRun] = useState<RunStats | null>(null);
  const [useTouchControls, setUseTouchControls] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  });

  useEffect(() => {
    setLastRun(loadLastRunStats());
    const handleTouch = () => setUseTouchControls(true);
    window.addEventListener('touchstart', handleTouch, { passive: true });
    return () => window.removeEventListener('touchstart', handleTouch);
  }, []);

  const controlsText = useTouchControls
    ? 'LEFT STICK  MOVE     •     SECOND FINGER  HOLD RIGHT SIDE TO AIM + SHOOT'
    : 'WASD / ARROWS  MOVE     •     MOUSE  AIM     •     LEFT CLICK  SHOOT';

  const lastRunText = lastRun
    ? `LAST RUN  |  ${formatElapsedTime(lastRun.survivalTimeSeconds)} survived  |  ${lastRun.enemiesKilled} enemies defeated`
    : 'LAST RUN  |  No previous results';

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#040911]">
      {/* Background image matching MainMenu.tscn */}
      <img
        src="./assets/fundo_arctic.png"
        alt=""
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-70"
        style={{ filter: 'brightness(0.75) saturate(0.95) hue-rotate(-6deg)' }}
      />
      <div className="pointer-events-none absolute inset-0 bg-[#040911]/72" />

      {/* MenuCard matching StyleBoxFlat_menu_card */}
      <div className="relative z-10 mx-4 w-full max-w-[480px] rounded-[16px] border border-[#2eb8d4] bg-[#09131f]/96 px-9 py-8 shadow-[0_12px_36px_rgba(0,0,0,0.45)]">
        <div className="flex flex-col items-center gap-[18px] text-center">
          <p className="text-[13px] font-medium tracking-[0.08em] text-[#5edbe8]">
            SURVIVAL PROTOCOL  //  NORTH
          </p>

          <h1 className="text-[42px] leading-tight font-bold text-[#ebf7ff]">
            Arctic Survival
          </h1>

          <p className="text-[16px] text-[#abc7de]">
            Hold the line. Outlast the cold.
          </p>

          <div className="h-[2px] w-full bg-[#2e94ad]/80" />

          <p className="text-[15px] leading-snug text-[#c7deed]">
            {controlsText}
          </p>

          <button
            type="button"
            onClick={onStart}
            className="h-[54px] w-full cursor-pointer rounded-[8px] bg-[#0f7896] px-4 py-3 text-[19px] font-semibold text-[#f5ffff] transition-colors hover:bg-[#149cb8] active:bg-[#0f7896]"
          >
            START SURVIVING
          </button>

          <p className="text-[13px] text-[#87b8cc]">{lastRunText}</p>

          <p className="text-[11px] tracking-[0.12em] text-[#6e94a8]">
            PROTECT THE GENERATOR
          </p>
        </div>
      </div>
    </div>
  );
}
