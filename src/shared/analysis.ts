// Media Analyzer contract shared by the browser and the Worker.
//
// The analyzer inspects video and audio streams, stores a temporary audio
// artifact, generates thumbnails and records scene changes. Scene changes are
// visual transitions only. They are not highlight scores.

export const ANALYSIS_STATUSES = ['processing', 'completed', 'failed'] as const
export type AnalysisStatus = (typeof ANALYSIS_STATUSES)[number]

export const ANALYSIS_STATUS_LABELS: Record<AnalysisStatus, string> = {
  processing: 'Analyzing',
  completed: 'Analyzed',
  failed: 'Analysis failed',
}

// Processing job lifecycle shared by the Media Analyzer and the highlight
// engine. `running` is kept only for reading legacy rows from earlier builds.
export const JOB_STATUSES = [
  'queued',
  'submitted',
  'processing',
  'completed',
  'failed',
  'cancelled',
] as const
export type JobStatus = (typeof JOB_STATUSES)[number]

export const JOB_STATUS_LABELS: Record<JobStatus, string> = {
  queued: 'Queued',
  submitted: 'Submitted',
  processing: 'Processing',
  completed: 'Completed',
  failed: 'Failed',
  cancelled: 'Cancelled',
}

export const ACTIVE_JOB_STATUSES = ['queued', 'submitted', 'processing'] as const

export const ANALYSIS_JOB_STATUSES = JOB_STATUSES
export type AnalysisJobStatus = JobStatus

export type AnalysisTransferMode = 'inline' | 'signed_urls'

export type AnalysisStream = {
  kind: 'video' | 'audio'
  codec: string | null
  codecLabel: string | null
  width: number | null
  height: number | null
  frameRate: number | null
  sampleRate: number | null
  channels: number | null
  durationMs: number | null
}

export type AnalysisScene = {
  id: string
  timestampMs: number
  /** 0 to 1. Larger means a larger visual change between sample frames. */
  confidence: number
}

export type AnalysisThumbnail = {
  id: string
  timestampMs: number
  width: number
  height: number
  mimeType: string
  /** Same-origin URL that needs the signed-in owner. */
  url: string
}

/** Temporary extracted audio. The storage key stays on the server. */
export type AnalysisAudioArtifact = {
  mimeType: string
  sizeBytes: number
  durationMs: number | null
  expiresAt: number
}

export type VideoAnalysis = {
  videoId: string
  projectId: string
  status: AnalysisStatus
  hasVideo: boolean
  hasAudio: boolean
  durationMs: number | null
  width: number | null
  height: number | null
  frameRate: number | null
  videoCodec: string | null
  videoCodecLabel: string | null
  audioCodec: string | null
  streams: AnalysisStream[]
  sceneCount: number
  scenes: AnalysisScene[]
  thumbnails: AnalysisThumbnail[]
  audioArtifact: AnalysisAudioArtifact | null
  error: string | null
  jobId: string | null
  analyzedAt: number | null
  updatedAt: number
}

export const SCENE_CHANGE_NOTE =
  'Scene changes are visual transitions between frames. They are not highlight scores and do not mark interesting moments.'

export const ANALYSIS_LIMITS = {
  /** Longest accepted audio artifact, in bytes. */
  maxAudioArtifactBytes: 32 * 1024 * 1024,
  maxThumbnails: 6,
  maxThumbnailBytes: 2 * 1024 * 1024,
  maxSceneSamples: 120,
  /** Temporary audio artifact lifetime. */
  audioArtifactTtlMs: 60 * 60 * 1000,
  /** Finished jobs are kept this long, then removed by cleanup. */
  jobRetentionMs: 7 * 24 * 60 * 60 * 1000,
  /** Queued or running jobs older than this count as expired. */
  staleJobMs: 15 * 60 * 1000,
  /** Visual change score from which a frame pair counts as a scene change. */
  sceneThreshold: 0.3,
} as const
