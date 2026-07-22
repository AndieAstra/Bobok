import type { Object3D } from "three";

export type Dir = "up" | "down" | "left" | "right";

export type GamePhase = "title" | "playing" | "dying" | "home" | "levelclear" | "gameover";

export interface Platform {
  mesh: Object3D;
  kind: "log" | "turtle" | "alligator";
  row: number;
  speed: number; // world units / sec (signed)
  length: number;
  /** turtles: submerged fraction 0..1; alligator: mouth danger zone */
  diveProgress?: number;
  diving?: boolean;
  mouthOpen?: boolean;
}

export interface Vehicle {
  mesh: Object3D;
  row: number;
  speed: number;
  length: number;
  width: number;
}

export interface HomeSlot {
  index: number;
  col: number;
  occupied: boolean;
  hasFly: boolean;
  hasAlligator: boolean;
  mesh: Object3D;
  frogMesh: Object3D | null;
  flyMesh: Object3D | null;
  alligatorMesh: Object3D | null;
}
