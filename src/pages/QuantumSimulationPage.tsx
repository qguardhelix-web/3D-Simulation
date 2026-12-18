import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, RotateCcw, Crosshair } from 'lucide-react';
import { DEFAULT_SWITCHES, HOTSPOTS, STAGES } from '../data/simulationData';
import type {
  AppMode,
  DockTab,
  InteractiveSimParams,
  ProjectedPin,
  QualityLevel,
  SimulationSwitches,
  StageId,
  ViewMode,
  WheelBehavior,
} from '../types/simulation';
import { detectWebGLSupport, QuantumWorldEngine } from '../three/QuantumWorldEngine';
import { BrandLogo } from '../components/BrandLogo';
import { WalkthroughNavigation } from '../components/WalkthroughNavigation';
import { NarrationPanel } from '../components/NarrationPanel';
import { SimulationControls } from '../components/SimulationControls';
import { Minimap, worldToMinimap } from '../components/Minimap';
import { HotspotInspectorPanel, HotspotPinOverlay } from '../components/InteractiveHotspots';
import { ArchitectureMapView } from '../components/ArchitectureMapView';
import { MigrationPlanModal, PlatformModeModal } from '../components/PlatformOverviewModal';

interface QuantumSimulationPageProps {
  onExit: () => void;
}

const INITIAL_PARAMS: InteractiveSimParams = {
  quantumActive: true,
  shorMode: 'both',
  shorStep: 0,
  shorAutoPlay: false,
  hndlPhase: 0.35,
  hndlRetentionYears: 15,
  activeEngineId: null,
  migrationProgress: 0,
  migrationRunning: false,
  migrationValidated: false,
  compareBeforeAfter: 'after',
  selectedHotspotId: null,
};

