import * as THREE from "three";
import { HOME_ACCEPT_RADIUS, HOME_COLS, HOME_COUNT, ROW, colX, rowZ } from "./constants";
import { createAlligator, createFly, createFrogMesh } from "./Models";
import type { HomeSlot } from "./types";

export class HomeSystem {
  slots: HomeSlot[] = [];
  private group = new THREE.Group();
  private time = 0;
  private scene: THREE.Scene;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.scene.add(this.group);
    this.buildSlots();
  }

  private buildSlots(): void {
    for (let i = 0; i < HOME_COUNT; i++) {
      const col = HOME_COLS[i]!;
      const nest = new THREE.Group();
      nest.position.set(colX(col), 0.2, rowZ(ROW.HOME));

      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(0.48, 0.55, 0.12, 16),
        new THREE.MeshStandardMaterial({ color: 0x33691e, roughness: 0.85 }),
      );
      pad.receiveShadow = true;
      nest.add(pad);

      const waterHole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.05, 16),
        new THREE.MeshStandardMaterial({
          color: 0x1565c0,
          roughness: 0.25,
          metalness: 0.3,
        }),
      );
      waterHole.position.y = 0.06;
      nest.add(waterHole);

      const lily = new THREE.Mesh(
        new THREE.CircleGeometry(0.38, 16),
        new THREE.MeshStandardMaterial({ color: 0x7cb342, roughness: 0.9 }),
      );
      lily.rotation.x = -Math.PI / 2;
      lily.position.y = 0.1;
      nest.add(lily);

      this.group.add(nest);
      this.slots.push({
        index: i,
        col,
        occupied: false,
        hasFly: false,
        hasAlligator: false,
        mesh: nest,
        frogMesh: null,
        flyMesh: null,
        alligatorMesh: null,
      });
    }
  }

  reset(): void {
    for (const s of this.slots) {
      s.occupied = false;
      s.hasFly = false;
      s.hasAlligator = false;
      if (s.frogMesh) {
        s.mesh.remove(s.frogMesh);
        s.frogMesh = null;
      }
      if (s.flyMesh) {
        s.mesh.remove(s.flyMesh);
        s.flyMesh = null;
      }
      if (s.alligatorMesh) {
        s.mesh.remove(s.alligatorMesh);
        s.alligatorMesh = null;
      }
    }
    this.time = 0;
  }

  update(dt: number, level: number): void {
    this.time += dt;

    // Periodically spawn fly or alligator in empty homes
    if (Math.floor(this.time) % 5 === 0 && this.time % 1 < dt) {
      const empty = this.slots.filter((s) => !s.occupied);
      if (!empty.length) return;

      // Clear old hazards/bonuses sometimes
      for (const s of empty) {
        if (s.hasFly && Math.random() < 0.4) this.clearFly(s);
        if (s.hasAlligator && Math.random() < 0.35) this.clearAlligator(s);
      }

      const target = empty[Math.floor(Math.random() * empty.length)]!;
      if (!target.hasFly && !target.hasAlligator) {
        if (Math.random() < 0.45) this.spawnFly(target);
        else if (level >= 1 && Math.random() < 0.4) this.spawnAlligator(target);
      }
    }

    // Animate flies
    for (const s of this.slots) {
      if (s.flyMesh) {
        s.flyMesh.position.y = 0.35 + Math.sin(this.time * 8 + s.index) * 0.08;
        s.flyMesh.rotation.y += dt * 4;
        const l = s.flyMesh.getObjectByName("wingL");
        const r = s.flyMesh.getObjectByName("wingR");
        if (l) l.rotation.z = Math.sin(this.time * 30) * 0.5;
        if (r) r.rotation.z = -Math.sin(this.time * 30) * 0.5;
      }
      if (s.alligatorMesh) {
        const jaw = s.alligatorMesh.getObjectByName("jaw");
        if (jaw) jaw.rotation.x = 0.2 + Math.sin(this.time * 3) * 0.25;
      }
    }
  }

  private spawnFly(s: HomeSlot): void {
    const fly = createFly();
    s.mesh.add(fly);
    s.flyMesh = fly;
    s.hasFly = true;
  }

  private clearFly(s: HomeSlot): void {
    if (s.flyMesh) s.mesh.remove(s.flyMesh);
    s.flyMesh = null;
    s.hasFly = false;
  }

  private spawnAlligator(s: HomeSlot): void {
    const a = createAlligator();
    a.scale.setScalar(0.55);
    a.position.set(0, 0.08, 0);
    a.rotation.y = Math.PI / 2;
    s.mesh.add(a);
    s.alligatorMesh = a;
    s.hasAlligator = true;
  }

  private clearAlligator(s: HomeSlot): void {
    if (s.alligatorMesh) s.mesh.remove(s.alligatorMesh);
    s.alligatorMesh = null;
    s.hasAlligator = false;
  }

  /** Try to land in a home. Returns result. */
  tryEnter(
    x: number,
  ):
    | { ok: true; slot: HomeSlot; fly: boolean }
    | { ok: false; reason: "miss" | "occupied" | "alligator" } {
    let best: HomeSlot | null = null;
    let bestDist = Infinity;
    for (const s of this.slots) {
      const hx = colX(s.col);
      const d = Math.abs(hx - x);
      if (d < bestDist) {
        bestDist = d;
        best = s;
      }
    }
    if (!best || bestDist > HOME_ACCEPT_RADIUS) return { ok: false, reason: "miss" };
    if (best.occupied) return { ok: false, reason: "occupied" };
    if (best.hasAlligator) return { ok: false, reason: "alligator" };

    const fly = best.hasFly;
    if (fly) this.clearFly(best);

    best.occupied = true;
    const frog = createFrogMesh({ home: true });
    frog.position.set(0, 0.22, 0);
    best.mesh.add(frog);
    best.frogMesh = frog;
    return { ok: true, slot: best, fly };
  }

  allFilled(): boolean {
    return this.slots.every((s) => s.occupied);
  }

  dispose(): void {
    this.scene.remove(this.group);
  }
}
