// 3D world controller for "MasvidalKneeShort" (T-Mobile Arena Las Vegas + ATT Gym + Physics Diorama).
import * as THREE from "three";
import { staticFile } from "remotion";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Kit, V, ArenaRig, buildArena } from "./build";
import { ctex, cloudHD } from "./paint";
import { LIGHTS, LOOK, LightKey, LightPreset, lightAt, lookAt } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { createCast } from "./cast";
import { FPS, camAt, todAt, lightKeyAt } from "./story";

export const loadKit = async (): Promise<Kit> => {
  const loader = new GLTFLoader();
  const load = async (path: string) => {
    try {
      const g = await loader.loadAsync(staticFile(path));
      return g.scene;
    } catch {
      return undefined;
    }
  };
  const [tvCamera, laptop, cone, punchingBag, practiceDummy, dumbbell, stool] = await Promise.all([
    load("masvidal-knee/models/tv_camera.glb"),
    load("masvidal-knee/models/laptop.glb"),
    load("masvidal-knee/models/cone.glb"),
    load("masvidal-knee/models/punching_bag.glb"),
    load("masvidal-knee/models/practice_dummy.glb"),
    load("masvidal-knee/models/dumbbell.glb"),
    load("masvidal-knee/models/stool.glb"),
  ]);
  return { tvCamera, laptop, cone, punchingBag, practiceDummy, dumbbell, stool };
};

const discTex = () =>
  ctex("sunDisc", 128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
  });

const haloTex = () =>
  ctex("sunHalo", 256, 256, (g) => {
    const im = g.createImageData(256, 256);
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 256; x++) {
        const u = Math.hypot(x - 127.5, y - 127.5) / 128;
        const a =
          (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) *
          (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
        const i = (y * 256 + x) * 4;
        im.data[i] = im.data[i + 1] = im.data[i + 2] = 255;
        im.data[i + 3] = Math.round(255 * Math.min(1, a));
      }
    }
    g.putImageData(im, 0, 0);
  });

export class World {
  root = new THREE.Group();
  private cast: { update(id: number, f: number, cam: THREE.PerspectiveCamera): void };
  private hemi: THREE.HemisphereLight;
  private sun: THREE.DirectionalLight;
  private arenaSpot: THREE.PointLight;
  private sky: THREE.Mesh;
  private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#16243f", 24, 220);
  private sunDisc: THREE.Sprite;
  private sunHalo: THREE.Sprite;
  private cloudMaps: Record<LightKey, THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private arena: ArenaRig;

