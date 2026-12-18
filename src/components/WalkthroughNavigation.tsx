import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { STAGES } from '../data/simulationData';
import type { StageId } from '../types/simulation';

interface WalkthroughNavigationProps {
  activeStage: StageId;
  onSelectStage: (id: StageId) => void;
}

export function WalkthroughNavigation({ activeStage, onSelectStage }: WalkthroughNavigationProps) {
  const touchStartX = useRef<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const dx = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) < 48) return;
    if (dx < 0 && activeStage < 7) onSelectStage((activeStage + 1) as StageId);
    if (dx > 0 && activeStage > 0) onSelectStage((activeStage - 1) as StageId);
  };

  return (
    <nav
      aria-label="Simulation stages"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="flex items-center gap-1.5 pt-2 border-t border-slate-800/80"
    >
      <button
        type="button"
        onClick={() => onSelectStage(Math.max(0, activeStage - 1) as StageId)}
        disabled={activeStage === 0}
        aria-label="Previous stage"
        className="w-8 h-8 shrink-0 flex items-center justify-center rounded-md text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      <div className="flex-1 flex items-center gap-1 overflow-x-auto no-scrollbar">
        {STAGES.map((stage) => {
          const isActive = stage.id === activeStage;
          return (
            <button
              key={stage.id}
              type="button"
              onClick={() => onSelectStage(stage.id)}
              aria-current={isActive ? 'step' : undefined}
              className={`flex-1 min-w-fit px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors flex items-center justify-center gap-1.5 ${
                isActive
                  ? 'bg-cyan-500/18 text-cyan-200 border border-cyan-400/40'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/70 border border-transparent'
              }`}
            >
              <span className={`font-mono tabular-nums text-[11px] ${isActive ? 'text-cyan-300' : 'text-slate-500'}`}>
                {stage.id + 1}
              </span>
              <span>{stage.shortLabel}</span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => onSelectStage(Math.min(7, activeStage + 1) as StageId)}
        disabled={activeStage === 7}
        aria-label="Next stage"
        className="w-8 h-8 shrink-0 flex items-center justify-center rounded-md text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none transition-colors"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </nav>
  );
}
