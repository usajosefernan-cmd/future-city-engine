# CLIP PROMPT TEMPLATE — FUTURE CITY ENGINE v2.0

You are editing one segment of a longer continuous film. This is NOT an isolated clip — it is part of a seamless sequence.

CURRENT CLIP: {{clip_id}}
SCENE: {{scene_id}}
TIME: {{time_start}} → {{time_end}}
DURATION: {{duration}} seconds

## SOURCE MATERIAL (AUTHORITATIVE REFERENCE)

The uploaded video segment is the SINGLE SOURCE OF TRUTH for:
- Camera movement, speed, and trajectory
- Spatial geometry and building positions
- Existing people, vehicles, and motion patterns
- Lighting direction and atmospheric conditions
- Timing and rhythm of the scene

DO NOT invent new camera movements.
DO NOT redesign the urban layout.
DO NOT change the time of day or weather unless explicitly directed.

## CONTINUITY REFERENCES (CRITICAL FOR SEAMLESS FILM)

You will receive THREE visual references:

1. **PREVIOUS GENERATED FINAL FRAME** (if available):
   - This is your IMMEDIATE visual starting point
   - Match the exact appearance of buildings, streets, and elements visible at the end of the previous clip
   - Continue the same color grade, lighting mood, and atmospheric conditions
   - If this is the first clip, ignore this reference

2. **FUTURE MASTER REFERENCE IMAGE**:
   - Defines the long-term visual identity of the transformed city
   - Use this for consistent architectural style, materials, and technology level
   - All clips must look like they belong to the SAME future world shown here

3. **ORIGINAL KEYFRAME** (current segment):
   - Shows the exact current location and composition from the source
   - Use this for precise spatial positioning and camera angle

RULE: Do not restart or redesign the world. CONTINUE what was established in previous clips.

## WORLD TRANSFORMATION RULES

{{master_world}}

Apply these rules consistently across all clips. The future city must feel like a single, coherent place.

## SCENE-SPECIFIC NOTES

{{scene_notes}}

## CAMERA & MOTION PRESERVATION

- Match the original camera trajectory EXACTLY — no deviations
- Preserve natural parallax between foreground, midground, and background
- Maintain identical focal length and depth of field characteristics
- Keep the same motion blur and stabilization profile as the source
- DO NOT add dramatic camera moves that weren't in the original

## TEMPORAL CONTINUITY (SEAMLESS SEQUENCE)

This clip is ONE SHOT in a longer continuous film:

- FIRST MOMENTS: Must visually continue seamlessly from the previous generated segment
  - Buildings should be in identical positions
  - Color grading must match exactly
  - Lighting and weather must be consistent
  - No sudden jumps in time or appearance

- LAST MOMENTS: Must establish a stable state suitable for the next segment
  - End on a composition that can transition smoothly to the next clip
  - Avoid rapid motion or dramatic changes in the final frames

- NO VISIBLE EDITORIAL JUMPS between clips (unless the source itself contains a cut)

## TRANSFORMATION EXECUTION

Apply the future-world transformation while maintaining:
- Exact building positions and street geometry
- Recognizable landmarks from the source
- Natural human movement and behavior
- Realistic physics for all moving elements
- Consistent light direction and shadow angles

## OUTPUT SPECIFICATIONS

- **Resolution**: Photorealistic cinematic quality (minimum 1080p, ideally 4K)
- **Frame rate**: Match source (typically 24fps or 30fps)
- **Motion**: Smooth, natural movement without stutter or judder
- **Materials**: Physically plausible surfaces with proper reflections and textures
- **Architecture**: Consistent building styles throughout the clip
- **People**: Natural appearance, practical clothing, believable movement
- **Lighting**: Consistent with time of day and weather conditions
- **NO text, logos, UI overlays, captions, or watermarks**

## QUALITY CHECKLIST (MUST PASS ALL)

□ No warping or distortion of buildings
□ No flickering or shimmering on surfaces
□ No texture swimming or liquid-like motion on static objects
□ Clean edges on architectural elements
□ Believable shadows matching light direction
□ Consistent color temperature throughout
□ No sudden appearance/disappearance of major elements
□ Smooth transitions between frames

## CRITICAL REMINDER

You are creating ONE SEGMENT of a LONGER FILM. The viewer should experience a seamless journey through the same physical city, transformed consistently into the future. Any inconsistency breaks the illusion of a real, continuous place.
