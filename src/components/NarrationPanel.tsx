import { Play, Pause, RotateCcw, CheckCircle2, FileText, Power, ArrowRight } from 'lucide-react';
import { DISCOVERY_ENGINES, MIGRATION_ITEMS, SIMULATED_SUMMARY, STAGES } from '../data/simulationData';
import type { InteractiveSimParams, ShorMode, StageId } from '../types/simulation';

interface NarrationPanelProps {
  activeStage: StageId;
  params: InteractiveSimParams;
  onUpdateParams: (patch: Partial<InteractiveSimParams>) => void;
  onOpenMigrationPlan: () => void;
  onSelectHotspot: (id: string) => void;
  onSelectStage: (id: StageId) => void;
}

const SHOR_STEPS = [
  '1. Prepare key pair',
  '2. Encrypt / derive',
  '3. Transit channel',
  '4. Shor period finding',
  '5. Secret exposed',
];

export function NarrationPanel({
  activeStage,
  params,
  onUpdateParams,
  onOpenMigrationPlan,
  onSelectHotspot,
  onSelectStage,
}: NarrationPanelProps) {
  const stage = STAGES[activeStage];

  const migratedCount = Math.round(params.migrationProgress * MIGRATION_ITEMS.length);
  const hndlStageLabel = params.hndlPhase < 0.34 ? 'Today' : params.hndlPhase < 0.68 ? 'Harvest' : 'Future';
  const hndlRiskText =
    params.hndlRetentionYears >= 15
      ? 'Elevated overlap — long retention meets future CRQC window'
      : params.hndlRetentionYears >= 7
        ? 'Moderate overlap — prioritize hybrid key establishment'
        : 'Short retention — transition alongside routine PKI rotation';

  return (
    <div className="py-1 space-y-2.5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <p className="text-xs sm:text-[13px] text-slate-200 leading-relaxed max-w-3xl">{stage.narration}</p>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Stage 0 */}
          {activeStage === 0 && (
            <>
              <button
                type="button"
                onClick={() => onSelectHotspot('n0-tls')}
                className="px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-100 whitespace-nowrap transition-colors"
              >
                Inspect TLS Hub
              </button>
              <button
                type="button"
                onClick={() => onSelectStage(1)}
                className="px-3.5 py-1.5 rounded-md bg-cyan-500 hover:bg-cyan-400 text-[#050a14] text-xs font-semibold whitespace-nowrap transition-colors inline-flex items-center gap-1.5"
              >
                <span>Begin Walkthrough</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </>
          )}

          {/* Stage 1: Quantum Lab */}
          {activeStage === 1 && (
            <button
              type="button"
              onClick={() => onUpdateParams({ quantumActive: !params.quantumActive })}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors inline-flex items-center gap-1.5 ${
                params.quantumActive
                  ? 'bg-violet-500/25 text-violet-200 border border-violet-400/50 hover:bg-violet-500/35'
                  : 'bg-cyan-500 hover:bg-cyan-400 text-[#050a14]'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              <span>{params.quantumActive ? 'Standby Processor' : 'Activate Processor'}</span>
            </button>
          )}

          {/* Stage 2: Shor's Algorithm */}
          {activeStage === 2 && (
            <>
              <div className="flex items-center bg-[#050a14] border border-slate-800 rounded-md p-0.5">
                {(['both', 'rsa', 'ecc'] as ShorMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onUpdateParams({ shorMode: m })}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium whitespace-nowrap ${
                      params.shorMode === m ? 'bg-slate-800 text-cyan-200' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {m === 'both' ? 'RSA & ECC' : m.toUpperCase()}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateParams({
                    shorAutoPlay: !params.shorAutoPlay,
                    shorStep: params.shorStep === 4 ? 0 : params.shorStep,
                  })
                }
                className="px-3 py-1.5 rounded-md bg-cyan-500 hover:bg-cyan-400 text-[#050a14] text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5"
              >
                {params.shorAutoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{params.shorAutoPlay ? 'Pause' : 'Run Simulation'}</span>
              </button>
            </>
          )}

          {/* Stage 3: PKI & Dependencies */}
          {activeStage === 3 && (
            <>
              <button
                type="button"
                onClick={() => onSelectHotspot('n3-leaf-cert')}
                className="px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-100 whitespace-nowrap"
              >
                Inspect Server Cert
              </button>
              <button
                type="button"
                onClick={() => onSelectHotspot('n3-crypto-lib')}
                className="px-3 py-1.5 rounded-md bg-amber-500/20 border border-amber-400/40 hover:bg-amber-500/30 text-xs font-medium text-amber-200 whitespace-nowrap"
              >
                Trace Library Blast Radius
              </button>
            </>
          )}

          {/* Stage 6: PQC Migration */}
          {activeStage === 6 && (
            <>
              <button
                type="button"
                onClick={() =>
                  onUpdateParams({
                    migrationRunning: !params.migrationRunning,
                    migrationValidated: false,
                    migrationProgress: params.migrationProgress >= 0.99 ? 0 : params.migrationProgress,
                  })
                }
                className="px-3 py-1.5 rounded-md bg-cyan-500 hover:bg-cyan-400 text-[#050a14] text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5"
              >
                {params.migrationRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{params.migrationRunning ? 'Pause' : 'Start Migration'}</span>
              </button>
              <button
                type="button"
                onClick={onOpenMigrationPlan}
                className="px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-100 whitespace-nowrap inline-flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Review Plan</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateParams({
                    migrationProgress: 1,
                    migrationRunning: false,
                    migrationValidated: true,
                  })
                }
                className="px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-medium text-cyan-200 whitespace-nowrap inline-flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Validate</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateParams({
                    migrationProgress: 0,
                    migrationRunning: false,
                    migrationValidated: false,
                  })
                }
                className="px-2.5 py-1.5 rounded-md bg-[#050a14] border border-slate-700 hover:bg-slate-800 text-xs font-medium text-slate-300 whitespace-nowrap inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Rollback</span>
              </button>
            </>
          )}

          {/* Stage 7: Before / After Comparison */}
          {activeStage === 7 && (
            <div className="flex items-center bg-[#050a14] border border-slate-800 rounded-md p-0.5">
              <button
                type="button"
                onClick={() => onUpdateParams({ compareBeforeAfter: 'before' })}
                className={`px-3 py-1 rounded text-xs font-medium whitespace-nowrap ${
                  params.compareBeforeAfter === 'before'
                    ? 'bg-amber-500/20 text-amber-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Before (Exposed)
              </button>
              <button
                type="button"
                onClick={() => onUpdateParams({ compareBeforeAfter: 'after' })}
                className={`px-3 py-1 rounded text-xs font-medium whitespace-nowrap ${
                  params.compareBeforeAfter === 'after'
                    ? 'bg-cyan-500/20 text-cyan-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                After (PQC Ready)
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Stage-specific compact inline interactive bar */}
      {activeStage === 2 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-slate-800/80">
          {SHOR_STEPS.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => onUpdateParams({ shorStep: idx, shorAutoPlay: false })}
              className={`px-2 py-1 rounded text-[11px] font-medium whitespace-nowrap transition-colors ${
                params.shorStep === idx
                  ? idx === 4
                    ? 'bg-rose-500/25 text-rose-200 border border-rose-400/40'
                    : 'bg-violet-500/25 text-violet-200 border border-violet-400/40'
                  : 'text-slate-400 hover:text-slate-200 bg-[#050a14] border border-slate-800'
              }`}
            >
              {label}
            </button>
          ))}
          <span className="ml-auto text-[11px] text-slate-400">
            Conceptual educational simulation · no real keys or attack durations
          </span>
        </div>
      )}

      {activeStage === 4 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1.5 border-t border-slate-800/80 text-xs">
          <label className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-slate-300">
              <span>Timeline phase</span>
              <span className="font-mono text-orange-300">{hndlStageLabel}</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={params.hndlPhase}
              onChange={(e) => onUpdateParams({ hndlPhase: parseFloat(e.target.value) })}
              className="helix-slider w-full"
            />
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>Today (encrypt)</span>
              <span>Harvest (archive)</span>
              <span>Future (CRQC)</span>
            </div>
          </label>

          <label className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-slate-300">
              <span>Data confidentiality lifetime</span>
              <span className="font-mono text-cyan-300 tabular-nums">{params.hndlRetentionYears} years</span>
            </div>
            <input
              type="range"
              min={1}
              max={30}
              step={1}
              value={params.hndlRetentionYears}
              onChange={(e) => onUpdateParams({ hndlRetentionYears: parseInt(e.target.value, 10) })}
              className="helix-slider w-full"
            />
            <div className="text-[11px] text-slate-400 truncate">{hndlRiskText}</div>
          </label>
        </div>
      )}

      {activeStage === 5 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5 pt-1.5 border-t border-slate-800/80">
          {DISCOVERY_ENGINES.map((eng) => {
            const active = params.activeEngineId === eng.id;
            return (
              <button
                key={eng.id}
                type="button"
                onClick={() => {
                  onUpdateParams({ activeEngineId: active ? null : eng.id });
                  onSelectHotspot(eng.hotspotId);
                }}
                className={`text-left px-2 py-1.5 rounded-md border transition-colors ${
                  active
                    ? 'bg-cyan-500/18 border-cyan-400/50 text-cyan-100'
                    : 'bg-[#050a14] border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-mono font-medium text-cyan-300">{eng.code}</span>
                  <span className="font-mono tabular-nums text-slate-400">{eng.simulatedFindings}</span>
                </div>
                <div className="text-[11px] text-slate-400 truncate mt-0.5">{eng.name}</div>
              </button>
            );
          })}
        </div>
      )}

      {activeStage === 6 && (
        <div className="flex flex-wrap items-center gap-3 pt-1.5 border-t border-slate-800/80 text-xs">
          <div className="flex-1 min-w-[180px] h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-150 ${
                params.migrationValidated ? 'bg-cyan-400' : 'bg-violet-400'
              }`}
              style={{ width: `${Math.round(params.migrationProgress * 100)}%` }}
            />
          </div>
          <span className="font-mono tabular-nums text-slate-200 whitespace-nowrap">
            {migratedCount} / {MIGRATION_ITEMS.length} domains transitioned
          </span>
          <span className="text-slate-400 whitespace-nowrap">
            {params.migrationValidated ? 'Validated (simulated)' : 'Educational simulation · no live changes'}
          </span>
        </div>
      )}

      {activeStage === 7 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-1.5 border-t border-slate-800/80 text-xs">
          {SIMULATED_SUMMARY.map((m) => (
            <div key={m.label} className="min-w-0">
              <div className="text-[11px] text-slate-400 truncate">{m.label}</div>
              <div className="font-mono tabular-nums text-sm font-semibold text-cyan-200">{m.value}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
