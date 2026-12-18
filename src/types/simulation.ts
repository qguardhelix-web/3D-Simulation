export type StageId = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type ViewMode = 'walkthrough' | 'overview' | 'architecture';

export type AppMode = 'simulation' | 'platform';

export type DockTab = 'brief' | 'layers' | 'map' | 'inspect';

export type QualityLevel = 'auto' | 'high' | 'balanced';

export type WheelBehavior = 'zoom' | 'stages';

export type ShorMode = 'both' | 'rsa' | 'ecc';

export type RiskLevel = 'quantum-vulnerable' | 'partial-review' | 'transitioning' | 'quantum-resilient' | 'threat-vector' | 'defense-engine';

export type DiagramType =
  | 'rsa-factoring'
  | 'ecc-curve'
  | 'bloch-qubit'
  | 'classical-vs-quantum'
  | 'certificate-chain'
  | 'dependency-graph'
  | 'hndl-timeline'
  | 'ml-kem'
  | 'ml-dsa'
  | 'slh-dsa'
  | 'symmetric-hash'
  | 'tls-handshake'
  | 'helix-core'
  | 'infrastructure';

export interface SimulationSwitches {
  classicalCrypto: boolean;
  quantumThreat: boolean;
  hndlThreat: boolean;
  cryptoExposure: boolean;
  pqcMigration: boolean;
  hybridCrypto: boolean;
  secureInfrastructure: boolean;
}

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface StageDefinition {
  id: StageId;
  shortLabel: string;
  journeyWord: string;
  title: string;
  subtitle: string;
  narration: string;
  center: Vec3Tuple;
  cameraPos: Vec3Tuple;
  cameraTarget: Vec3Tuple;
  accentHex: string;
}

export interface CertificateDetails {
  issuer: string;
  subject: string;
  publicKeyAlgorithm: string;
  keySizeOrCurve: string;
  signatureAlgorithm: string;
  validityPeriod: string;
  chainRole: string;
  chainPath: string[];
  migrationStrategy: string;
}

export interface HotspotData {
  id: string;
  stageId: StageId;
  name: string;
  category: string;
  risk: RiskLevel;
  riskLabel: string;
  algorithmTag: string;
  description: string;
  implications: string;
  recommendedAction: string;
  diagram: DiagramType;
  standardRef?: string;
  certificate?: CertificateDetails;
  affectedDownstream?: string[];
  relatedIds?: string[];
  isPinFeatured?: boolean;
}

export interface DiscoveryEngineData {
  id: string;
  code: string;
  name: string;
  scope: string;
  statusLabel: string;
  simulatedFindings: number;
  highPriorityCount: number;
  summary: string;
  sampleArtifacts: string[];
  hotspotId: string;
  relatedGraphIds: string[];
}

export interface ExposureGraphNode {
  id: string;
  label: string;
  kind: 'application' | 'server' | 'certificate' | 'algorithm' | 'dependency' | 'vendor' | 'api' | 'data';
  risk: RiskLevel;
  reason: string;
  x2d: number;
  y2d: number;
  hotspotId?: string;
}

export interface ExposureGraphEdge {
  from: string;
  to: string;
  relation: string;
}

export interface MigrationItem {
  id: string;
  order: number;
  name: string;
  domain: string;
  beforeAlgorithm: string;
  afterAlgorithm: string;
  hybridOption?: string;
  standard: string;
  notes: string;
  hotspotId: string;
}

export interface NistStandardRef {
  code: string;
  family: string;
  role: string;
  variants: string;
  note: string;
}

export interface InteractiveSimParams {
  quantumActive: boolean;
  shorMode: ShorMode;
  shorStep: number; // 0..4
  shorAutoPlay: boolean;
  hndlPhase: number; // 0..1 (Today -> Harvest -> Future)
  hndlRetentionYears: number; // 1..30
  activeEngineId: string | null;
  migrationProgress: number; // 0..1
  migrationRunning: boolean;
  migrationValidated: boolean;
  compareBeforeAfter: 'after' | 'before';
  selectedHotspotId: string | null;
}

export interface EngineCallbacks {
  onLoadProgress: (pct: number) => void;
  onReady: (isSoftwareGl: boolean) => void;
  onHotspotSelect: (hotspotId: string | null) => void;
  onContextLost: (lost: boolean) => void;
  onMigrationProgressSync: (progress: number, running: boolean) => void;
  onShorStepSync: (step: number) => void;
  onStageWheelStep: (delta: 1 | -1) => void;
  onPinProject: (pins: ProjectedPin[]) => void;
  onCameraMinimapSync: (x: number, z: number, yaw: number) => void;
}

export interface ProjectedPin {
  id: string;
  label: string;
  x: number;
  y: number;
  visible: boolean;
  risk: RiskLevel;
}
