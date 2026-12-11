"""Mix ReyLawnDartShort master audio from verified CC0 library assets (+ optional MUS-001).

Uses 100% real library assets from audio_assets/ + voice/voice.wav (zero synthetic audio).
Matches exact voice/voice.wav duration (48 kHz stereo) and normalizes to -14.0 LUFS / -1.5 dBTP.
"""
from __future__ import annotations

import json
import re
import shutil
import subprocess
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "audio_assets"
AUDIO_DIR = ROOT / "audio"
VOICE = ROOT / "voice" / "voice.wav"
MIX_OUT = ROOT / "voice" / "mix.wav"
PUBLIC_DIR = ROOT.parent.parent / "remotion-app" / "public" / "rey-lawn-dart"
PUBLIC_OUT = PUBLIC_DIR / "mix.wav"
PUBLIC_VOICE = PUBLIC_DIR / "voice.wav"

SR = 48000

# Canonical cue manifest: (cue_id, track, filename, tl_start, src_start, dur, fi, fo, target_dbfs, pan, af)
CUES = [
    ("AMB-001", "Ambience",    "AMB-001_night_city_ambience_369891_norm.mp3", 0.00, 0.00, 52.05, 0.40, 0.80, -19.0,  0.00, None),
    ("SFX-001", "Hero SFX",    "SFX-001_throw_whoosh_802461.mp3",        4.15,  0.05,  0.55, 0.03, 0.12, -12.5,  0.10, None),
    ("TRN-001", "Transitions", "TRN-001_hook_whoosh_855844.mp3",         7.75,  0.06,  0.55, 0.03, 0.14, -15.5, -0.10, None),
    ("SFX-001b","Hero SFX",    "SFX-001_throw_whoosh_802461.mp3",       19.05,  0.05,  0.55, 0.03, 0.12, -12.0,  0.15, None),
    ("SFX-002", "Hero SFX",    "SFX-002_metal_impact_620077.mp3",       21.38,  0.64,  0.75, 0.01, 0.18, -11.5,  0.00, None),
    ("SFX-003", "Hero SFX",    "SFX-003_crowd_panic_491405.mp3",        24.60, 24.40,  2.80, 0.20, 0.45, -13.0, -0.15, "highpass=f=180,lowpass=f=5500"),
    ("SFX-004", "Support SFX", "SFX-004_phone_signal_432418.mp3",       26.75, 14.55,  0.90, 0.03, 0.12, -17.0,  0.20, "highpass=f=300"),
    ("SFX-005", "Hero SFX",    "SFX-005b_police_siren_431651.mp3",      27.80,  0.08,  2.20, 0.25, 0.50, -13.5,  0.15, "lowpass=f=4200"),
    ("SFX-006", "Support SFX", "SFX-006_metal_hand_slap_873429.mp3",    31.30,  1.50,  0.65, 0.02, 0.12, -16.5, -0.10, None),
    ("SFX-007", "Support SFX", "SFX-007_glass_clink_873132.mp3",        35.95,  3.15,  0.75, 0.02, 0.15, -17.0,  0.15, None),
    ("SFX-008", "Hero SFX",    "SFX-008_hollow_bass_drum_424662.mp3",   40.75,  0.00,  0.58, 0.01, 0.12, -11.5,  0.00, None),
    ("ACC-001", "Accents",     "ACC-001_bell_ding_611113.mp3",          46.08,  0.04,  0.85, 0.02, 0.25, -17.5,  0.00, None),
]


def load_audio(path: Path, start: float = 0.0, dur: float | None = None, af: str | None = None) -> np.ndarray:
    cmd = ["ffmpeg", "-v", "error", "-ss", f"{start:.4f}"]
    if dur is not None:
        cmd += ["-t", f"{dur:.4f}"]
    cmd += ["-i", str(path)]
    if af:
        cmd += ["-af", af]
    cmd += ["-ar", str(SR), "-ac", "2", "-f", "f32le", "-"]
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    data = np.frombuffer(raw, dtype=np.float32).astype(np.float64)
    return data.reshape(-1, 2).T


def db_to_lin(db: float) -> float:
    return 10.0 ** (db / 20.0)


def apply_fades(x: np.ndarray, fi: float, fo: float) -> np.ndarray:
    y = x.copy()
    n = y.shape[1]
    ni = min(n, int(round(fi * SR)))
    no = min(n, int(round(fo * SR)))
    if ni > 0:
        y[:, :ni] *= np.linspace(0.0, 1.0, ni)
    if no > 0:
        y[:, -no:] *= np.linspace(1.0, 0.0, no)
    return y


def smooth_envelope(active: np.ndarray, win_samples: int) -> np.ndarray:
    kernel = np.ones(max(1, win_samples), dtype=np.float64) / max(1, win_samples)
    return np.convolve(active, kernel, mode="same")


def place(buf: np.ndarray, clip: np.ndarray, t0: float, target_dbfs: float, pan: float = 0.0, env: np.ndarray | None = None) -> None:
    peak = np.max(np.abs(clip)) + 1e-9
    gain = db_to_lin(target_dbfs) / peak
    c = clip * gain
    if pan != 0.0:
        pan = float(np.clip(pan, -1.0, 1.0))
        c = c.copy()
        c[0] *= np.cos((pan + 1.0) * np.pi / 4.0) * np.sqrt(2.0)
        c[1] *= np.sin((pan + 1.0) * np.pi / 4.0) * np.sqrt(2.0)
    i0 = int(round(t0 * SR))
    i1 = min(buf.shape[1], i0 + c.shape[1])
    if i1 > i0 and i0 >= 0:
        seg = c[:, : i1 - i0]
        if env is not None:
            seg = seg * env[i0:i1]
        buf[:, i0:i1] += seg


