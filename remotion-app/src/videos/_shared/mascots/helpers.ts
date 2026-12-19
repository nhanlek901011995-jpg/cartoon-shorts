import { normalizeAngle } from "./types";

export interface WordTiming {
  word: string;
  start: number;
  end: number;
}

export interface MascotMotionOptions {
  /** Whether this mascot is currently walking */
  walking?: boolean;
  /** Walk speed in radians per second (default 8.5) */
  walkSpeed?: number;
  /** Whether this mascot is currently speaking (if words.json is not provided) */
  talking?: boolean;
  /** Optional words.json array for exact speech-synced lip-sync */
  words?: WordTiming[];
  /** Seed offset so 2 mascots don't blink/bob in lockstep */
  seed?: number;
  /** Amplitude of continuous hand gesture wave in degrees */
  waveAmp?: number;
}

export interface MascotMotionState {
  blink: boolean;
  mouthOpen: number;
  bob: number;
  headTilt: number;
  accentMotion: number;
  walkPhase: number;
  walkAmount: number;
  armLeftWave: number;
  armRightWave: number;
  eyeLookX: number;
}

/**
 * Deterministic per-frame motion helper for Raccoon2D & Owl2D in Remotion.
 * Plug straight into `<Raccoon2D {...motion} />` or override any single field.
 */
export function getMascotMotion(
  frame: number,
  fps: number,
  opts: MascotMotionOptions = {}
): MascotMotionState {
  const t = frame / fps;
  const seed = opts.seed ?? 0;
  const walking = opts.walking ?? false;
  const walkSpeed = opts.walkSpeed ?? 8.5;
  const waveAmp = opts.waveAmp ?? 14;

  // Natural blink every ~2.3s lasting 4 frames
  const blinkPeriod = Math.round(fps * (2.2 + (seed % 5) * 0.17));
  const blinkOffset = (frame + seed * 19) % blinkPeriod;
  const blink = blinkOffset >= blinkPeriod - 4;

  // Lip-sync from words.json or fallback syllable oscillation
  let isSpeaking = opts.talking ?? false;
  if (opts.words && opts.words.length > 0) {
    isSpeaking = opts.words.some((w) => t >= w.start && t <= w.end);
  }
  const mouthOpen = isSpeaking
    ? Math.max(0.18, Math.min(1, 0.55 + 0.45 * Math.sin(t * 24 + seed)))
    : 0;

  // Walk cycle + cute waddle bob
  const walkPhase = walking ? t * walkSpeed + seed : 0;
  const walkAmount = walking ? 1 : 0;
  const walkBob = walking ? -Math.abs(Math.sin(walkPhase)) * 10 : 0;
  const talkBob = isSpeaking ? -Math.abs(Math.sin(t * 10 + seed)) * 5 : 0;
  const idleBob = Math.sin(t * 2.4 + seed) * 2.5;

  // Subtle head tilt & expressive tail/ear motion
  const headTilt =
    Math.sin(t * 1.8 + seed) * 2.5 +
    (isSpeaking ? Math.sin(t * 6.5 + seed) * 2.2 : 0) +
    (walking ? Math.sin(walkPhase) * 3.5 : 0);

  const accentMotion =
    Math.sin(t * (isSpeaking || walking ? 7.5 : 3.2) + seed) *
    (isSpeaking || walking ? 12 : 6);

  // Continuous smooth arm waving / gesturing
  const armLeftWave = walking
    ? Math.sin(walkPhase) * 16
    : Math.sin(t * (isSpeaking ? 6.2 : 2.1) + seed) * (isSpeaking ? waveAmp * 0.65 : 4);

  const armRightWave = walking
    ? -Math.sin(walkPhase) * 16
    : Math.sin(t * (isSpeaking ? 7.0 : 2.6) + seed + 1.1) * (isSpeaking ? waveAmp : 6);

  // Saccadic eye dart every ~1.8s
  const gazeStep = Math.floor((t + seed * 0.37) / 1.8);
  const eyeLookX = [0, 0.55, 0, -0.45, 0.25][gazeStep % 5];

  return {
    blink,
    mouthOpen,
    bob: idleBob + talkBob + walkBob,
    headTilt,
    accentMotion,
    walkPhase,
    walkAmount,
    armLeftWave,
    armRightWave,
    eyeLookX,
  };
}

/**
 * 3-Beat Acting Curve:
 * - 0.00–0.16: Anticipation (slight opposite wind-up of -8%)
 * - 0.16–0.78: Snappy main turn (smooth ease-in-out to +106% overshoot)
 * - 0.78–1.00: Settle back to 100%
 */
export function evaluateThreeBeatTurn(
  progress: number,
  fromAngle: number,
  toAngle: number
): number {
  const p = Math.max(0, Math.min(1, progress));
  const delta = normalizeAngle(toAngle - fromAngle);
  let k = 0;
  if (p < 0.16) {
    const u = p / 0.16;
    k = -0.08 * Math.sin(u * Math.PI);
  } else if (p < 0.78) {
    const u = (p - 0.16) / 0.62;
    const smooth = u * u * (3 - 2 * u);
    k = smooth * 1.06;
  } else {
    const u = (p - 0.78) / 0.22;
    const smooth = u * u * (3 - 2 * u);
    k = 1.06 - 0.06 * smooth;
  }
  return normalizeAngle(fromAngle + delta * k);
}

/**
 * Head-Leads-Torso Turn Helper:
 * Head begins turning `leadFrames` (default 3) before the torso using the 3-beat curve.
 */
export function getHeadLeadsTorsoTurn(
  frame: number,
  startFrame: number,
  durationFrames: number,
  fromAngle: number,
  toAngle: number,
  leadFrames = 3
): { torsoTurn: number; headTurnOffset: number; effectiveHeadTurn: number } {
  const safeDur = Math.max(1, durationFrames);
  const headProg = (frame - startFrame) / safeDur;
  const torsoProg = (frame - (startFrame + leadFrames)) / safeDur;
  const effectiveHeadTurn = evaluateThreeBeatTurn(headProg, fromAngle, toAngle);
  const torsoTurn = evaluateThreeBeatTurn(torsoProg, fromAngle, toAngle);
  const headTurnOffset = normalizeAngle(effectiveHeadTurn - torsoTurn);
  return { torsoTurn, headTurnOffset, effectiveHeadTurn };
}
