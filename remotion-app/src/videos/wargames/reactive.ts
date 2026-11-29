// Reusable reactive 3D hero props: deformable guardrail, articulated vehicle (doors, interior, steering wheel,
// spinning wheels, impact dent), and progressive surface cut/groove strip. All materials use twoTone() so they
// match the scene's sun, shadows, and world ink pass.
import * as THREE from "three";
import { twoTone } from "./shade";

const mat = (color: string, metal = false) =>
  twoTone(
    metal
      ? new THREE.MeshPhongMaterial({ color, specular: "#9aa0a8", shininess: 45 })
      : new THREE.MeshLambertMaterial({ color }),
  );

export type ReactiveRail = {
  group: THREE.Group;
  /** Deform the rail around local Z (`hitZ`) by `amount` metres (+ = push outward along +X) over `radius` metres. */
  bendAt: (hitZ: number, amount: number, radius?: number) => void;
};

/** Deformable 3D guardrail along Z (centered at z = 0). */
export function createReactiveRail(length = 12, segments = 48, postCount = 7): ReactiveRail {
  const group = new THREE.Group();
  const railGeo = new THREE.BoxGeometry(0.12, 0.28, length, 1, 1, segments);
  const basePos = Float32Array.from(railGeo.attributes.position.array as Float32Array);
  const railMat = mat("#b4bcc6", true);
  const rail = new THREE.Mesh(railGeo, railMat);
  rail.position.y = 0.62;
  rail.castShadow = true;
  rail.receiveShadow = true;
  group.add(rail);

  const postGeo = new THREE.BoxGeometry(0.1, 0.72, 0.1);
  const postMat = mat("#646c76", true);
  const posts: THREE.Mesh[] = [];
  for (let i = 0; i < postCount; i++) {
    const z = -length / 2 + (length * i) / Math.max(1, postCount - 1);
    const p = new THREE.Mesh(postGeo, postMat);
    p.position.set(-0.08, 0.36, z);
    p.castShadow = true;
    p.receiveShadow = true;
    group.add(p);
    posts.push(p);
  }

  const bendAt = (hitZ: number, amount: number, radius = 2.2) => {
    const pos = railGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const bx = basePos[i * 3];
      const by = basePos[i * 3 + 1];
      const bz = basePos[i * 3 + 2];
      const d = Math.abs(bz - hitZ);
      const w = d < radius ? Math.pow(Math.cos((d / radius) * (Math.PI / 2)), 2) : 0;
      pos.setXYZ(i, bx + amount * w, by - Math.abs(amount) * 0.15 * w, bz);
    }
    pos.needsUpdate = true;
    railGeo.computeVertexNormals();
    for (const p of posts) {
      const d = Math.abs(p.position.z - hitZ);
      const w = d < radius ? Math.pow(Math.cos((d / radius) * (Math.PI / 2)), 2) : 0;
      p.position.x = -0.08 + amount * w;
      p.rotation.z = -amount * 0.45 * w;
    }
  };

  return { group, bendAt };
}

export type ArticulatedCar = {
  group: THREE.Group;
  /** Open left/right doors (0 = closed, 1 = 70 deg open) */
  openLeft: (t: number) => void;
  openRight: (t: number) => void;
  /** Spin all 4 wheels by `rad` radians */
  spinWheels: (rad: number) => void;
  /** Rotate steering wheel by `rad` radians */
  steer: (rad: number) => void;
  /** Dent front bumper/hood on crash (0..1) */
  dent: (amount: number) => void;
};