export function QuantumSimulationPage({ onExit }: QuantumSimulationPageProps) {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<QuantumWorldEngine | null>(null);
  const pinRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const cameraMarkerRef = useRef<SVGGElement | null>(null);

  const webglProbe = useMemo(() => detectWebGLSupport(), []);
  const prefersReducedInit = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  const [loadProgress, setLoadProgress] = useState(webglProbe.supported ? 0 : 100);
  const [ready, setReady] = useState(!webglProbe.supported);
  const [contextLost, setContextLost] = useState(false);

  const [activeStage, setActiveStage] = useState<StageId>(0);
  const [viewMode, setViewMode] = useState<ViewMode>('walkthrough');
  const [appMode, setAppMode] = useState<AppMode>('simulation');
  const [platformModalOpen, setPlatformModalOpen] = useState(false);
  const [planModalOpen, setPlanModalOpen] = useState(false);

  const [dockTab, setDockTab] = useState<DockTab>('brief');
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false,
  );

  const [switches, setSwitches] = useState<SimulationSwitches>({ ...DEFAULT_SWITCHES });
  const [params, setParams] = useState<InteractiveSimParams>({ ...INITIAL_PARAMS });
  const [quality, setQuality] = useState<QualityLevel>('auto');
  const [reducedMotion, setReducedMotion] = useState<boolean>(prefersReducedInit);
  const [wheelBehavior, setWheelBehavior] = useState<WheelBehavior>('zoom');
  const [showPins, setShowPins] = useState<boolean>(true);

  const activeStageRef = useRef<StageId>(activeStage);
  activeStageRef.current = activeStage;

  const handleSelectStage = useCallback((id: StageId) => {
    setActiveStage(id);
    setViewMode('walkthrough');
    setParams((prev) => ({
      ...prev,
      selectedHotspotId: null,
      shorAutoPlay: false,
    }));
    setDockTab((cur) => (cur === 'inspect' ? 'brief' : cur));
    engineRef.current?.setStage(id, 'walkthrough');
  }, []);

  const handleSelectHotspot = useCallback((id: string | null) => {
    if (!id) {
      setParams((prev) => ({ ...prev, selectedHotspotId: null }));
      setDockTab('brief');
      return;
    }
    const data = HOTSPOTS[id];
    if (data && data.stageId !== activeStageRef.current) {
      setActiveStage(data.stageId);
      setViewMode('walkthrough');
      engineRef.current?.setStage(data.stageId, 'walkthrough');
    } else {
      setViewMode('walkthrough');
    }
    const engineId = id.startsWith('engine-') ? id.slice('engine-'.length) : undefined;
    setParams((prev) => ({
      ...prev,
      selectedHotspotId: id,
      ...(engineId !== undefined ? { activeEngineId: engineId } : {}),
    }));
    setDockTab('inspect');
    setDockCollapsed(false);
    engineRef.current?.focusHotspot(id);
  }, []);

  const handleViewModeChange = useCallback(
    (next: ViewMode) => {
      setViewMode(next);
      if (next === 'overview') {
        engineRef.current?.setStage(activeStage, 'overview');
      } else if (next === 'walkthrough') {
        engineRef.current?.setStage(activeStage, 'walkthrough');
      } else {
        engineRef.current?.setStage(activeStage, 'architecture');
      }
    },
    [activeStage],
  );

  const handleUpdateParams = useCallback((patch: Partial<InteractiveSimParams>) => {
    setParams((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleToggleSwitch = useCallback((key: keyof SimulationSwitches) => {
    setSwitches((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const handleRestart = useCallback(() => {
    setSwitches({ ...DEFAULT_SWITCHES });
    setParams({ ...INITIAL_PARAMS });
    setActiveStage(0);
    setViewMode('walkthrough');
    setDockTab('brief');
    setDockCollapsed(false);
    engineRef.current?.setStage(0, 'walkthrough');
  }, []);

  // Imperative pin update callback (never triggers React state updates during animation)
  const handlePinProject = useCallback((pins: ProjectedPin[]) => {
    const map = pinRefs.current;
    const seen = new Set<string>();
    for (let i = 0; i < pins.length; i++) {
      const p = pins[i];
      seen.add(p.id);
      const el = map.get(p.id);
      if (!el) continue;
      if (p.visible) {
        el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`;
        el.style.opacity = '1';
      } else {
        el.style.transform = 'translate3d(-9999px, -9999px, 0)';
        el.style.opacity = '0';
      }
    }
    map.forEach((el, id) => {
      if (!seen.has(id)) {
        el.style.transform = 'translate3d(-9999px, -9999px, 0)';
      }
    });
  }, []);

  const handleCameraMinimapSync = useCallback((x: number, z: number, yaw: number) => {
    const el = cameraMarkerRef.current;
    if (!el) return;
    const { mx, my } = worldToMinimap(x, z);
    const deg = (-yaw * 180) / Math.PI + 180;
    el.setAttribute('transform', `translate(${mx.toFixed(1)}, ${my.toFixed(1)}) rotate(${deg.toFixed(1)})`);
  }, []);

  // Mount WebGL engine once inside isolated container ref
  useEffect(() => {
    if (!webglProbe.supported || !canvasMountRef.current) return;

    const engine = new QuantumWorldEngine(
      canvasMountRef.current,
      DEFAULT_SWITCHES,
      INITIAL_PARAMS,
      prefersReducedInit,
      webglProbe.isSoftwareGl,
      {
        onLoadProgress: (pct) => setLoadProgress(pct),
        onReady: () => setReady(true),
        onHotspotSelect: (id) => handleSelectHotspot(id),
        onContextLost: (lost) => setContextLost(lost),
        onMigrationProgressSync: (progress, running) =>
          setParams((prev) => ({ ...prev, migrationProgress: progress, migrationRunning: running })),
        onShorStepSync: (step) => setParams((prev) => ({ ...prev, shorStep: step })),
        onStageWheelStep: (delta) => {
          const next = Math.max(0, Math.min(7, activeStageRef.current + delta)) as StageId;
          if (next !== activeStageRef.current) handleSelectStage(next);
        },
        onPinProject: handlePinProject,
        onCameraMinimapSync: handleCameraMinimapSync,
      },
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [
    webglProbe.supported,
    webglProbe.isSoftwareGl,
    prefersReducedInit,
    handleSelectHotspot,
    handleSelectStage,
    handlePinProject,
    handleCameraMinimapSync,
  ]);

  // Push reactive state updates into engine without tearing down WebGL
  useEffect(() => {
    engineRef.current?.updateState(
      switches,
      params,
      quality,
      reducedMotion,
      wheelBehavior,
      showPins,
      viewMode === 'architecture',
    );
  }, [switches, params, quality, reducedMotion, wheelBehavior, showPins, viewMode]);

  // Global keyboard shortcuts (Arrows, 1-8, H, R, Escape, Space)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'ArrowRight' && activeStage < 7) {
        e.preventDefault();
        handleSelectStage((activeStage + 1) as StageId);
      } else if (e.key === 'ArrowLeft' && activeStage > 0) {
        e.preventDefault();
        handleSelectStage((activeStage - 1) as StageId);
      } else if (e.key >= '1' && e.key <= '8') {
        handleSelectStage((parseInt(e.key, 10) - 1) as StageId);
      } else if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((c) => !c);
      } else if (e.key === 'r' || e.key === 'R') {
        engineRef.current?.resetCamera();
      } else if (e.key === 'Escape') {
        if (planModalOpen) setPlanModalOpen(false);
        else if (platformModalOpen) setPlatformModalOpen(false);
        else if (params.selectedHotspotId) handleSelectHotspot(null);
      } else if (e.code === 'Space' && viewMode === 'walkthrough') {
        if (activeStage === 1) {
          e.preventDefault();
          handleUpdateParams({ quantumActive: !params.quantumActive });
        } else if (activeStage === 2) {
          e.preventDefault();
          handleUpdateParams({ shorAutoPlay: !params.shorAutoPlay });
        } else if (activeStage === 6) {
          e.preventDefault();
          handleUpdateParams({ migrationRunning: !params.migrationRunning, migrationValidated: false });
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeStage,
    viewMode,
    planModalOpen,
    platformModalOpen,
    params.selectedHotspotId,
    params.quantumActive,
    params.shorAutoPlay,
    params.migrationRunning,
    handleSelectStage,
    handleSelectHotspot,
    handleUpdateParams,
  ]);

  const stage = STAGES[activeStage];
  const selectedHotspot = params.selectedHotspotId ? HOTSPOTS[params.selectedHotspotId] ?? null : null;
  const showFallback = !webglProbe.supported || contextLost;

  return (
    <div className="relative w-full h-full bg-[#050a14] overflow-hidden select-none">
      {/* Isolated WebGL canvas mount (no React HUD children inside, no backdrop-filter above it) */}
      <div
        ref={canvasMountRef}
        className="fixed inset-0 z-0 w-full h-full"
        aria-label="Interactive 3D Quantum Threat Simulation Viewport"
      />

      {/* Strict 3-zone top navigation header (no backdrop-blur over WebGL) */}
      <header className="fixed top-0 inset-x-0 z-30 h-14 px-4 sm:px-6 bg-[#060c18]/95 border-b border-slate-800/90 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleViewModeChange('overview')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
          aria-label="QGUARD HELIX 3D Overview"
        >
          <BrandLogo className="w-7 h-7" />
          <span className="font-display font-semibold tracking-wide text-white text-sm sm:text-base whitespace-nowrap shrink-0">
            QGUARD HELIX
          </span>
        </button>

        {/* Zone 2: 3 concise single-line navigation tabs */}
        {!showFallback && (
          <nav aria-label="Simulation views" className="flex items-center gap-5 sm:gap-7 h-full">
            {(
              [
                { id: 'overview', label: '3D Overview' },
                { id: 'walkthrough', label: 'Walkthrough' },
                { id: 'architecture', label: 'Architecture' },
              ] as Array<{ id: ViewMode; label: string }>
            ).map((tab) => {
              const active = viewMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleViewModeChange(tab.id)}
                  className={`relative h-full inline-flex items-center text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active ? 'text-cyan-200' : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  <span>{tab.label}</span>
                  {active && <span className="absolute bottom-0 inset-x-0 h-0.5 bg-cyan-400" />}
                </button>
              );
            })}
          </nav>
        )}

        {/* Zone 3: Single primary action */}
        <button
          type="button"
          onClick={onExit}
          className="px-3.5 py-1.5 rounded-md border border-slate-700 hover:border-slate-500 bg-[#0b1426] hover:bg-slate-800 text-xs font-medium text-slate-100 whitespace-nowrap shrink-0 transition-colors"
        >
          Exit
        </button>
      </header>

      {/* Unobtrusive top-left stage title (unboxed typography, leaves central 3D canvas 100% open) */}
      {!showFallback && viewMode !== 'architecture' && (
        <div className="pointer-events-none fixed top-18 left-5 sm:left-7 z-10 max-w-md pr-4">
          <div className="text-xs font-mono text-cyan-300/95">
            {viewMode === 'overview'
              ? 'Quantum Threat Simulation · 3D Campus Overview'
              : `${String(stage.id + 1).padStart(2, '0')} · ${stage.journeyWord} · Quantum Threat Simulation`}
          </div>
          <h1 className="text-lg sm:text-2xl font-semibold text-white mt-0.5 leading-snug drop-shadow-[0_2px_10px_rgba(5,10,20,0.95)]">
            {viewMode === 'overview' ? 'Enterprise Quantum Defense Campus' : stage.title}
          </h1>
          <p className="hidden sm:block text-xs text-slate-300/90 mt-0.5 drop-shadow-[0_1px_6px_rgba(5,10,20,0.95)]">
            {viewMode === 'overview'
              ? 'Drag to orbit · Scroll to zoom · Select any stage below to enter'
              : stage.subtitle}
          </p>
        </div>
      )}

      {/* Imperative-positioned lightweight 3D hotspot pins */}
      {!showFallback && (
        <HotspotPinOverlay
          activeStage={activeStage}
          visible={showPins && viewMode === 'walkthrough'}
          selectedHotspotId={params.selectedHotspotId}
          pinRefs={pinRefs}
          onSelect={handleSelectHotspot}
        />
      )}

      {/* Unified Collapsible Bottom Control Dock (zero left/right flank occlusion) */}
      {!showFallback && viewMode !== 'architecture' && (
        <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 w-[min(1060px,96vw)] flex flex-col items-center pointer-events-none">
          <button
            type="button"
            onClick={() => setDockCollapsed((c) => !c)}
            aria-expanded={!dockCollapsed}
            className="pointer-events-auto mb-1.5 px-3 py-1 rounded-md bg-[#070e1d]/95 border border-slate-700/80 text-[11px] font-medium text-slate-200 hover:text-white hover:border-slate-500 inline-flex items-center gap-1.5 transition-colors"
          >
            {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span>{dockCollapsed ? 'Show controls' : 'Hide controls'}</span>
          </button>

          {!dockCollapsed && (
            <div className="pointer-events-auto w-full rounded-xl bg-[#070e1d]/94 border border-slate-700/75 px-3.5 sm:px-4 pt-2.5 pb-2.5 select-text">
              {/* Dock top utility strip: segmented tabs + quiet unboxed metadata + reset/restart */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
                <div className="flex items-center bg-[#050a14] border border-slate-800 rounded-md p-0.5">
                  {(
                    [
                      { id: 'brief', label: 'Brief' },
                      { id: 'layers', label: 'Layers' },
                      { id: 'map', label: 'Map' },
                      { id: 'inspect', label: selectedHotspot ? 'Inspect (1)' : 'Inspect' },
                    ] as Array<{ id: DockTab; label: string }>
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setDockTab(t.id)}
                      className={`px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap transition-colors ${
                        dockTab === t.id
                          ? 'bg-slate-800 text-cyan-200'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div className="hidden md:flex items-center gap-2 text-xs text-slate-400">
                  <span>Simulated dataset</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">Stage {activeStage + 1} of 8</span>
                  <span aria-hidden="true">·</span>
                  <span>Drag to orbit · WASD pan</span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => engineRef.current?.resetCamera()}
                    title="Reset camera (R)"
                    aria-label="Reset camera"
                    className="w-8 h-8 flex items-center justify-center rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                  >
                    <Crosshair className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleRestart}
                    title="Restart simulation"
                    aria-label="Restart simulation"
                    className="px-2 py-1.5 rounded-md text-xs text-slate-300 hover:text-white hover:bg-slate-800 inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Restart</span>
                  </button>
                </div>
              </div>

              {/* Active dock tab content */}
              <div className="min-h-[60px]">
                {dockTab === 'brief' && (
                  <NarrationPanel
                    activeStage={activeStage}
                    params={params}
                    onUpdateParams={handleUpdateParams}
                    onOpenMigrationPlan={() => setPlanModalOpen(true)}
                    onSelectHotspot={handleSelectHotspot}
                    onSelectStage={handleSelectStage}
                  />
                )}
                {dockTab === 'layers' && (
                  <SimulationControls
                    switches={switches}
                    onToggleSwitch={handleToggleSwitch}
                    quality={quality}
                    onChangeQuality={setQuality}
                    reducedMotion={reducedMotion}
                    onToggleReducedMotion={() => setReducedMotion((r) => !r)}
                    wheelBehavior={wheelBehavior}
                    onChangeWheelBehavior={setWheelBehavior}
                    showPins={showPins}
                    onTogglePins={() => setShowPins((p) => !p)}
                    appMode={appMode}
                    onChangeAppMode={(m) => {
                      if (m === 'platform') {
                        setPlatformModalOpen(true);
                      } else {
                        setAppMode('simulation');
                      }
                    }}
                    isSoftwareGl={webglProbe.isSoftwareGl}
                  />
                )}
                {dockTab === 'map' && (
                  <Minimap
                    activeStage={activeStage}
                    onSelectStage={handleSelectStage}
                    cameraMarkerRef={cameraMarkerRef}
                  />
                )}
                {dockTab === 'inspect' && (
                  <HotspotInspectorPanel
                    activeStage={activeStage}
                    hotspot={selectedHotspot}
                    onSelect={handleSelectHotspot}
                    onClose={() => handleSelectHotspot(null)}
                  />
                )}
              </div>

              {/* 8-stage bottom walkthrough strip */}
              <WalkthroughNavigation activeStage={activeStage} onSelectStage={handleSelectStage} />
            </div>
          )}
        </div>
      )}

      {/* Architecture Map view OR full interactive WebGL fallback */}
      {(showFallback || viewMode === 'architecture') && (
        <ArchitectureMapView
          activeStage={activeStage}
          isFallback={showFallback}
          onJumpToStage={showFallback ? setActiveStage : handleSelectStage}
          onInspectHotspot={showFallback ? undefined : handleSelectHotspot}
        />
      )}

      {/* Scene loading overlay */}
      {!ready && webglProbe.supported && (
        <div className="fixed inset-0 z-50 bg-[#050a14] flex flex-col items-center justify-center gap-4 px-6">
          <BrandLogo className="w-12 h-12" />
          <div className="text-center space-y-1">
            <div className="font-display text-lg font-semibold text-white">QGUARD HELIX</div>
            <div className="text-xs text-slate-400">Initializing 3D Quantum Threat Simulation</div>
          </div>
          <div className="w-56 h-1 bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-cyan-400 transition-all duration-150" style={{ width: `${loadProgress}%` }} />
          </div>
          <div className="font-mono text-xs text-slate-400 tabular-nums">{loadProgress}%</div>
        </div>
      )}

      {/* Modals */}
      <MigrationPlanModal
        open={planModalOpen}
        onClose={() => setPlanModalOpen(false)}
        onStartMigration={() =>
          handleUpdateParams({ migrationRunning: true, migrationProgress: 0, migrationValidated: false })
        }
      />
      <PlatformModeModal
        open={platformModalOpen}
        onClose={(nextMode) => {
          setAppMode(nextMode);
          setPlatformModalOpen(false);
        }}
      />
    </div>
  );
}
