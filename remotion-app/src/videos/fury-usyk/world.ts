// 3D world for "Fury vs. Usyk II" across three zones:
// 1. Boxing Arena at [0, 0, 0]
// 2. Swimming Pool Zone at POOL_ORIGIN = [40, 0, 0]
// 3. Sealed Room Diorama Zone at DIORAMA_ORIGIN = [80, 0, 0]
import * as THREE from "three";
import {
  Kit,
  V,
  ArenaRig,
  PoolRig,
  DioramaRig,
  buildArena,
  buildPool,
  buildDiorama,
} from "./build";
import { ctex, cloudHD } from "./paint";
import { LIGHTS, LOOK, LightKey, LightPreset, lightAt, lookAt } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { createCast } from "./cast";
import { FPS, SHOTS, DIORAMA_ORIGIN, camAt, ShotDef, clamp01, todAt, lightKeyAt } from "./story";

export const loadKit = (): Promise<Kit> => Promise.resolve({});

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
  private arena: ArenaRig;
  private pool: PoolRig;
  private diorama: DioramaRig;
  private waterBaseY: Float32Array;

  constructor(_kit: Kit) {
    const R = this.root;

    // ---- sky + sun + clouds ----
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

    // ---- 3 zones + cast ----
    this.arena = buildArena(R);
    this.pool = buildPool(R);
    this.diorama = buildDiorama(R);
    this.waterBaseY = new Float32Array(
      this.pool.waterSurface.geometry.attributes.position.array
    );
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

    // ---- camera ----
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

    // ---- light rig ----
    const sunDir = this.shotSun(1, s, LIGHTS.golden);
    this.hemi.color.set(L.sky);
    this.hemi.groundColor.set(L.ground);
    this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol);
    this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95);
    if (tod >= 0.5) Rr = Math.max(Rr, 30);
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

    // ---- sky, fog, sun disc, clouds ----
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

    // ---- Zone 1: Arena $200M golden belts (Shots 2 & 9) ----
    const showBelts = (f >= 200 && f < 317) || f >= 1672;
    this.arena.belts.visible = showBelts;
    if (showBelts) {
      this.arena.belts.children.forEach((b, idx) => {
        b.position.y = 4.4 + Math.sin(t * 2.2 + idx * 1.4) * 0.12;
      });
    }

    // ---- Zone 2: Pool water gentle bob & stopwatch 04:27 -> 04:30 ----
    if (f >= 880 && f <= 1290) {
      this.pool.waterSurface.position.y = 3.2 + Math.sin(t * 2.2) * 0.025;

      const u = clamp01((f - 921) / (1248 - 921));
      const sec = Math.min(30, 27 + Math.floor(u * 4));
      this.pool.stopwatchFace.material = this.pool.stopwatchMats[`04:${sec}`];
    }

    // ---- Zone 3: Diorama V8 truck smoke + calm submarine (runs before & during One-Take flyover into Shot 9) ----
    if (f >= 1360 && f <= 1720) {
      // V8 monster truck idle rumble
      this.diorama.truck.position.y = 0.8 + Math.abs(Math.sin(t * 24)) * 0.015;
      // Sputtering black exhaust smoke puffs
      for (const puff of this.diorama.smokePuffs) {
        const u = (t * 0.75 + puff.phase) % 1;
        const px = DIORAMA_ORIGIN[0] - 1.75 - u * 0.45 + Math.sin(u * 6 + puff.phase * 10) * 0.06;
        const py = 2.25 + u * 0.95;
        const pz = DIORAMA_ORIGIN[2] + (puff.phase > 0.5 ? 0.34 : -0.34) + u * 0.15;
        const sz = 0.25 + u * 0.55;
        puff.m.position.set(px, py, pz);
        puff.m.scale.set(sz, sz, 1);
        puff.m.quaternion.copy(cam.quaternion);
        puff.mat.opacity = 0.88 * (1 - u) ** 1.3;
      }
      // Submarine calm hover & propeller spin
      this.diorama.submarine.position.y = 1.44 + Math.sin(t * 1.8) * 0.04;
      this.diorama.propeller.rotation.x = t * 8;
      for (const bub of this.diorama.bubbles) {
        const u = (t * 0.55 + bub.phase) % 1;
        bub.m.position.set(
          bub.bx + Math.sin(t * 3 + bub.phase * 8) * 0.03,
          1.45 + u * 0.52,
          bub.bz
        );
      }
    }

    // ---- Cast ----
    this.cast.update(id, f, cam);

    return focus;
  }
}
