export type Role = 'BRANCH_OPS' | 'REGIONAL_OPS' | 'COMPLIANCE_AUDITOR' | 'ADMIN';

export interface AuthSession {
  accessToken: string;
  userId: string;
  email: string;
  role: Role;
  branchCode: string | null;
  regionCode: string | null;
}

export interface EstateOverview {
  totalActiveAssignments: number;
  activeCount: number;
  offlineCount: number;
  dormantCount: number;
  ghostCount: number;
  geoBreachCount: number;
  pendingBreachCount: number;
  lowAccuracyCount: number;
  nibssDegradedCount: number;
  upslDegradedCount: number;
  bothDownCount: number;
}

export interface TerminalSummary {
  assignmentId: string;
  serialNumber: string;
  tid: string;
  oem: string;
  model: string;
  ptspCode: string;
  merchantCode: string;
  merchantName: string;
  branchCode: string;
  regionCode: string;
  connectivityState: string;
  geoComplianceState: string;
  ptsaHealth: string;
  nibssUp: boolean;
  upslUp: boolean;
  lastDistanceMeters: number | null;
  lastGpsAccuracyMeters: number | null;
  lastEventTime: string | null;
}

export interface AssignmentHistory {
  assignmentId: string;
  serialNumber: string;
  oem: string;
  model: string;
  tid: string;
  validFrom: string;
  validTo: string | null;
}

export interface TerminalDetail {
  assignmentId: string;
  serialNumber: string;
  tid: string;
  oem: string;
  model: string;
  ptspCode: string;
  merchantCode: string;
  merchantName: string;
  addressLine: string;
  branchCode: string;
  regionCode: string;
  registeredLat: number;
  registeredLon: number;
  lastLat: number | null;
  lastLon: number | null;
  lastDistanceMeters: number | null;
  lastGpsAccuracyMeters: number | null;
  connectivityState: string;
  geoComplianceState: string;
  ptsaHealth: string;
  nibssUp: boolean;
  upslUp: boolean;
  consecutiveOutsideCount: number;
  consecutiveInsideCount: number;
  lastEventTime: string | null;
  validFrom: string;
  validTo: string | null;
  tidHistory: AssignmentHistory[];
}

export interface PagedResponse<T> {
  items: T[];
  page: number;
  size: number;
  totalItems: number;
}

export interface JournalEntry {
  id: string;
  sourceEntryId: string;
  eventTime: string;
  receivedAt: string;
  txType: string;
  amount: number | string;
  currency: string;
  status: 'APPROVED' | 'DECLINED' | 'TIMEOUT' | 'REVERSED' | 'NON_FINANCIAL';
  rrn: string | null;
  txHmacToken: string | null;
  maskedCard: string | null;
  redactedSummary: string;
  lateArrival: boolean;
  storageTier: 'HOT' | 'ARCHIVE';
}

export interface ArchiveManifest {
  id: string;
  assignmentId: string;
  journalDate: string;
  manifestVersion: number;
  prevDigest: string | null;
  entryCount: number;
  approvedTotal: number | string;
  unsuccessfulTotal: number | string;
  sha256Digest: string;
  archivedBy: string;
  archivedAt: string;
}

export interface TerminalJournalView {
  assignmentId: string;
  serialNumber: string;
  tid: string;
  branchCode: string;
  journalDate: string;
  dayStatus: string;
  attemptedTotal: number | string;
  approvedTotal: number | string;
  unsuccessfulTotal: number | string;
  discrepancyAmount: number | string;
  entries: JournalEntry[];
  archiveManifests: ArchiveManifest[];
}

export interface JournalVerifyResponse {
  assignmentId: string;
  journalDate: string;
  verified: boolean;
  tampered: boolean;
  manifestCount: number;
  detail: string;
  trustBoundaryNote: string;
}

export interface MissingJournalRow {
  assignmentId: string;
  journalDate: string;
  ptspCode: string;
  branchCode: string;
  regionCode: string;
  status: string;
  declaredCount: number | null;
  ingestedCount: number;
  cutoffAt: string;
}

export interface ProblemDetailError {
  status: number;
  title: string;
  detail: string;
  correlationId?: string;
}

export interface RadarPoint {
  x: number;
  y: number;
  clamped: boolean;
}
