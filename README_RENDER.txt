HoneybeePovVideo (16:9 Full HD — 1920x1080, 30 fps, 7472 frames / 249.07s)
Style: 2D-in-3D Cel-Shaded Hand-Painted (ToonCharacter3D engine)

HUONG DAN SU DUNG & RENDER:
1. Giai nen ghi de vao thu muc goc `cartoon-shorts/` cua ban.
2. Chep file WAV goc (`Generated Audio December 08, 2026 - 5_33PM.wav`) vao duong dan:
   `remotion-app/public/honeybee-pov/mix.wav`
3. Chay xem thu trong Remotion Studio:
   cd remotion-app
   npx remotion studio src/entry_honeybee_pov.tsx
4. Render ban 16:9 Full HD (.mp4) bang GPU (NVIDIA):
   python scripts/render_master.py ^
     --comp HoneybeePovVideo ^
     --dest ../projects/honeybee-pov-short/HoneybeePov_16x9_1080p_nosubs.mp4 ^
     --audio public/honeybee-pov/mix.wav ^
     --entry src/entry_honeybee_pov.tsx ^
     --props src/videos/honeybee-pov/props_nosubs.json ^
     --width 1920 --height 1080 --bitrate 20M --concurrency 1
