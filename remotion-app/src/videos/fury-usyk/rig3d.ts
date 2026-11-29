// Lightweight 3D skeleton + 2-bone 3D IK + camera-space 2D projection for 2D-over-3D-rig characters.
// World units are metres (y = 0 at ground). projectPose() maps 3D joints into toon.ts's 600 x 1000 design canvas
// centered on the character's hips/feet so bodyRig() draws clean 2D ink/toon shapes over exact 3D joint positions.
import * as THREE from "three";

export type V3 = [number, number, number];
export type P2 = [number, number];

export type Pose3D = {
  hips: V3;
  chest: V3;
  head: V3;
  /** world-space forward direction of the torso (unitless, projected onto XZ) */
  facingDir: V3;
  shL: V3; elL: V3; haL: V3;
  shR: V3; elR: V3; haR: V3;
  hipL: V3; knL: V3; ftL: V3;
  hipR: V3; knR: V3; ftR: V3;
};

const v3 = (p: V3) => new THREE.Vector3(p[0], p[1], p[2]);
const toV3 = (v: THREE.Vector3): V3 => [v.x, v.y, v.z];

/**
 * 2-bone 3D IK solver: returns the middle joint (elbow or knee) given root, target, bone lengths, and a pole hint
 * (e.g. knee bends toward +forward, elbow bends toward -forward/outward).
 */
export function solveIK3D(root: V3, target: V3, l1: number, l2: number, pole: V3): V3 {
  const R = v3(root), T = v3(target), P = v3(pole);
  const diff = T.clone().sub(R);
  const rawD = diff.length();
  const maxD = Math.max(0.02, l1 + l2 - 0.005);
  const minD = Math.max(0.02, Math.abs(l1 - l2) + 0.005);
  const d = THREE.MathUtils.clamp(rawD, minD, maxD);
  const dir = rawD > 1e-5 ? diff.divideScalar(rawD) : new THREE.Vector3(0, -1, 0);

  // Law of cosines for angle at root
  const cosA = THREE.MathUtils.clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));

  // Orthonormal bend direction perpendicular to `dir` toward `pole`
  const toPole = P.sub(R);
  const bend = toPole.sub(dir.clone().multiplyScalar(toPole.dot(dir)));
  if (bend.lengthSq() < 1e-6) bend.set(0, 0, 1).cross(dir);
  if (bend.lengthSq() < 1e-6) bend.set(1, 0, 0);
  bend.normalize();

  const mid = R.addScaledVector(dir, l1 * cosA).addScaledVector(bend, l1 * sinA);
  return toV3(mid);
}

/** Build a grounded 3D pose from root position, yaw (radians, 0 = +Z), and optional overrides. */
export type PoseParams = {
  root: V3;
  yaw?: number;
  hipY?: number;
  lean?: number;        // forward torso pitch in radians
  headPitch?: number;
  headYaw?: number;
  stride?: number;      // walk cycle phase 0..1
  strideLen?: number;   // metres
  kneel?: boolean;
  sit?: boolean;
  handL?: V3;           // world-space IK target for left hand
  handR?: V3;           // world-space IK target for right hand
  footL?: V3;           // world-space IK target for left foot
  footR?: V3;           // world-space IK target for right foot
};