  constructor(kit: Kit) {
    const R = this.root;

    this.skyMat = new THREE.ShaderMaterial({
      uniforms: {
        c0: { value: new THREE.Color() },
        c1: { value: new THREE.Color() },
        c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() },
        c4: { value: new THREE.Color() },
        e: { value: new THREE.Vector4() },
      },
      vertexShader:
        "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), this.skyMat);
    this.sky.renderOrder = -1;
    this.sky.frustumCulled = false;
    this.sky.layers.set(NOINK);
    R.add(this.sky);

    this.sunDisc = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(5, 4, 2.5), fog: false, depthWrite: false })
    );
    this.sunHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: haloTex(),
        color: new THREE.Color(1, 1, 1),
        fog: false,
        depthWrite: false,
        transparent: true,
        blending: THREE.AdditiveBlending,
      })
    );
    for (const m of [this.sunDisc, this.sunHalo]) {
      m.frustumCulled = false;
      m.layers.set(NOINK);
      R.add(m);
    }

    this.cloudMaps = {
      day: [cloudHD("day", LOOK.day.cloud)],
      golden: [cloudHD("golden", LOOK.golden.cloud)],
      night: [cloudHD("night", LOOK.night.cloud)],
    };
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const cm = new THREE.Mesh(
        new THREE.PlaneGeometry(55, 22),
        new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[0], transparent: true, opacity: 0.3, depthWrite: false, fog: true })
      );
      cm.position.set(Math.sin(a) * 140, 38 + (i % 2) * 14, Math.cos(a) * 140);
      cm.lookAt(0, cm.position.y, 0);
      cm.layers.set(NOINK);
      R.add(cm);
      this.clouds.push(cm);
    }

    this.arena = buildArena(R, kit);

    this.hemi = new THREE.HemisphereLight("#9cbef2", "#3b425c", 0.62);
    this.sun = new THREE.DirectionalLight("#fff2dc", 3.35);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.near = 2;
    this.sun.shadow.camera.far = 48;
    const d = 14;
    this.sun.shadow.camera.left = -d;
    this.sun.shadow.camera.right = d;
    this.sun.shadow.camera.top = d;
    this.sun.shadow.camera.bottom = -d;
    this.sun.shadow.radius = 4.5;
    this.sun.shadow.bias = -0.0015;
    this.sun.shadow.normalBias = 0.045;
    R.add(this.hemi, this.sun, this.sun.target);

    // 1 non-shadow warm overhead arena practical PointLight
    this.arenaSpot = new THREE.PointLight("#ffebd2", 16, 20, 1.5);
    this.arenaSpot.position.set(0, 5.2, 0);
    this.arenaSpot.castShadow = false;
    R.add(this.arenaSpot);

    this.cast = createCast(R);
  }

  private applyLight(L: LightPreset, W: ReturnType<typeof lookAt>, lightKey: LightKey) {
    TONE.uLitCol.value.set(...L.lit);
    TONE.uShadeCol.value.set(...L.shade);
    TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert;
    TONE.uSideK.value = L.sideK;
    TONE.uTerm.value = L.term;
    TONE.uBounce.value.set(...W.bounce);
    TONE.uSat.value = W.sat;

    CHAR.uCharTint.value.set(...L.charTint);
    CHAR.uCharShade.value = L.charShade;
    CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad;
    CHAR.uSideTint.value.set(...L.sideTint);
    CHAR.uBounceCol.value.set(...(L.bounceCol ?? [0, 0, 0]));
    CHAR.uBounceDir.value.set(...(L.bounceDir ?? [1, 0]));

    this.sun.color.set(L.sunCol);
    this.sun.intensity = L.sunI;
    this.hemi.color.set(L.sky);
    this.hemi.groundColor.set(L.ground);
    this.hemi.intensity = L.hemiI;
    this.sun.shadow.bias = L.bias;
    this.sun.shadow.normalBias = L.normalBias;

    untone(L.fog, this.fog.color);
    this.fog.near = L.fogNear;
    this.fog.far = L.fogFar;

    const u = this.skyMat.uniforms;
    const stops = W.sky.c;
    const keys = [u.c0, u.c1, u.c2, u.c3, u.c4];
    for (let i = 0; i < 5; i++) {
      untone(stops[i], keys[i].value as THREE.Color);
    }
    (u.e.value as THREE.Vector4).set(
      (W.sky.e[1] * Math.PI) / 180,
      (W.sky.e[2] * Math.PI) / 180,
      (W.sky.e[3] * Math.PI) / 180,
      (W.sky.e[4] * Math.PI) / 180
    );

    const hasSun = L.sunDisc !== "#000000";
    this.sunDisc.visible = hasSun;
    this.sunHalo.visible = hasSun;
    for (const cm of this.clouds) {
      (cm.material as THREE.MeshBasicMaterial).map = this.cloudMaps[lightKey][0];
    }
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene): THREE.Vector3 {
    const c = camAt(id, f);
    cam.position.set(...c.pos);
    cam.fov = c.fov;
    cam.lookAt(...c.look);
    cam.rotateZ(c.roll);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    cam.layers.enable(NOINK);

    const tod = todAt(f);
    const L = lightAt(tod);
    const W = lookAt(tod);
    const lk = lightKeyAt(f);
    this.applyLight(L, W, lk);
    scene.fog = this.fog;

    // Anchor sun relative to active zone target so shadows stay crisp across all 3 zones
    const az = (L.az * Math.PI) / 180;
    const el = (L.el * Math.PI) / 180;
    const sunDir = V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).normalize();
    this.sun.target.position.set(c.look[0], 0, c.look[2]);
    this.sun.position.copy(this.sun.target.position).addScaledVector(sunDir, 22);
    this.sun.target.updateMatrixWorld();

    this.sky.position.copy(cam.position);
    this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 400);
    this.sunHalo.position.copy(this.sunDisc.position);

    this.arena.update(f);
    this.cast.update(id, f, cam);

    // Subtle arena spotlight pulse at KO
    this.arenaSpot.intensity = f >= 821 && f < 915 ? 24 : 16;

    return V(...c.look);
  }
}
