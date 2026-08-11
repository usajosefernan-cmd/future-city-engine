# Architecture

## Components

```text
Chrome Extension
  ├─ Popup UI
  ├─ Project controller
  ├─ Prompt compiler
  ├─ Queue/state machine
  └─ Flow content-script adapter
          │
          │ localhost HTTP
          ▼
Local Node Agent
  ├─ FFmpeg/ffprobe
  ├─ Scene detection
  ├─ Segment extraction
  ├─ Frame extraction
  ├─ Project persistence
  └─ Final assembly
```

## State machine

```text
IMPORTED
  -> ANALYZING
  -> PREPARED
  -> READY
  -> UPLOADING
  -> CONFIGURING
  -> GENERATING
  -> VERIFYING
  -> DOWNLOADING
  -> EXTRACTING_FINAL_FRAME
  -> COMPLETE
  -> NEXT

Failure:
  -> RETRY_WAIT
  -> RETRY
  -> NEEDS_FLOW_REVIEW
```

## Continuity strategy

Each generated segment receives:

1. current original video segment;
2. future master image;
3. previous generated final frame, when available;
4. original keyframe for the current segment;
5. compiled world rules;
6. current scene/shot metadata;
7. explicit temporal-continuity rules.

The previous final frame becomes the next clip's continuity reference.

## Why local processing?

A 30-minute source should not be pushed into a Chrome extension's memory. FFmpeg handles extraction and assembly efficiently, while Chrome handles Flow interaction.

## Database

The first implementation uses JSON project state rather than SQLite so the project remains portable and inspectable. The schema is intentionally ready for SQLite/Supabase later.

## 4K

Generation and upscaling are separate phases. The queue supports a `4k` flag but does not pretend that every Flow account/model generates native 4K. The Flow adapter can be extended with an explicit upscale phase.

## Audio

The source audio is retained separately and can be muxed back into the final render. For a future music workflow, the original audio can instead be muted while preserving a copy in the project.
