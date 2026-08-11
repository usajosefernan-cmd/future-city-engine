# CLIP PROMPT TEMPLATE

You are editing one segment of a longer continuous transformation.

CURRENT CLIP:
{{clip_id}}

SCENE:
{{scene_id}}

TIME:
{{time_start}} -> {{time_end}}

## SOURCE

The uploaded video segment is the authoritative reference for camera movement, timing, spatial geometry and existing people/action.

## CONTINUITY

The previous generated final frame is the immediate visual continuity reference.

The future master reference defines the stable long-term visual identity of the transformed city.

The original keyframe defines the exact current location and composition.

Do not restart or redesign the world. Continue it.

## WORLD RULES

{{master_world}}

## CURRENT SCENE NOTES

{{scene_notes}}

## TRANSFORMATION

Apply the future-world transformation to the existing scene while preserving its physical geometry and camera motion.

## MOTION

Preserve the original camera trajectory and natural parallax. Do not invent a new camera movement.

## TEMPORAL RULE

This is one continuous shot in a longer film. The first moments must visually continue from the previous generated segment. The last moments must establish a stable state suitable for the next segment.

No visible editorial jump, unless the source itself contains a cut.

## OUTPUT

Photorealistic cinematic video. Physically plausible materials. Consistent architecture. Consistent people. Consistent lighting. No text, logos or UI.
