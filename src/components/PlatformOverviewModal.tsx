import { X, ArrowRight, Shield, Layers, Lock } from 'lucide-react';
import { MIGRATION_ITEMS } from '../data/simulationData';
import type { AppMode } from '../types/simulation';
import { BrandLogo } from './BrandLogo';

interface MigrationPlanModalProps {
  open: boolean;
  onClose: () => void;
  onStartMigration: () => void;
}

export function MigrationPlanModal({ open, onClose, onStartMigration }: MigrationPlanModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Simulated PQC Migration Plan"
    >
      <div className="w-full max-w-4xl max-h-[85vh] bg-[#070e1d] border border-slate-700 rounded-xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div>
            <h2 className="text-lg font-semibold text-white">Post-Quantum Migration Plan (Simulated)</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Educational blueprint referencing NIST FIPS 203, 204, and 205. Executing this simulation does not alter any live infrastructure.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close migration plan"
            className="w-9 h-9 flex items-center justify-center rounded-md text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-slate-800/80">
          {MIGRATION_ITEMS.map((item) => (
            <div key={item.id} className="py-3 grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
              <div className="md:col-span-3">
                <div className="font-mono text-slate-500">Wave {item.order + 1} · {item.domain}</div>
                <div className="font-semibold text-slate-100 mt-0.5">{item.name}</div>
              </div>
              <div className="md:col-span-4 space-y-1">
                <div>
                  <span className="text-slate-500">Before: </span>
                  <span className="font-mono text-amber-200">{item.beforeAlgorithm}</span>
                </div>
                <div>
                  <span className="text-slate-500">After: </span>
                  <span className="font-mono text-cyan-200">{item.afterAlgorithm}</span>
                </div>
                {item.hybridOption && (
                  <div>
                    <span className="text-slate-500">Transition: </span>
                    <span className="font-mono text-violet-200">{item.hybridOption}</span>
                  </div>
                )}
              </div>
              <div className="md:col-span-5 space-y-1">
                <div className="font-mono text-cyan-300">{item.standard}</div>
                <p className="text-slate-300 leading-relaxed">{item.notes}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-3.5 border-t border-slate-800 bg-[#050a14]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-md text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onStartMigration();
            }}
            className="px-4 py-2 rounded-md bg-cyan-500 hover:bg-cyan-400 text-[#050a14] text-xs font-semibold"
          >
            Run Migration Simulation
          </button>
        </div>
      </div>
    </div>
  );
}

interface PlatformModeModalProps {
  open: boolean;
  onClose: (nextMode: AppMode) => void;
}

export function PlatformModeModal({ open, onClose }: PlatformModeModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Platform Integration Status"
    >
      <div className="w-full max-w-lg bg-[#070e1d] border border-slate-700 rounded-xl p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo className="w-8 h-8" />
            <div>
              <h2 className="text-base font-semibold text-white">Mode B — Platform Experience</h2>
              <p className="text-xs text-slate-400">Planned integration · Standalone educational preview</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onClose('simulation')}
            aria-label="Close"
            className="w-8 h-8 flex items-center justify-center rounded-md text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
          Live QGUARD HELIX platform mode connects directly to an authenticated host deployment to read real cryptographic inventories, certificate chains, QRAE scores, and tenant-scoped RBAC/RLS remediation workflows.
        </p>

        <div className="p-3.5 rounded-lg bg-[#050a14] border border-slate-800 text-xs text-slate-300 space-y-1.5">
          <div className="font-medium text-cyan-200">Current standalone session</div>
          <p className="text-slate-400 leading-relaxed">
            No live scanner backend or authenticated tenant is attached to this preview. To keep findings honest and free of fabricated telemetry, the simulation continues using the deterministic Mode A dataset clearly labeled as simulated.
          </p>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => onClose('simulation')}
            className="px-4 py-2 rounded-md bg-cyan-500 hover:bg-cyan-400 text-[#050a14] text-xs font-semibold"
          >
            Continue in Educational Mode
          </button>
        </div>
      </div>
    </div>
  );
}

interface ExitLandingViewProps {
  onEnterSimulation: () => void;
}

export function ExitLandingView({ onEnterSimulation }: ExitLandingViewProps) {
  return (
    <div className="w-full h-full bg-[#050a14] text-slate-100 flex flex-col">
      <header className="h-14 px-6 border-b border-slate-800/90 flex items-center justify-between gap-8">
        <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
          <BrandLogo className="w-7 h-7" />
          <span className="font-display font-semibold tracking-wide text-white text-sm">QGUARD HELIX</span>
        </div>
        <button
          type="button"
          onClick={onEnterSimulation}
          className="px-4 py-2 rounded-md bg-cyan-500 hover:bg-cyan-400 text-[#050a14] text-xs font-semibold whitespace-nowrap shrink-0"
        >
          Launch 3D Simulation
        </button>
      </header>

      <main className="flex-1 overflow-y-auto flex items-center justify-center px-6 py-12">
        <div className="max-w-3xl w-full space-y-8">
          <div className="space-y-3">
            <p className="text-xs font-mono text-cyan-300">Quantum Cyber Defense Platform · /quantum-simulation</p>
            <h1 className="text-3xl sm:text-5xl font-semibold text-white leading-tight">
              Securing the Present. Preparing the Quantum Future.
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
              Explore an interactive eight-stage 3D simulation illustrating classical enterprise cryptography, cryogenic quantum computing, conceptual RSA and ECC threats under Shor's algorithm, PKI dependencies, Harvest Now Decrypt Later, and staged NIST post-quantum migration.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-lg bg-[#081020] border border-slate-800 space-y-1.5">
              <Layers className="w-4 h-4 text-cyan-300" />
              <div className="font-semibold text-white text-sm">Mode A · Educational</div>
              <p className="text-slate-400 leading-relaxed">
                Deterministic simulated dataset with interactive 3D controls, clickable objects, and zero fabricated live scans.
              </p>
            </div>
            <div className="p-4 rounded-lg bg-[#081020] border border-slate-800 space-y-1.5">
              <Shield className="w-4 h-4 text-violet-300" />
              <div className="font-semibold text-white text-sm">NIST PQC Standards</div>
              <p className="text-slate-400 leading-relaxed">
                Accurate guidance covering ML-KEM (FIPS 203), ML-DSA (FIPS 204), SLH-DSA (FIPS 205), hybrid exchange, and AES-256-GCM.
              </p>
            </div>
            <div className="p-4 rounded-lg bg-[#081020] border border-slate-800 space-y-1.5">
              <Lock className="w-4 h-4 text-sky-300" />
              <div className="font-semibold text-white text-sm">Mode B · Platform</div>
              <p className="text-slate-400 leading-relaxed">
                Designed to connect to authenticated QGUARD HELIX platform APIs with tenant isolation when hosted in production.
              </p>
            </div>
          </div>

          <div>
            <button
              type="button"
              onClick={onEnterSimulation}
              className="px-5 py-3 rounded-md bg-cyan-500 hover:bg-cyan-400 text-[#050a14] text-sm font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <span>Enter Interactive 3D Experience</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
