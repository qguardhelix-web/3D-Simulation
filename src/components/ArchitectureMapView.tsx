import { useState } from 'react';
import { ArrowUpRight, AlertTriangle } from 'lucide-react';
import {
  DISCOVERY_ENGINES,
  EXPOSURE_GRAPH_EDGES,
  EXPOSURE_GRAPH_NODES,
  getRiskColors,
  MIGRATION_ITEMS,
  NIST_STANDARDS,
  STAGES,
} from '../data/simulationData';
import type { StageId } from '../types/simulation';

interface ArchitectureMapViewProps {
  activeStage: StageId;
  isFallback?: boolean;
  onJumpToStage?: (id: StageId) => void;
  onInspectHotspot?: (id: string) => void;
}

/**
 * Full-viewport interactive 2D Architecture Map, Quantum Exposure Graph, and NIST FIPS Reference.
 * Also serves cleanly as the complete interactive WebGL fallback when 3D rendering is unavailable.
 */
export function ArchitectureMapView({
  activeStage,
  isFallback = false,
  onJumpToStage,
  onInspectHotspot,
}: ArchitectureMapViewProps) {
  const [selectedGraphId, setSelectedGraphId] = useState<string>('g-cert');

  const selectedNode = EXPOSURE_GRAPH_NODES.find((n) => n.id === selectedGraphId) ?? EXPOSURE_GRAPH_NODES[0];
  const connectedIds = new Set<string>([selectedNode.id]);
  EXPOSURE_GRAPH_EDGES.forEach((e) => {
    if (e.from === selectedNode.id) connectedIds.add(e.to);
    if (e.to === selectedNode.id) connectedIds.add(e.from);
  });

  return (
    <div className="fixed inset-0 top-14 z-20 bg-[#050a14] overflow-y-auto px-4 sm:px-8 py-6">
      <div className="max-w-6xl mx-auto space-y-10 pb-12">
        {isFallback && (
          <div className="flex items-start gap-3 p-4 rounded-lg bg-[#0c1628] border border-amber-500/40 text-sm text-slate-200">
            <AlertTriangle className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
            <div>
              <div className="font-medium text-amber-200">Interactive 2D Fallback Active</div>
              <p className="text-xs text-slate-300 mt-1">
                WebGL 3D rendering is unavailable or paused in this browser environment. All eight walkthrough stages, the Quantum Exposure Graph, and NIST post-quantum migration details remain fully interactive below.
              </p>
            </div>
          </div>
        )}

        {/* Section 1: 8-Stage Journey Blueprint */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h1 className="text-2xl sm:text-3xl font-semibold text-white">
                Quantum Threat-to-Resilience Architecture
              </h1>
              <p className="text-sm text-slate-400 mt-1">
                Discover · Understand · Simulate · Expose · Protect · Assess · Migrate · Trust — deterministic simulated dataset
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {STAGES.map((st) => {
              const isCurrent = st.id === activeStage;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => onJumpToStage?.(st.id)}
                  className={`text-left p-4 rounded-lg border transition-colors flex flex-col justify-between gap-3 ${
                    isCurrent
                      ? 'bg-[#0c1c32] border-cyan-400/60'
                      : 'bg-[#081020] border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="font-mono tabular-nums" style={{ color: st.accentHex }}>
                        {String(st.id + 1).padStart(2, '0')} · {st.journeyWord}
                      </span>
                      {!isFallback && <ArrowUpRight className="w-3.5 h-3.5 text-slate-500" />}
                    </div>
                    <h2 className="text-sm font-semibold text-white mt-1.5">{st.title}</h2>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">{st.subtitle}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Section 2: Interactive Quantum Exposure Graph */}
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-semibold text-white">Quantum Exposure Graph (Simulated)</h2>
            <p className="text-sm text-slate-400 mt-0.5">
              Select any node to trace relationships between applications, servers, certificates, algorithms, dependencies, vendors, APIs, and data repositories.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-8 bg-[#081020] border border-slate-800 rounded-lg p-3">
              <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" className="w-full h-72 sm:h-80">
                {EXPOSURE_GRAPH_EDGES.map((edge) => {
                  const a = EXPOSURE_GRAPH_NODES.find((n) => n.id === edge.from);
                  const b = EXPOSURE_GRAPH_NODES.find((n) => n.id === edge.to);
                  if (!a || !b) return null;
                  const active = edge.from === selectedNode.id || edge.to === selectedNode.id;
                  return (
                    <g key={`${edge.from}-${edge.to}`}>
                      <line
                        x1={a.x2d}
                        y1={a.y2d}
                        x2={b.x2d}
                        y2={b.y2d}
                        stroke={active ? '#22d3ee' : '#1e293b'}
                        strokeWidth={active ? 0.65 : 0.35}
                      />
                    </g>
                  );
                })}

                {EXPOSURE_GRAPH_NODES.map((node) => {
                  const isSel = node.id === selectedNode.id;
                  const isConn = connectedIds.has(node.id);
                  const stroke =
                    node.risk === 'quantum-resilient'
                      ? '#22d3ee'
                      : node.risk === 'partial-review'
                        ? '#38bdf8'
                        : '#f59e0b';
                  return (
                    <g
                      key={node.id}
                      onClick={() => setSelectedGraphId(node.id)}
                      className="cursor-pointer"
                      role="button"
                      tabIndex={0}
                      aria-label={`Select ${node.label}`}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedGraphId(node.id);
                        }
                      }}
                    >
                      <circle
                        cx={node.x2d}
                        cy={node.y2d}
                        r={isSel ? 3.8 : 2.8}
                        fill={isSel ? '#0c2a3e' : '#0b1426'}
                        stroke={stroke}
                        strokeWidth={isSel ? 0.85 : 0.55}
                        opacity={isConn ? 1 : 0.4}
                      />
                      <text
                        x={node.x2d}
                        y={node.y2d + 6.4}
                        textAnchor="middle"
                        fontSize="2.7"
                        fill={isConn ? '#e2e8f0' : '#64748b'}
                        fontFamily="Plus Jakarta Sans, sans-serif"
                      >
                        {node.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            <div className="lg:col-span-4 bg-[#081020] border border-slate-800 rounded-lg p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="text-xs text-slate-400 capitalize">{selectedNode.kind} · Simulated node</div>
                <h3 className="text-lg font-semibold text-white">{selectedNode.label}</h3>
                <div className={`text-xs font-medium flex items-center gap-1.5 ${getRiskColors(selectedNode.risk).text}`}>
                  <span className={`w-2 h-2 rounded-[2px] ${getRiskColors(selectedNode.risk).swatch}`} />
                  <span className="capitalize">{selectedNode.risk.replace('-', ' ')}</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{selectedNode.reason}</p>

                <div className="pt-3 border-t border-slate-800 space-y-1.5">
                  <div className="text-xs font-medium text-slate-200">Connected edges</div>
                  {EXPOSURE_GRAPH_EDGES.filter((e) => e.from === selectedNode.id || e.to === selectedNode.id).map((e) => {
                    const otherId = e.from === selectedNode.id ? e.to : e.from;
                    const other = EXPOSURE_GRAPH_NODES.find((n) => n.id === otherId);
                    return (
                      <div key={`${e.from}-${e.to}`} className="text-xs text-slate-400 flex justify-between gap-2">
                        <span>{e.relation}</span>
                        <span className="text-slate-200">{other?.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {!isFallback && selectedNode.hotspotId && onInspectHotspot && (
                <button
                  type="button"
                  onClick={() => onInspectHotspot(selectedNode.hotspotId!)}
                  className="w-full py-2 px-3 rounded-md bg-cyan-500/18 border border-cyan-400/40 text-xs font-medium text-cyan-200 hover:bg-cyan-500/28 transition-colors"
                >
                  Inspect in 3D Viewport
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Section 3: Six Discovery Engines */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-white">QGUARD HELIX Discovery Engines (Simulated)</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {DISCOVERY_ENGINES.map((eng) => (
              <div key={eng.id} className="p-4 rounded-lg bg-[#081020] border border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-medium text-cyan-300">{eng.code}</span>
                  <span className="text-slate-400 tabular-nums">{eng.simulatedFindings} findings · {eng.highPriorityCount} priority</span>
                </div>
                <h3 className="text-sm font-semibold text-white">{eng.name}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{eng.summary}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Section 4: NIST PQC Standards & Migration Matrix */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-white">Authoritative Post-Quantum Standards</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {NIST_STANDARDS.map((std) => (
              <div key={std.code} className="p-4 rounded-lg bg-[#081020] border border-slate-800 space-y-1.5">
                <div className="text-xs font-mono text-cyan-300">
                  {std.code} · {std.role}
                </div>
                <h3 className="text-base font-semibold text-white">{std.family}</h3>
                <div className="text-xs font-mono text-slate-300">{std.variants}</div>
                <p className="text-xs text-slate-400 leading-relaxed pt-1">{std.note}</p>
              </div>
            ))}
          </div>

          <div className="overflow-x-auto bg-[#081020] border border-slate-800 rounded-lg">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="py-3 px-4 font-medium">Domain</th>
                  <th className="py-3 px-4 font-medium">Before (Vulnerable)</th>
                  <th className="py-3 px-4 font-medium">After (Target PQC / Hybrid)</th>
                  <th className="py-3 px-4 font-medium">Reference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {MIGRATION_ITEMS.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 px-4 font-medium text-slate-100 whitespace-nowrap">{item.name}</td>
                    <td className="py-2.5 px-4 font-mono text-amber-200 whitespace-nowrap">{item.beforeAlgorithm}</td>
                    <td className="py-2.5 px-4 font-mono text-cyan-200 whitespace-nowrap">
                      {item.hybridOption ?? item.afterAlgorithm}
                    </td>
                    <td className="py-2.5 px-4 text-slate-400 whitespace-nowrap">{item.standard}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