def two_pass_loudnorm(raw_wav: Path, out_wav: Path, target_i: float = -14.0, target_tp: float = -1.5, target_lra: float = 7.0) -> None:
    p1 = subprocess.run(
        [
            "ffmpeg", "-y", "-hide_banner", "-nostats", "-i", str(raw_wav),
            "-af", f"loudnorm=I={target_i}:TP={target_tp}:LRA={target_lra}:print_format=json",
            "-f", "null", "/dev/null",
        ],
        capture_output=True, text=True, check=True,
    )
    m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", p1.stderr, re.DOTALL)
    if not m:
        raise RuntimeError("Could not parse loudnorm pass-1 JSON stats.")
    stats = json.loads(m.group(0))
    af = (
        f"loudnorm=I={target_i}:TP={target_tp}:LRA={target_lra}:linear=true"
        f":measured_I={stats['input_i']}"
        f":measured_TP={stats['input_tp']}"
        f":measured_LRA={stats['input_lra']}"
        f":measured_thresh={stats['input_thresh']}"
        f":offset={stats['target_offset']}"
    )
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error", "-i", str(raw_wav),
            "-af", af, "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le", str(out_wav),
        ],
        check=True,
    )


def main() -> None:
    voice = load_audio(VOICE)
    n_samples = voice.shape[1]
    total_sec = n_samples / SR
    mix = voice.copy()

    # Voice-activity ducking envelope (-7.5 dB music, -5.0 dB ambience)
    v_abs = np.max(np.abs(voice), axis=0)
    v_active = (smooth_envelope(v_abs, int(0.15 * SR)) > 0.012).astype(np.float64)
    v_smooth = smooth_envelope(v_active, int(0.18 * SR))
    mus_duck = 1.0 - v_smooth * (1.0 - db_to_lin(-7.5))
    amb_duck = 1.0 - v_smooth * (1.0 - db_to_lin(-5.0))

    # Rule 16 Golden Silence Dip right before "BOOM!" (20.70s -> 21.38s)
    t_axis = np.arange(n_samples) / SR
    dip = np.ones(n_samples, dtype=np.float64)
    dip[(t_axis >= 20.70) & (t_axis <= 21.38)] = db_to_lin(-28.0)
    dip = smooth_envelope(dip, int(0.12 * SR))

    # Optional MUS-001 auto-pickup if user drops a YouTube Studio full-length track into audio_assets/
    mus_files = sorted(ASSETS.glob("MUS-001_*.*"))
    if mus_files:
        mus_path = mus_files[0]
        mus = load_audio(mus_path, start=8.50, dur=total_sec)
        assert mus.shape[1] >= int((total_sec - 0.5) * SR), f"MUS-001 too short ({mus.shape[1]/SR:.2f}s < {total_sec:.2f}s)!"
        mus = apply_fades(mus, 0.40, 1.20)
        place(mix, mus, 0.0, -16.5, pan=0.0, env=mus_duck * dip)
        print(f"Included Music Bed: {mus_path.name}")
    else:
        print("No MUS-001_* file present yet — mixing Voice + Ambience + SFX (ready for YouTube Studio track drop-in).")

    cue_manifest = []
    for cid, track, fname, tl_start, src_start, dur, fi, fo, target_dbfs, pan, af in CUES:
        fpath = ASSETS / fname
        clip = load_audio(fpath, start=src_start, dur=dur, af=af)
        clip = apply_fades(clip, fi, fo)
        env = (amb_duck * dip) if track == "Ambience" else None
        place(mix, clip, tl_start, target_dbfs, pan=pan, env=env)
        cue_manifest.append({
            "cue_id": cid, "track": track, "file": f"audio_assets/{fname}",
            "tl_start": tl_start, "tl_end": round(min(total_sec, tl_start + dur), 3),
            "src_start": src_start, "dur": dur, "fade_in": fi, "fade_out": fo,
            "target_dbfs": target_dbfs, "pan": pan, "af": af,
        })

    (AUDIO_DIR / "audio_cues.json").write_text(json.dumps(cue_manifest, indent=2), encoding="utf-8")

    # Write raw pre-loudnorm WAV and run 2-pass loudnorm
    raw_wav = AUDIO_DIR / "_raw_mix.wav"
    clipped = np.clip(mix.T, -0.99, 0.99)
    pcm = (clipped * 32767.0).astype("<i2").tobytes()
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-", str(raw_wav)],
        input=pcm, check=True,
    )
    two_pass_loudnorm(raw_wav, MIX_OUT)
    raw_wav.unlink(missing_ok=True)

    PUBLIC_DIR.mkdir(parents=True, exist_ok=True)
    shutil.copy2(MIX_OUT, PUBLIC_OUT)
    shutil.copy2(VOICE, PUBLIC_VOICE)
    print(f"Wrote {MIX_OUT} and synced to {PUBLIC_OUT} ({total_sec:.3f}s)")


if __name__ == "__main__":
    main()
