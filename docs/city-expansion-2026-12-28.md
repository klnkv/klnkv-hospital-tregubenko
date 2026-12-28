# Last Resort · 2026-12-28
Base: main 6cc07b548d313fc0508c83ca26fc84a398c06b0f. Existing set browser and material kit retained. Previous LR03 branch diverged and must not overwrite main.
## Source coverage (not reconstruction readiness)
- Existing atlas targets: 1, 2, 3, 4, 5, 6, 9, 11, 15, 26, 30.
- New blockout targets: 7, 8, 10, 17, 18, 19, 25.
- Not indexed in this viewer: 12, 13, 14, 16, 20, 21, 22, 23, 24, 27, 28, 29. ID 31 is a network, not a single physical location.
- 18/31 = 58.06% source coverage; includes hospital and elite dining, not a count of fully reconstructed or independently walkable locations. Multi-site IDs also require separate acceptance.
## Acceptance before main
1. npm run typecheck; npm run build:pages.
2. Open all seven new IDs from TownAtlas, check orbit and 360 camera at portrait and landscape sizes.
3. Return directly to atlas; selection preserved. Repeat with iOS Safari, verify no WebGL context loss or growth after repeated switches.
4. Open both original dining rooms (F1-DINING and F5-WW2), F5-508 and F1-MEMORY. Verify original materials and hospital geometry.
5. Confirm original study sets 3, 4, 5, 6, 11 and river sets 9, 15, 26, 30 still load. No scene instantiation until selected.
6. Author locks layout, dimensions, materials, lighting, scene-specific blocking and shooting camera; model is not final until acceptance.
## Next
Finish 27 first (episode 11), then 12 (13), 13 (15), 14 (17), 16 (24), and the remaining plot-relevant locations after checking the current script. Preserve hidden-state rules and atlas coordinates.
