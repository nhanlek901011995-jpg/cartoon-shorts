// 3D world, sky shader, fog, camera-relative sun, and 6-stage sets for "The Christmas Ban" (2151 frames @ 30 fps).
import * as THREE from "three";
import { TOTAL, SHOTS, camAt, V3, ShotDef, Light, smooth, clamp01, FOREGROUND } from "./story";
import { LIGHTS, LOOK, LightKey, LightPreset, lightAt, lookAt } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import {
  Kit,
  V,
  lam,
  twoToneMat,
  unlitMat,
  makeGround,
  makeSignPost,
  makeColonialHouse,
  makeShopfront,
  makePodium,
  makeTable,
  makePlumPudding,
  makeLectern,
  makeBarrel,
  makeMug,
  makeStoneArch,
  makeOverturnedCart,
  makeBalustrade,
  makeBanner,
  makeLantern,
  makePie,
  makePineTree,
  makeKitchenSet,
  batchStaticGroup,
} from "./build";
import {
  rep,
  ctex,
  facadeHD,
  roofHD,
  planksHD,
  cloudHD,
  snowGroundHD,
  cobbleSnowHD,
  colonialBrickHD,
  darkTimberHD,
  stoneArchHD,
  noChristmasSignHD,
  ordinance1647HD,
  repealed1681SealHD,
  fineTicketHD,
  biblePageHD,
  plumPuddingHD,
  roastMeatHD,
  hollyWreathHD,
  bannerRoyalHD,
  water,
} from "./paint";
import { Pen } from "./toon";

const FPS = 30;
void TOTAL;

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
          (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) *
          (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
        const i = (y * 256 + x) * 4;
        im.data[i] = im.data[i + 1] = im.data[i + 2] = 255;
        im.data[i + 3] = Math.round(255 * Math.min(1, a));
      }
    }
    g.putImageData(im, 0, 0);
  });

