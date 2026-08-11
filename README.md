# Future City Engine — Google Flow / Omni Flash Orchestrator

Chrome MV3 extension + optional local Node/FFmpeg worker for turning long videos into a persistent future-world transformation pipeline.

## What it does

- Imports a long source video through the extension UI.
- Uses a local worker for FFmpeg operations:
  - scene/cut detection
  - segmentation into Flow-compatible clips (default 10 s)
  - original keyframe extraction
  - final-frame extraction
  - final assembly with no intentional gaps
- Creates a project with:
  - `project.json`
  - `visual-bible.md`
  - master prompt
  - per-clip prompt files
  - continuity state
- Supports a future master reference image.
- Maintains continuity using:
  - original segment
  - previous generated final frame
  - future master reference
  - scene metadata
  - persistent world rules
- Includes a Google Flow content-script adapter with resilient, text/ARIA-based controls.
- Includes retry/state recovery.
- Includes a music brief generator for a later Flow Music pass.
- Includes a Flow adapter diagnostics panel so DOM changes can be repaired without changing the project format.

## Important

Google Flow is a changing web application. The extension does not use a private Google API. It automates the signed-in Flow web UI. UI selectors can change over time; the adapter is deliberately isolated in `extension/src/flow-adapter.js`.

The package is therefore a real working foundation, not a claim that undocumented Flow internals are permanently stable.

## Recommended setup on Windows

1. Install Node.js 20+.
2. Install FFmpeg and make sure `ffmpeg` and `ffprobe` are on PATH.
3. Run:
   ```powershell
   cd local-agent
   npm install
   npm start
   ```
4. Open Chrome:
   `chrome://extensions`
5. Enable Developer mode.
6. Load unpacked:
   `future_city_engine/extension`
7. Open the extension and configure the local worker URL:
   `http://127.0.0.1:8765`
8. Open Google Flow in a normal signed-in tab.
9. Create/import a project in the extension.
10. Add your future master image.
11. Configure the world rules.
12. Start the queue.

## Project data

By default the local agent stores projects in:

`%USERPROFILE%\FutureCityEngine\projects`

The extension keeps lightweight UI state in Chrome storage.

## Flow automation model

For each clip the adapter attempts to:

1. select Omni Flash / compatible video-edit mode;
2. upload the source segment;
3. attach the future master reference and continuity frame;
4. inject the compiled prompt;
5. trigger generation;
6. monitor the page for completion;
7. discover generated media;
8. download it;
9. hand the result back to the local worker;
10. extract the final frame;
11. advance the queue.

If a Flow UI control cannot be found, the queue enters `NEEDS_FLOW_REVIEW` instead of silently producing the wrong output.

## Music

After the final video is assembled, use `POST /api/music-brief` to create a time-coded music brief. This is intended for a later Google Flow Music / Lyria step.

## Files

- `extension/` — Chrome MV3 extension
- `local-agent/` — Node/FFmpeg worker
- `prompts/` — editable master prompt templates
- `docs/ARCHITECTURE.md` — architecture and state machine
- `docs/FLOW_ADAPTER.md` — Flow automation notes
