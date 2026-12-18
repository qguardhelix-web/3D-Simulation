import type { RefObject } from 'react';
import { STAGES } from '../data/simulationData';
import type { StageId } from '../types/simulation';

interface MinimapProps {
  activeStage: StageId;
  onSelectStage: (id: StageId) => void;
  cameraMarkerRef: RefObject<SVGGElement | null>;
}

/** Maps world coordinates [-80..88, -76..80] into SVG viewBox [0..260, 0..150] */
export function worldToMinimap(x: number, z: number): { mx: number; my: number } {
  const mx = ((x + 76) / 162) * 236 + 12;
  const my = ((z + 74) / 152) * 126 + 12;
  return { mx, my };
}

export function Minimap({ activeStage, onSelectStage, cameraMarkerRef }: MinimapProps) {
  const coords = STAGES.map((s) => ({ s, ...worldToMinimap(s.center.x, s.center.z) }));

  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 py-1">
      <div className="w-full sm:w-72 h-36 bg-[#050a14] border border-slate-800 rounded-md p-1.5 shrink-0">
        <svg viewBox="0 0 260 150" className="w-full h-full" role="img" aria-label="3D campus minimap">
          {/* Connecting journey loop */}
          {coords.map((item, i) => {
            const next = coords[(i + 1) % coords.length];
            return (
              <line
                key={item.s.id}
                x1={item.mx}
                y1={item.my}
                x2={next.mx}
                y2={next.my}
                stroke="#1e3a5f"
                strokeWidth="1.5"
              />
            );
          })}

          {/* Clickable stage nodes */}
          {coords.map(({ s, mx, my }) => {
            const isActive = s.id === activeStage;
            return (
              <g
                key={s.id}
                onClick={() => onSelectStage(s.id)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`Jump to ${s.shortLabel}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectStage(s.id);
                  }
                }}
              >
                <circle
                  cx={mx}
                  cy={my}
                  r={isActive ? 9.5 : 6.5}
                  fill={isActive ? '#0c273a' : '#0b1324'}
                  stroke={isActive ? '#22d3ee' : s.accentHex}
                  strokeWidth={isActive ? 2 : 1.25}
                />
                <text
                  x={mx}
                  y={my + 3}
                  textAnchor="middle"
                  fontSize="8"
                  fontFamily="JetBrains Mono, monospace"
                  fill={isActive ? '#e0f2fe' : '#cbd5e1'}
                >
                  {s.id + 1}
                </text>
              </g>
            );
          })}

          {/* Live camera focus marker (mutated imperatively via ref, zero React rerenders) */}
          <g ref={cameraMarkerRef} transform={`translate(${coords[0].mx}, ${coords[0].my})`}>
            <polygon points="0,-14 -4,-8 4,-8" fill="#22d3ee" opacity="0.85" />
          </g>
        </svg>
      </div>

      <div className="flex-1 grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
        {STAGES.map((s) => {
          const isActive = s.id === activeStage;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelectStage(s.id)}
              className={`text-left px-2.5 py-2 rounded-md border transition-colors ${
                isActive
                  ? 'bg-slate-800/95 border-cyan-400/50 text-slate-100'
                  : 'bg-[#050a14] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              <div className="font-mono text-[11px] text-slate-500">
                {String(s.id + 1).padStart(2, '0')} · {s.journeyWord}
              </div>
              <div className="font-medium truncate mt-0.5">{s.shortLabel}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
