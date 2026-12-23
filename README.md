# ReelForge

This public repo holds the FFmpeg worker that ReelForge uses for media analysis, clip cutting and video renders. The main app is private and stays in its private testing deployment.

## Files

- `render.yaml`: Render Blueprint (free web service).
- `workers/ffmpeg-worker/hf-space/Dockerfile`: worker image with FFmpeg and Bun.
- `workers/ffmpeg-worker/src.b64/part-00` .. `part-09`: worker source code, stored as a base64 tar.gz pack to keep the repo small. The Dockerfile unpacks it into `/app/workers/ffmpeg-worker/src`.
- `src/worker/adapters/processing/types.ts`, `src/shared/analysis.ts`: shared types used by the worker.

## Deploy on Render (free)

1. Create a free account at https://dashboard.render.com/register.
2. Choose **New > Blueprint** and pick the `ReelForge` repo.
3. Enter a strong random value for `WORKER_TOKEN`. The app needs the same value in `FFMPEG_WORKER_TOKEN`.
4. Click **Apply** and wait for the build to finish.
5. Open `https://<service-name>.onrender.com/health`. A `200` answer means the worker is up.

The free plan sleeps after 15 minutes of no traffic and needs about 1 minute to wake up. The first request after sleep can fail while the worker wakes up.