/** Articulated 3D car with opening doors, visible interior (seats, dash, steering wheel, pedals), and spinning wheels. */
export function createArticulatedCar(bodyColor = "#c8463c"): ArticulatedCar {
  const group = new THREE.Group();
  const bodyM = mat(bodyColor, true);
  const trimM = mat("#2b2e36");
  const seatM = mat("#8a5a3a");
  const glassM = twoTone(new THREE.MeshLambertMaterial({ color: "#b8d8f0", transparent: true, opacity: 0.42 }));

  // Lower chassis floor + front hood + rear trunk
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.16, 4.1), trimM);
  floor.position.set(0, 0.34, 0);
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.46, 1.25), bodyM);
  hood.position.set(0, 0.64, 1.38);
  const trunk = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.52, 0.95), bodyM);
  trunk.position.set(0, 0.67, -1.52);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.1, 1.65), bodyM);
  roof.position.set(0, 1.48, -0.15);
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.34, 0.38), trimM);
  dash.position.set(0, 0.78, 0.66);
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.56, 0.05), glassM);
  windshield.position.set(0, 1.18, 0.68);
  windshield.rotation.x = -0.42;

  for (const m of [floor, hood, trunk, roof, dash]) {
    m.castShadow = true;
    m.receiveShadow = true;
  }
  group.add(floor, hood, trunk, roof, dash, windshield);

  // Seats + pedals + steering wheel
  for (const sx of [-0.42, 0.42]) {
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.52), seatM);
    cushion.position.set(sx, 0.48, -0.15);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.64, 0.14), seatM);
    back.position.set(sx, 0.82, -0.38);
    back.rotation.x = -0.16;
    group.add(cushion, back);
  }
  for (const px of [-0.48, -0.32]) {
    const pedal = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.04), mat("#7a8088", true));
    pedal.position.set(px, 0.46, 0.72);
    pedal.rotation.x = -0.5;
    group.add(pedal);
  }

  const steerPivot = new THREE.Group();
  steerPivot.position.set(-0.42, 0.92, 0.44);
  steerPivot.rotation.x = 0.45;
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 8, 20), trimM);
  const wheelSpoke = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.03, 0.025), trimM);
  steerPivot.add(wheelRim, wheelSpoke);
  group.add(steerPivot);

  // Hinged left & right doors (hinge at front pillar z = +0.62)
  const makeDoor = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.84, 0.42, 0.62);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.54, 1.32), bodyM);
    panel.position.set(0, 0.27, -0.66);
    panel.castShadow = true;
    const inner = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.44, 1.18), seatM);
    inner.position.set(-side * 0.04, 0.27, -0.66);
    pivot.add(panel, inner);
    group.add(pivot);
    return pivot;
  };
  const doorL = makeDoor(-1);
  const doorR = makeDoor(1);

  // 4 wheels
  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.24, 12);
  hubGeo.rotateZ(Math.PI / 2);
  const wheels: THREE.Group[] = [];
  for (const [wx, wz] of [[-0.86, 1.32], [0.86, 1.32], [-0.86, -1.28], [0.86, -1.28]] as const) {
    const wg = new THREE.Group();
    wg.position.set(wx, 0.32, wz);
    const tire = new THREE.Mesh(wheelGeo, trimM);
    const hub = new THREE.Mesh(hubGeo, mat("#c2c8d0", true));
    tire.castShadow = true;
    wg.add(tire, hub);
    group.add(wg);
    wheels.push(wg);
  }

  return {
    group,
    openLeft: (t: number) => { doorL.rotation.y = Math.max(0, Math.min(1, t)) * 1.22; },
    openRight: (t: number) => { doorR.rotation.y = -Math.max(0, Math.min(1, t)) * 1.22; },
    spinWheels: (rad: number) => { for (const w of wheels) w.rotation.x = rad; },
    steer: (rad: number) => { steerPivot.rotation.z = rad; },
    dent: (amount: number) => {
      const k = Math.max(0, Math.min(1, amount));
      hood.scale.z = 1 - 0.18 * k;
      hood.position.z = 1.38 - 0.12 * k;
      hood.rotation.x = -0.08 * k;
    },
  };
}

export type SurfaceGroove = {
  mesh: THREE.Mesh;
  /** Reveal the cut/groove from 0 to 1 along its length. */
  setProgress: (t: number) => void;
};

/** Progressive 3D surface cut/groove/skid strip along Z. */
export function createSurfaceGroove(length = 4, width = 0.08, color = "#241e1c"): SurfaceGroove {
  const geo = new THREE.BoxGeometry(width, 0.015, length);
  geo.translate(0, 0.008, length / 2);
  const mesh = new THREE.Mesh(geo, mat(color));
  mesh.visible = false;
  return {
    mesh,
    setProgress: (t: number) => {
      const k = Math.max(0, Math.min(1, t));
      mesh.visible = k > 0.005;
      mesh.scale.z = Math.max(0.005, k);
    },
  };
}
