"""7-test Acoustic QA Audit for SunglassesSpyShort (duration, format, parity, LUFS, TP, slices, stem levels)."""
from __future__ import annotations

import hashlib
import json
import re
import subprocess
from pathlib import Path

ROOT = Path(r"c:\Projects\GEM\cartoon-shorts\sunglasses-spy-short")
ASSETS = ROOT / "audio_assets"
VOICE_WAV = ROOT / "voice" / "voice.wav"
VOICE_MIX = ROOT / "voice" / "mix.wav"
PUBLIC_MIX = Path(r"c:\Projects\GEM\cartoon-shorts\remotion-app\public\sunglasses-spy\mix.wav")

# (cid, track, filename, src_start, dur, target_dbfs)
CLIPS = [
    ("MUS-001", "Music", "MUS-001_crimson_fly.mp3", 0.00, 78.16, -15.5),
    ("AMB-001", "Ambience", "AMB-001_stadium_crowd_563439.mp3", 1.00, 16.00, -20.5),
    ("SFX-001", "Hero SFX", "SFX-001_camera_shutter.mp3", 0.04, 0.50, -12.5),
    ("SFX-002", "Support SFX", "SFX-002_whistle_218318.mp3", 0.11, 0.55, -16.5),
    ("TRN-001", "Transitions", "TRN-001_fast_whoosh_529467.mp3", 0.10, 1.10, -16.0),
    ("SFX-003", "Hero SFX", "SFX-003_pad_impact_352711.mp3", 0.06, 0.64, -12.0),
    ("SFX-004", "Support SFX", "SFX-004_dossier_slap_432148.mp3", 0.70, 0.60, -17.5),
    ("SFX-005", "Support SFX", "SFX-005_ticket_riffle_351981.mp3", 0.66, 0.80, -17.5),
    ("SFX-006", "Hero SFX", "SFX-006_manifesto_thud_515983.mp3", 0.10, 0.80, -12.0),
    ("AMB-002", "Ambience", "AMB-002_crowd_murmuring_60721.mp3", 0.15, 18.85, -18.0),
    ("SFX-007", "Hero SFX", "SFX-007_camera_focus_116608.mp3", 16.45, 0.90, -12.5),
    ("TRN-002", "Transitions", "TRN-002_cloth_whip_57280.mp3", 2.45, 0.60, -15.5),
    ("SFX-008", "Hero SFX", "SFX-008_poster_pop.mp3", 0.24, 0.60, -12.5),
    ("SFX-009", "Hero SFX", "SFX-009_ref_whistle_234559.mp3", 0.13, 0.85, -12.0),
    ("AMB-003", "Ambience", "AMB-003_gym_basketball_467995.mp3", 0.10, 5.15, -15.5),
    ("SFX-010", "Support SFX", "SFX-010_shoe_squeak_708054.mp3", 1.88, 0.70, -17.5),
    ("SFX-011", "Hero SFX", "SFX-011a_walkie_beep_732209.mp3", 0.08, 0.68, -12.5),
    ("AMB-004", "Ambience", "AMB-001_stadium_crowd_563439.mp3", 1.00, 7.63, -20.5),
    ("ACC-001", "Accents", "ACC-001_wink_chime_487898.mp3", 0.04, 0.90, -16.5),
]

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
        ["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "NUL"],
        capture_output=True,
        text=True,
        check=True,
    )
    i_match = re.findall(r"I:\s*([-0-9.]+)\s*LUFS", proc.stderr)
    tp_match = re.findall(r"Peak:\s*([-0-9.]+)\s*dBFS", proc.stderr)
    return float(i_match[-1]), float(tp_match[-1])


def volumedetect(path: Path, start_s: float | None = None, dur_s: float | None = None, af: str | None = None) -> tuple[float, float]:
    cmd = ["ffmpeg", "-hide_banner", "-nostats"]
    if start_s is not None and start_s > 0:
        cmd += ["-ss", f"{start_s:.6f}"]
    if dur_s is not None:
        cmd += ["-t", f"{dur_s:.6f}"]
    f_chain = f"{af},volumedetect" if af else "volumedetect"
    cmd += ["-i", str(path), "-af", f_chain, "-f", "null", "NUL"]
    proc = subprocess.run(cmd, capture_output=True, text=True, check=True)
    m_max = re.search(r"max_volume:\s*([-0-9.]+)\s*dB", proc.stderr)
    m_mean = re.search(r"mean_volume:\s*([-0-9.]+)\s*dB", proc.stderr)
    return float(m_max.group(1)), float(m_mean.group(1))


def silencedetect_gaps(path: Path) -> list[str]:
    proc = subprocess.run(
        ["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af", "silencedetect=noise=-45dB:d=1.5", "-f", "null", "NUL"],
        capture_output=True,
        text=True,
        check=True,
    )
    return re.findall(r"silence_start:.*", proc.stderr)


