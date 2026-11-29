// 3D world controller for "The Sunglasses Spy" (unified One-Take "The Big House" Stadium).
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { Kit, V, StadiumRig, buildStadium } from "./build";
import { ctex, cloudHD } from "./paint";
import { LIGHTS, LOOK, LightKey, LightPreset, lightAt, lookAt } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { createCast } from "./cast";
import { FPS, SHOTS, camAt, ShotDef, todAt, lightKeyAt } from "./story";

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
  const [helmet, tvCamera, football, laptop, hoop, cone] = await Promise.all([
    load("sunglasses-spy/models/helmet.glb"),
    load("sunglasses-spy/models/tv_camera.glb"),
    load("sunglasses-spy/models/football.glb"),
    load("sunglasses-spy/models/laptop.glb"),
    load("sunglasses-spy/models/basketball_hoop.glb"),
    load("sunglasses-spy/models/cone.glb"),
  ]);
  const kit: Kit = {};
  if (helmet) kit.helmet = helmet;
  if (tvCamera) kit.tvCamera = tvCamera;
  if (football) kit.football = football;
  if (laptop) kit.laptop = laptop;
  if (hoop) kit.hoop = hoop;
  if (cone) kit.cone = cone;
  return kit;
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
          (0.55 * Math.exp(-((u / 0.25) ** 2)) +
            0.35 * Math.exp(-((u / 0.6) ** 2))) *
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
  private cast: {
    update(id: number, f: number, cam: THREE.PerspectiveCamera): void;
  };
  private hemi: THREE.HemisphereLight;
  private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh;
  private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite;
  private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<LightKey, THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private stadium: StadiumRig;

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
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1;
    this.sky.frustumCulled = false;
    this.sky.layers.set(NOINK);
    R.add(this.sky);

    this.sunDisc = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: discTex(),
        color: new THREE.Color(6.0, 4.4, 2.4),
        fog: false,
        depthWrite: false,
      })
    );
    this.sunHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: haloTex(),
        color: new THREE.Color(1, 1, 1),
        fog: false,
        depthWrite: false,
        depthTest: true,
        transparent: true,
        blending: THREE.AdditiveBlending,
      })
    );
    this.sunDisc.renderOrder = -0.5;
    this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) {
      m.frustumCulled = false;
      m.layers.set(NOINK);
      R.add(m);
    }

    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.radius = 4.5;
    R.add(this.hemi, this.sun, this.sun.target);

    this.cloudMaps = {
      day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)),
      golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)),
      night: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.night.cloud)),
    };
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3,
        d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({
          map: this.cloudMaps.day[i % 4],
          color: new THREE.Color(1.1, 1.1, 1.1),
          transparent: true,
          depthWrite: false,
          fog: false,
        })
      );
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 120 + (i % 4) * 38, Math.sin(a) * d);
      m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK);
      this.clouds.push(m);
      R.add(m);
    }

    this.stadium = buildStadium(R, kit);
    this.cast = createCast(R);
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0,
      fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f),
        x = c.look[0] - c.pos[0],
        z = c.look[2] - c.pos[2],
        n = Math.hypot(x, z) || 1;
      fx += x / n;
      fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1;
    fx /= n;
    fz /= n;
    const az = THREE.MathUtils.degToRad(L.az),
      el = THREE.MathUtils.degToRad(L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az),
      hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(
      hx * Math.cos(el),
      Math.sin(el),
      hz * Math.cos(el)
    ).normalize();
    this.sunCache.set(id, v);
    return v;
  }

  update(
    id: number,
    f: number,
    cam: THREE.PerspectiveCamera,
    scene: THREE.Scene
  ) {
    const t = f / FPS;
    const s = SHOTS[0];
    const tod = todAt(f);
    const L = lightAt(tod);
    const K = lookAt(tod);
    const lightKey = lightKeyAt(f) as LightKey;

    const c = camAt(1, f);
    cam.position.set(...c.pos);
    cam.up.set(0, 1, 0);
    cam.lookAt(...c.look);
    cam.rotateZ(c.roll);
    cam.fov = c.fov;
    cam.near = 0.2;
    cam.far = 1500;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();

    const focus = V(...c.look);
    const dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);

    const sunDir = this.shotSun(1, s, LIGHTS.day);
    this.hemi.color.set(L.sky);
    this.hemi.groundColor.set(L.ground);
    this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol);
    this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 8, 12, 95);
    if (tod >= 0.5) Rr = Math.max(Rr, 28);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220);
    this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr;
    sc.right = Rr;
    sc.top = Rr;
    sc.bottom = -Rr;
    sc.near = 20;
    sc.far = 480;
    sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias;
    this.sun.shadow.normalBias = L.normalBias * (Rr / 12);

    TONE.uLitCol.value.set(...L.lit);
    TONE.uShadeCol.value.set(...L.shade);
    TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert;
    TONE.uSideK.value = L.sideK;
    TONE.uTerm.value = L.term;
    TONE.uBounce.value.set(...K.bounce);
    TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint);
    CHAR.uCharShade.value = L.charShade;
    CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad;
    CHAR.uSideTint.value.set(...L.sideTint);
    if (f >= 1995 && f < 2135) {
      CHAR.uBounceCol.value.set(0.03, 0.11, 0.045);
      CHAR.uBounceDir.value.set(-1.0, 0.15);
    } else {
      CHAR.uBounceCol.value.set(...(L.bounceCol ?? [0, 0, 0]));
      CHAR.uBounceDir.value.set(...(L.bounceDir ?? [1, 0]));
    }

    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);

    untone(L.fog, this.fog.color);
    this.fog.near = L.fogNear;
    this.fog.far = L.fogFar;
    scene.fog = this.fog;
    scene.background = null;

    const showSun = tod < 1.5;
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(
        2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7))
      );
      this.sunHalo.position.copy(this.sunDisc.position);
      this.sunHalo.scale.setScalar(
        2 * 900 * Math.tan(THREE.MathUtils.degToRad(24))
      );
      (this.sunHalo.material as THREE.SpriteMaterial).color
        .set(L.sunDisc)
        .multiplyScalar(1.3);
    }

    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i],
        mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[lightKey][i % 4];
    }

    // ---- Zone Visibility & Animated Props ----
    this.stadium.warGroup.visible = f >= 610 && f <= 1130;
    this.stadium.tvGroup.visible = f >= 1060 && f <= 1370;
    this.stadium.paranoiaGroup.visible = (f >= 1300 && f <= 1640) || f >= 2090;
    this.stadium.gymGroup.visible = f >= 1820 && f <= 2050;
    this.stadium.helmetGroup.visible = f >= 1985 && f <= 2150;

    if (this.stadium.tvGroup.visible) {
      this.stadium.tvTally.visible = Math.floor(t * 4) % 2 === 0;
    }

    if (this.stadium.paranoiaGroup.visible) {
      this.stadium.tarpMesh.rotation.y = Math.sin(t * 4.5) * 0.08;
      this.stadium.tarpMesh.position.y = 1.25 + Math.sin(t * 6) * 0.04;
      this.stadium.boards.forEach((b, idx) => {
        const popStart = 1385 + idx * 32;
        const pop =
          f >= 2090
            ? idx < 2
              ? 1
              : 0.001
            : Math.min(1, Math.max(0.001, (f - popStart) / 10));
        b.scale.setScalar(pop);
        b.position.y = 1.85 + Math.sin(t * 7 + idx * 1.9) * 0.12;
        b.rotation.z = Math.sin(t * 5.2 + idx * 2.1) * 0.11;
      });
    }

    if (this.stadium.helmetGroup.visible) {
      this.stadium.helmetSpin.rotation.y = -0.35 + Math.sin(t * 1.4) * 0.16;
      this.stadium.radioWaves.forEach((w, idx) => {
        const u = (t * 1.3 + idx / 3) % 1;
        const scW = 0.6 + u * 1.1;
        w.scale.set(scW, scW, 1);
        (w.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - u);
      });
    }

    this.stadium.cloudShadow.position.x = Math.sin(t * 0.15) * 6;
    this.stadium.cloudShadow.position.z = -2 + Math.cos(t * 0.12) * 3;
    for (const upd of this.stadium.dustUpdates) upd(t);

    // Staggered stadium crowd camera flashes (deterministic, NOINK)
    this.stadium.crowdFlashes.forEach((sp, idx) => {
      const phase = (f + idx * 19) % 47;
      if (phase < 4) {
        const k = 1 - phase / 4;
        sp.visible = true;
        sp.scale.setScalar(0.35 + k * 0.45);
        (sp.material as THREE.SpriteMaterial).opacity = k * 0.92;
      } else {
        sp.visible = false;
      }
    });

    this.cast.update(id, f, cam);

    return focus;
  }
}
