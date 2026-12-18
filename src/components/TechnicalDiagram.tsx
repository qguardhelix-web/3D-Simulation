import type { DiagramType } from '../types/simulation';

interface TechnicalDiagramProps {
  type: DiagramType;
}

/** Concise, cryptographically accurate inline SVG technical diagrams for hotspot inspection cards */
export function TechnicalDiagram({ type }: TechnicalDiagramProps) {
  return (
    <div className="w-full h-28 bg-[#050a14] border border-slate-800 rounded-md flex items-center justify-center overflow-hidden p-2">
      <svg viewBox="0 0 260 92" className="w-full h-full" role="img" aria-label={`${type} technical illustration`}>
        {type === 'rsa-factoring' && (
          <g fontFamily="JetBrains Mono, monospace" fontSize="9.5" fill="#cbd5e1">
            <rect x="10" y="26" width="54" height="36" rx="4" fill="#0d1b33" stroke="#38bdf8" />
            <text x="37" y="42" textAnchor="middle" fill="#e0f2fe">Modulus</text>
            <text x="37" y="54" textAnchor="middle" fill="#38bdf8">N</text>
            <line x1="64" y1="44" x2="96" y2="44" stroke="#a855f7" strokeWidth="1.5" />
            <rect x="96" y="24" width="66" height="40" rx="4" fill="#1a1033" stroke="#a855f7" />
            <text x="129" y="41" textAnchor="middle" fill="#d8b4fe">Shor's QFT</text>
            <text x="129" y="54" textAnchor="middle" fill="#94a3b8" fontSize="8">period r</text>
            <line x1="162" y1="36" x2="192" y2="24" stroke="#ef4444" strokeWidth="1.4" />
            <line x1="162" y1="52" x2="192" y2="66" stroke="#f59e0b" strokeWidth="1.4" />
            <rect x="192" y="10" width="56" height="28" rx="4" fill="#231018" stroke="#ef4444" />
            <text x="220" y="28" textAnchor="middle" fill="#fca5a5">Prime p</text>
            <rect x="192" y="52" width="56" height="28" rx="4" fill="#24180c" stroke="#f59e0b" />
            <text x="220" y="70" textAnchor="middle" fill="#fcd34d">Prime q</text>
          </g>
        )}

        {type === 'ecc-curve' && (
          <g fontFamily="JetBrains Mono, monospace" fontSize="9">
            <line x1="20" y1="46" x2="240" y2="46" stroke="#1e293b" strokeWidth="1" />
            <line x1="115" y1="8" x2="115" y2="84" stroke="#1e293b" strokeWidth="1" />
            <path d="M210 12 C165 18 145 30 110 24 C75 18 62 34 62 46 C62 58 75 74 110 68 C145 62 165 74 210 80" fill="none" stroke="#22d3ee" strokeWidth="2" />
            <path d="M78 28 Q130 8 182 68" fill="none" stroke="#f59e0b" strokeWidth="1.2" strokeDasharray="3 2" />
            <path d="M182 68 Q128 84 78 28" fill="none" stroke="#ef4444" strokeWidth="1.2" />
            <circle cx="78" cy="28" r="4" fill="#22d3ee" />
            <text x="64" y="22" fill="#67e8f9">G</text>
            <circle cx="182" cy="68" r="4" fill="#f59e0b" />
            <text x="190" y="72" fill="#fcd34d">Q = k·G</text>
            <text x="130" y="84" textAnchor="middle" fill="#fca5a5" fontSize="8">Find k (ECDLP)</text>
          </g>
        )}

        {(type === 'bloch-qubit' || type === 'classical-vs-quantum') && (
          <g fontFamily="JetBrains Mono, monospace" fontSize="8.5" fill="#cbd5e1">
            {type === 'classical-vs-quantum' && (
              <>
                <rect x="14" y="26" width="28" height="36" rx="3" fill="#0d1b33" stroke="#38bdf8" />
                <text x="28" y="48" textAnchor="middle" fill="#38bdf8" fontSize="13">0</text>
                <text x="53" y="48" textAnchor="middle" fill="#64748b">or</text>
                <rect x="64" y="26" width="28" height="36" rx="3" fill="#0d1b33" stroke="#38bdf8" />
                <text x="78" y="48" textAnchor="middle" fill="#38bdf8" fontSize="13">1</text>
                <text x="53" y="78" textAnchor="middle" fill="#94a3b8">Classical bit</text>
              </>
            )}
            <g transform={type === 'classical-vs-quantum' ? 'translate(130, 0)' : 'translate(76, 0)'}>
              <circle cx="54" cy="44" r="28" fill="#10132a" stroke="#a855f7" strokeWidth="1.4" />
              <ellipse cx="54" cy="44" rx="28" ry="9" fill="none" stroke="#22d3ee" strokeWidth="1" strokeDasharray="3 2" />
              <line x1="54" y1="12" x2="54" y2="76" stroke="#334155" strokeWidth="1" />
              <line x1="54" y1="44" x2="72" y2="27" stroke="#f8fafc" strokeWidth="2" />
              <circle cx="72" cy="27" r="3" fill="#22d3ee" />
              <text x="54" y="10" textAnchor="middle" fill="#e2e8f0">|0⟩</text>
              <text x="54" y="86" textAnchor="middle" fill="#e2e8f0">|1⟩</text>
              <text x="90" y="30" fill="#d8b4fe">|ψ⟩</text>
            </g>
          </g>
        )}

        {type === 'certificate-chain' && (
          <g fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#e2e8f0">
            {['Root CA', 'Interm. CA', 'Leaf Cert', 'Verifier'].map((lbl, i) => {
              const x = 8 + i * 63;
              const stroke = i === 0 ? '#fbbf24' : i < 3 ? '#f59e0b' : '#22d3ee';
              return (
                <g key={lbl}>
                  <rect x={x} y="30" width="52" height="32" rx="3" fill="#0d1729" stroke={stroke} />
                  <text x={x + 26} y="49" textAnchor="middle">{lbl}</text>
                  {i < 3 && <line x1={x + 52} y1="46" x2={x + 63} y2="46" stroke={stroke} strokeWidth="1.4" />}
                </g>
              );
            })}
            <text x="130" y="80" textAnchor="middle" fill="#94a3b8" fontSize="7.5">Trust-chain binding (not an encryption cipher)</text>
          </g>
        )}

        {type === 'dependency-graph' && (
          <g fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#e2e8f0">
            <rect x="92" y="58" width="76" height="24" rx="3" fill="#261115" stroke="#ef4444" />
            <text x="130" y="73" textAnchor="middle" fill="#fca5a5">libcrypto</text>
            {['App', 'API', 'SSH', 'VPN'].map((lbl, i) => {
              const x = 14 + i * 60;
              return (
                <g key={lbl}>
                  <line x1="130" y1="58" x2={x + 24} y2="32" stroke="#f59e0b" strokeWidth="1.2" />
                  <rect x={x} y="10" width="48" height="22" rx="3" fill="#18150d" stroke="#f59e0b" />
                  <text x={x + 24} y="24" textAnchor="middle">{lbl}</text>
                </g>
              );
            })}
          </g>
        )}

        {type === 'hndl-timeline' && (
          <g fontFamily="JetBrains Mono, monospace" fontSize="8.5" fill="#e2e8f0">
            <line x1="20" y1="48" x2="240" y2="48" stroke="#334155" strokeWidth="2" />
            <rect x="20" y="34" width="125" height="10" rx="2" fill="#0e4a66" stroke="#38bdf8" />
            <text x="82" y="27" textAnchor="middle" fill="#7dd3fc" fontSize="7.5">Required secrecy lifetime</text>
            <rect x="108" y="54" width="118" height="10" rx="2" fill="#3a1616" stroke="#ef4444" />
            <text x="167" y="76" textAnchor="middle" fill="#fca5a5" fontSize="7.5">Overlap = HNDL risk</text>
            <circle cx="24" cy="48" r="3.5" fill="#38bdf8" />
            <circle cx="110" cy="48" r="3.5" fill="#f97316" />
            <circle cx="222" cy="48" r="3.5" fill="#ef4444" />
            <text x="24" y="64" fill="#94a3b8" fontSize="7">Today</text>
            <text x="206" y="38" fill="#fca5a5" fontSize="7">Future</text>
          </g>
        )}

        {type === 'ml-kem' && (
          <g fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#e2e8f0">
            <rect x="10" y="24" width="60" height="42" rx="3" fill="#091f2e" stroke="#22d3ee" />
            <text x="40" y="42" textAnchor="middle" fill="#67e8f9">KeyGen</text>
            <text x="40" y="54" textAnchor="middle" fill="#94a3b8">(ek, dk)</text>
            <rect x="100" y="24" width="60" height="42" rx="3" fill="#161133" stroke="#a855f7" />
            <text x="130" y="42" textAnchor="middle" fill="#d8b4fe">Encaps</text>
            <text x="130" y="54" textAnchor="middle" fill="#94a3b8">(K, ct)</text>
            <rect x="190" y="24" width="60" height="42" rx="3" fill="#091f2e" stroke="#22d3ee" />
            <text x="220" y="42" textAnchor="middle" fill="#67e8f9">Decaps</text>
            <text x="220" y="54" textAnchor="middle" fill="#94a3b8">shared K</text>
            <line x1="70" y1="45" x2="100" y2="45" stroke="#22d3ee" strokeWidth="1.4" />
            <line x1="160" y1="45" x2="190" y2="45" stroke="#a855f7" strokeWidth="1.4" />
            <text x="130" y="82" textAnchor="middle" fill="#94a3b8" fontSize="7.5">FIPS 203 · Key Encapsulation (not signatures)</text>
          </g>
        )}

        {(type === 'ml-dsa' || type === 'slh-dsa') && (
          <g fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#e2e8f0">
            <rect x="10" y="24" width="60" height="42" rx="3" fill="#0d1b33" stroke="#38bdf8" />
            <text x="40" y="42" textAnchor="middle">Message</text>
            <text x="40" y="54" textAnchor="middle" fill="#94a3b8">M</text>
            <rect x="100" y="24" width="60" height="42" rx="3" fill="#161133" stroke="#a855f7" />
            <text x="130" y="42" textAnchor="middle" fill="#d8b4fe">Sign(sk)</text>
            <text x="130" y="54" textAnchor="middle" fill="#94a3b8">sig σ</text>
            <rect x="190" y="24" width="60" height="42" rx="3" fill="#091f2e" stroke="#22d3ee" />
            <text x="220" y="42" textAnchor="middle" fill="#67e8f9">Verify(pk)</text>
            <text x="220" y="54" textAnchor="middle" fill="#94a3b8">valid</text>
            <line x1="70" y1="45" x2="100" y2="45" stroke="#38bdf8" strokeWidth="1.4" />
            <line x1="160" y1="45" x2="190" y2="45" stroke="#22d3ee" strokeWidth="1.4" />
            <text x="130" y="82" textAnchor="middle" fill="#94a3b8" fontSize="7.5">
              {type === 'ml-dsa' ? 'FIPS 204 · Module-Lattice Signature' : 'FIPS 205 · Stateless Hash-Based Signature'}
            </text>
          </g>
        )}

        {(type === 'symmetric-hash' || type === 'tls-handshake' || type === 'helix-core' || type === 'infrastructure') && (
          <g fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#e2e8f0">
            <rect x="16" y="22" width="96" height="46" rx="4" fill="#091e2c" stroke="#22d3ee" />
            <text x="64" y="41" textAnchor="middle" fill="#67e8f9">
              {type === 'symmetric-hash' ? 'AES-256-GCM' : type === 'tls-handshake' ? 'Hybrid KEX' : 'QGUARD HELIX'}
            </text>
            <text x="64" y="55" textAnchor="middle" fill="#94a3b8" fontSize="7.5">
              {type === 'symmetric-hash' ? 'Grover: quadratic only' : type === 'tls-handshake' ? 'X25519 + ML-KEM-768' : 'Discover · Assess'}
            </text>
            <line x1="112" y1="45" x2="148" y2="45" stroke="#a855f7" strokeWidth="1.5" />
            <rect x="148" y="22" width="96" height="46" rx="4" fill="#131730" stroke="#a855f7" />
            <text x="196" y="41" textAnchor="middle" fill="#d8b4fe">
              {type === 'symmetric-hash' ? 'SHA-256 / 384' : type === 'tls-handshake' ? 'AES-256 + Cert' : 'PQC Agility'}
            </text>
            <text x="196" y="55" textAnchor="middle" fill="#94a3b8" fontSize="7.5">
              {type === 'symmetric-hash' ? 'Preimage & collision' : type === 'tls-handshake' ? 'Authenticated channel' : 'Migrate · Validate'}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
