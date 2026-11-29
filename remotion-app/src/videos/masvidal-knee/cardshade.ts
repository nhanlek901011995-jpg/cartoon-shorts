// Character card shading (lighting.md 9.2 / 9.5). Replaces the flat emissive "pasted-on" look: the card takes the
// scene light colour as a tint, keeps a bright floor where a cast shadow falls on it (charShade ~.86), and gets a soft
// side gradient toward the real sun (head ~charGrad, torso ~bodyGrad) with a lavender far side.
// Contract with WORLD: LFB (sun shadow visibility inside three's light loop) and CHAR (uniforms world.ts updates from
// LIGHTS every frame) come from shade.ts; the sun direction is three's own directional light 0.
// The drawing already carries a painted crescent (toon.ts shadedFill / gradFill), so the shader adds GRAD_K of the
// preset gradient, and the preset tint (measured on WHITE heads) is applied at TINT_K so peach skin stays clean
// (lighting.md 9.1 note: golden ~[1, .88, .76], day ~[1, .97, .96] for peach skin).
import * as THREE from "three";
import { LFB, CHAR } from "./shade";

export const GRAD_K = 5.6;   // head: preset charGrad x5.6, capped at .42 linear for velvety spherical lavender shading
                             // (faces stay bright & clean without clipping flat white)
export const GRAD_KB = 1.95; // torso: preset bodyGrad x1.95 -> ~12-18 % form shade on screen (review round 3)
export const TINT_K = 0.55;

// Card zones in UV (v = 1 at the top of the 600 x 1000 design card): adult chin at y ~420 -> v .58, head centre
// y ~309 -> v .69, head half height ~111 -> .11. Head half width ~118 units -> .2 of the card, torso ~89 -> .15.
const CARD = /* glsl */ `
vec3 tintK = mix( vec3( 1.0 ), uCharTint, uTintK );
tintK /= pow( max( dot( tintK, vec3( 0.2126, 0.7152, 0.0722 ) ), 0.2 ), uNorm );             // same face value day and golden
vec3 outgoingLight = diffuseColor.rgb * tintK;
#if NUM_DIR_LIGHTS > 0
{
  vec3 sunV = directionalLights[ 0 ].direction;                                          // view space, towards the sun
  vec3 upV = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );
  float head = smoothstep( 0.565, 0.6, vMapUv.y );                                        // head zone vs body
  float hw = mix( 0.15, 0.2, head );
  float uu = clamp( ( vMapUv.x - 0.5 ) / hw, -1.0, 1.0 ) * sign( dFdx( vMapUv.x ) + 1e-7 ); // -1..1 screen left..right
  float vv = clamp( mix( ( vMapUv.y - 0.42 ) / 0.15, ( vMapUv.y - 0.69 ) / 0.11, head ), -1.0, 1.0 );
  vec2 l2 = normalize( sunV.xy + vec2( 1e-4, 0.0 ) );
  float t = clamp( dot( vec2( uu, vv ), l2 ), -1.0, 1.0 );                                 // 360-deg projection along 2D light vector
  float r2 = clamp( dot( vec2( uu, vv ), vec2( uu, vv ) ), 0.0, 1.0 );
  float zz = sqrt( max( 0.0, 1.0 - r2 ) );
  vec3 nHead = normalize( vec3( uu, vv, zz ) );
  vec3 l3 = normalize( vec3( l2 * 0.80, 0.60 ) );
  float ndl = dot( nHead, l3 );
  float g = mix( uBodyGrad * uGradKB, min( uGrad * uGradK, 0.42 ), head );
  float r2b = clamp( uu * uu + 0.25 * vv * vv, 0.0, 1.0 );
  float zzb = sqrt( max( 0.0, 1.0 - r2b ) );
  vec3 nBody = normalize( vec3( uu, vv * 0.35, zzb ) );
  float ndlB = dot( nBody, l3 );
  float bodyDark = smoothstep( 0.50, -0.35, ndlB );                                       // 3D capsule torso shadow falloff
  float sphereDark = smoothstep( 0.54, -0.32, ndl );                                       // broad soft spherical 3D shadow falloff
  float dark = mix( bodyDark, sphereDark, head );
  vec3 headTint = mix( uSideTint, vec3( 0.76, 0.72, 0.92 ), 0.65 * head );
  vec3 sideK = mix( vec3( 1.0 ), headTint, dark * clamp( g / max( min( uGrad * uGradK, 0.42 ), 1e-3 ), 0.0, 1.35 ) * 0.94 );
  float top = 1.0 + 0.05 * clamp( ( vMapUv.y - 0.69 ) / 0.11, -1.0, 1.0 ) * clamp( dot( sunV, upV ) * 2.0, 0.0, 1.0 ) * head;
  float lift = 1.0 + 0.04 * smoothstep( 0.0, 0.9, t );
  float luma = dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) );
  float litMask = mix( 0.18, 1.0, smoothstep( 0.04, 0.28, luma ) );
  float headSpec = pow( clamp( ndl, 0.0, 1.0 ), 3.2 ) * head * 0.035 * litMask;
  float headRim = smoothstep( 0.58, 0.96, r2 ) * smoothstep( 0.20, -0.35, ndl ) * head * 0.08 * litMask;
  float bodyRim = ( 1.0 - head ) * step( 0.27, vMapUv.y ) * smoothstep( 0.55, 0.94, r2b ) * smoothstep( 0.20, -0.35, ndlB ) * 0.065 * litMask;
  vec2 b2 = normalize( uBounceDir + vec2( 1e-4, 0.0 ) );
  vec3 nSurf = normalize( mix( nBody, nHead, head ) );
  float bRim = smoothstep( 0.25, 0.92, dot( nSurf.xy, b2 ) ) * smoothstep( 0.35, 0.96, mix( r2b, r2, head ) ) * step( 0.27, vMapUv.y ) * litMask;
  vec3 castK = mix( uSideTint * uCharShade, vec3( 1.0 ), sunVis );
  outgoingLight *= castK * ( 1.0 - g * dark ) * sideK * top * lift * uGain;
  outgoingLight += vec3( 0.98, 0.99, 1.0 ) * headSpec + vec3( 0.86, 0.88, 1.0 ) * ( headRim + bodyRim ) + uBounceCol * bRim;
  #ifdef USE_MAP
  {
    // INNER warm rim, golden only: the outermost ~2 px (at 1080 wide) of the HEAD skin / TORSO silhouette on the
    // sun-facing edge. No offset copy: we only test whether the next pixels toward the sun are outside the card.
    // Hats, legs, rifles and other thin parts are skipped (inner sample must be skin, or torso at least ~40 units thick).
    float warm = smoothstep( 0.2, 0.4, 1.0 - uCharTint.b );
    float sl = length( sunV.xy );
    vec2 d2 = sunV.xy / max( sl, 1e-4 );
    vec2 duv = 2.0 * uPx * ( d2.x * dFdx( vMapUv ) + d2.y * dFdy( vMapUv ) );
    float edge = step( texture2D( map, vMapUv + duv ).a, 0.5 );
    vec2 dirU = normalize( duv + vec2( 1e-9 ) );
    vec4 c1 = texture2D( map, vMapUv - dirU * vec2( 0.027, 0.016 ) );   // ~16 design units inward (past the ink line)
    vec4 c2 = texture2D( map, vMapUv - dirU * vec2( 0.067, 0.04 ) );    // ~40 units inward: thick parts only
    float skin = step( 0.5, c1.a ) * step( 0.3, c1.r ) * step( c1.b + 0.12, c1.r ) * step( c1.g, c1.r + 0.02 );
    float torso = step( 0.27, vMapUv.y ) * step( vMapUv.y, 0.57 ) * step( 0.5, c1.a ) * step( 0.5, c2.a ) * step( 0.04, max( c1.r, max( c1.g, c1.b ) ) );
    float rim = warm * smoothstep( 0.1, 0.4, sl ) * edge * max( skin * head, torso ) * mix( 0.6, 1.0, sunVis );
    float dayEdge = ( 1.0 - warm ) * smoothstep( 0.1, 0.4, sl ) * edge * torso * mix( 0.35, 1.0, sunVis );
    float daySheen = ( 1.0 - warm ) * ( 1.0 - head ) * step( 0.27, vMapUv.y ) * smoothstep( 0.25, 0.85, t ) * mix( 0.25, 1.0, sunVis ) * 0.045 * litMask;
    outgoingLight += vec3( 0.95, 0.52, 0.16 ) * rim + vec3( 0.95, 0.97, 1.0 ) * ( dayEdge * 0.28 + daySheen );
  }
  #endif
}
#endif
`;

