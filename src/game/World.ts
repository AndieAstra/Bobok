import * as THREE from "three";
import { CELL, PLAY_WIDTH, ROW, ROW_COUNT, WORLD_DEPTH, rowZ } from "./constants";

export function createWorld(scene: THREE.Scene): {
  water: THREE.Mesh;
  dispose: () => void;
} {
  scene.background = new THREE.Color(0x87b8d8);
  scene.fog = new THREE.FogExp2(0x9ec4dc, 0.028);

  // Lights
  const hemi = new THREE.HemisphereLight(0xc8e8ff, 0x3d5c2e, 0.55);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff2d6, 1.35);
  sun.position.set(8, 18, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 50;
  sun.shadow.camera.left = -14;
  sun.shadow.camera.right = 14;
  sun.shadow.camera.top = 18;
  sun.shadow.camera.bottom = -6;
  sun.shadow.bias = -0.00025;
  scene.add(sun);

  const fill = new THREE.DirectionalLight(0xa8d4ff, 0.25);
  fill.position.set(-6, 6, -4);
  scene.add(fill);

  const root = new THREE.Group();
  scene.add(root);

  // Start bank
  addStrip(root, ROW.START, 0x4caf50, 0x388e3c, true);
  addGrassTufts(root, ROW.START);

  // Road
  for (let r = ROW.ROAD_1; r <= ROW.ROAD_5; r++) {
    addRoadLane(root, r, r === ROW.ROAD_1 || r === ROW.ROAD_5);
  }

  // Median
  addStrip(root, ROW.MEDIAN, 0x66bb6a, 0x43a047, true);
  addGrassTufts(root, ROW.MEDIAN);

  // River banks edge under water rows visually handled by water plane
  // Home bank
  addHomeBank(root);

  // Side borders / bushes
  addBorders(root);

  // Distant trees
  addBackdrop(root);

  // Water plane covering river rows
  const waterGeo = new THREE.PlaneGeometry(PLAY_WIDTH + 4, CELL * 5.2, 32, 16);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x1a6b8a,
    roughness: 0.18,
    metalness: 0.35,
    transparent: true,
    opacity: 0.88,
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, 0.02, (rowZ(ROW.RIVER_1) + rowZ(ROW.RIVER_5)) / 2);
  water.receiveShadow = true;
  root.add(water);

  // Soft caustic-like secondary plane
  const shimmer = new THREE.Mesh(
    new THREE.PlaneGeometry(PLAY_WIDTH + 4, CELL * 5.2),
    new THREE.MeshStandardMaterial({
      color: 0x4fc3f7,
      transparent: true,
      opacity: 0.12,
      roughness: 0.1,
      metalness: 0.5,
    }),
  );
  shimmer.rotation.x = -Math.PI / 2;
  shimmer.position.copy(water.position);
  shimmer.position.y = 0.04;
  root.add(shimmer);

  return {
    water,
    dispose: () => {
      scene.remove(root);
    },
  };
}

function addStrip(
  parent: THREE.Object3D,
  row: number,
  color: number,
  edge: number,
  receive = false,
): void {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.9 });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(PLAY_WIDTH + 2, 0.12, CELL * 0.98), mat);
  mesh.position.set(0, -0.05, rowZ(row));
  if (receive) mesh.receiveShadow = true;
  parent.add(mesh);

  const edgeMat = new THREE.MeshStandardMaterial({ color: edge, roughness: 0.95 });
  for (const zOff of [-CELL * 0.48, CELL * 0.48]) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(PLAY_WIDTH + 2, 0.02, 0.04), edgeMat);
    line.position.set(0, 0.02, rowZ(row) + zOff);
    parent.add(line);
  }
}

function addRoadLane(parent: THREE.Object3D, row: number, edgeLane: boolean): void {
  const asphalt = new THREE.MeshStandardMaterial({
    color: 0x2a2e33,
    roughness: 0.92,
    metalness: 0.05,
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(PLAY_WIDTH + 2, 0.1, CELL * 0.98), asphalt);
  mesh.position.set(0, -0.04, rowZ(row));
  mesh.receiveShadow = true;
  parent.add(mesh);

  const paint = new THREE.MeshStandardMaterial({
    color: edgeLane ? 0xf5f5f5 : 0xf0e68c,
    roughness: 0.7,
  });
  const dashCount = 9;
  for (let i = 0; i < dashCount; i++) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.015, 0.06), paint);
    const x = -PLAY_WIDTH / 2 + 1 + (i / (dashCount - 1)) * (PLAY_WIDTH - 2);
    dash.position.set(x, 0.02, rowZ(row));
    parent.add(dash);
  }
}

function addHomeBank(parent: THREE.Object3D): void {
  const bankMat = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.9 });
  const bank = new THREE.Mesh(new THREE.BoxGeometry(PLAY_WIDTH + 2, 0.35, CELL * 1.1), bankMat);
  bank.position.set(0, 0.05, rowZ(ROW.HOME));
  bank.receiveShadow = true;
  bank.castShadow = true;
  parent.add(bank);

  const moss = new THREE.MeshStandardMaterial({ color: 0x558b2f, roughness: 1 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(PLAY_WIDTH + 2, 0.08, CELL * 1.05), moss);
  top.position.set(0, 0.24, rowZ(ROW.HOME));
  top.receiveShadow = true;
  parent.add(top);

  // Reeds behind homes
  for (let i = 0; i < 18; i++) {
    const reed = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.03, 0.7 + Math.random() * 0.5, 5),
      new THREE.MeshStandardMaterial({ color: 0x33691e, roughness: 0.85 }),
    );
    reed.position.set(
      (Math.random() - 0.5) * PLAY_WIDTH,
      0.55,
      rowZ(ROW.HOME) + 0.55 + Math.random() * 0.3,
    );
    reed.castShadow = true;
    parent.add(reed);
  }
}

function addGrassTufts(parent: THREE.Object3D, row: number): void {
  const mat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 1 });
  for (let i = 0; i < 14; i++) {
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.2, 4), mat);
    blade.position.set(
      (Math.random() - 0.5) * (PLAY_WIDTH - 1),
      0.1,
      rowZ(row) + (Math.random() - 0.5) * 0.4,
    );
    parent.add(blade);
  }
}

function addBorders(parent: THREE.Object3D): void {
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x1b5e20, roughness: 0.9 });
  for (const side of [-1, 1]) {
    for (let r = 0; r < ROW_COUNT; r++) {
      if (r >= ROW.RIVER_1 && r <= ROW.RIVER_5) continue;
      const bush = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), bushMat);
      bush.scale.set(1.2, 0.8, 1);
      bush.position.set(side * (PLAY_WIDTH / 2 + 0.7), 0.2, rowZ(r));
      bush.castShadow = true;
      parent.add(bush);
    }
  }
}

function addBackdrop(parent: THREE.Object3D): void {
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.95 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.85 });
  for (let i = 0; i < 12; i++) {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.4, 8), trunkMat);
    trunk.position.y = 0.7;
    trunk.castShadow = true;
    tree.add(trunk);
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 10), leafMat);
    canopy.position.y = 1.7;
    canopy.castShadow = true;
    tree.add(canopy);
    tree.position.set(
      (Math.random() - 0.5) * (PLAY_WIDTH + 8),
      0,
      rowZ(ROW.HOME) + 2.5 + Math.random() * 4,
    );
    parent.add(tree);
  }

  // Ground beyond
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 40),
    new THREE.MeshStandardMaterial({ color: 0x4e7a3e, roughness: 1 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.12, WORLD_DEPTH / 2);
  ground.receiveShadow = true;
  parent.add(ground);
}
