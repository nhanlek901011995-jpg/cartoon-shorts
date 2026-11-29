// "The Christmas Ban": 71.70 s vertical cartoon short in the 2D-in-3D toon style.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import {
  AbsoluteFill,
  Audio,
  continueRender,
  delayRender,
  getInputProps,
  getRemotionEnvironment,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import {
  BlendFunction,
  BloomEffect,
  EffectComposer as PPComposer,
  EffectPass,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
} from "postprocessing";
import { World, loadKit } from "./world";
import { InkPass, noInkFallback } from "./ink";
import { LensBlur, GrainEffect } from "./lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./grade";
import { Kit } from "./build";
import { TOTAL, FLASH_AT, layersAt, dofAt, lightAtFrame } from "./story";
import { ChristmasBanSubtitles } from "./ChristmasBanSubtitles";

export const CHRISTMAS_BAN_FRAMES = TOTAL;

type PostToggles = { ink: boolean; lens: boolean; pre: boolean; bloom: boolean; grade: boolean; grain: boolean };
const toggles = (): PostToggles => {
  const isRender = getRemotionEnvironment().isRendering;
  return {
    ink: true,
    lens: isRender,
    pre: isRender,
    bloom: true,
    grade: true,
    grain: false,
    ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}),
  };
};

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

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("christmas-ban kit"));
  useEffect(() => {
    loadKit().then((k) => {
      setKit(k);
      continueRender(handle);
    });
  }, [handle]);
  return kit;
};

type Fx = {
  ink: InkPass;
  lens: LensBlur;
  bloom: BloomEffect;
  tone: ToneMappingEffect;
  grade: GradeEffect;
  grain: GrainEffect;
};

const PostChain: React.FC<{ fx: Fx; on: PostToggles; camera: THREE.PerspectiveCamera; scene: THREE.Scene }> = ({
  fx,
  on,
  camera,
  scene,
}) => {
  const { gl } = useThree();
  const composer = useMemo(() => {
    const msaa = getRemotionEnvironment().isRendering ? 4 : 0;
    const c = new PPComposer(gl as THREE.WebGLRenderer, { multisampling: msaa, frameBufferType: THREE.HalfFloatType });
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

  useEffect(
    () => () => {
      composer.dispose();
      (gl as THREE.WebGLRenderer).forceContextLoss();
    },
    [composer, gl],
  );

  const size = useMemo(() => new THREE.Vector2(), []);
  useFrame((_, delta) => {
    (gl as THREE.WebGLRenderer).getDrawingBufferSize(size);
    if (size.x !== composer.inputBuffer.width || size.y !== composer.inputBuffer.height) {
      composer.setSize(size.x, size.y);
    }
    composer.render(delta);
  }, 1);

  return null;
};

const Inner: React.FC<{ id: number; kit: Kit }> = ({ id, kit }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => new World(kit), [kit]);
  const target = useMemo(() => new THREE.Vector3(), []);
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

  useEffect(() => () => fx.ink.dispose(), [fx]);

  const post = useMemo(
    () => <PostChain fx={fx} on={on} camera={camera as THREE.PerspectiveCamera} scene={scene} />,
    [fx, on, camera, scene],
  );

  const cam = camera as THREE.PerspectiveCamera;
  target.copy(world.update(id, f, cam, scene));
  noInkFallback(world.root);

  const d = dofAt(f);
  cam.getWorldDirection(fwd);
  if (d.focus) fpt.set(...d.focus(f));
  else fpt.copy(target);

  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = d.cInf;
  gradeFor(fx.grade, lightAtFrame(id, f));
  fx.grain.seed = f;

  return (
    <>
      <primitive object={world.root} dispose={null} />
      {post}
    </>
  );
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;

const ShotView: React.FC<{ id: number; kit: Kit; alpha: number }> = ({ id, kit, alpha }) => {
  const { width, height } = useVideoConfig();
  const dpr = dprOverride() ?? (getRemotionEnvironment().isRendering ? undefined : 0.65);
  return (
    <AbsoluteFill style={{ opacity: alpha }}>
      <ThreeCanvas
        width={width}
        height={height}
        {...(dpr ? { dpr } : {})}
        shadows
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 40, near: 0.2, far: 1500 }}
      >
        <Inner id={id} kit={kit} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

export const ChristmasBanShort: React.FC = () => {
  const f = useCurrentFrame();
  const kit = useKit();
  if (!kit) return null;
  const input = (getInputProps() as { subtitles?: boolean; subs?: boolean; audio?: string }) ?? {};
  const showSubs = input.subtitles ?? input.subs ?? !getRemotionEnvironment().isRendering;
  const audioSrc = staticFile(input.audio ?? "christmas-ban/mix.wav");
  const flash = f >= FLASH_AT && f < FLASH_AT + 4 ? [1, 0.75, 0.45, 0.2][f - FLASH_AT] : 0;

  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      <Audio src={audioSrc} />
      {f < TOTAL && layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} kit={kit} alpha={l.alpha} />)}
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flash }} />}
      {f < TOTAL && showSubs && <ChristmasBanSubtitles bottom={260} />}
    </AbsoluteFill>
  );
};
