// Unified WarGames 3D world: sky, arena lighting, double rings + steel cage, offstage 1987 room & mason jar, and cast.
import * as THREE from "three";
import { buildArenaWorld, ArenaRefs } from "./build";
import { CastManager } from "./cast";
import { LIGHTS, LightKey } from "./lights";
import { beatAt, camAt, smooth, BP_X, JAR_X, TV_X } from "./story";
import { NOINK } from "./ink";
import { crtStaticTex } from "./paint";

const SKY_VERT = `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const SKY_FRAG = `
uniform vec3 uTop;
uniform vec3 uBot;
varying vec3 vDir;
void main() {
  float h = clamp(vDir.y * 1.4 + 0.15, 0.0, 1.0);
  gl_FragColor = vec4(mix(uBot, uTop, pow(h, 0.75)), 1.0);
}`;

export class World {
  root: THREE.Group;
  private arena: ArenaRefs;
  private cast: CastManager;
  private sun: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  private arenaSpot: THREE.SpotLight;
  private skyMat: THREE.ShaderMaterial;
  private skyMesh: THREE.Mesh;
  private sunDir = new THREE.Vector3(0.4, 0.8, 0.4).normalize();
  private lastCountdown = "";
  private tvCam = new THREE.PerspectiveCamera(42, 0.86 / 0.66, 0.2, 1500);

  constructor() {
    this.root = new THREE.Group();
    this.tvCam.layers.enable(NOINK);

    // Sky dome on NOINK
    this.skyMat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      uniforms: {
        uTop: { value: new THREE.Color(LIGHTS.night.top) },
        uBot: { value: new THREE.Color(LIGHTS.night.hor) },
      },
      side: THREE.BackSide,
      depthWrite: false,
    });
    this.skyMesh = new THREE.Mesh(new THREE.SphereGeometry(600, 24, 16), this.skyMat);
    this.skyMesh.layers.set(NOINK);
    this.root.add(this.skyMesh);

    // Lights
    this.sun = new THREE.DirectionalLight(0xffffff, 1.8);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 80;
    const d = 18;
    this.sun.shadow.camera.left = -d;
    this.sun.shadow.camera.right = d;
    this.sun.shadow.camera.top = d;
    this.sun.shadow.camera.bottom = -d;
    this.sun.shadow.bias = -0.0015;
    this.sun.shadow.normalBias = 0.045;
    this.sun.shadow.radius = 3.0;
    this.root.add(this.sun);
    this.root.add(this.sun.target);

    this.hemi = new THREE.HemisphereLight(0xdbe8ff, 0x262936, 0.85);
    this.root.add(this.hemi);

    // Overhead arena spotlight for dramatic ring illumination
    this.arenaSpot = new THREE.SpotLight(0xfff4e0, 2.2, 45, Math.PI / 3.2, 0.45, 1.0);
    this.arenaSpot.position.set(0, 14, 2);
    this.arenaSpot.target.position.set(0, 0.8, 0);
    this.root.add(this.arenaSpot);
    this.root.add(this.arenaSpot.target);

    // Build 3D arena + offstage sets and 2D-in-3D cast
    this.arena = buildArenaWorld(this.root);
    this.cast = new CastManager(this.root);
  }

  private applyLighting(key: LightKey, camPos: THREE.Vector3, focusX: number): void {
    const L = LIGHTS[key];
    this.skyMat.uniforms.uTop.value.set(L.top);
    this.skyMat.uniforms.uBot.value.set(L.hor);
    this.skyMesh.position.copy(camPos);

    const az = (L.az * Math.PI) / 180;
    const el = (L.el * Math.PI) / 180;
    this.sunDir.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)).normalize();
    this.sun.position.set(focusX + this.sunDir.x * 24, this.sunDir.y * 24, this.sunDir.z * 24);
    this.sun.target.position.set(focusX, 1.0, 0);
    this.sun.target.updateMatrixWorld();

    if (key === "night") {
      this.sun.color.set("#b8d4ff");
      this.sun.intensity = 1.45;
      this.hemi.color.set("#6a82b5");
      this.hemi.groundColor.set("#1c1f2b");
      this.hemi.intensity = 0.95;
      this.arenaSpot.intensity = focusX !== 0 ? 0 : 2.5;
    } else if (key === "golden") {
      this.sun.color.set("#ffca8a");
      this.sun.intensity = 1.75;
      this.hemi.color.set("#ffd9b3");
      this.hemi.groundColor.set("#444380");
      this.hemi.intensity = 0.9;
      this.arenaSpot.intensity = 0;
    } else {
      this.sun.color.set("#fff6e5");
      this.sun.intensity = 1.85;
      this.hemi.color.set("#b8d0ec");
      this.hemi.groundColor.set("#4a4a55");
      this.hemi.intensity = 0.95;
      this.arenaSpot.intensity = 0;
    }
  }

  /** Render live Arena WarGames feed onto the 1987 CRT TV screen during zoom-out (f=232..329), CRT static (330..335), then THUNDERDOME (336+). */
  renderTvFeed(gl: THREE.WebGLRenderer, scene: THREE.Scene, tvRT: THREE.WebGLRenderTarget, f: number): void {
    if (f >= 232 && f <= 329) {
      this.tvCam.position.set(-0.3, 3.1, 5.4);
      this.tvCam.lookAt(0, 1.9, 0);
      this.tvCam.updateMatrixWorld();
      this.applyLighting("night", this.tvCam.position, 0);
      scene.fog = new THREE.Fog(LIGHTS.night.fog, 28, 320);
      this.cast.update(1, f, this.tvCam, this.sunDir);
      this.arena.cageDoor.rotation.y = 0;

      const prevTarget = gl.getRenderTarget();
      gl.setRenderTarget(tvRT);
      gl.clear();
      gl.render(scene, this.tvCam);
      gl.setRenderTarget(prevTarget);

      if (this.arena.crtMat.map !== tvRT.texture) {
        this.arena.crtMat.map = tvRT.texture;
        this.arena.crtMat.needsUpdate = true;
      }
    } else if (f >= 330 && f <= 335) {
      const st = crtStaticTex(f);
      if (this.arena.crtMat.map !== st) {
        this.arena.crtMat.map = st;
        this.arena.crtMat.needsUpdate = true;
      }
    } else {
      if (this.arena.crtMat.map !== this.arena.thunderdomeMap) {
        this.arena.crtMat.map = this.arena.thunderdomeMap;
        this.arena.crtMat.needsUpdate = true;
      }
    }
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene): THREE.Vector3 {
    const beat = beatAt(f);
    const c = camAt(id, f);

    cam.position.set(c.pos[0], c.pos[1], c.pos[2]);
    cam.lookAt(c.look[0], c.look[1], c.look[2]);
    if (c.roll) cam.rotateZ(c.roll);
    if (cam.fov !== c.fov) {
      cam.fov = c.fov;
      cam.updateProjectionMatrix();
    }

    const focusX = beat.id === 2 ? TV_X : beat.id === 6 ? JAR_X : 0;
    this.applyLighting(beat.light, cam.position, focusX);
    scene.fog = new THREE.Fog(LIGHTS[beat.light].fog, 28, 320);

    // Cage door swing (Beat 3: f = 910..928 swings wide open, stays open until Beat 4)
    if (f >= 910 && f < 1017) {
      const openU = smooth((f - 910) / 18);
      this.arena.cageDoor.rotation.y = -Math.PI * 0.72 * openU;
    } else {
      this.arena.cageDoor.rotation.y = 0;
    }

    // LED countdown clock (Beat 3)
    const cdText = f < 850 ? "00:03" : f < 880 ? "00:02" : f < 910 ? "00:01" : "00:00";
    if (cdText !== this.lastCountdown) {
      this.arena.updateCountdown(cdText);
      this.lastCountdown = cdText;
    }

    // Table intact vs broken (breaks on f = 1055 in Beat 4)
    const broken = f >= 1055 && f < 1602;
    this.arena.tableIntact.visible = !broken && f < 1602;
    this.arena.tableBroken.visible = broken;

    // Beat 2 blueprint assembly (f = 419..632): slide flush edge-to-edge (half-width = 0.33)
    if (beat.id === 2 && f >= 419) {
      const slideU = smooth((f - 445) / 55);
      const dropU = smooth((f - 515) / 45);
      this.arena.blueprintRing1.position.x = BP_X - 0.55 + 0.22 * slideU;
      this.arena.blueprintRing2.position.x = BP_X + 0.55 - 0.22 * slideU;
      this.arena.blueprintCage.position.y = 2.2 - 1.23 * dropU;
    } else {
      this.arena.blueprintRing1.position.x = BP_X - 0.55;
      this.arena.blueprintRing2.position.x = BP_X + 0.55;
      this.arena.blueprintCage.position.y = 2.2;
    }

    // Update 2D-in-3D characters & FX
    this.cast.update(beat.id, f, cam, this.sunDir);

    return new THREE.Vector3(c.look[0], c.look[1], c.look[2]);
  }
}
