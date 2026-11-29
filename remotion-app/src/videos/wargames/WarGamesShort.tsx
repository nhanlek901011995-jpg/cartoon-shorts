// "WarGames: When Wrestling Turned Into a Mad Max Prison": 66.72 s vertical cartoon short in the 2D-in-3D toon style.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, getInputProps, getRemotionEnvironment, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import { BloomEffect, ToneMappingEffect, ToneMappingMode, BlendFunction, EffectComposer as PPComposer, EffectPass, RenderPass } from "postprocessing";
import { World } from "./world";
import { InkPass, noInkFallback } from "./ink";
import { LensBlur, GrainEffect } from "./lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./grade";
import { TOTAL, FLASH_AT, layersAt, dofAt, beatAt } from "./story";
import { WargamesSubtitles } from "./WargamesSubtitles";

export const WARGAMES_FRAMES = TOTAL;

type PostToggles = { ink: boolean; lens: boolean; pre: boolean; bloom: boolean; grade: boolean; grain: boolean };
const toggles = (): PostToggles => ({
  ink: true,
  lens: true,
  pre: true,
  bloom: true,
  grade: true,
  grain: false,
  ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}),
});

const makeBloom = () => {
  const b = new BloomEffect({
    blendFunction: BlendFunction.ADD,
    intensity: 0.5,
    luminanceThreshold: 1.0,
    luminanceSmoothing: 0.2,
    mipmapBlur: true,
    levels: 6,
    radius: 0.6,
  });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const fwd = new THREE.Vector3();
const fpt = new THREE.Vector3();

type Fx = {
  ink: InkPass;
  lens: LensBlur;
  bloom: BloomEffect;
  tone: ToneMappingEffect;
  grade: GradeEffect;
  grain: GrainEffect;
};

const PostChain: React.FC<{
  fx: Fx;
  on: PostToggles;
  camera: THREE.PerspectiveCamera;
  scene: THREE.Scene;
  onPreRender: (gl: THREE.WebGLRenderer) => void;
}> = ({ fx, on, camera, scene, onPreRender }) => {
  const { gl } = useThree();
  const composer = useMemo(() => {
    const c = new PPComposer(gl as THREE.WebGLRenderer, { multisampling: 4, frameBufferType: THREE.HalfFloatType });
    c.addPass(new RenderPass(scene, camera));
    if (on.ink) c.addPass(fx.ink);
    if (on.lens && on.pre) c.addPass(new EffectPass(camera, fx.lens.pre));
    if (on.lens) c.addPass(new EffectPass(camera, fx.lens.main));
    const merged = [on.bloom ? fx.bloom : null, fx.tone, on.grade ? fx.grade : null].filter(Boolean) as (
      | BloomEffect
      | ToneMappingEffect
      | GradeEffect
    )[];
    c.addPass(new EffectPass(camera, ...merged));
    if (on.grain) c.addPass(new EffectPass(camera, fx.grain));
    return c;
  }, [gl, camera, scene, fx, on]);
  useEffect(() => {
    return () => {
      composer.dispose();
      (gl as THREE.WebGLRenderer).forceContextLoss();
    };
  }, [composer, gl]);
  const size = useMemo(() => new THREE.Vector2(), []);
  useFrame((_, delta) => {
    const renderer = gl as THREE.WebGLRenderer;
    onPreRender(renderer);
    renderer.getDrawingBufferSize(size);
    if (size.x !== composer.inputBuffer.width || size.y !== composer.inputBuffer.height) composer.setSize(size.x, size.y);
    composer.render(delta);
  }, 1);
  return null;
};

const Inner: React.FC<{ id: number }> = ({ id }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => new World(), []);
  const tvRT = useMemo(
    () =>
      new THREE.WebGLRenderTarget(768, 590, {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        type: THREE.HalfFloatType,
      }),
    [],
  );
  const on = useMemo(toggles, []);
  const fx = useMemo(
    () => ({
      ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
      lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
      bloom: makeBloom(),
      tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
      grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
      grain: new GrainEffect({ amount: 0.025, cellPx: 1.5 }),
    }),
    [camera, scene],
  );
  useEffect(() => () => { fx.ink.dispose(); tvRT.dispose(); }, [fx, tvRT]);
  const cam = camera as THREE.PerspectiveCamera;
  const frameRef = React.useRef({ id, f });
  frameRef.current = { id, f };
  const onPreRender = useMemo(
    () => (renderer: THREE.WebGLRenderer) => {
      const cur = frameRef.current;
      world.renderTvFeed(renderer, scene, tvRT, cur.f);
      world.update(cur.id, cur.f, cam, scene);
      noInkFallback(world.root);
    },
    [world, scene, tvRT, cam],
  );
  const post = useMemo(
    () => <PostChain fx={fx} on={on} camera={cam} scene={scene} onPreRender={onPreRender} />,
    [fx, on, cam, scene, onPreRender],
  );
  const target = world.update(id, f, cam, scene);
  noInkFallback(world.root);
  const d = dofAt(f);
  cam.getWorldDirection(fwd);
  if (d.focus) fpt.set(...d.focus(f));
  else fpt.copy(target);
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = d.cInf;
  gradeFor(fx.grade, beatAt(f).light === "golden" ? "golden" : "day");
  fx.grain.seed = f;
  return (
    <>
      <primitive object={world.root} dispose={null} />
      {post}
    </>
  );
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;
const ShotView: React.FC<{ id: number; alpha: number }> = ({ id, alpha }) => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ opacity: alpha }}>
      <ThreeCanvas
        width={width}
        height={height}
        {...(dprOverride() ? { dpr: dprOverride() } : {})}
        shadows
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 40, near: 0.2, far: 1500 }}
      >
        <Inner id={id} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

export const WarGamesShort: React.FC = () => {
  const f = useCurrentFrame();
  const { subtitles, subs } = (getInputProps() as { subtitles?: boolean; subs?: boolean }) ?? {};
  const showSubs = subtitles ?? subs ?? !getRemotionEnvironment().isRendering;
  const flash = f >= FLASH_AT && f < FLASH_AT + 4 ? [1, 0.75, 0.45, 0.2][f - FLASH_AT] : 0;
  return (
    <AbsoluteFill style={{ background: "#0a0e14" }}>
      <Audio src={staticFile("wargames/mix.wav")} />
      {f < TOTAL && layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} alpha={l.alpha} />)}
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flash }} />}
      {f < TOTAL && showSubs && <WargamesSubtitles bottom={260} />}
    </AbsoluteFill>
  );
};
