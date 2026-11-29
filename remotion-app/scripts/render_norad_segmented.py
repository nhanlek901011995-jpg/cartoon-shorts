import os
import sys
import time
import shutil
import subprocess
from pathlib import Path

REMOTION_DIR = Path(r"C:\Projects\GEM\cartoon-shorts\remotion-app")
OUT_DIR = REMOTION_DIR / "out" / "norad"
PROPS_FILE = REMOTION_DIR / "props-nosubs.json"
MIX_WAV = REMOTION_DIR / "public" / "norad" / "mix.wav"
FINAL_OUT = OUT_DIR / "The_Red_Phone_That_Tracked_Santa_2K_nosubs.mp4"
MIRROR_OUT = Path(r"C:\Projects\GEM\cartoon-shorts\norad-santa-short\The_Red_Phone_That_Tracked_Santa_2K_nosubs.mp4")

OUT_DIR.mkdir(parents=True, exist_ok=True)
MIRROR_OUT.parent.mkdir(parents=True, exist_ok=True)

# 4 segments covering 2205 frames (0 to 2204)
SEGMENTS = [
    (0, 0, 550, OUT_DIR / "seg0.mp4"),
    (1, 551, 1100, OUT_DIR / "seg1.mp4"),
    (2, 1101, 1650, OUT_DIR / "seg2.mp4"),
    (3, 1651, 2204, OUT_DIR / "seg3.mp4"),
]

print("==================================================")
print("NORAD SANTA 2K SEGMENTED RENDER (NO SUBS)")
print(f"Total Frames: 2205 (73.5s @ 30 fps)")
print(f"Segments: {len(SEGMENTS)}")
print(f"Props: {PROPS_FILE}")
print("==================================================", flush=True)

for idx, start, end, seg_file in SEGMENTS:
    count = end - start + 1
    print(f"\n[{idx+1}/{len(SEGMENTS)}] Rendering frames {start}-{end} ({count} frames)...", flush=True)
    
    cmd = [
        "npx.cmd", "remotion", "render",
        "src/index.ts", "NoradSanta",
        str(seg_file),
        f"--frames={start}-{end}",
        "--width=1440",
        "--height=2560",
        "--codec=h264",
        "--crf=16",
        "--concurrency=1",
        "--gl=angle",
        f"--props={PROPS_FILE}",
        "--muted",
        "--overwrite"
    ]
    
    t0 = time.time()
    res = subprocess.run(cmd, cwd=str(REMOTION_DIR))
    elapsed = time.time() - t0
    
    if res.returncode != 0:
        print(f"[FATAL] Segment {idx} failed with exit code {res.returncode}", flush=True)
        sys.exit(1)
        
    print(f"[DONE] Segment {idx} finished in {elapsed:.1f}s ({elapsed/60:.2f} mins)", flush=True)

# Concat segments
seglist = OUT_DIR / "seglist.txt"
with open(seglist, "w", encoding="utf-8") as f:
    for _, _, _, seg_file in SEGMENTS:
        f.write(f"file '{seg_file.name}'\n")

concat_file = OUT_DIR / "norad_video_concat.mp4"
print(f"\n[CONCAT] Concatenating {len(SEGMENTS)} segments into {concat_file.name}...", flush=True)
concat_cmd = [
    "ffmpeg", "-y", "-f", "concat", "-safe", "0",
    "-i", str(seglist),
    "-c", "copy",
    str(concat_file)
]
c_res = subprocess.run(concat_cmd, cwd=str(OUT_DIR))
if c_res.returncode != 0:
    print(f"[FATAL] Concat failed with code {c_res.returncode}", flush=True)
    sys.exit(1)

# Mux master audio mix.wav
print(f"\n[MUX] Muxing master audio {MIX_WAV.name} into final video...", flush=True)
mux_cmd = [
    "ffmpeg", "-y",
    "-i", str(concat_file),
    "-i", str(MIX_WAV),
    "-map", "0:v:0",
    "-map", "1:a:0",
    "-c:v", "copy",
    "-c:a", "aac",
    "-b:a", "192k",
    "-movflags", "+faststart",
    str(FINAL_OUT)
]
m_res = subprocess.run(mux_cmd)
if m_res.returncode != 0:
    print(f"[FATAL] Audio mux failed with code {m_res.returncode}", flush=True)
    sys.exit(1)

print(f"\n[SUCCESS] Final 2K video created: {FINAL_OUT}", flush=True)

# Mirror to short directory
shutil.copy2(FINAL_OUT, MIRROR_OUT)
print(f"[MIRROR] Copied to: {MIRROR_OUT}", flush=True)

# Probe final metadata
probe_cmd = [
    "ffprobe", "-v", "error",
    "-show_entries", "format=duration,size:stream=codec_name,width,height,r_frame_rate",
    "-of", "json", str(FINAL_OUT)
]
probe_res = subprocess.run(probe_cmd, capture_output=True, text=True)
print(f"\n[FFPROBE METADATA]:\n{probe_res.stdout}", flush=True)

# Extract QA stills
qa_story = OUT_DIR / "qa_rendered_story_nosubs.jpg"
qa_outro = OUT_DIR / "qa_rendered_outro_nosubs.jpg"
subprocess.run([
    "ffmpeg", "-y", "-ss", "00:00:25", "-i", str(FINAL_OUT),
    "-frames:v", "1", "-q:v", "2", str(qa_story)
], capture_output=True)
subprocess.run([
    "ffmpeg", "-y", "-ss", "00:01:11", "-i", str(FINAL_OUT),
    "-frames:v", "1", "-q:v", "2", str(qa_outro)
], capture_output=True)

print(f"[QA] Story still: {qa_story}", flush=True)
print(f"[QA] Outro still: {qa_outro}", flush=True)

# Clean up temporary segment files
for _, _, _, seg_file in SEGMENTS:
    if seg_file.exists():
        seg_file.unlink()
if concat_file.exists():
    concat_file.unlink()
if seglist.exists():
    seglist.unlink()
print("[CLEANUP] Intermediate segments removed.", flush=True)
print("\n==================================================")
print("NORAD SANTA 2K RENDER COMPLETE!")
print("==================================================", flush=True)
