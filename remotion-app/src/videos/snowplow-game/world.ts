// 3D world controller for "The Snowplow Game" (1982 Schaefer Stadium, Foxborough).
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { Kit, V, StadiumRig, buildStadium } from "./build";
import { ctex, cloudHD } from "./paint";
import { LIGHTS, LOOK, LightKey, LightPreset, lightAt, lookAt } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { createCast } from "./cast";
import {
  FPS,
  SHOTS,
  ShotDef,
  camAt,
  todAt,
  lightKeyAt,
  tractorPosAt,
  KICK_SPOT,
  clamp01,
  smooth,
} from "./story";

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
  const [helmet, tvCamera, football, cone, tractor, lawnmower, golfBag, sidelineBench, waterCooler] = await Promise.all([
    load("snowplow-game/models/helmet.glb"),
    load("snowplow-game/models/tv_camera.glb"),
    load("snowplow-game/models/football.glb"),
    load("snowplow-game/models/cone.glb"),
    load("snowplow-game/models/tractor.glb"),
    load("snowplow-game/models/lawnmower.glb"),
    load("snowplow-game/models/golf_bag.glb"),
    load("snowplow-game/models/sideline_bench.glb"),
    load("snowplow-game/models/water_cooler.glb"),
  ]);
  const kit: Kit = {};
  if (helmet) kit.helmet = helmet;
  if (tvCamera) kit.tvCamera = tvCamera;
  if (football) kit.football = football;
  if (cone) kit.cone = cone;
  if (tractor) kit.tractor = tractor;
  if (lawnmower) kit.lawnmower = lawnmower;
  if (golfBag) kit.golfBag = golfBag;
  if (sidelineBench) kit.sidelineBench = sidelineBench;
  if (waterCooler) kit.waterCooler = waterCooler;
  return kit;
};

const discTex = () =>
  ctex("sp_sunDisc", 128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
  });

