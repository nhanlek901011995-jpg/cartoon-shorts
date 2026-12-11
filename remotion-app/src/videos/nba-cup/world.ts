// 3D world controller for "NbaCupShort" (NBA Emirates Cup Neon Courts & Las Vegas $500,000).
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { Kit, V, ArenaRig, buildArena } from "./build";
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
  courtModeAt,
  briefcaseAt,
  dunkStateAt,
  clamp01,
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
  const [hoop, tvCamera, laptop, cone, trophy] = await Promise.all([
    load("nba-cup/models/basketball_hoop.glb"),
    load("nba-cup/models/tv_camera.glb"),
    load("nba-cup/models/laptop.glb"),
    load("nba-cup/models/cone.glb"),
    load("nba-cup/models/trophy.glb"),
  ]);
  const kit: Kit = {};
  if (hoop) kit.hoop = hoop;
  if (tvCamera) kit.tvCamera = tvCamera;
  if (laptop) kit.laptop = laptop;
  if (cone) kit.cone = cone;
  if (trophy) kit.trophy = trophy;
  return kit;
};

const discTex = () =>
  ctex("nc_sunDisc", 128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
  });

const haloTex = () =>
  ctex("nc_sunHalo", 256, 256, (g) => {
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
  private fog = new THREE.Fog("#b8d0ec", 35, 320);
  private sunDisc: THREE.Sprite;
  private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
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

    this.hemi = new THREE.HemisphereLight("#b8d6ff", "#7882a4", 0.58);
    this.sun = new THREE.DirectionalLight("#ffebd0", 3.45);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.radius = 4.5;
    R.add(this.hemi, this.sun, this.sun.target);

    this.cloudMaps = {
      day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)),
      golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)),
      night: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.night.cloud)),
    };
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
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

    this.arena = buildArena(R, kit);
    this.cast = createCast(R);
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 6) {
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
    const span = Math.max(8, dist * 0.95);
    this.sun.position.copy(focus).addScaledVector(sunDir, 60);
    this.sun.target.position.copy(focus);
    this.sun.target.updateMatrixWorld();
    const sc = this.sun.shadow.camera;
    sc.left = -span;
    sc.right = span;
    sc.top = span;
    sc.bottom = -span;
    sc.near = 1;
    sc.far = 140;
    sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias;
    this.sun.shadow.normalBias = L.normalBias;

    TONE.uLitCol.value.set(...L.lit);
    TONE.uShadeCol.value.set(...L.shade);
    TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert;
    TONE.uSideK.value = L.sideK;
    TONE.uTerm.value = L.term;
    TONE.uSat.value = K.sat;
    TONE.uBounce.value.set(...K.bounce);

    const cmode = courtModeAt(f);
    // Practical neon-red floor bounce rim onto character ankles/torsos when neon court or red TV is active
    let bounceCol: [number, number, number] = [0, 0, 0];
    let bounceDir: [number, number] = [0, -1];
    if (f >= 1190 && f < 1365) {
      bounceCol = [0.09, 0.015, 0.025];
      bounceDir = [0, 0.4];
    } else if (f >= 1362 && f < 1522) {
      // Cool cyan-white ice-rink bounce from below in Scene 7
      bounceCol = [0.04, 0.16, 0.24];
      bounceDir = [0, -1];
    } else if (cmode === 1) {
      bounceCol = [0.08, 0.012, 0.018];
      bounceDir = [0, -1];
    } else if (f >= 1640) {
      bounceCol = [0.14, 0.10, 0.02];
      bounceDir = [0.5, 0.3];
    }

    CHAR.uCharTint.value.set(...L.charTint);
    CHAR.uCharShade.value = L.charShade;
    CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad;
    CHAR.uSideTint.value.set(...L.sideTint);
    CHAR.uBounceCol.value.set(...bounceCol);
    CHAR.uBounceDir.value.set(...bounceDir);

    untone(L.fog, this.fog.color);
    this.fog.near = L.fogNear;
    this.fog.far = L.fogFar;
    scene.fog = this.fog;

    const u = this.skyMat.uniforms;
    K.sky.c.forEach((col, i) => untone(col, u[`c${i}`].value));
    u.e.value.set(...(K.sky.e.slice(1).map((deg) => THREE.MathUtils.degToRad(deg)) as [number, number, number, number]));
    this.sky.position.copy(cam.position);

    const discOn = false;
    this.sunDisc.visible = discOn;
    this.sunHalo.visible = discOn;
    if (discOn) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(26);
      this.sunHalo.position.copy(cam.position).addScaledVector(sunDir, 899);
      this.sunHalo.scale.setScalar(220);
    }

    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i];
      m.lookAt(cam.position);
      const mat = m.material as THREE.MeshBasicMaterial;
      mat.map = this.cloudMaps[lightKey][i % 4];
      m.visible = false;
      mat.opacity = 0;
    }

    // ---- Reactive Court Surface & Props ----
    this.arena.courtPhong.map = this.arena.courtTexs[cmode];
    this.arena.courtPhong.shininess = cmode === 1 ? 120 : cmode === 2 ? 48 : 60;
    this.arena.courtPhong.specular.set(cmode === 1 ? "#ffdce4" : "#d8c2a6");
    this.arena.courtPhong.needsUpdate = true;

    // Scoreboard state
    let bKey: "nov" | "cup" | "up30" | "vegas" = "cup";
    if (f >= 212 && f < 388) bKey = "nov";
    else if (f >= 995 && f < 1200) bKey = "up30";
    else if (f >= 1640) bKey = "vegas";
    this.arena.boardGroup.visible = f < 1640;
    this.arena.boardMat.map = this.arena.boardTexs[bKey];
    this.arena.boardMat.needsUpdate = true;
    this.arena.southHoopGroup.visible = cam.position.z < 5.0 && (f < 212 || f >= 234);
    this.arena.calGroup.visible = f < 1360;

    // Briefcase visibility & lid open animation (Beat 1 Hook drops at f150 & Beat 4)
    const showCase = (f >= 150 && f < 212) || (f >= 756 && f < 935);
    this.arena.briefcaseGroup.visible = showCase;
    const bc = briefcaseAt(f);
    this.arena.briefcaseGroup.position.set(0, bc.y, 0.15);
    this.arena.briefcaseLid.rotation.x = -bc.open * 1.65;
    this.arena.briefcaseCash.visible = bc.open > 0.04;

    // Center trophy pedestal visible only during Beat 2 Cup Launch (f388..f535)
    this.arena.trophyPedestal.visible = f >= 388 && f < 535;

    // Main orange basketball positions (Beat 3 red-floor camouflage & Beat 4 loose ball dive)
    if (f >= 660 && f < 756) {
      this.arena.mainBall.visible = true;
      this.arena.mainBall.position.set(-3.25, 0.175, -0.25);
    } else if (f >= 932 && f < 1005) {
      const bounce = Math.abs(Math.sin(t * 7)) * 0.22;
      this.arena.mainBall.visible = true;
      this.arena.mainBall.position.set(1.05, 0.175 + bounce, 0.45);
    } else {
      this.arena.mainBall.visible = f < 212;
      this.arena.mainBall.position.set(-0.46, 0.175, 0.92);
    }

    // Dunk ball & rim vibration synchronized 100% with Jaylen's 2-hand dunk (f1060..1125)
    this.arena.dunkBall.visible = f >= 995 && f < 1145;
    const ds = dunkStateAt(f);
    if (this.arena.dunkBall.visible) {
      this.arena.dunkBall.position.set(ds.ballX, ds.ballY, ds.ballZ);
    }
    if (this.arena.northRim) {
      this.arena.northRim.position.y = 2.45 - Math.abs(ds.rimShake) * 0.35;
      this.arena.northRim.rotation.x = ds.rimShake * 1.4;
    }

    // April calendar visible only in Beat 2 sleepy bench
    this.arena.calGroup.visible = f < 392;

    // VIP Lounge TV broadcast glow from camera side (Method A: TV POV onto sofa)
    const tvActive = f >= 1185 && f < 1372;
    const tvBright = f >= 1270;
    this.arena.tvGlowLight.intensity = tvActive ? (tvBright ? 4.2 : 1.0) : 0;

    // Las Vegas PointLight #2 & Beat 1 briefcase spotlight
    if (f >= 152 && f < 212) {
      this.arena.vegasLight.color.set("#ffd980");
      this.arena.vegasLight.position.set(0.0, 2.6, 0.55);
      this.arena.vegasLight.intensity = 4.5;
    } else if (f >= 388 && f < 535) {
      this.arena.vegasLight.color.set("#ffd075");
      this.arena.vegasLight.position.set(0.85, 2.55, 0.45);
      this.arena.vegasLight.intensity = 4.2;
    } else if (f >= 756 && f < 932) {
      this.arena.vegasLight.color.set("#ffd980");
      this.arena.vegasLight.position.set(0.0, 2.5, 0.55);
      this.arena.vegasLight.intensity = 4.2;
    } else if (f >= 1362 && f < 1522) {
      this.arena.vegasLight.color.set("#bfeaff");
      this.arena.vegasLight.position.set(7.4, 3.4, 5.5);
      this.arena.vegasLight.intensity = 4.6;
    } else if (f >= 1640) {
      this.arena.vegasLight.color.set("#ffda85");
      this.arena.vegasLight.position.set(-0.9, 2.8, 12.6);
      this.arena.vegasLight.intensity = 4.4;
    } else {
      this.arena.vegasLight.intensity = 0;
    }

    // Crowd flashes & dust motes
    for (let i = 0; i < this.arena.crowdFlashes.length; i++) {
      const sp = this.arena.crowdFlashes[i];
      const cyc = (f + i * 19) % 48;
      (sp.material as THREE.SpriteMaterial).opacity = cyc < 3 && tod > 0.5 ? (1 - cyc / 3) * 0.85 : 0;
    }
    for (const upd of this.arena.dustUpdates) upd(t);
    this.arena.confettiUpdate(f);
    for (const fp of this.arena.fgProps) fp.mesh.visible = f >= fp.from && f <= fp.to;

    this.cast.update(1, f, cam);
    return focus;
  }
}