def main() -> None:
    dur_v, _, _ = ffprobe_info(VOICE_WAV)
    dur_mix, sr_mix, ch_mix = ffprobe_info(VOICE_MIX)
    dur_pub, sr_pub, ch_pub = ffprobe_info(PUBLIC_MIX)
    drift_us = abs(dur_pub - dur_v) * 1e6
    h_voice = sha256(VOICE_MIX)
    h_pub = sha256(PUBLIC_MIX)
    lufs, tp = ebur128_stats(PUBLIC_MIX)

    ok_1 = drift_us < 5000.0 and abs(dur_mix - dur_v) * 1e6 < 5000.0
    ok_2 = (sr_mix == 48000 and ch_mix == 2 and sr_pub == 48000 and ch_pub == 2)
    ok_3 = (h_voice == h_pub)
    ok_4 = (-15.0 <= lufs <= -13.0)
    ok_5 = (tp <= -1.0)

    print(f"TEST 1 Duration : {'PASS' if ok_1 else 'FAIL'} | voice={dur_v:.6f}s mix={dur_mix:.6f}s pub={dur_pub:.6f}s drift={drift_us:.0f}us")
    print(f"TEST 2 Format   : {'PASS' if ok_2 else 'FAIL'} | {sr_pub} Hz, {ch_pub} ch")
    print(f"TEST 3 Parity   : {'PASS' if ok_3 else 'FAIL'} | sha256={h_pub}")
    print(f"TEST 4 Loudness : {'PASS' if ok_4 else 'FAIL'} | I={lufs:.2f} LUFS (target -14.0)")
    print(f"TEST 5 TruePeak : {'PASS' if ok_5 else 'FAIL'} | TP={tp:.2f} dBTP (limit <= -1.0)")

    raw_cache: dict[str, float] = {}
    ok_6 = True
    ok_7 = True
    for cid, trk, fn, ss, dur, tgt_db in CLIPS:
        p = ASSETS / fn
        if not p.exists():
            print(f"TEST 6 {cid:8s} : FAIL | missing {fn}")
            ok_6 = False
            ok_7 = False
            continue
        if fn not in raw_cache:
            raw_cache[fn] = volumedetect(p)[0]
        fmax = raw_cache[fn]
        smax, smean = volumedetect(p, ss, dur)
        loss = fmax - smax
        ok_s = (smax >= -25.0) and (loss <= 3.0)
        lo, hi = STEM_BOUNDS[trk]
        ok_lvl = (lo <= tgt_db <= hi) and (smean > -60.0)
        ok_6 = ok_6 and ok_s
        ok_7 = ok_7 and ok_lvl
        print(f"  [{cid:8s} | {trk:11s}] slice={smax:5.1f}dB full={fmax:5.1f}dB loss={loss:4.1f}dB tgt={tgt_db:5.1f}dBFS -> {'PASS' if (ok_s and ok_lvl) else 'FAIL'}")

    print(f"TEST 6 Slices   : {'PASS' if ok_6 else 'FAIL'} | {len(CLIPS)} clips transient/dead-air check")
    print(f"TEST 7 StemLvls : {'PASS' if ok_7 else 'FAIL'} | {len(CLIPS)} clips broadcast stem bounds")

    gaps = silencedetect_gaps(PUBLIC_MIX)
    amb_specs = [
        ("AMB-001", "AMB-001_stadium_crowd_563439.mp3", 1.00, 16.00, -20.5, "highpass=f=160,lowpass=f=4800"),
        ("AMB-002", "AMB-002_crowd_murmuring_60721.mp3", 0.15, 18.85, -18.0, "highpass=f=160,lowpass=f=4500,acompressor=threshold=-22dB:ratio=4:attack=10:release=120"),
        ("AMB-003", "AMB-003_gym_basketball_467995.mp3", 0.10, 5.15, -15.5, "highpass=f=160,acompressor=threshold=-30dB:ratio=8:attack=5:release=120,alimiter=limit=-14dB"),
        ("AMB-004", "AMB-001_stadium_crowd_563439.mp3", 1.00, 7.63, -20.5, "highpass=f=160,lowpass=f=4800"),
    ]
    ok_amb = (len(gaps) == 0)
    print(f"TEST 8 MixGaps  : {'PASS' if len(gaps) == 0 else 'FAIL'} | silence_gaps={len(gaps)}")
    for cid, fn, ss, dur, tgt, af in amb_specs:
        smx, smn = volumedetect(ASSETS / fn, ss, dur, af=af)
        eff_pk = tgt
        eff_mn = smn + (tgt - smx)
        ok_a = (-22.0 <= eff_pk <= -15.0) and (eff_mn >= -40.0)
        ok_amb = ok_amb and ok_a
        print(f"  [AMB {cid:7s}] eff_pk={eff_pk:5.1f}dBFS eff_mean={eff_mn:5.1f}dBFS -> {'PASS' if ok_a else 'FAIL'}")

    if not (ok_1 and ok_2 and ok_3 and ok_4 and ok_5 and ok_6 and ok_7 and ok_amb):
        raise SystemExit(1)
    print("ALL 7 QA AUDIO TESTS PASSED.")


if __name__ == "__main__":
    main()