export function buildPose3D(p: PoseParams): Pose3D {
  const yaw = p.yaw ?? 0;
  const fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  const root = v3(p.root);

  const legLen = 0.84;
  const thigh = 0.42, shin = 0.42;
  const upperArm = 0.31, foreArm = 0.30;
  const hipY = p.sit ? 0.48 : p.kneel ? 0.52 : (p.hipY ?? 0.86);
  const lean = p.lean ?? (p.kneel ? 0.28 : 0);

  const hips = root.clone().add(new THREE.Vector3(0, hipY, 0));
  const torsoDir = new THREE.Vector3(0, Math.cos(lean), 0).addScaledVector(fwd, Math.sin(lean)).normalize();
  const chest = hips.clone().addScaledVector(torsoDir, 0.56);
  const head = chest.clone().addScaledVector(torsoDir, 0.36);

  const hipOff = 0.11;
  const shOff = 0.19;
  const hipL = hips.clone().addScaledVector(right, -hipOff);
  const hipR = hips.clone().addScaledVector(right, hipOff);
  const shL = chest.clone().addScaledVector(right, -shOff);
  const shR = chest.clone().addScaledVector(right, shOff);

  // Default foot targets (planted on ground or seated/kneeling)
  let ftL: V3, ftR: V3;
  if (p.sit) {
    ftL = toV3(root.clone().addScaledVector(right, -hipOff).addScaledVector(fwd, 0.44).add(new THREE.Vector3(0, 0.04, 0)));
    ftR = toV3(root.clone().addScaledVector(right, hipOff).addScaledVector(fwd, 0.44).add(new THREE.Vector3(0, 0.04, 0)));
  } else if (p.kneel) {
    ftL = toV3(root.clone().addScaledVector(right, -hipOff).addScaledVector(fwd, 0.32).add(new THREE.Vector3(0, 0.03, 0)));
    ftR = toV3(root.clone().addScaledVector(right, hipOff).addScaledVector(fwd, -0.34).add(new THREE.Vector3(0, 0.03, 0)));
  } else if (p.stride !== undefined) {
    const s = (p.strideLen ?? 0.55) * 0.5;
    const ph = p.stride * Math.PI * 2;
    const zL = Math.sin(ph) * s, yL = Math.max(0, Math.cos(ph)) * 0.12;
    const zR = Math.sin(ph + Math.PI) * s, yR = Math.max(0, Math.cos(ph + Math.PI)) * 0.12;
    ftL = toV3(root.clone().addScaledVector(right, -hipOff).addScaledVector(fwd, zL).add(new THREE.Vector3(0, 0.03 + yL, 0)));
    ftR = toV3(root.clone().addScaledVector(right, hipOff).addScaledVector(fwd, zR).add(new THREE.Vector3(0, 0.03 + yR, 0)));
  } else {
    ftL = toV3(root.clone().addScaledVector(right, -hipOff).add(new THREE.Vector3(0, 0.03, 0)));
    ftR = toV3(root.clone().addScaledVector(right, hipOff).add(new THREE.Vector3(0, 0.03, 0)));
  }
  if (p.footL) ftL = p.footL;
  if (p.footR) ftR = p.footR;

  const kneePoleL = toV3(hips.clone().addScaledVector(right, -hipOff * 1.4).addScaledVector(fwd, 1.0));
  const kneePoleR = toV3(hips.clone().addScaledVector(right, hipOff * 1.4).addScaledVector(fwd, 1.0));
  const knL = solveIK3D(toV3(hipL), ftL, thigh, shin, kneePoleL);
  const knR = solveIK3D(toV3(hipR), ftR, thigh, shin, kneePoleR);

  // Default hand targets
  const sw = p.stride !== undefined ? Math.sin(p.stride * Math.PI * 2) * 0.22 : 0;
  const haL = p.handL ?? toV3(hips.clone().addScaledVector(right, -shOff - 0.06).addScaledVector(fwd, -sw).add(new THREE.Vector3(0, -0.05, 0)));
  const haR = p.handR ?? toV3(hips.clone().addScaledVector(right, shOff + 0.06).addScaledVector(fwd, sw).add(new THREE.Vector3(0, -0.05, 0)));

  const elbowPoleL = toV3(chest.clone().addScaledVector(right, -shOff * 2.2).addScaledVector(fwd, -0.8).add(new THREE.Vector3(0, -0.1, 0)));
  const elbowPoleR = toV3(chest.clone().addScaledVector(right, shOff * 2.2).addScaledVector(fwd, -0.8).add(new THREE.Vector3(0, -0.1, 0)));
  const elL = solveIK3D(toV3(shL), haL, upperArm, foreArm, elbowPoleL);
  const elR = solveIK3D(toV3(shR), haR, upperArm, foreArm, elbowPoleR);

  void legLen;
  return {
    hips: toV3(hips), chest: toV3(chest), head: toV3(head),
    facingDir: toV3(fwd),
    shL: toV3(shL), elL, haL,
    shR: toV3(shR), elR, haR,
    hipL: toV3(hipL), knL, ftL,
    hipR: toV3(hipR), knR, ftR,
  };
}