const DECL = "#include <common>\nuniform vec3 uCharTint; uniform float uCharShade; uniform float uGrad; uniform float uBodyGrad; uniform vec3 uSideTint;"
  + " uniform vec3 uBounceCol; uniform vec2 uBounceDir;"
  + " uniform float uGradK; uniform float uGradKB; uniform float uTintK; uniform float uNorm; uniform float uGain; uniform float uPx;";
/** card-only constants (not per light): gradient share, tint share, overall gain (calibrated: faces ~.93 V) */
export const CARD_K = { uGradK: { value: GRAD_K }, uGradKB: { value: GRAD_KB }, uTintK: { value: TINT_K }, uNorm: { value: 0.7 }, uGain: { value: 0.985 }, uPx: { value: 0.5 } }; // uPx = render height / 1920 (set per draw in cast.ts)

/** MeshLambertMaterial -> lit card: no emissive, scene tint, bright floor, side gradient toward the sun. */
export function cardShade(m: THREE.MeshLambertMaterial) {
  m.emissive.set(0x000000); m.emissiveIntensity = 0; m.emissiveMap = null;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, CHAR, CARD_K);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", DECL)
      .replace("#include <lights_fragment_begin>", "float sunVis = 1.0;\n" + LFB)
      .replace("vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;", CARD);
  };
  m.customProgramCacheKey = () => "card13";
  return m;
}

/** ground contact blob: multiplies what is already drawn (the ground); drawn after the ground and before the cards */
export const blobMaterial = (map: THREE.Texture) => new THREE.MeshBasicMaterial({
  map, transparent: false, depthWrite: false, fog: false, toneMapped: false,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor,
  polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide,
});
