// Contract between the Media Analyzer and an external media-processing
// backend.
//
// Cloudflare Workers (and Freebuff Sites, which runs Workers) cannot start
// FFmpeg or any other native binary. The Worker therefore reads the source
// video from R2 through VideoStorage and sends the bytes to a separate
// FFmpeg-compatible worker over HTTP. The backend does the decoding work and
// returns plain data. It never receives database credentials, storage keys or
// user identity.
//
// Another backend (a container, a VM service or a test double) can replace the
// HTTP adapter without changing the analyzer modules, routes or D1 code.

import type { JobStatus } from '../../../shared/analysis'

export type ProcessingStream = {
  kind: 'video' | 'audio'
  codec: string | null
  width?: number | null
  height?: number | null
  frameRate?: number | null
  sampleRate?: number | null
  channels?: number | null
  durationMs?: number | null
}

/** Tiny grayscale frame used by the local scene-change detector. */
export type ProcessingSampleFrame = {
  timestampMs: number
  width: number
  height: number
  /** Base64 of width * height one-byte luma values. */
  lumaBase64: string
}

export type ProcessingThumbnail = {
  timestampMs: number
  mimeType: string
  width: number
  height: number
  dataBase64: string
}

export type ProcessingAudio = {
  mimeType: string
  durationMs: number | null
  dataBase64: string
}

/** Artifacts that the external worker uploaded directly through signed URLs. */
export type ProcessingUploadedThumbnail = {
  key: string
  index: number
  timestampMs: number
  mimeType: string
  width: number
  height: number
  sizeBytes: number
}

export type ProcessingUploadedAudio = {
  key: string
  mimeType: string
  durationMs: number | null
  sizeBytes: number
}

export type ProcessingUploadedArtifacts = {
  thumbnails: ProcessingUploadedThumbnail[]
  audio: ProcessingUploadedAudio | null
}

/** Raw output of one FFmpeg analyze pass. Nothing is stored yet. */
export type ProcessingOutput = {
  durationMs: number | null
  streams: ProcessingStream[]
  thumbnails: ProcessingThumbnail[]
  /** Temporary extracted audio, or null when the source has no audio. */
  audio: ProcessingAudio | null
  sceneSamples: ProcessingSampleFrame[]
  /**
   * Present when the backend uploaded artifacts directly to object storage.
   * In that case `thumbnails` and `audio` are empty and no base64 was sent.
   */
  uploadedArtifacts?: ProcessingUploadedArtifacts
}

export type MediaProcessingInput = {
  videoId: string
  fileName: string
  mimeType: string
  container: string
  bytes: Uint8Array
}

export type ProcessingArtifactKind = 'thumbnail' | 'audio'

/** One temporary signed upload target for direct-transfer mode. */
export type ProcessingArtifactTarget = {
  kind: ProcessingArtifactKind
  /** 1-based thumbnail index. Absent for audio. */
  index?: number
  key: string
  mimeType: string
  uploadUrl: string
  maxBytes: number
}

/** Input for direct transfer: signed URLs replace video bytes and base64. */
export type RemoteProcessingInput = {
  jobId: string
  videoId: string
  fileName: string
  mimeType: string
  container: string
  sourceUrl: string
  maxInputBytes: number
  maxDurationMs: number
  maxThumbnails: number
  maxAudioBytes: number
  timeoutMs: number
  targets: ProcessingArtifactTarget[]
  /** Called when the remote worker reports a new lifecycle state. */
  onStatus?: (status: JobStatus) => Promise<void> | void
}

export type ProcessingHealth = {
  ok: boolean
  latencyMs: number
  status: 'ok' | 'degraded' | 'unreachable'
  detail: string | null
}

export type ProcessingCapabilities = {
  directTransfer: boolean
  asyncJobs: boolean
}

export interface MediaProcessingBackend {
  readonly id: string
  readonly capabilities?: ProcessingCapabilities
  /** Inspect streams, extract audio, render thumbnails and sample frames. */
  analyze(input: MediaProcessingInput): Promise<ProcessingOutput>
  /**
   * Direct-transfer path. The backend sends the worker signed URLs, and the
   * worker uploads artifacts itself. Implementations must not buffer the
   * source video or artifact bytes in the app Worker.
   */
  analyzeDirect?(input: RemoteProcessingInput): Promise<ProcessingOutput>
  /** Best-effort cancel of a submitted remote job. */
  cancel?(jobId: string): Promise<void>
  /** Probe the backend with a short timeout. Never throws. */
  health?(): Promise<ProcessingHealth>
}

/** The server has no processing backend configured. Not a user error. */
export class ProcessingBackendNotConfiguredError extends Error {
  constructor() {
    super(
      'Media analysis is not available because the external FFmpeg worker is not configured on the server.',
    )
    this.name = 'ProcessingBackendNotConfiguredError'
  }
}

/** The backend was reachable but refused or failed the job. */
export class ProcessingBackendError extends Error {
  constructor(
    message: string,
    readonly retryable = true,
  ) {
    super(message)
    this.name = 'ProcessingBackendError'
  }
}

/** The job was cancelled while it was active. */
export class ProcessingCancelledError extends Error {
  constructor(message = 'The processing job was cancelled.') {
    super(message)
    this.name = 'ProcessingCancelledError'
  }
}