export type ProjectedPose = {
  hips: P2; chest: P2; head: P2;
  shL: P2; elL: P2; haL: P2;
  shR: P2; elR: P2; haR: P2;
  hipL: P2; knL: P2; ftL: P2;
  hipR: P2; knR: P2; ftR: P2;
  /** relative yaw vs camera in [-1, 1] (+ = facing screen right, - = screen left, 0 = facing camera) */
  yaw: number;
  /** design-space scale factor (1 = standard ~2.16 m tall card) */
  scale: number;
  /** world anchor for the billboard mesh (bottom-center between feet) */
  anchor: V3;
  /** plane height in world metres */
  planeHeightM: number;
  /** plane width in world metres */
  planeWidthM: number;
};

/** Project a 3D Pose3D through `cam` into a 600 x 1000 design canvas anchored at the character's root. */
export function projectPose(pose: Pose3D, cam: THREE.PerspectiveCamera): ProjectedPose {
  const anchor = v3(pose.hips);
  const minFootY = Math.min(pose.ftL[1], pose.ftR[1]);
  const rootPos = new THREE.Vector3(anchor.x, Math.max(0, minFootY - 0.03), anchor.z);

  // Camera right & up vectors in world space at the character's depth
  const camRight = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion).normalize();
  const camUp = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion).normalize();
  const camFwd = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion).normalize();

  // Standard billboard height = 2.16 m -> 1000 design units (SU = 0.00216), soles at y = 975
  const SU = 0.00216;
  const planeHeightM = 1000 * SU;
  const planeWidthM = 600 * SU;

  const proj = (pt: V3): P2 => {
    const d = v3(pt).sub(rootPos);
    const xM = d.dot(camRight);
    const yM = d.dot(camUp);
    // Perspective foreshortening relative to root depth
    const zCam = d.dot(camFwd);
    const distRoot = Math.max(0.5, rootPos.clone().sub(cam.position).dot(camFwd));
    const persp = distRoot / Math.max(0.3, distRoot + zCam);
    return [300 + (xM * persp) / SU, 975 - (yM * persp) / SU];
  };

  // Relative yaw of character facingDir vs camera-to-character direction
  const toCam = cam.position.clone().sub(rootPos);
  toCam.y = 0;
  if (toCam.lengthSq() > 1e-5) toCam.normalize();
  const f = v3(pose.facingDir);
  f.y = 0;
  if (f.lengthSq() > 1e-5) f.normalize();
  const right2D = new THREE.Vector3(camRight.x, 0, camRight.z).normalize();
  const yaw = THREE.MathUtils.clamp(f.dot(right2D), -1, 1);

  return {
    hips: proj(pose.hips), chest: proj(pose.chest), head: proj(pose.head),
    shL: proj(pose.shL), elL: proj(pose.elL), haL: proj(pose.haL),
    shR: proj(pose.shR), elR: proj(pose.elR), haR: proj(pose.haR),
    hipL: proj(pose.hipL), knL: proj(pose.knL), ftL: proj(pose.ftL),
    hipR: proj(pose.hipR), knR: proj(pose.knR), ftR: proj(pose.ftR),
    yaw,
    scale: 1,
    anchor: toV3(rootPos),
    planeHeightM,
    planeWidthM,
  };
}
