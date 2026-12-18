import type { AppMode, QualityLevel, SimulationSwitches, WheelBehavior } from '../types/simulation';

interface SimulationControlsProps {
  switches: SimulationSwitches;
  onToggleSwitch: (key: keyof SimulationSwitches) => void;
  quality: QualityLevel;
  onChangeQuality: (q: QualityLevel) => void;
  reducedMotion: boolean;
  onToggleReducedMotion: () => void;
  wheelBehavior: WheelBehavior;
  onChangeWheelBehavior: (w: WheelBehavior) => void;
  showPins: boolean;
  onTogglePins: () => void;
  appMode: AppMode;
  onChangeAppMode: (m: AppMode) => void;
  isSoftwareGl: boolean;
}

const SWITCH_ITEMS: Array<{ key: keyof SimulationSwitches; label: string; swatch: string }> = [
  { key: 'classicalCrypto', label: 'Classical crypto', swatch: 'bg-sky-400' },
  { key: 'quantumThreat', label: 'Quantum threat', swatch: 'bg-rose-500' },
  { key: 'hndlThreat', label: 'HNDL threat', swatch: 'bg-orange-400' },
  { key: 'cryptoExposure', label: 'Crypto exposure', swatch: 'bg-amber-400' },
  { key: 'pqcMigration', label: 'PQC migration', swatch: 'bg-violet-400' },
  { key: 'hybridCrypto', label: 'Hybrid crypto', swatch: 'bg-indigo-400' },
  { key: 'secureInfrastructure', label: 'Secure infrastructure', swatch: 'bg-cyan-400' },
];

export function SimulationControls({
  switches,
  onToggleSwitch,
  quality,
  onChangeQuality,
  reducedMotion,
  onToggleReducedMotion,
  wheelBehavior,
  onChangeWheelBehavior,
  showPins,
  onTogglePins,
  appMode,
  onChangeAppMode,
  isSoftwareGl,
}: SimulationControlsProps) {
  return (
    <div className="space-y-3 py-1">
      <div className="flex flex-wrap gap-1.5">
        {SWITCH_ITEMS.map((item) => {
          const on = switches[item.key];
          return (
            <button
              key={item.key}
              type="button"
              role="switch"
              aria-checked={on}
              onClick={() => onToggleSwitch(item.key)}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 border transition-colors flex items-center gap-2 ${
                on
                  ? 'bg-slate-800/95 text-slate-100 border-slate-600'
                  : 'bg-[#050a14] text-slate-500 border-slate-800 hover:text-slate-300'
              }`}
            >
              <span className={`w-2 h-2 rounded-[2px] ${on ? item.swatch : 'bg-slate-700'}`} aria-hidden="true" />
              <span>{item.label}</span>
              <span className="text-[11px] font-mono text-slate-400">{on ? 'On' : 'Off'}</span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/80 text-xs text-slate-400">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span>Mode</span>
            <div className="flex items-center bg-[#050a14] border border-slate-800 rounded-md p-0.5">
              <button
                type="button"
                onClick={() => onChangeAppMode('simulation')}
                className={`px-2 py-1 rounded text-[11px] font-medium whitespace-nowrap ${
                  appMode === 'simulation' ? 'bg-slate-800 text-cyan-200' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Educational
              </button>
              <button
                type="button"
                onClick={() => onChangeAppMode('platform')}
                className={`px-2 py-1 rounded text-[11px] font-medium whitespace-nowrap ${
                  appMode === 'platform' ? 'bg-slate-800 text-violet-200' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Platform
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span>Scroll wheel</span>
            <div className="flex items-center bg-[#050a14] border border-slate-800 rounded-md p-0.5">
              <button
                type="button"
                onClick={() => onChangeWheelBehavior('zoom')}
                className={`px-2 py-1 rounded text-[11px] font-medium whitespace-nowrap ${
                  wheelBehavior === 'zoom' ? 'bg-slate-800 text-slate-100' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Zoom
              </button>
              <button
                type="button"
                onClick={() => onChangeWheelBehavior('stages')}
                className={`px-2 py-1 rounded text-[11px] font-medium whitespace-nowrap ${
                  wheelBehavior === 'stages' ? 'bg-slate-800 text-slate-100' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Stages
              </button>
            </div>
          </div>

          {!isSoftwareGl && (
            <div className="flex items-center gap-1.5">
              <span>Quality</span>
              <div className="flex items-center bg-[#050a14] border border-slate-800 rounded-md p-0.5">
                {(['auto', 'high', 'balanced'] as QualityLevel[]).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => onChangeQuality(q)}
                    className={`px-2 py-1 rounded text-[11px] font-medium capitalize whitespace-nowrap ${
                      quality === q ? 'bg-slate-800 text-slate-100' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            role="switch"
            aria-checked={showPins}
            onClick={onTogglePins}
            className={`px-2.5 py-1 rounded-md border text-[11px] font-medium whitespace-nowrap ${
              showPins ? 'bg-slate-800 text-slate-100 border-slate-600' : 'bg-[#050a14] text-slate-500 border-slate-800'
            }`}
          >
            3D Markers: {showPins ? 'On' : 'Off'}
          </button>
          <button
            type="button"
            role="switch"
            aria-checked={reducedMotion}
            onClick={onToggleReducedMotion}
            className={`px-2.5 py-1 rounded-md border text-[11px] font-medium whitespace-nowrap ${
              reducedMotion ? 'bg-slate-800 text-cyan-200 border-cyan-500/40' : 'bg-[#050a14] text-slate-400 border-slate-800'
            }`}
          >
            Reduced motion: {reducedMotion ? 'On' : 'Off'}
          </button>
        </div>
      </div>
    </div>
  );
}
