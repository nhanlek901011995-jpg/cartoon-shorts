"""7-test Acoustic QA Audit for ReyLawnDartShort (duration, format, parity, LUFS, TP, slices, stem levels)."""
from __future__ import annotations

import hashlib
import json
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "audio_assets"
AUDIO_DIR = ROOT / "audio"
VOICE_WAV = ROOT / "voice" / "voice.wav"
VOICE_MIX = ROOT / "voice" / "mix.wav"
PUBLIC_MIX = ROOT.parent.parent / "remotion-app" / "public" / "rey-lawn-dart" / "mix.wav"

STEM_BOUNDS = {
    "Music": (-22.0, -12.0),
    "Ambience": (-25.0, -14.0),
    "Hero SFX": (-16.0, -8.0),
    "Support SFX": (-22.0, -12.0),
    "Transitions": (-18.0, -10.0),
    "Accents": (-22.0, -12.0),
}


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def ffprobe_info(path: Path) -> tuple[float, int, int]:
    out = subprocess.check_output(
        [
            "ffprobe", "-v", "error", "-print_format", "json",
            "-show_entries", "stream=sample_rate,channels,codec_type:format=duration",
            str(path),
        ],
        text=True,
    )
    data = json.loads(out)
    astream = next(s for s in data["streams"] if s.get("codec_type") == "audio")
    return float(data["format"]["duration"]), int(astream["sample_rate"]), int(astream["channels"])


def ebur128_stats(path: Path) -> tuple[float, float]:
    proc = subprocess.run(
        ["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "/dev/null"],
        capture_output=True, text=True, check=True,
    )
    i_match = re.findall(r"I:\s*([-0-9.]+)\s*LUFS", proc.stderr)
    tp_match = re.findall(r"Peak:\s*([-0-9.]+)\s*dBFS", proc.stderr)
    return float(i_match[-1]), float(tp_match[-1])


def volumedetect(path: Path, start_s: float | None = None, dur_s: float | None = None) -> tuple[float, float]:
    cmd = ["ffmpeg", "-hide_banner", "-nostats"]
    if start_s is not None and start_s > 0:
        cmd += ["-ss", f"{start_s:.6f}"]
    if dur_s is not None:
        cmd += ["-t", f"{dur_s:.6f}"]
    cmd += ["-i", str(path), "-af", "volumedetect", "-f", "null", "/dev/null"]
    proc = subprocess.run(cmd, capture_output=True, text=True, check=True)
    m_max = re.search(r"max_volume:\s*([-0-9.]+)\s*dB", proc.stderr)
    m_mean = re.search(r"mean_volume:\s*([-0-9.]+)\s*dB", proc.stderr)
    return float(m_max.group(1)), float(m_mean.group(1))


def main() -> None:
    dur_v, _, _ = ffprobe_info(VOICE_WAV)
    dur_mix, sr_mix, ch_mix = ffprobe_info(VOICE_MIX)
    dur_pub, sr_pub, ch_pub = ffprobe_info(PUBLIC_MIX)
    drift_us = abs(dur_pub - dur_v) * 1e6
    h_voice = sha256(VOICE_MIX)
    h_pub = sha256(PUBLIC_MIX)
    lufs, tp = ebur128_stats(PUBLIC_MIX)

    ok_1 = drift_us < 10000.0 and abs(dur_mix - dur_v) * 1e6 < 10000.0
    ok_2 = (sr_mix == 48000 and ch_mix == 2 and sr_pub == 48000 and ch_pub == 2)
    ok_3 = (h_voice == h_pub)
    ok_4 = (-16.0 <= lufs <= -12.5)
    ok_5 = (tp <= -1.0)

    print(f"TEST 1 Duration : {'PASS' if ok_1 else 'FAIL'} | voice={dur_v:.6f}s mix={dur_mix:.6f}s pub={dur_pub:.6f}s drift={drift_us:.0f}us")
    print(f"TEST 2 Format   : {'PASS' if ok_2 else 'FAIL'} | {sr_pub} Hz, {ch_pub} ch")
    print(f"TEST 3 Parity   : {'PASS' if ok_3 else 'FAIL'} | sha256={h_pub[:16]}...")
    print(f"TEST 4 Loudness : {'PASS' if ok_4 else 'FAIL'} | {lufs:.1f} LUFS (target -16.0..-12.5)")
    print(f"TEST 5 TruePeak : {'PASS' if ok_5 else 'FAIL'} | {tp:.1f} dBTP (ceiling <= -1.0)")

    cues = json.loads((AUDIO_DIR / "audio_cues.json").read_text(encoding="utf-8"))
    ok_6 = True
    ok_7 = True
    for c in cues:
        p = ROOT / c["file"]
        s_max, _ = volumedetect(p, c["src_start"], c["dur"])
        # Dead air test (>= -25 dBFS)
        dead_air = s_max < -25.0
        # Transient loss check for non-ambience short clips
        if c["track"] != "Ambience":
            f_max, _ = volumedetect(p, 0.0, min(30.0, ffprobe_info(p)[0]))
            loss = f_max - s_max
        else:
            loss = 0.0
        lo, hi = STEM_BOUNDS[c["track"]]
        lvl_ok = lo <= c["target_dbfs"] <= hi and c["target_dbfs"] >= -24.0
        if dead_air or loss > 3.5:
            ok_6 = False
        if not lvl_ok:
            ok_7 = False
        print(f"  {c['cue_id']:8s} | {c['track']:11s} | slice_peak={s_max:5.1f}dB | loss={loss:4.1f}dB | target={c['target_dbfs']:5.1f}dB | {'OK' if (not dead_air and loss <= 3.5 and lvl_ok) else 'WARN'}")

    print(f"TEST 6 Slices   : {'PASS' if ok_6 else 'FAIL'} (Dead Air >= -25 dB, Transient Loss <= 3.5 dB)")
    print(f"TEST 7 Levels   : {'PASS' if ok_7 else 'FAIL'} (Audibility >= -24 dB & within stem bounds)")
    all_ok = ok_1 and ok_2 and ok_3 and ok_4 and ok_5 and ok_6 and ok_7
    print(f"\nOVERALL QA: {'PASS' if all_ok else 'NEEDS_FIX'}")
    raise SystemExit(0 if all_ok else 1)


if __name__ == "__main__":
    main()
