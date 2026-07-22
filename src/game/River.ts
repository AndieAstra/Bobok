import * as THREE from "three";
import { CELL, PLAY_WIDTH, ROW, rowZ } from "./constants";
import { createAlligator, createLog, createSnake, createTurtleGroup, createFrogMesh } from "./Models";
import type { Platform } from "./types";

interface RiverLane {
  row: number;
  speed: number;
  kind: "log" | "turtle" | "alligator";
  sizes: number[]; // log length or turtle count
  diving?: boolean;
  gap: number;
}

const BASE: RiverLane[] = [
  { row: ROW.RIVER_1, speed: 1.0, kind: "turtle", sizes: [3, 3, 3], diving: true, gap: 2.8 },
  { row: ROW.RIVER_2, speed: -1.15, kind: "log", sizes: [2.8, 3.2, 2.4], gap: 3.0 },
  { row: ROW.RIVER_3, speed: 1.25, kind: "turtle", sizes: [3, 3, 2], diving: true, gap: 2.9 },
  { row: ROW.RIVER_4, speed: -0.95, kind: "log", sizes: [3.4, 2.8, 3.0], gap: 3.2 },
  { row: ROW.RIVER_5, speed: 0.85, kind: "log", sizes: [3.0, 3.4, 2.6], gap: 3.4 },
];

