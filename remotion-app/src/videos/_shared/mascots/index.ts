export { Raccoon2D } from "./Raccoon2D";
export { Owl2D } from "./Owl2D";
export {
  BeanCharacter2D,
  BEAN_PRESETS,
  BEAN_INK,
} from "./BeanCharacter2D";
export type {
  BeanCharacter2DProps,
  BeanCharacterAppearance,
  BeanPresetName,
  BeanHairStyle,
  BeanHatStyle,
  BeanGlassesStyle,
  BeanFacialHairStyle,
  BeanMouthProp,
  BeanOutfitStyle,
  BeanBeltStyle,
} from "./BeanCharacter2D";
export { BeanDude2D } from "./BeanDude2D";
export {
  getMascotMotion,
  evaluateThreeBeatTurn,
  getHeadLeadsTorsoTurn,
} from "./helpers";
export type {
  MascotMotionOptions,
  MascotMotionState,
  WordTiming,
} from "./helpers";
export {
  MASCOT_INK,
  MASCOT_BLUSH,
  normalizeAngle,
  getHeadZone,
  projectCylinder,
} from "./types";
export type {
  Mascot2DProps,
  MascotArmPose,
  MascotExpression,
  HeadZone,
  CylinderProjection,
} from "./types";
export { MascotsTestRig, mascotTestSchema } from "./MascotsTestRig";
export type { MascotTestProps } from "./MascotsTestRig";
export {
  rnd,
  blobPts,
  ptsToPath,
  inkRingPath,
  computeScreenThickRad,
} from "./inkUtils";
export type { P2, BlobSpec } from "./inkUtils";
export {
  DEFAULT_2D_PITCH_MIN_DEG,
  DEFAULT_2D_PITCH_MAX_DEG,
  DEFAULT_2D_MIN_Z_CLEARANCE,
  computeActorBillboardYaw,
  computeActorRelativeTurn,
  computeCameraPitchDeg,
  clampCameraLookFor2D,
  computeScreenLightAngle,
  project2DActorIn3D,
  checkActorClearance,
} from "./stage3d";
export type {
  Vec3,
  Project2DActorOptions,
  Projected2DActor,
  ActorClearanceWarning,
} from "./stage3d";
export {
  CharacterPlane3D,
  MascotPlane3D,
  createCharacterNormalMap,
} from "./CharacterPlane3D";
export type {
  CharacterPlane3DProps,
  MascotPlane3DProps,
  CharacterNormalProfile,
} from "./CharacterPlane3D";
