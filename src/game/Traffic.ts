import * as THREE from "three";
import { CELL, PLAY_WIDTH, ROW, rowZ } from "./constants";
import { createCar, createTruck } from "./Models";
import type { Vehicle } from "./types";

interface LaneDef {
  row: number;
  speed: number;
  gap: number;
  truck?: boolean;
  colors: number[];
}

const BASE_LANES: LaneDef[] = [
  // Generous gaps and moderate speeds so early roads are readable
  { row: ROW.ROAD_1, speed: 1.0, gap: 4.6, colors: [0xef5350, 0x42a5f5, 0xffca28] },
  { row: ROW.ROAD_2, speed: -1.25, gap: 4.4, colors: [0x66bb6a, 0xab47bc, 0xffa726] },
  { row: ROW.ROAD_3, speed: 1.45, gap: 4.8, colors: [0x29b6f6, 0xec407a, 0xffffff] },
  { row: ROW.ROAD_4, speed: -1.7, gap: 5.0, colors: [0xffee58, 0x8d6e63, 0x26c6da] },
  { row: ROW.ROAD_5, speed: 1.15, gap: 5.8, truck: true, colors: [0xc62828] },
];

export class TrafficSystem {
  vehicles: Vehicle[] = [];
  private group = new THREE.Group();
  private scene: THREE.Scene;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.scene.add(this.group);
  }

  reset(level: number): void {
    this.clear();
    // Gentle ramp — level 1 stays approachable
    const speedMul = 1 + (level - 1) * 0.06;
    const densityMul = 1 + (level - 1) * 0.03; // slightly tighter gaps later, not denser spawn

    for (const lane of BASE_LANES) {
      const speed = lane.speed * speedMul;
      const gap = lane.gap / densityMul;
      const count = Math.ceil((PLAY_WIDTH + 8) / gap);
      for (let i = 0; i < count; i++) {
        const mesh = lane.truck
          ? createTruck()
          : createCar(lane.colors[i % lane.colors.length]!);
        if (speed < 0) mesh.rotation.y = Math.PI;
        const x = -PLAY_WIDTH / 2 - 2 + i * gap + (Math.random() * 0.3);
        mesh.position.set(x, 0, rowZ(lane.row));
        this.group.add(mesh);
        this.vehicles.push({
          mesh,
          row: lane.row,
          speed,
          length: mesh.userData.length as number,
          width: (mesh.userData.width as number) ?? 0.5,
        });
      }
    }
  }

  update(dt: number): void {
    const margin = PLAY_WIDTH / 2 + 4;
    for (const v of this.vehicles) {
      v.mesh.position.x += v.speed * dt;
      if (v.speed > 0 && v.mesh.position.x > margin) {
        v.mesh.position.x = -margin;
      } else if (v.speed < 0 && v.mesh.position.x < -margin) {
        v.mesh.position.x = margin;
      }
    }
  }

  hitsFrog(fx: number, fz: number, frogr = 0.18): boolean {
    for (const v of this.vehicles) {
      if (Math.abs(v.mesh.position.z - fz) > CELL * 0.42) continue;
      const half = v.length / 2 * 0.88;
      const hw = v.width / 2 * 0.85;
      if (
        Math.abs(v.mesh.position.x - fx) < half + frogr &&
        Math.abs(v.mesh.position.z - fz) < hw + frogr * 0.5
      ) {
        return true;
      }
    }
    return false;
  }

  clear(): void {
    for (const v of this.vehicles) {
      this.group.remove(v.mesh);
      v.mesh.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          const m = o.material;
          if (Array.isArray(m)) m.forEach((x) => x.dispose());
          else m.dispose();
        }
      });
    }
    this.vehicles = [];
  }

  dispose(): void {
    this.clear();
    this.scene.remove(this.group);
  }
}