const steamTex = () =>
  ctex("steamPuff", 128, 128, (g) => {
    const p = new Pen(g);
    p.ell(64, 64, 42, 36, "rgba(255,255,255,0.65)", 0);
    p.ell(50, 52, 28, 24, "rgba(255,255,255,0.45)", 0);
  });

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight;
  private sun: THREE.DirectionalLight;
  private cellarLight: THREE.PointLight;
  private sky: THREE.Mesh;
  private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#b8d0ec", 25, 300);
  private sunDisc: THREE.Sprite;
  private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<LightKey, THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private fgs: { o: THREE.Object3D; a: number; b: number }[] = [];

  // 6 Stages
  private stage1 = new THREE.Group();
  private stage2 = new THREE.Group();
  private stage3 = new THREE.Group();
  private stage4 = new THREE.Group();
  private stage5 = new THREE.Group();
  private stage6 = new THREE.Group();

  // Dynamic beat props
  private podium!: THREE.Group;
  private repealedSeal!: THREE.Mesh;
  private feastTable!: THREE.Group;
  private steamPuffs: { m: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }[] = [];
  private fineTicket!: THREE.Mesh;
  private kitchenPudding!: THREE.Group;

  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4();
  private v = new THREE.Vector3();
  private sph = new THREE.Sphere();

  constructor(_kit: Kit) {
    const R = this.root;

    // ---- sky + lights ----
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
      new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }),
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
      }),
    );
    this.sunDisc.renderOrder = -0.5;
    this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) {
      m.frustumCulled = false;
      m.layers.set(NOINK);
      R.add(m);
    }

    this.hemi = new THREE.HemisphereLight("#dcecff", "#b49a78", 0.55);
    this.sun = new THREE.DirectionalLight("#fff3e0", 2.8);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.cellarLight = new THREE.PointLight("#ffaa48", 0, 10, 1.5);
    this.cellarLight.position.set(-11.0, 1.8, 0.5);
    R.add(this.hemi, this.sun, this.sun.target, this.cellarLight);

    this.cloudMaps = {
      day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)),
      golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)),
      night: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.night.cloud)),
    };
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.3;
      const d = 580 + (i % 3) * 50;
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({
          map: this.cloudMaps.day[i % 4],
          color: new THREE.Color(1.05, 1.05, 1.05),
          transparent: true,
          depthWrite: false,
          fog: false,
        }),
      );
      const w = 130 + (i % 4) * 28;
      m.position.set(Math.cos(a) * d, 120 + (i % 4) * 35, Math.sin(a) * d);
      m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK);
      this.clouds.push(m);
      R.add(m);
    }

    // ---- shared materials ----
    const snowMat = lam("snowGround", () => ({ map: rep(snowGroundHD(), 6, 6) }));
    const snowCapMat = twoToneMat({ color: "#edf3fc" });
    const cobbleMat = lam("cobbleSnow", () => ({ map: rep(cobbleSnowHD(), 5, 5) }));
    const brickMat = lam("colonialBrick", () => ({ map: rep(colonialBrickHD(), 2, 2) }));
    const stoneMat = lam("stoneArch", () => ({ map: rep(stoneArchHD(), 2, 2) }));
    const woodMat = lam("oakWood", () => ({ map: rep(planksHD(), 2, 2), color: "#9e724a" }));
    const darkWoodMat = lam("darkTimber", () => ({ map: rep(darkTimberHD(), 2, 2) }));
    const ironMat = twoTone(new THREE.MeshPhongMaterial({ color: "#2d323c", specular: "#7c828e", shininess: 40 }), 0.15);
    const pewterMat = twoTone(new THREE.MeshPhongMaterial({ color: "#8c939c", specular: "#c8ccd4", shininess: 50 }), 0.15);
    const goldMat = twoTone(new THREE.MeshPhongMaterial({ color: "#d8a832", specular: "#fff0b0", shininess: 65 }), 0.15);
    const roofSlateMat = lam("roofSlate", () => ({ map: rep(roofHD("#5e6878"), 2, 2) }));
    const roofTileMat = lam("roofTile", () => ({ map: rep(roofHD("#9b553c"), 2, 2) }));
    const pineMat = twoToneMat({ color: "#2d5e3a" });
    const trunkMat = twoToneMat({ color: "#5c3b24" });

    const timberWallA = lam("colTimberA", () => ({
      map: facadeHD("colA", 4.5, 4.2, { wall: "#e2d5be", shutter: "#3f5842", door: true, timber: true }),
    }));
    const timberWallB = lam("colTimberB", () => ({
      map: facadeHD("colB", 4.0, 3.8, { wall: "#d7c3a3", shutter: "#485268", timber: true }),
    }));
    const londonWall = lam("lonBrick", () => ({
      map: facadeHD("lonBrick", 4.5, 4.4, { wall: "#b5543c", shutter: "#2f3d33", door: true, brick: true }),
    }));

    // Two cohesive districts separated by the Atlantic Strait (x = 11..21) — zero void, zero overlapping planes
    const bostonSnow = makeGround(27, 44, snowMat, 0, -2);
    bostonSnow.position.set(-2.5, 0, -2);
    const englandSnow = makeGround(32, 44, snowMat, 0, -2);
    englandSnow.position.set(37.0, 0, -2);
    const atlanticMat = lam("atlanticWater", () => ({ map: rep(water(), 4, 8), color: "#3d82c4" }));
    const atlantic = makeGround(10, 44, atlanticMat, 0.015, -2);
    atlantic.position.set(16, 0, -2);
    R.add(bostonSnow, englandSnow, atlantic);

    // Wooden harbor piers flanking the Atlantic Strait (x = 11.0 Boston, x = 21.0 England)
    for (const px of [11.0, 21.0]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.45, 22), woodMat);
      pier.position.set(px, 0.22, -1);
      pier.receiveShadow = true;
      R.add(pier);
    }

    // Distant pine tree line along both districts
    for (const tx of [-12, -5, 4, 9.5, 22.5, 29, 36.5, 43, 49.5]) {
      const tree = makePineTree(pineMat, snowCapMat, trunkMat, 0.95 + ((Math.abs(tx) * 7) % 3) * 0.1);
      tree.position.set(tx, 0, -8.5);
      R.add(tree);
    }

    // ============================================================================
    // STAGE 1 — Boston Square (0, 0, 0)
    // ============================================================================
    this.stage1.position.set(0, 0, 0);
    this.stage1.add(makeGround(9, 14, cobbleMat, 0.025, -1));

    // Timber colonial houses at z = -3.5..-5 and x = -4.5, +4.5
    const h1 = makeColonialHouse(4.2, 4.2, 3.2, timberWallA, roofSlateMat, snowCapMat, brickMat);
    h1.position.set(-2.4, 0, -4.4);
    const h2 = makeColonialHouse(3.8, 3.8, 3.0, timberWallB, roofTileMat, snowCapMat, brickMat);
    h2.position.set(2.2, 0, -4.6);
    const hL = makeColonialHouse(3.6, 4.0, 4.2, timberWallB, roofSlateMat, snowCapMat, brickMat);
    hL.position.set(-4.5, 0, -1.2);
    hL.rotation.y = Math.PI / 2;
    const hR = makeColonialHouse(3.6, 4.2, 4.2, timberWallA, roofTileMat, snowCapMat, brickMat);
    hR.position.set(5.8, 0, -4.5);
    this.stage1.add(h1, h2, hL, hR);

    // Open shopfront on right at (2.0, 0, -1.5)
    const shop1 = makeShopfront(2.6, 3.2, 2.2, timberWallA, woodMat, roofTileMat, snowCapMat);
    shop1.position.set(2.0, 0, -1.5);
    shop1.rotation.y = -0.35;
    this.stage1.add(shop1);

    // Wooden town post at (0, 0, 0) with unlit NO CHRISTMAS sign (y=1.5..2.3, facing +z)
    const townSign = makeSignPost(noChristmasSignHD(), 1.28, 0.8, 1.9, woodMat, ironMat, false);
    townSign.position.set(0, 0, 0);
    this.stage1.add(townSign);

    // 1681 REPEALED red/gold seal (Shot 9 f1850+)
    this.repealedSeal = new THREE.Mesh(
      new THREE.PlaneGeometry(0.76, 0.76),
      unlitMat(repealed1681SealHD(), true),
    );
    this.repealedSeal.position.set(0, 1.9, 0.085);
    this.repealedSeal.layers.set(NOINK);
    this.repealedSeal.visible = false;
    this.stage1.add(this.repealedSeal);

    // Shot 7b (f1256-1356): wooden magistrate podium at (0, 0, 0.96) in front of Magistrate (0, 0, 0.70)
    this.podium = makePodium(woodMat, goldMat);
    this.podium.position.set(0, 0, 0.96);
    this.podium.visible = false;
    this.stage1.add(this.podium);

    // Shot 9 (f1784-2151): cozy foreground wooden table at (0.4, 0, 1.3) with 3D steaming plum pudding
    this.feastTable = new THREE.Group();
    this.feastTable.position.set(0.4, 0, 1.3);
    this.feastTable.add(makeTable(woodMat, 1.15, 0.78, 0.74));
    const pudding = makePlumPudding(plumPuddingHD(), pewterMat);
    pudding.position.set(0, 0.74, 0);
    this.feastTable.add(pudding);

    const sTex = steamTex();
    for (let i = 0; i < 4; i++) {
      const mat = new THREE.MeshBasicMaterial({ map: sTex, transparent: true, depthWrite: false, opacity: 0.6 });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.24), mat);
      m.layers.set(NOINK);
      m.position.set(0, 0.98, 0);
      this.feastTable.add(m);
      this.steamPuffs.push({ m, mat, phase: i / 4 });
    }
    this.feastTable.visible = false;
    this.stage1.add(this.feastTable);

    for (const [tx, tz, sc] of [[-3.8, -2.8, 0.95], [3.6, -3.1, 0.85], [-4.8, 2.2, 1.05]] as const) {
      const tree = makePineTree(pineMat, snowCapMat, trunkMat, sc);
      tree.position.set(tx, 0, tz);
      this.stage1.add(tree);
    }
    R.add(this.stage1);

    // ============================================================================
    // STAGE 2 — Bible vs. Tavern (6.5, 0, 0) — eastern edge of Boston before Atlantic
    // ============================================================================
    this.stage2.position.set(6.5, 0, 0);
    this.stage2.add(makeGround(10, 10, cobbleMat, 0.025, 0));

    // Background buildings
    const s2HouseL = makeColonialHouse(4.0, 4.0, 3.0, timberWallA, roofSlateMat, snowCapMat, brickMat);
    s2HouseL.position.set(-2.6, 0, -4.5);
    const s2HouseR = makeColonialHouse(4.0, 4.0, 3.0, timberWallB, roofTileMat, snowCapMat, brickMat);
    s2HouseR.position.set(2.6, 0, -4.5);
    this.stage2.add(s2HouseL, s2HouseR);

    // Left (18.6, 0, 0 -> local -1.4, 0, 0): wooden lectern with large open Bible
    const lectern = makeLectern(woodMat, biblePageHD());
    lectern.position.set(-1.4, 0, 0);
    this.stage2.add(lectern);

    // Right (21.4, 0, 0 -> local +1.4, 0, 0): tavern barrels, wooden table, mugs
    const tavernTable = makeTable(woodMat, 1.15, 0.78, 0.74);
    tavernTable.position.set(1.4, 0, 0);
    this.stage2.add(tavernTable);
    for (const [mx, mz] of [[1.18, 0.08], [1.62, -0.06]] as const) {
      const mug = makeMug(woodMat);
      mug.position.set(mx, 0.74, mz);
      this.stage2.add(mug);
    }
    for (const [bx, bz] of [[2.25, -0.4], [2.45, 0.35], [1.95, -0.85]] as const) {
      const barrel = makeBarrel(woodMat, ironMat);
      barrel.position.set(bx, 0, bz);
      this.stage2.add(barrel);
    }
    R.add(this.stage2);

    // ============================================================================
    // STAGE 3 — London Street (25, 0, 0) — England District
    // ============================================================================
    this.stage3.position.set(25, 0, 0);
    const lonCobble = makeGround(10.7, 22, cobbleMat, 0.025, -2);
    lonCobble.position.x = 1.65;
    this.stage3.add(lonCobble);

    const lonL = makeColonialHouse(3.8, 4.6, 3.0, londonWall, roofSlateMat, snowCapMat, brickMat);
    lonL.position.set(-2.2, 0, -4.4);
    const lonBack = makeColonialHouse(4.8, 4.8, 3.0, londonWall, roofSlateMat, snowCapMat, brickMat);
    lonBack.position.set(1.8, 0, -5.0);
    this.stage3.add(lonL, lonBack);

    // Open-front London Kitchen at local (5.0, 0, -0.8) -> world (30.0, 0, -0.8), clear of lonShop (24.8..27.6)
    const kitchen = makeKitchenSet(brickMat, woodMat, darkWoodMat, pewterMat, roastMeatHD(), plumPuddingHD());
    kitchen.group.position.set(5.0, 0, -0.8);
    this.kitchenPudding = kitchen.pudding;
    this.stage3.add(kitchen.group);

    // Shopfront at local (1.2, 0, -2.0) -> world (26.2, 0, -2.0)
    const lonShop = makeShopfront(2.8, 3.4, 2.2, londonWall, woodMat, roofTileMat, snowCapMat, hollyWreathHD());
    lonShop.position.set(1.2, 0, -2.0);
    this.stage3.add(lonShop);

    // Wooden post at local (-1.4, 0, 0.2) -> world (23.6, 0, 0.2) with ORDINANCE 1647 notice
    const ordPost = makeSignPost(ordinance1647HD(), 0.78, 0.98, 1.75, woodMat, ironMat, false);
    ordPost.position.set(-1.4, 0, 0.2);
    this.stage3.add(ordPost);
    R.add(this.stage3);

    // ============================================================================
    // STAGE 4 — Canterbury Gate (36.5, 0, 0) — down the same English street
    // ============================================================================
    this.stage4.position.set(36.5, 0, 0);
    const cantCobble = makeGround(9.2, 16, cobbleMat, 0.025, -1);
    cantCobble.position.x = 0.1;
    this.stage4.add(cantCobble);

    const arch = makeStoneArch(stoneMat, snowCapMat);
    arch.position.set(0, 0, -2.5);
    this.stage4.add(arch);

    for (const wx of [-3.65, 3.65]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.4, 1.1), stoneMat);
      wall.position.set(wx, 1.7, -2.5);
      wall.castShadow = true; wall.receiveShadow = true;
      this.stage4.add(wall);
    }

    const cantBackL = makeColonialHouse(3.8, 4.2, 3.0, londonWall, roofSlateMat, snowCapMat, brickMat);
    cantBackL.position.set(-2.1, 0, -5.8);
    const cantBackR = makeColonialHouse(3.8, 4.4, 3.0, timberWallB, roofTileMat, snowCapMat, brickMat);
    cantBackR.position.set(2.1, 0, -6.0);
    this.stage4.add(cantBackL, cantBackR);

    const cart = makeOverturnedCart(woodMat, ironMat);
    cart.position.set(0, 0, -0.55);
    cart.scale.set(0.85, 0.85, 0.85);
    this.stage4.add(cart);
    R.add(this.stage4);

    // ============================================================================
    // STAGE 5 — King's Return (46.0, 0, 0) — royal end of English street
    // ============================================================================
    this.stage5.position.set(46.0, 0, 0);
    this.stage5.add(makeGround(9.6, 20, stoneMat, 0.025, -2));
    const carpetMat = twoToneMat({ color: "#9c1e26" });
    this.stage5.add(makeGround(2.8, 12, carpetMat, 0.045, -1));

    const balBack = makeBalustrade(stoneMat, 9.5);
    balBack.position.set(0, 0, -3.5);
    this.stage5.add(balBack);

    const bTex = bannerRoyalHD();
    for (const [bx, bz] of [[-2.6, -2.8], [2.6, -2.8], [-3.4, -0.5], [3.4, -0.5]] as const) {
      const banner = makeBanner(bTex, woodMat, goldMat);
      banner.position.set(bx, 0, bz);
      this.stage5.add(banner);
    }
    R.add(this.stage5);

    // ============================================================================
    // STAGE 6 — Boston Workshop/Cellar (-10, 0, 0) — beside Boston Square
    // ============================================================================
    this.stage6.position.set(-10, 0, 0);
    this.stage6.add(makeGround(5.2, 8.2, darkWoodMat, 0.03, 0));

    // Dark timber interior walls (z=-2.5, x=97.5, 102.5 -> local x=-2.5, +2.5)
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(6.0, 4.2, 0.25), darkWoodMat);
    backWall.position.set(0, 2.1, -2.5);
    backWall.receiveShadow = true;
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 4.2, 8.0), darkWoodMat);
    leftWall.position.set(-2.5, 2.1, 0);
    leftWall.receiveShadow = true;
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 4.2, 8.0), darkWoodMat);
    rightWall.position.set(2.5, 2.1, 0);
    rightWall.receiveShadow = true;
    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.25, 8.0), darkWoodMat);
    ceiling.position.set(0, 4.1, 0);
    this.stage6.add(backWall, leftWall, rightWall, ceiling);

    // Workbench/table at (100.4, 0, 0.2 -> local +0.4, 0, 0.2)
    const bench = makeTable(woodMat, 1.45, 0.85, 0.78);
    bench.position.set(0.4, 0, 0.2);
    this.stage6.add(bench);

    // Hidden pie underneath (y=0.25)
    const pie = makePie();
    pie.position.set(0.4, 0.25, 0.2);
    this.stage6.add(pie);

    // 5 SHILLINGS fine ticket slapped on top (f1520+)
    this.fineTicket = new THREE.Mesh(
      new THREE.PlaneGeometry(0.56, 0.35),
      unlitMat(fineTicketHD()),
    );
    this.fineTicket.rotation.x = -Math.PI / 2;
    this.fineTicket.rotation.z = -0.18;
    this.fineTicket.position.set(0.4, 0.8, 0.24);
    this.fineTicket.layers.set(NOINK);
    this.fineTicket.visible = false;
    this.stage6.add(this.fineTicket);

    // Warm glowing lantern near (99.0, 1.8, 0.5 -> local -1.0, 1.8, 0.5)
    const lantern = makeLantern(ironMat);
    lantern.position.set(-1.0, 1.8, 0.5);
    const lanternBracket = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.06, 0.06), ironMat);
    lanternBracket.position.set(-1.15, 2.02, 0.5);
    this.stage6.add(lantern, lanternBracket);

    R.add(this.stage6);

    const dynamicSet = new Set<THREE.Object3D>([this.repealedSeal, this.podium, this.feastTable, this.fineTicket, this.kitchenPudding]);
    for (const st of [this.stage1, this.stage2, this.stage3, this.stage4, this.stage5, this.stage6]) {
      batchStaticGroup(st, NOINK, dynamicSet);
    }

    // Optional FOREGROUND entries from story.ts
    for (const fg of FOREGROUND) {
      const o = new THREE.Object3D();
      o.position.set(...fg.pos);
      o.visible = false;
      this.fgs.push({ o, a: fg.a, b: fg.b });
      R.add(o);
    }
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
    const ss = s as ShotDef & { sunAz?: number; sunEl?: number };
    const az = THREE.MathUtils.degToRad(ss.sunAz ?? L.az);
    const el = THREE.MathUtils.degToRad(ss.sunEl ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az);
    const hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }

  private actor(i: number) {
    while (this.actors.length <= i) this.actors.push(new Actor(this.root));
    return this.actors[i];
  }
  private fx(i: number) {
    while (this.fxs.length <= i) this.fxs.push(new Fx(this.root));
    return this.fxs[i];
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene): THREE.Vector3 {
    const t = f / FPS;
    const s = SHOTS[id - 1] ?? SHOTS[0];
    const todFn = (s as ShotDef & { tod?: (t: number) => number }).tod;
    const tod = todFn ? todFn(t) : null;
    const lightKey = s.light as Light;
    const L = tod !== null ? lightAt(tod) : LIGHTS[lightKey];
    const K = tod !== null ? lookAt(tod) : LOOK[lightKey];

    // ---- camera ----
    const c = camAt(id, f);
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

    // ---- lighting & sky ----
    const sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky);
    this.hemi.groundColor.set(L.ground);
    this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol);
    this.sun.intensity = L.sunI;

    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 10, 80);
    if (lightKey === "golden") Rr = Math.max(Rr, 24);
    this.sun.position.copy(focus).addScaledVector(sunDir, 180);
    this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr;
    sc.right = Rr;
    sc.top = Rr;
    sc.bottom = -Rr;
    sc.near = 10;
    sc.far = 420;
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

    const showSun = lightKey === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 850);
      this.sunDisc.scale.setScalar(2 * 850 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position);
      this.sunHalo.scale.setScalar(2 * 850 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }

    const cloudKey: LightKey = tod !== null ? (tod < 0.5 ? "day" : tod < 1.5 ? "golden" : "night") : (lightKey as LightKey);
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i],
        mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[cloudKey][i % 4];
      m.visible = lightKey !== "night";
    }

    // ---- stage visibility & beat props (district culling keeps Studio fast with zero pop) ----
    const cx = cam.position.x;
    const lx = c.look[0];
    this.stage1.visible = cx < 24 || lx < 24;
    this.stage2.visible = cx < 24 || lx < 24;
    this.stage3.visible = cx > 8 || lx > 8;
    this.stage4.visible = cx > 12 || lx > 12;
    this.stage5.visible = cx > 14 || lx > 14;
    this.stage6.visible = cx < 4 || lx < 4;
    this.cellarLight.intensity = lx <= -5 || cx <= -5 ? 3.5 : 0;

    // Stage 1 beats
    this.podium.visible = f >= 1256 && f < 1356;
    this.repealedSeal.visible = f >= 1850;
    if (this.repealedSeal.visible) {
      const u = smooth((f - 1850) / 8);
      const pop = 1.35 - 0.35 * u;
      this.repealedSeal.scale.setScalar(clamp01(u) * pop);
    }
    this.feastTable.visible = f >= 1784;
    if (this.feastTable.visible) {
      for (const p of this.steamPuffs) {
        const u = (t * 0.45 + p.phase) % 1;
        p.m.position.set(Math.sin(u * 5 + p.phase * 6) * 0.05, 0.98 + u * 0.48, 0);
        p.m.scale.setScalar(0.7 + u * 0.9);
        p.m.quaternion.copy(cam.quaternion);
        p.mat.opacity = 0.65 * Math.sin(u * Math.PI);
      }
    }

    // Stage 3 Kitchen beat: pudding sits on table before f865, then soldier picks it up
    this.kitchenPudding.visible = f < 865;

    // Stage 6 beat: 2D fxFiveShillings card in cast.ts handles the fine label cleanly
    this.fineTicket.visible = false;

    for (const g of this.fgs) g.o.visible = f >= g.a && f < g.b && g.a < s.b && g.b > s.a;

    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const dummyB = { bounce: 0, drop: 0, snap: 0, collapsed: false };
    const st = stage(id, f / FPS, dummyB, { pos: cam.position, right });

    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;

    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e = this.fx(fi++);
      e.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e.use(!!p.soft);
      e.mesh.visible = true;
      e.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else {
        e.mesh.quaternion.copy(cam.quaternion);
        e.mesh.rotateZ(p.rot ?? 0);
      }
      e.mesh.scale.set(p.w, p.h, 1);
      fused.push(e);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;

    this.pool.flush();
    for (const a of used) a.bind();
    for (const e of fused) e.bind();

    return focus;
  }
}
