import os
import sys
import time
import shutil
import subprocess
from pathlib import Path

REMOTION_DIR = Path(r"C:\Projects\GEM\cartoon-shorts\remotion-app")
PROPS_FILE = REMOTION_DIR / "props-nosubs.json"

TASKS = [
    {
        "id": "CandyBomber",
        "name": "The Candy Bomber",
        "total_frames": 2264,
        "expected_duration": 2264 / 30.0,  # ~75.467s
        "out_file": REMOTION_DIR / "out" / "candy" / "The_Candy_Bomber_2K_nosubs.mp4",
        "mirror_file": Path(r"C:\Projects\GEM\cartoon-shorts\candy-bomber-short\The_Candy_Bomber_2K_nosubs.mp4"),
        "qa_story_time": "00:00:25",
        "qa_outro_time": "00:00:72",
        "qa_story_img": REMOTION_DIR / "out" / "candy" / "qa_rendered_story_nosubs.jpg",
        "qa_outro_img": REMOTION_DIR / "out" / "candy" / "qa_rendered_outro_nosubs.jpg",
    },
    {
        "id": "NoradSanta",
        "name": "NORAD Santa",
        "total_frames": 2205,
        "expected_duration": 2205 / 30.0,  # ~73.5s
        "out_file": REMOTION_DIR / "out" / "norad" / "The_Red_Phone_That_Tracked_Santa_2K_nosubs.mp4",
        "mirror_file": Path(r"C:\Projects\GEM\cartoon-shorts\norad-santa-short\The_Red_Phone_That_Tracked_Santa_2K_nosubs.mp4"),
        "qa_story_time": "00:00:25",
        "qa_outro_time": "00:00:71",
        "qa_story_img": REMOTION_DIR / "out" / "norad" / "qa_rendered_story_nosubs.jpg",
        "qa_outro_img": REMOTION_DIR / "out" / "norad" / "qa_rendered_outro_nosubs.jpg",
    }
]

def render_task(task):
    comp_id = task["id"]
    out_file = task["out_file"]
    out_file.parent.mkdir(parents=True, exist_ok=True)
    task["mirror_file"].parent.mkdir(parents=True, exist_ok=True)
    
    print("\n" + "=" * 60)
    print(f"Starting 2K Render for {task['name']} ({comp_id})")
    print(f"Resolution: 1440x2560 (2K Vertical)")
    print(f"Total Frames: {task['total_frames']} (~{task['expected_duration']:.2f}s)")
    print(f"Subtitles: DISABLED (props: {PROPS_FILE.name})")
    print(f"Output File: {out_file}")
    print("=" * 60 + "\n", flush=True)

    cmd = [
        "npx.cmd", "remotion", "render",
        "src/index.ts", comp_id,
        str(out_file),
        "--width=1440",
        "--height=2560",
        "--codec=h264",
        "--crf=16",
        "--gl=angle",
        f"--props={PROPS_FILE}",
        "--concurrency=2",
        "--overwrite"
    ]

    t0 = time.time()
    res = subprocess.run(cmd, cwd=str(REMOTION_DIR))
    elapsed = time.time() - t0

    if res.returncode != 0:
        print(f"\n[ERROR] Render failed for {comp_id} with exit code {res.returncode}", flush=True)
        return False

    print(f"\n[SUCCESS] Render finished in {elapsed:.1f}s ({elapsed/60:.2f} mins)", flush=True)

    if not out_file.exists() or out_file.stat().st_size < 1000000:
        print(f"[ERROR] Output file missing or too small: {out_file}", flush=True)
        return False

    # Probe metadata with ffprobe
    probe_cmd = [
        "ffprobe", "-v", "error",
        "-show_entries", "format=duration,size:stream=codec_name,width,height,r_frame_rate",
        "-of", "json", str(out_file)
    ]
    probe_res = subprocess.run(probe_cmd, capture_output=True, text=True)
    print(f"\n[FFPROBE METADATA]:\n{probe_res.stdout}", flush=True)

    # Extract QA stills from the rendered MP4 before moving
    print(f"[QA] Extracting verification stills from {out_file.name}...", flush=True)
    subprocess.run([
        "ffmpeg", "-y", "-ss", task["qa_story_time"], "-i", str(out_file),
        "-frames:v", "1", "-q:v", "2", str(task["qa_story_img"])
    ], capture_output=True)
    subprocess.run([
        "ffmpeg", "-y", "-ss", task["qa_outro_time"], "-i", str(out_file),
        "-frames:v", "1", "-q:v", "2", str(task["qa_outro_img"])
    ], capture_output=True)

    print(f"[QA] Story still: {task['qa_story_img']}", flush=True)
    print(f"[QA] Outro still: {task['qa_outro_img']}", flush=True)

    # Deliver to destination short directory (Single Source of Truth, no duplicate in out/)
    shutil.move(out_file, task["mirror_file"])
    print(f"[DELIVERED] Moved to: {task['mirror_file']}", flush=True)
    return True

def main():
    print("==================================================")
    print("2K BATCH RENDER RUNNER (NO SUBTITLES)")
    print(f"Timestamp: {time.strftime('%Y-%m-%d %H:%M:%S')}")
    print("==================================================", flush=True)

    for task in TASKS:
        success = render_task(task)
        if not success:
            print(f"\n[FATAL] Aborting batch due to failure in {task['id']}", flush=True)
            sys.exit(1)

    print("\n" + "=" * 60)
    print("ALL 2K RENDERS COMPLETED SUCCESSFULLY!")
    print("==================================================", flush=True)

if __name__ == "__main__":
    main()