export class RiverSystem {
  platforms: Platform[] = [];
  lady: THREE.Group | null = null;
  private ladyPlatform: Platform | null = null;
  private snake: THREE.Group | null = null;
  private group = new THREE.Group();
  private time = 0;
  private scene: THREE.Scene;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.scene.add(this.group);
  }

  reset(level: number): void {
    this.clear();
    this.time = 0;
    const speedMul = 1 + (level - 1) * 0.06;

    for (const lane of BASE) {
      const speed = lane.speed * speedMul;
      let x = -PLAY_WIDTH / 2 - 1;
      let idx = 0;
      while (x < PLAY_WIDTH / 2 + 6) {
        const size = lane.sizes[idx % lane.sizes.length]!;
        idx++;
        let mesh: THREE.Group;
        let kind: Platform["kind"] = lane.kind;
        let length = size;

        // Higher levels: occasional alligator on top river lane
        if (lane.row === ROW.RIVER_5 && level >= 4 && idx % 5 === 0) {
          mesh = createAlligator();
          kind = "alligator";
          length = mesh.userData.length as number;
        } else if (lane.kind === "log") {
          mesh = createLog(size);
          length = size;
        } else {
          mesh = createTurtleGroup(size, lane.diving);
          length = mesh.userData.length as number;
        }

        if (speed < 0) mesh.rotation.y = Math.PI;
        mesh.position.set(x, kind === "turtle" ? 0.05 : 0.02, rowZ(lane.row));
        this.group.add(mesh);

        const platform: Platform = {
          mesh,
          kind,
          row: lane.row,
          speed,
          length,
          diving: lane.diving && kind === "turtle",
          diveProgress: 0,
          mouthOpen: kind === "alligator",
        };
        this.platforms.push(platform);
        x += length + lane.gap * Math.max(0.75, 1 - (level - 1) * 0.03);
      }
    }

    // Lady frog on a mid log
    const logPlatforms = this.platforms.filter((p) => p.kind === "log" && p.row === ROW.RIVER_2);
    if (logPlatforms.length) {
      this.ladyPlatform = logPlatforms[Math.floor(logPlatforms.length / 2)]!;
      this.lady = createFrogMesh({ lady: true });
      this.lady.scale.setScalar(0.75);
      this.lady.position.set(0, 0.35, 0);
      this.ladyPlatform.mesh.add(this.lady);
    }

    // Snake on median at higher levels
    if (level >= 5) {
      this.snake = createSnake();
      this.snake.position.set(0, 0, rowZ(ROW.MEDIAN));
      this.group.add(this.snake);
    }
  }

  update(dt: number): void {
    this.time += dt;
    const margin = PLAY_WIDTH / 2 + 5;

    for (const p of this.platforms) {
      p.mesh.position.x += p.speed * dt;
      if (p.speed > 0 && p.mesh.position.x > margin) p.mesh.position.x = -margin;
      if (p.speed < 0 && p.mesh.position.x < -margin) p.mesh.position.x = margin;

      if (p.diving) {
        // Longer surface time — dive cycle ~5.5s, submerged briefly
        const cycle = (this.time + p.mesh.position.x * 0.1) % 5.5;
        if (cycle > 4.0) {
          p.diveProgress = Math.min(1, (cycle - 4.0) / 0.8);
        } else if (cycle < 0.5) {
          p.diveProgress = Math.max(0, 1 - cycle / 0.5);
        } else {
          p.diveProgress = 0;
        }
        const sub = (p.diveProgress ?? 0) * 0.55;
        p.mesh.position.y = 0.05 - sub;
        p.mesh.traverse((o) => {
          if (o instanceof THREE.Mesh) {
            const mat = o.material as THREE.MeshStandardMaterial;
            if (mat.transparent !== undefined) {
              mat.transparent = true;
              mat.opacity = 1 - (p.diveProgress ?? 0) * 0.85;
            }
          }
        });
      }

      if (p.kind === "alligator") {
        const open = Math.sin(this.time * 2 + p.mesh.position.x) > 0.3;
        p.mouthOpen = open;
        const jaw = p.mesh.getObjectByName("jaw");
        if (jaw) jaw.rotation.x = open ? 0.45 : 0.05;
      }
    }

    if (this.snake) {
      this.snake.position.x = Math.sin(this.time * 0.7) * (PLAY_WIDTH * 0.35);
      this.snake.rotation.y = Math.cos(this.time * 0.7) > 0 ? 0 : Math.PI;
    }

    // Flutter lady idle
    if (this.lady) {
      this.lady.position.y = 0.35 + Math.sin(this.time * 3) * 0.03;
    }
  }

  /** Returns platform under frog, or null if in water */
  platformAt(x: number, row: number): Platform | null {
    if (row < ROW.RIVER_1 || row > ROW.RIVER_5) return null;
    for (const p of this.platforms) {
      if (p.row !== row) continue;
      if ((p.diveProgress ?? 0) > 0.85) continue;
      const half = p.length / 2;
      if (Math.abs(p.mesh.position.x - x) <= half * 0.92) {
        // Alligator mouth danger: front 30% of body when open
        if (p.kind === "alligator" && p.mouthOpen) {
          const facing = p.speed >= 0 ? 1 : -1;
          const mouthX = p.mesh.position.x + facing * half * 0.55;
          if (Math.abs(mouthX - x) < 0.35) return null; // treated as death by caller differently
        }
        return p;
      }
    }
    return null;
  }

  alligatorMouthAt(x: number, row: number): boolean {
    for (const p of this.platforms) {
      if (p.kind !== "alligator" || p.row !== row || !p.mouthOpen) continue;
      const half = p.length / 2;
      const facing = p.speed >= 0 ? 1 : -1;
      const mouthX = p.mesh.position.x + facing * half * 0.55;
      if (Math.abs(mouthX - x) < 0.4 && Math.abs(p.mesh.position.x - x) <= half) return true;
    }
    return false;
  }

  takeLady(): boolean {
    if (!this.lady || !this.ladyPlatform) return false;
    this.ladyPlatform.mesh.remove(this.lady);
    this.lady = null;
    this.ladyPlatform = null;
    return true;
  }

  ladyNearby(x: number, row: number): boolean {
    if (!this.lady || !this.ladyPlatform) return false;
    if (row !== this.ladyPlatform.row) return false;
    const wx = this.ladyPlatform.mesh.position.x + this.lady.position.x;
    return Math.abs(wx - x) < 0.45;
  }

  snakeHits(x: number, z: number): boolean {
    if (!this.snake) return false;
    return (
      Math.abs(this.snake.position.z - z) < CELL * 0.4 &&
      Math.abs(this.snake.position.x - x) < 0.55
    );
  }

  clear(): void {
    if (this.lady && this.ladyPlatform) {
      this.ladyPlatform.mesh.remove(this.lady);
    }
    this.lady = null;
    this.ladyPlatform = null;
    if (this.snake) {
      this.group.remove(this.snake);
      this.snake = null;
    }
    for (const p of this.platforms) {
      this.group.remove(p.mesh);
    }
    this.platforms = [];
  }

  dispose(): void {
    this.clear();
    this.scene.remove(this.group);
  }
}
