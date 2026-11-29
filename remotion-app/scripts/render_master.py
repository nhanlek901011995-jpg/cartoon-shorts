"""Single-source-of-truth 2K Master Render & Mux Runner for Cartoon 3D Shorts.

Renders muted Remotion video to a temporary buffer under <repo_root>/_tmp/,
muxes audio with FFmpeg directly into the target short directory (--dest),
verifies output with ffprobe, and automatically cleans up the temporary video.
Prevents duplicate .mp4 files in remotion-app/out/.
"""

import argparse
import json
import shutil
import subprocess
import sys
import time
from pathlib import Path

REMOTION_DIR = Path(__file__).resolve().parent.parent
REPO_ROOT = REMOTION_DIR.parent
TMP_ROOT = REPO_ROOT / "_tmp"


def resolve_path(raw: str, base: Path) -> Path:
    p = Path(raw)
    if p.is_absolute():
        return p
    # If path starts with projects/ or _tmp/, resolve from REPO_ROOT
    if raw.startswith("projects/") or raw.startswith("projects\\") or raw.startswith("_tmp"):
        return (REPO_ROOT / p).resolve()
    return (base / p).resolve()


def run_ffprobe(target: Path) -> dict:
    cmd = [
        "ffprobe",
        "-v",
        "error",
        "-show_entries",
        "format=duration,size,bit_rate:stream=codec_type,codec_name,width,height,r_frame_rate,channels,sample_rate",
        "-of",
        "json",
        str(target),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        raise RuntimeError(f"ffprobe failed: {res.stderr}")
    return json.loads(res.stdout)


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Render 2K Remotion master directly to short project folder without leaving duplicates in out/."
    )
    parser.add_argument("--comp", required=True, help="Remotion composition ID (e.g. Ussr1991Short)")
    parser.add_argument(
        "--dest",
        required=True,
        help="Final master .mp4 output path (e.g. ../ussr-1991-short/USSR_1991_2K_nosubs.mp4)",
    )
    parser.add_argument("--audio", help="Optional audio file to mux (e.g. public/ussr-1991/mix.wav)")
    parser.add_argument("--entry", default="src/index.ts", help="Remotion entry file (default: src/index.ts)")
    parser.add_argument("--props", help="Optional props JSON path (e.g. src/videos/ussr-1991/props_nosubs.json)")
    parser.add_argument("--frames", help="Optional frame range (e.g. 0-2113)")
    parser.add_argument("--width", type=int, default=1440, help="Output width (default: 1440)")
    parser.add_argument("--height", type=int, default=2560, help="Output height (default: 2560)")
    parser.add_argument("--bitrate", default="30M", help="Video bitrate (default: 30M)")
    parser.add_argument("--concurrency", type=int, default=1, help="Remotion concurrency (default: 1)")
    parser.add_argument("--timeout", type=int, default=180000, help="Timeout in ms (default: 180000)")
    parser.add_argument(
        "--no-hw-accel",
        action="store_true",
        help="Disable --hardware-acceleration=required (fallback for CPU/Cloud rendering)",
    )
    parser.add_argument(
        "--gl",
        default="angle",
        help="Remotion WebGL backend (default: angle; use swiftshader for CPU/Cloud rendering)",
    )
    args = parser.parse_args()

    dest_path = resolve_path(args.dest, REMOTION_DIR)
    dest_path.parent.mkdir(parents=True, exist_ok=True)

    task_tmp_dir = TMP_ROOT / f"render_{args.comp}_{int(time.time())}"
    task_tmp_dir.mkdir(parents=True, exist_ok=True)
    raw_video_path = task_tmp_dir / f"{args.comp}_raw.mp4"

    npx_bin = "npx.cmd" if sys.platform == "win32" else "npx"

    render_target = raw_video_path if args.audio else dest_path

    remotion_cmd = [
        npx_bin,
        "remotion",
        "render",
        args.entry,
        args.comp,
        str(render_target),
        f"--width={args.width}",
        f"--height={args.height}",
        f"--concurrency={args.concurrency}",
        "--codec=h264",
        f"--video-bitrate={args.bitrate}",
        f"--gl={args.gl}",
        f"--timeout-in-milliseconds={args.timeout}",
        "--overwrite",
    ]

    if not args.no_hw_accel:
        remotion_cmd.append("--hardware-acceleration=required")

    if args.props:
        props_path = resolve_path(args.props, REMOTION_DIR)
        remotion_cmd.append(f"--props={props_path}")

    if args.frames:
        remotion_cmd.append(f"--frames={args.frames}")

    if args.audio:
        remotion_cmd.append("--muted")

    print("=" * 64)
    print(f"[RENDER MASTER] Composition : {args.comp}")
    print(f"[RENDER MASTER] Entry       : {args.entry}")
    print(f"[RENDER MASTER] Resolution  : {args.width}x{args.height} @ {args.bitrate}")
    print(f"[RENDER MASTER] Destination : {dest_path}")
    if args.audio:
        audio_path = resolve_path(args.audio, REMOTION_DIR)
        print(f"[RENDER MASTER] Audio       : {audio_path}")
        print(f"[RENDER MASTER] Temp Raw    : {raw_video_path}")
    print("=" * 64, flush=True)

    try:
        t0 = time.time()
        res = subprocess.run(remotion_cmd, cwd=str(REMOTION_DIR))
        if res.returncode != 0:
            print(f"[ERROR] Remotion render failed with exit code {res.returncode}", file=sys.stderr)
            return res.returncode

        if args.audio:
            audio_path = resolve_path(args.audio, REMOTION_DIR)
            if not audio_path.exists():
                print(f"[ERROR] Audio file not found: {audio_path}", file=sys.stderr)
                return 1

            ffmpeg_cmd = [
                "ffmpeg",
                "-y",
                "-i",
                str(raw_video_path),
                "-i",
                str(audio_path),
                "-map",
                "0:v:0",
                "-map",
                "1:a:0",
                "-c:v",
                "copy",
                "-c:a",
                "aac",
                "-b:a",
                "192k",
                "-af",
                "apad",
                "-shortest",
                "-movflags",
                "+faststart",
                str(dest_path),
            ]
            print("[MUX] Muxing audio directly to destination...", flush=True)
            mux_res = subprocess.run(ffmpeg_cmd, cwd=str(REMOTION_DIR))
            if mux_res.returncode != 0:
                print(f"[ERROR] FFmpeg mux failed with exit code {mux_res.returncode}", file=sys.stderr)
                return mux_res.returncode

        if not dest_path.exists() or dest_path.stat().st_size < 100_000:
            print(f"[ERROR] Delivered file missing or unexpectedly small: {dest_path}", file=sys.stderr)
            return 1

        meta = run_ffprobe(dest_path)
        elapsed = time.time() - t0
        size_mb = dest_path.stat().st_size / (1024 * 1024)
        print("\n" + "=" * 64)
        print(f"[DELIVERED] {dest_path}")
        print(f"[SIZE]      {size_mb:.2f} MB | Elapsed: {elapsed:.1f}s ({elapsed/60:.2f} min)")
        print(f"[FFPROBE]   {json.dumps(meta, indent=2)}")
        print("=" * 64, flush=True)
        return 0
    finally:
        if task_tmp_dir.exists():
            shutil.rmtree(task_tmp_dir, ignore_errors=True)


if __name__ == "__main__":
    sys.exit(main())
