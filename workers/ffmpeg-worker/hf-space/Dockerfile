# Docker image for the ReelForge FFmpeg worker.
# It runs on Render as a free web service (Render sets PORT) and on any other
# Docker host. Set WORKER_TOKEN in the host settings.
FROM oven/bun:1-debian

RUN apt-get update \
  && apt-get install -y --no-install-recommends ffmpeg ca-certificates fonts-noto-core \
  && rm -rf /var/lib/apt/lists/* \
  && mkdir -p /app/assets/fonts \
  && cp /usr/share/fonts/truetype/noto/NotoSans-Bold.ttf /app/assets/fonts/NotoSans-Bold.ttf

WORKDIR /app

# The worker source files are stored base64-packed to keep the repo small.
# Unpack them into /app/workers/ffmpeg-worker/src.
COPY workers/ffmpeg-worker/src.b64 /tmp/worker-src.b64
RUN mkdir -p workers/ffmpeg-worker/src \
  && cat /tmp/worker-src.b64/part-* | base64 -d | tar -xzf - -C /app \
  && rm -rf /tmp/worker-src.b64

COPY src/worker/adapters/processing/types.ts ./src/worker/adapters/processing/types.ts
COPY src/shared/analysis.ts ./src/shared/analysis.ts

ENV FFMPEG_WORKER_HOST=0.0.0.0 \
    FFMPEG_WORKER_PORT=7860 \
    FFMPEG_WORKER_FONTS_DIR=/app/assets/fonts \
    FFMPEG_WORKER_STATE_FILE=/tmp/reelforge-worker/clip-jobs.json \
    FFMPEG_WORKER_RENDER_STATE_FILE=/tmp/reelforge-worker/render-jobs.json \
    FFMPEG_WORKER_MAX_INPUT_BYTES=1073741824 \
    FFMPEG_WORKER_MAX_DURATION_MS=1800000 \
    FFMPEG_WORKER_MAX_RENDER_INPUT_BYTES=536870912 \
    FFMPEG_WORKER_MAX_RENDER_OUTPUT_BYTES=536870912 \
    FFMPEG_WORKER_RENDER_TIMEOUT_MS=900000 \
    FFMPEG_WORKER_TIMEOUT_MS=120000

EXPOSE 7860

CMD ["bun", "workers/ffmpeg-worker/src/server.ts"]