const haloTex = () =>
  ctex("sp_sunHalo", 256, 256, (g) => {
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
  private sky: THREE.Mesh;
  private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#c8daee", 28, 290);
  private sunDisc: THREE.Sprite;
  private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<LightKey, THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private stadium: StadiumRig;
  private specDummy = new THREE.Object3D();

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
      new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(5.5, 4.4, 2.8), fog: false, depthWrite: false })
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

    this.hemi = new THREE.HemisphereLight("#c4dcfa", "#8392b4", 0.64);
    this.sun = new THREE.DirectionalLight("#eef4ff", 3.35);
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
      const a = (i / 9) * Math.PI * 2 + 0.3;
      const d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.05, 1.05, 1.05), transparent: true, depthWrite: false, fog: false })
      );
      const w = 135 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 120 + (i % 4) * 38, Math.sin(a) * d);
      m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK);
      this.clouds.push(m);
      R.add(m);
    }

    this.stadium = buildStadium(R, kit);
    this.cast = createCast(R, this.stadium.driverSeatMount);
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f);
      const x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n;
      fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1;
    fx /= n;
    fz /= n;
    const az = THREE.MathUtils.degToRad(L.az), el = THREE.MathUtils.degToRad(L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az);
    const hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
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
    CHAR.uBounceCol.value.set(...(L.bounceCol ?? [0, 0, 0]));
    CHAR.uBounceDir.value.set(...(L.bounceDir ?? [1, 0]));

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
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position);
      this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }

    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i];
      const mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[lightKey][i % 4];
    }

    // ---- Tractor & Cleared Green Turf Ribbon ----
    const tr = tractorPosAt(f);
    this.stadium.tractorGroup.position.set(tr.x, 0, tr.z);
    this.stadium.tractorGroup.rotation.y = tr.rotY;
    const hendOnTractor = f < 205 || (f >= 630 && f < 980) || f >= 1430;
    this.stadium.driverLegs3D.visible = hendOnTractor;
    this.stadium.driverArms3D.visible = hendOnTractor;
    this.stadium.driverArms3D.rotation.z = tr.driving ? Math.sin(t * 6.5) * 0.035 : 0;
    this.stadium.tractorGroup.updateMatrixWorld(true);
    this.stadium.brushCyl.rotation.x = tr.brushSpin;
    this.stadium.tractorSpray.visible = tr.driving;
    if (tr.driving) {
      this.stadium.wheels.forEach((w) => { w.rotation.x = t * 9.0; });
      this.stadium.tractorSpray.children.forEach((p, idx) => {
        p.position.y = 0.08 + Math.abs(Math.sin(t * 14 + idx * 1.3)) * 0.22;
      });
    }
    const segCount = Math.floor(clamp01(tr.sweepProgress) * 48);
    this.stadium.clearedArc.geometry.setDrawRange(0, segCount * 6);

    // ---- Scoreboard 0-0 -> 3-0 ----
    const scored = f >= 952;
    this.stadium.sbScreen0.visible = !scored;
    this.stadium.sbScreen3.visible = scored;

    // ---- Football trajectory on 33-yard field goal (f926..972) ----
    if (f < 926) {
      this.stadium.football.visible = f < 205 || f >= 360;
      this.stadium.football.position.set(KICK_SPOT[0], 0.16, KICK_SPOT[2]);
      this.stadium.football.rotation.set(0, 0.25, 0);
    } else if (f < 972) {
      const u = clamp01((f - 926) / 46);
      const y = 0.16 + 5.15 * Math.sin(u * Math.PI * 0.62) + 4.4 * u * 0.35;
      const z = KICK_SPOT[2] + (-13.2 - KICK_SPOT[2]) * u;
      this.stadium.football.visible = true;
      this.stadium.football.position.set(0, y, z);
      this.stadium.football.rotation.set(u * 14, 0, u * 3);
    } else if (f >= 1430) {
      // Held by lonely kicker John Smith on the bench/sideline in Press Scrum
      this.stadium.football.visible = true;
      this.stadium.football.position.set(-0.55, 0.94, 8.62);
      this.stadium.football.rotation.set(0.25, 0.25, 0.22);
    } else {
      this.stadium.football.visible = false;
    }

    // ---- Zone Visibility & Animated Dioramas ----
    this.stadium.golfGroup.visible = f >= 1170 && f <= 1365;
    if (this.stadium.golfGroup.visible) {
      const mu = smooth((f - 1225) / 85);
      this.stadium.mowerGroup.position.x = -1.9 + mu * 3.1;
      const pu = smooth((f - 1242) / 55);
      this.stadium.golfPatch.scale.setScalar(0.06 + 0.94 * pu);
    }

    this.stadium.ruleGroup.visible = f >= 1300 && f <= 1495;
    if (this.stadium.ruleGroup.visible) {
      const dropU = clamp01((f - 1356) / 22);
      const easeDrop = dropU * dropU * dropU;
      this.stadium.plaqueGroup.position.y = f < 1356 ? 3.4 : 3.4 * (1 - easeDrop) + 0.03;
    }

    this.stadium.pressGroup.visible = f >= 1430;

    // ---- 3D Blizzard Snowflakes & Floodlight Dust ----
    this.stadium.updateSnow(t);
    for (const upd of this.stadium.dustUpdates) upd(t);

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

    // ---- 3D Instanced Winter Spectators (shivering -> cheering on sweep & 3-0 FG!) ----
    const cheerBoost = f >= 948 ? 2.4 : f >= 820 ? 1.5 : 0.7;
    const cheerFreq = f >= 948 ? 9.5 : 5.2;
    const specs = this.stadium.crowdSpecs;
    const dm = this.specDummy;
    for (let i = 0; i < specs.length; i++) {
      const sp = specs[i];
      const bob = Math.abs(Math.sin(t * cheerFreq + sp.phase)) * sp.amp * cheerBoost;
      dm.scale.setScalar(sp.sc);
      dm.rotation.set(0, 0, 0);
      dm.position.set(sp.x, sp.y + bob, sp.z);
      dm.updateMatrix();
      this.stadium.crowdBodies.setMatrixAt(i, dm.matrix);

      dm.position.set(sp.x, sp.y + 0.38 * sp.sc + bob, sp.z);
      dm.updateMatrix();
      this.stadium.crowdHeads.setMatrixAt(i, dm.matrix);

      dm.position.set(sp.x, sp.y + 0.42 * sp.sc + bob, sp.z);
      dm.updateMatrix();
      this.stadium.crowdBeanies.setMatrixAt(i, dm.matrix);
    }
    this.stadium.crowdBodies.instanceMatrix.needsUpdate = true;
    this.stadium.crowdHeads.instanceMatrix.needsUpdate = true;
    this.stadium.crowdBeanies.instanceMatrix.needsUpdate = true;

    this.cast.update(id, f, cam);
    return focus;
  }
}
