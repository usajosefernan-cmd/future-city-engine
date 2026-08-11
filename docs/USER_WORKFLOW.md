# Intended 30-minute workflow

1. Drop a 30-minute 4K video.
2. Drop a future master image.
3. Set world rules once.
4. Prepare project.
5. The local agent creates scene-aware 10-second segments and original keyframes.
6. The Flow adapter works through the signed-in Flow session.
7. Every clip receives the same world bible plus current scene information.
8. From clip 2 onward, the previous generated final frame is used as continuity.
9. Failed clips retry with the same deterministic prompt/state.
10. Completed clips are assembled without intentional gaps.
11. A music brief is produced from the final timeline.
12. Use Flow Music/Lyria for the score.
