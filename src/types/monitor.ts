export interface RateLimitInfo {
  limit: number
  remaining: number
  reset: number
  used: number
  updatedAt: string
}

export interface MonitorSettings {
  scheduleEnabled: boolean
  authPreference: 'auto' | 'anonymous'
  verifyLimit: number
}

export interface MonitorRun {
  running: boolean
  runId: string | null
  trigger: string | null
  phase: 'idle' | 'discovering' | 'verifying' | 'saving' | 'done' | 'error' | string
  startedAt: string | null
  completedAt: string | null
  durationMs: number | null
  discovered: number
  newCandidates: number
  candidatePool: number
  targetCount: number
  toCheck: number
  checked: number
  verifiedFound: number
  removed: number
  message: string
  liveVerifiedCount: number
  liveOfficialCount: number
}

export interface Snapshot {
  id: string
  trigger: string
  startedAt: string
  completedAt: string
  durationMs: number
  verifiedCount: number
  verifiedExcludingOfficial: number
  readmeRepoCount: number | null
  topicRepoCount: number | null
  metaRepoCount: number | null
  codeSpdxFileCount: number | null
  candidateCount: number
  checkedCount: number
  toCheck: number
  removedCount: number
  authMode: string
  warnings?: string[]
  isBaseline?: boolean
  addedCount?: number
  addedRepos?: ChangeRepoItem[]
  removedRepos?: ChangeRepoItem[]
}

export interface ChangeRepoItem {
  fullName: string
  htmlUrl: string
  stars: number | null
  language: string | null
  licensePath: string | null
  reason?: string
}

export interface ScanChange {
  snapshotId: string
  fromAt: string
  toAt: string
  trigger: string
  addedCount: number
  removedCount: number
  netChange: number
  verifiedCount: number
  addedRepos: ChangeRepoItem[]
  removedRepos: ChangeRepoItem[]
}

export interface RemovalRecord {
  fullName: string
  htmlUrl: string
  checkedAt: string
  previousPath: string | null
  reason: string
}

export interface MonitorStatus {
  ok: boolean
  codeNote?: string
  serverTime: string
  settings: MonitorSettings
  schedule: {
    nextRunAt: string
    lastScheduledRunAt: string | null
    intervalMinutes: number
  }
  auth: {
    authenticated: boolean
    login: string | null
    source: string
    checkedAt: string | null
    tokenLoaded?: boolean
    error?: string
  }
  rateLimits: Record<string, RateLimitInfo>
  run: MonitorRun
  summary: {
    verifiedCount: number
    verifiedExcludingOfficial: number
    officialRepoCount: number
    totalStars: number
    latestSnapshotVerified: number | null
    deltaFromPrevious: number | null
    hasCompletedSnapshot: boolean
    snapshotCount: number
    lastCompletedAt: string | null
    lastDurationMs: number | null
    latestChecked: number
    latestToCheck: number
    readmeRepoCount: number | null
    topicRepoCount: number | null
    metaRepoCount: number | null
    codeSpdxFileCount: number | null
    candidateCount: number
  }
  snapshots: Snapshot[]
  changes?: ScanChange[]
  removals: RemovalRecord[]
  warnings: string[]
  queries: {
    readme: string
    topic: string
    meta: string
    codeSpdx: string
    codeTitle: string
  }
}

export interface VerifiedRepo {
  fullName: string
  owner: string
  name: string
  stars: number | null
  language: string | null
  description: string
  topics: string[]
  defaultBranch: string
  githubLicense: string | null
  htmlUrl: string
  licenseUrl: string | null
  blobUrl: string | null
  licensePath: string | null
  copyright: string
  sources: string[]
  firstVerifiedAt: string | null
  lastVerifiedAt: string | null
  lastCheckedAt: string | null
  pushedAt: string | null
  updatedAt: string | null
  stale: boolean
  isOfficial: boolean
}

export interface RepoQueryResponse {
  items: VerifiedRepo[]
  total: number
  page: number
  pageSize: number
  totalPages: number
  languages: string[]
}
