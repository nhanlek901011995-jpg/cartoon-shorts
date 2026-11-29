import subprocess
import sys
import time
from pathlib import Path

REMOTION_DIR = Path("C:/Projects/GEM/cartoon-shorts/remotion-app")
OUT_DIR = REMOTION_DIR / "out" / "bridge"
OUT_DIR.mkdir(parents=True, exist_ok=True)

CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe"
COMP = "BridgeShort"

# 4 segments at native 1080x1920 (matching ThreeCanvas width/height perfectly):
segments = [
    (1, 0, 509, OUT_DIR / "seg1.mp4"),
    (2, 510, 1019, OUT_DIR / "seg2.mp4"),
    (3, 1020, 1529, OUT_DIR / "seg3.mp4"),
    (4, 1530, 2024, OUT_DIR / "seg4.mp4"),
]

print(f"Segment plan: {len(segments)} segments covering 2025 frames at 1080x1920.")

for idx, start, end, seg_file in segments:
    expected_dur = (end - start + 1) / 30.0

    # If segment already exists and is valid, skip it
    if seg_file.exists() and seg_file.stat().st_size > 500000:
        probe_cmd = [
            "ffprobe", "-v", "error", "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1", str(seg_file)
        ]
        try:
            dur_str = subprocess.check_output(probe_cmd).decode().strip()
            dur = float(dur_str)
            if abs(dur - expected_dur) < 0.15:
                print(f"[EXISTS] Segment {seg_file.name} (frames {start}-{end}, {dur:.2f}s) is complete. Skipping.")
                continue
        except Exception:
            pass

    cmd = [
        "npx.cmd", "remotion", "render", "src/index.ts", COMP,
        str(seg_file),
        f"--frames={start}-{end}",
        "--scale=1",
        "--codec=h264",
        "--crf=16",
        "--concurrency=1",
        "--gl=angle",
        "--overwrite",
        f"--browser-executable={CHROME}"
    ]

    success = False
    for attempt in range(1, 4):
        print(f"\n==================================================")
        print(f"Rendering Segment {idx}/{len(segments)} (Attempt {attempt}/3): frames {start} to {end} ({end - start + 1} frames)...")
        print(f"Output: {seg_file}")
        print(f"==================================================")

        time.sleep(3)
        t0 = time.time()
        res = subprocess.run(cmd, cwd=str(REMOTION_DIR))
        elapsed = time.time() - t0

        if res.returncode == 0:
            print(f"[DONE] Segment {seg_file.name} rendered in {elapsed:.1f}s.")
            success = True
            break
        else:
            print(f"[WARNING] Segment {seg_file.name} attempt {attempt} failed (code {res.returncode})!")
            time.sleep(5)

    if not success:
        print(f"\n[FATAL] Failed to render segment {seg_file.name} after 3 attempts.")
        sys.exit(1)

# Concatenate all segments using ffmpeg
seglist = OUT_DIR / "seglist.txt"
with open(seglist, "w", encoding="utf-8") as f:
    for _, _, _, seg_file in segments:
        f.write(f"file '{seg_file.name}'\n")

final_1080p = OUT_DIR / "BridgeShort_1080p.mp4"
final_2k = OUT_DIR / "BridgeShort_2K.mp4"

print(f"\n==================================================")
print(f"Concatenating {len(segments)} segments into {final_1080p.name}...")
print(f"==================================================")

concat_cmd = [
    "ffmpeg", "-y", "-f", "concat", "-safe", "0",
    "-i", str(seglist),
    "-c", "copy",
    str(final_1080p)
]

c_res = subprocess.run(concat_cmd, cwd=str(OUT_DIR))
if c_res.returncode != 0:
    print(f"\n[ERROR] FFmpeg concatenation failed with code {c_res.returncode}!")
    sys.exit(c_res.returncode)

print(f"\n[SUCCESS] 1080p Video created: {final_1080p}")

# Now upscale to 2K (1440x2560) with Lanczos high-quality filter
print(f"\n==================================================")
print(f"Generating 2K Master (1440x2560) via Lanczos scaling: {final_2k.name}...")
print(f"==================================================")

scale_cmd = [
    "ffmpeg", "-y", "-i", str(final_1080p),
    "-vf", "scale=1440:2560:flags=lanczos",
    "-c:v", "libx264", "-crf", "16", "-preset", "slow",
    str(final_2k)
]

s_res = subprocess.run(scale_cmd, cwd=str(OUT_DIR))
if s_res.returncode == 0:
    print(f"\n[SUCCESS] 2K Master Video exported: {final_2k}")
    subprocess.run(["ffprobe", "-hide_banner", str(final_2k)])
else:
    print(f"\n[ERROR] FFmpeg 2K scale failed with code {s_res.returncode}!")
    sys.exit(s_res.returncode)
