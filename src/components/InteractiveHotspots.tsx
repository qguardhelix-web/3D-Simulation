import type { RefObject } from 'react';
import { X, AlertTriangle, ShieldCheck, Info } from 'lucide-react';
import { getRiskColors, HOTSPOTS } from '../data/simulationData';
import type { HotspotData, StageId } from '../types/simulation';
import { TechnicalDiagram } from './TechnicalDiagram';

interface HotspotPinOverlayProps {
  activeStage: StageId;
  visible: boolean;
  selectedHotspotId: string | null;
  pinRefs: RefObject<Map<string, HTMLButtonElement>>;
  onSelect: (id: string) => void;
}

/** Static, crisp diamond marker pins positioned imperatively via DOM transforms (zero React re-renders per frame) */
export function HotspotPinOverlay({
  activeStage,
  visible,
  selectedHotspotId,
  pinRefs,
  onSelect,
}: HotspotPinOverlayProps) {
  const stagePins = Object.values(HOTSPOTS).filter((h) => h.stageId === activeStage && h.isPinFeatured);
  if (!visible) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden" aria-label="Interactive 3D markers">
      {stagePins.map((pin) => {
        const colors = getRiskColors(pin.risk);
        const isSelected = selectedHotspotId === pin.id;
        return (
          <button
            key={pin.id}
            type="button"
            ref={(el) => {
              if (!pinRefs.current) return;
              if (el) pinRefs.current.set(pin.id, el);
              else pinRefs.current.delete(pin.id);
            }}
            onClick={() => onSelect(pin.id)}
            style={{ transform: 'translate3d(-9999px, -9999px, 0)' }}
            className="pointer-events-auto group absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 flex items-center gap-1.5 focus-visible:outline-cyan-400"
            aria-label={`Inspect ${pin.name}`}
          >
            <span
              className={`w-3 h-3 rotate-45 border transition-transform group-hover:scale-125 ${
                isSelected ? 'bg-cyan-300 border-white scale-125' : `bg-[#070e1d] border-cyan-300/80`
              }`}
            >
              <span className={`block w-1.5 h-1.5 m-[2px] ${colors.swatch}`} />
            </span>
            <span className="px-2 py-0.5 rounded bg-[#070e1d]/92 border border-slate-700/80 text-[11px] font-medium text-slate-100 whitespace-nowrap opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity">
              {pin.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}

interface HotspotInspectorPanelProps {
  activeStage: StageId;
  hotspot: HotspotData | null;
  onSelect: (id: string) => void;
  onClose: () => void;
}

function RiskIcon({ risk }: { risk: HotspotData['risk'] }) {
  if (risk === 'quantum-resilient' || risk === 'defense-engine') {
    return <ShieldCheck className="w-3.5 h-3.5 text-cyan-300 shrink-0" aria-hidden="true" />;
  }
  if (risk === 'quantum-vulnerable' || risk === 'threat-vector') {
    return <AlertTriangle className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />;
  }
  return <Info className="w-3.5 h-3.5 text-sky-300 shrink-0" aria-hidden="true" />;
}

/** Detailed inspection card rendered inside the unified bottom dock (no floating mid-screen flank cards) */
export function HotspotInspectorPanel({ activeStage, hotspot, onSelect, onClose }: HotspotInspectorPanelProps) {
  const stageObjects = Object.values(HOTSPOTS).filter((h) => h.stageId === activeStage);

  if (!hotspot) {
    return (
      <div className="py-1 space-y-2">
        <p className="text-xs text-slate-400">
          Click any 3D structure in the viewport or pick an object below to inspect its cryptographic role and migration guidance.
        </p>
        <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
          {stageObjects.map((obj) => (
            <button
              key={obj.id}
              type="button"
              onClick={() => onSelect(obj.id)}
              className="px-2.5 py-1 rounded-md bg-[#050a14] border border-slate-800 hover:border-cyan-400/50 text-xs text-slate-200 whitespace-nowrap transition-colors"
            >
              {obj.name}
            </button>
          ))}
        </div>
      </div>
    );
  }

  const riskColors = getRiskColors(hotspot.risk);

  return (
    <div className="py-1 space-y-3 max-h-[38vh] overflow-y-auto pr-1">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400">
            <span>{hotspot.category}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-slate-300">{hotspot.algorithmTag}</span>
            {hotspot.standardRef && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-cyan-300">{hotspot.standardRef}</span>
              </>
            )}
          </div>
          <h3 className="text-base font-semibold text-white mt-0.5">{hotspot.name}</h3>
          <div className={`inline-flex items-center gap-1.5 text-xs font-medium mt-1 ${riskColors.text}`}>
            <RiskIcon risk={hotspot.risk} />
            <span>{hotspot.riskLabel}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close inspector"
          className="w-8 h-8 shrink-0 flex items-center justify-center rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 text-xs leading-relaxed">
        <div className="md:col-span-5 space-y-2">
          <p className="text-slate-200">{hotspot.description}</p>
          <p className="text-slate-400">
            <span className="text-slate-200 font-medium">Security implication: </span>
            {hotspot.implications}
          </p>
        </div>

        <div className="md:col-span-4 space-y-2">
          <p className="text-slate-300">
            <span className="text-cyan-300 font-medium">Recommended action: </span>
            {hotspot.recommendedAction}
          </p>
          {hotspot.affectedDownstream && hotspot.affectedDownstream.length > 0 && (
            <div className="pt-1 border-t border-slate-800">
              <div className="text-amber-300 font-medium mb-1">Affected downstream (simulated)</div>
              <div className="text-slate-300">{hotspot.affectedDownstream.join(' · ')}</div>
            </div>
          )}
        </div>

        <div className="md:col-span-3">
          <TechnicalDiagram type={hotspot.diagram} />
        </div>
      </div>

      {hotspot.certificate && (
        <div className="pt-2.5 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-2 text-xs">
          <div>
            <div className="text-slate-500">Subject</div>
            <div className="font-mono text-slate-200 break-all">{hotspot.certificate.subject}</div>
          </div>
          <div>
            <div className="text-slate-500">Issuer</div>
            <div className="font-mono text-slate-200 break-all">{hotspot.certificate.issuer}</div>
          </div>
          <div>
            <div className="text-slate-500">Public key &amp; size</div>
            <div className="font-mono text-amber-200">
              {hotspot.certificate.publicKeyAlgorithm} · {hotspot.certificate.keySizeOrCurve}
            </div>
          </div>
          <div>
            <div className="text-slate-500">Signature &amp; validity</div>
            <div className="font-mono text-slate-200">{hotspot.certificate.signatureAlgorithm}</div>
            <div className="text-slate-400 tabular-nums">{hotspot.certificate.validityPeriod}</div>
          </div>
          <div className="sm:col-span-2">
            <div className="text-slate-500">Trust chain</div>
            <div className="text-slate-200">{hotspot.certificate.chainPath.join(' → ')}</div>
          </div>
          <div className="sm:col-span-2">
            <div className="text-slate-500">Migration strategy</div>
            <div className="text-cyan-200">{hotspot.certificate.migrationStrategy}</div>
          </div>
        </div>
      )}

      {stageObjects.length > 1 && (
        <div className="pt-2 border-t border-slate-800/80 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <span className="text-[11px] text-slate-500 shrink-0 mr-1">Stage assets:</span>
          {stageObjects.map((obj) => (
            <button
              key={obj.id}
              type="button"
              onClick={() => onSelect(obj.id)}
              className={`px-2 py-1 rounded text-[11px] whitespace-nowrap shrink-0 transition-colors ${
                obj.id === hotspot.id
                  ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/70 border border-transparent'
              }`}
            >
              {obj.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
