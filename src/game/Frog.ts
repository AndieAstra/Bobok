import * as THREE from "three";
import {
  CELL,
  COLS,
  FROG_START_COL,
  ROW,
  clampCol,
  colX,
  rowZ,
} from "./constants";
import { createFrogMesh } from "./Models";
import type { Dir, Platform } from "./types";

export class Frog {
  mesh: THREE.Group;
  col: number = FROG_START_COL;
  row: number = ROW.START;
  x = 0;
  z = 0;
  hopping = false;
  carryingLady = false;
  private hopT = 0;
  private hopDur = 0.14;
  private fromX = 0;
  private fromZ = 0;
  private toX = 0;
  private toZ = 0;
  private toCol = 0;
  private toRow = 0;
  private ladyMesh: THREE.Group | null = null;
  private platform: Platform | null = null;

  constructor(scene: THREE.Scene) {
    this.mesh = createFrogMesh();
    scene.add(this.mesh);
    this.snapToGrid();
  }

  reset(): void {
    this.col = FROG_START_COL;
    this.row = ROW.START;
    this.hopping = false;
    this.carryingLady = false;
    this.platform = null;
    if (this.ladyMesh) {
      this.mesh.remove(this.ladyMesh);
      this.ladyMesh = null;
    }
    this.mesh.rotation.y = 0;
    this.mesh.visible = true;
    this.snapToGrid();
  }

  attachLady(): void {
    if (this.carryingLady) return;
    this.carryingLady = true;
    this.ladyMesh = createFrogMesh({ lady: true });
    this.ladyMesh.scale.setScalar(0.55);
    this.ladyMesh.position.set(0, 0.42, -0.05);
    this.mesh.add(this.ladyMesh);
  }

  private snapToGrid(): void {
    this.x = colX(this.col);
    this.z = rowZ(this.row);
    this.mesh.position.set(this.x, 0.05, this.z);
  }

  tryHop(dir: Dir): boolean {
    if (this.hopping) return false;

    let ncol = this.col;
    let nrow = this.row;
    if (dir === "up") nrow++;
    if (dir === "down") nrow--;
    // Camera looks toward +Z, so world +X is screen-left — invert lateral hops
    if (dir === "left") ncol++;
    if (dir === "right") ncol--;

    if (nrow < ROW.START || nrow > ROW.HOME) return false;
    if (ncol < 0 || ncol > COLS - 1) return false;

    this.mesh.rotation.y =
      dir === "up" ? 0 : dir === "down" ? Math.PI : dir === "left" ? Math.PI / 2 : -Math.PI / 2;

    this.fromX = this.x;
    this.fromZ = this.z;
    this.toCol = ncol;
    this.toRow = nrow;
    this.toX = colX(ncol);
    this.toZ = rowZ(nrow);
    // If on platform, hop relative — still land on grid target x initially
    this.hopping = true;
    this.hopT = 0;
    this.platform = null;
    return true;
  }

  update(dt: number): { landed: boolean; forward: boolean } {
    let landed = false;
    let forward = false;

    if (this.hopping) {
      this.hopT += dt;
      const t = Math.min(1, this.hopT / this.hopDur);
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      this.x = THREE.MathUtils.lerp(this.fromX, this.toX, ease);
      this.z = THREE.MathUtils.lerp(this.fromZ, this.toZ, ease);
      const hopH = Math.sin(t * Math.PI) * 0.45;
      this.mesh.position.set(this.x, 0.05 + hopH, this.z);

      if (t >= 1) {
        this.hopping = false;
        forward = this.toRow > this.row;
        this.col = this.toCol;
        this.row = this.toRow;
        this.x = this.toX;
        this.z = this.toZ;
        this.mesh.position.set(this.x, 0.05, this.z);
        landed = true;
      }
    } else if (this.platform) {
      this.x += this.platform.speed * dt;
      this.col = clampCol(Math.round((this.x / CELL) + (COLS - 1) / 2));
      this.z = rowZ(this.row);
      this.mesh.position.set(this.x, 0.28, this.z);
    } else {
      this.mesh.position.set(this.x, this.row >= ROW.RIVER_1 && this.row <= ROW.RIVER_5 ? 0.28 : 0.05, this.z);
    }

    return { landed, forward };
  }

  ride(platform: Platform | null): void {
    this.platform = platform;
    if (platform) {
      this.z = rowZ(this.row);
      this.mesh.position.y = 0.28;
    }
  }

  get offscreen(): boolean {
    const limit = (COLS * CELL) / 2 + 0.2;
    return this.x < -limit || this.x > limit;
  }

  dispose(scene: THREE.Scene): void {
    scene.remove(this.mesh);
  }
}
