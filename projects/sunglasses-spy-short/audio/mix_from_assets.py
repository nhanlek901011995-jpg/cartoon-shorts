"""Mix SunglassesSpyShort master audio from licensed library assets.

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
from scipy.ndimage import maximum_filter1d, uniform_filter1d

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "audio_assets"
VOICE = ROOT / "voice" / "voice.wav"
MIX_OUT = ROOT / "voice" / "mix.wav"
PUBLIC_OUT = Path(r"C:\Projects\GEM\cartoon-shorts\remotion-app\public\sunglasses-spy\mix.wav")

SR = 48000


def load_audio(path: Path, start: float = 0.0, dur: float | None = None, af: str | None = None) -> np.ndarray:
    """Decode any audio file via ffmpeg to stereo float64 @ 48 kHz."""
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


def place(buf: np.ndarray, clip: np.ndarray, t0: float, target_dbfs: float, pan: float = 0.0) -> None:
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
        buf[:, i0:i1] += c[:, : i1 - i0]


def two_pass_loudnorm(raw_wav: Path, out_wav: Path, target_i: float = -14.0, target_tp: float = -1.5, target_lra: float = 7.0) -> None:
    """Run 2-pass ffmpeg loudnorm for exact integrated LUFS and true-peak ceiling."""
    p1 = subprocess.run(
        [
            "ffmpeg", "-y", "-hide_banner", "-nostats", "-i", str(raw_wav),
            "-af", f"loudnorm=I={target_i}:TP={target_tp}:LRA={target_lra}:print_format=json",
            "-f", "null", "NUL",
        ],
        capture_output=True,
        text=True,
        check=True,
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
            "-af", af,
            "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le", str(out_wav),
        ],
        check=True,
    )


def main() -> None:
    voice = load_audio(VOICE)
    n_samples = voice.shape[1]
    total_sec = n_samples / SR
    mix = voice.copy()

    # Smooth voice-activity ducking envelopes (-7.5 dB music, -5.5 dB ambience)
    v_peak = maximum_filter1d(np.max(np.abs(voice), axis=0), size=int(0.20 * SR))
    v_active = (v_peak > 0.018).astype(np.float64)
    v_smooth = uniform_filter1d(v_active, size=int(0.18 * SR))
    mus_duck = 1.0 - v_smooth * (1.0 - db_to_lin(-7.5))
    amb_duck = 1.0 - v_smooth * (1.0 - db_to_lin(-5.5))

    # Rule 16 Golden Silence Dip (MUS-002: 56.50 -> 57.20 s before "Unluckily for Michigan...")
    t_axis = np.arange(n_samples) / SR
    dip = np.where((t_axis >= 56.50) & (t_axis <= 57.20), db_to_lin(-24.0), 1.0)
    silence_dip = uniform_filter1d(dip, size=int(0.16 * SR))

    # Music Bed (MUS-001): Single continuous YouTube Studio track from Frame 0 (zero looping)
    mus1 = apply_fades(
        load_audio(ASSETS / "MUS-001_crimson_fly.mp3", 0.0, total_sec, af="lowshelf=f=90:g=-2"),
        0.15,
        1.10,
    )
    mus_buf = np.zeros_like(mix)
    place(mus_buf, mus1, 0.0, -15.5)
    mix += mus_buf * mus_duck * silence_dip

    # Spatial Ambience Beds (exterior Big House -> dry War Room gap -> sideline -> indoor gym -> dry helmet -> coda)
    amb_buf = np.zeros_like(mix)
    # AMB-001 (0.00 -> 21.31 s): staggered crossfade segments of Big House crowd
    amb1a = apply_fades(
        load_audio(ASSETS / "AMB-001_stadium_crowd_563439.mp3", 1.00, 16.00, af="highpass=f=160,lowpass=f=4800"),
        0.25,
        0.80,
    )
    amb1b = apply_fades(
        load_audio(ASSETS / "AMB-001_stadium_crowd_563439.mp3", 2.50, 6.11, af="highpass=f=160,lowpass=f=4800"),
        0.80,
        0.50,
    )
    place(amb_buf, amb1a, 0.00, -20.5)
    place(amb_buf, amb1b, 15.20, -20.5)

    # AMB-002 (36.52 -> 61.60 s): outdoor sideline crowd hum (compressed + crossfaded for steady audibility)
    af_amb2 = "highpass=f=160,lowpass=f=4500,acompressor=threshold=-22dB:ratio=4:attack=10:release=120"
    amb2a = apply_fades(
        load_audio(ASSETS / "AMB-002_crowd_murmuring_60721.mp3", 0.15, 18.85, af=af_amb2),
        0.35,
        1.00,
    )
    amb2b = apply_fades(
        load_audio(ASSETS / "AMB-002_crowd_murmuring_60721.mp3", 4.00, 7.23, af=af_amb2),
        1.00,
        0.35,
    )
    place(amb_buf, amb2a, 36.52, -18.0)
    place(amb_buf, amb2b, 54.37, -18.0)

    # AMB-003 (61.70 -> 66.85 s): indoor gym diorama (tamed peak spike so crowd body sits clearly >= -40 dBFS mean)
    af_amb3 = "highpass=f=160,acompressor=threshold=-30dB:ratio=8:attack=5:release=120,alimiter=limit=-14dB"
    amb3 = apply_fades(
        load_audio(ASSETS / "AMB-003_gym_basketball_467995.mp3", 0.10, 5.15, af=af_amb3),
        0.25,
        0.25,
    )
    place(amb_buf, amb3, 61.70, -15.5)

    # AMB-004 (70.53 -> end): Big House callback coda swell fading out with music
    amb4_dur = max(0.5, total_sec - 70.53)
    amb4 = apply_fades(
        load_audio(ASSETS / "AMB-001_stadium_crowd_563439.mp3", 1.00, amb4_dur, af="highpass=f=160,lowpass=f=4800"),
        0.40,
        1.10,
    )
    place(amb_buf, amb4, 70.53, -20.5)
    mix += amb_buf * amb_duck * silence_dip

    # Selective Hero SFX, Support SFX, Transitions & Accents (transient-aligned trims per AUDIO_CUE_LINK_MAP.md)
    place(mix, apply_fades(load_audio(ASSETS / "SFX-001_camera_shutter.mp3", 0.04, 0.50), 0.01, 0.06), 3.17, -12.5, pan=-0.12)
    place(mix, apply_fades(load_audio(ASSETS / "SFX-002_whistle_218318.mp3", 0.11, 0.55, af="equalizer=f=3500:t=q:w=2:g=-2.5"), 0.01, 0.09), 5.83, -16.5, pan=0.15)
    place(mix, apply_fades(load_audio(ASSETS / "TRN-001_fast_whoosh_529467.mp3", 0.10, 1.10, af="highpass=f=90"), 0.04, 0.22), 8.00, -16.0, pan=0.0)
    place(mix, apply_fades(load_audio(ASSETS / "SFX-003_pad_impact_352711.mp3", 0.06, 0.64), 0.01, 0.10), 17.17, -12.0, pan=0.0)
    place(mix, apply_fades(load_audio(ASSETS / "SFX-004_dossier_slap_432148.mp3", 0.70, 0.60), 0.01, 0.08), 21.31, -17.5, pan=0.0)
    place(mix, apply_fades(load_audio(ASSETS / "SFX-005_ticket_riffle_351981.mp3", 0.66, 0.80, af="highpass=f=220"), 0.02, 0.12), 29.83, -17.5, pan=-0.10)
    place(mix, apply_fades(load_audio(ASSETS / "SFX-006_manifesto_thud_515983.mp3", 0.10, 0.80, af="highpass=f=55"), 0.01, 0.16), 33.93, -12.0, pan=0.10)
    place(mix, apply_fades(load_audio(ASSETS / "SFX-007_camera_focus_116608.mp3", 16.45, 0.90, af="highpass=f=140"), 0.02, 0.14), 37.33, -12.5, pan=0.15)
    place(mix, apply_fades(load_audio(ASSETS / "TRN-002_cloth_whip_57280.mp3", 2.45, 0.60, af="highpass=f=120"), 0.02, 0.12), 44.45, -15.5, pan=-0.12)
    place(mix, apply_fades(load_audio(ASSETS / "SFX-008_poster_pop.mp3", 0.24, 0.60), 0.01, 0.10), 49.17, -12.5, pan=0.0)
    place(mix, apply_fades(load_audio(ASSETS / "SFX-009_ref_whistle_234559.mp3", 0.13, 0.85), 0.01, 0.14), 58.50, -12.0, pan=0.0)
    place(mix, apply_fades(load_audio(ASSETS / "SFX-010_shoe_squeak_708054.mp3", 1.88, 0.70), 0.02, 0.10), 62.00, -17.5, pan=-0.12)
    place(mix, apply_fades(load_audio(ASSETS / "SFX-011a_walkie_beep_732209.mp3", 0.08, 0.68), 0.01, 0.08), 67.30, -12.5, pan=0.0)
    place(mix, apply_fades(load_audio(ASSETS / "ACC-001_wink_chime_487898.mp3", 0.04, 0.90), 0.01, 0.20), 74.17, -16.5, pan=0.08)

    # Write raw PCM, run 2-pass loudnorm (-14.0 LUFS / -1.5 dBTP), clean temp, sync to Remotion public/
    tmp_wav = ROOT / "voice" / "mix_raw.wav"
    pcm = np.clip(mix.T, -0.99, 0.99)
    raw_i16 = (pcm * 32767.0).astype("<i2").tobytes()
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-", str(tmp_wav)],
        input=raw_i16,
        check=True,
    )
    two_pass_loudnorm(tmp_wav, MIX_OUT, target_i=-14.0, target_tp=-1.5, target_lra=7.0)
    tmp_wav.unlink(missing_ok=True)

    PUBLIC_OUT.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(MIX_OUT, PUBLIC_OUT)
    print(f"Mixed {MIX_OUT} ({total_sec:.6f}s) -> {PUBLIC_OUT}")


if __name__ == "__main__":
    main()
