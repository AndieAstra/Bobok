import * as THREE from "three";

const frogGreen = 0x3f9b45;
const frogBelly = 0xc8e6a0;
const frogDark = 0x1f5c28;

export function createFrogMesh(opts?: { lady?: boolean; home?: boolean }): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: opts?.lady ? 0x9b4dff : frogGreen,
    roughness: 0.55,
    metalness: 0.05,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: opts?.lady ? 0xe8d0ff : frogBelly,
    roughness: 0.7,
  });
  const eyeWhite = new THREE.MeshStandardMaterial({ color: 0xf5fff5, roughness: 0.6 });
  const eyePupil = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.3 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 16), bodyMat);
  body.scale.set(1.15, 0.75, 1.35);
  body.position.y = 0.22;
  body.castShadow = true;
  g.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), bellyMat);
  belly.scale.set(1.1, 0.7, 1.2);
  belly.position.set(0, 0.14, 0.06);
  g.add(belly);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), bodyMat);
  head.position.set(0, 0.32, 0.22);
  head.castShadow = true;
  g.add(head);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), eyeWhite);
    eye.position.set(side * 0.1, 0.42, 0.3);
    g.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), eyePupil);
    pupil.position.set(side * 0.1, 0.43, 0.36);
    g.add(pupil);

    const thigh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.06, 0.12, 4, 8),
      new THREE.MeshStandardMaterial({ color: frogDark, roughness: 0.65 }),
    );
    thigh.position.set(side * 0.22, 0.12, -0.05);
    thigh.rotation.z = side * 0.5;
    thigh.castShadow = true;
    g.add(thigh);

    const foot = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.04, 0.18),
      new THREE.MeshStandardMaterial({ color: frogDark, roughness: 0.7 }),
    );
    foot.position.set(side * 0.28, 0.03, 0.08);
    foot.castShadow = true;
    g.add(foot);
  }

  if (opts?.home) {
    g.scale.setScalar(0.85);
    g.rotation.y = Math.PI;
  }

  return g;
}

export function createCar(color: number): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.35,
    metalness: 0.45,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x88c4e8,
    roughness: 0.15,
    metalness: 0.6,
    transparent: true,
    opacity: 0.75,
  });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.28, 0.48), bodyMat);
  chassis.position.y = 0.22;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  g.add(chassis);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 0.44), glassMat);
  cabin.position.set(-0.05, 0.42, 0);
  cabin.castShadow = true;
  g.add(cabin);

  const bumper = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.1, 0.5),
    new THREE.MeshStandardMaterial({ color: 0xdddddd, metalness: 0.8, roughness: 0.3 }),
  );
  bumper.position.set(0.48, 0.18, 0);
  g.add(bumper);

  for (const [x, z] of [
    [-0.28, 0.24],
    [0.28, 0.24],
    [-0.28, -0.24],
    [0.28, -0.24],
  ] as const) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 12), wheelMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(x, 0.1, z);
    wheel.castShadow = true;
    g.add(wheel);
  }

  const lightMat = new THREE.MeshStandardMaterial({
    color: 0xfff2c2,
    emissive: 0xffcc66,
    emissiveIntensity: 0.6,
  });
  for (const z of [-0.16, 0.16]) {
    const light = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 0.08), lightMat);
    light.position.set(0.46, 0.24, z);
    g.add(light);
  }

  g.userData.length = 0.95;
  g.userData.width = 0.5;
  return g;
}

export function createTruck(): THREE.Group {
  const g = new THREE.Group();
  const cabMat = new THREE.MeshStandardMaterial({
    color: 0xc62828,
    roughness: 0.4,
    metalness: 0.35,
  });
  const trailerMat = new THREE.MeshStandardMaterial({
    color: 0xd7ccc8,
    roughness: 0.55,
    metalness: 0.2,
  });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });

  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.55), cabMat);
  cab.position.set(0.85, 0.35, 0);
  cab.castShadow = true;
  g.add(cab);

  const trailer = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.55, 0.58), trailerMat);
  trailer.position.set(-0.35, 0.38, 0);
  trailer.castShadow = true;
  trailer.receiveShadow = true;
  g.add(trailer);

  for (const x of [-0.9, -0.35, 0.35, 0.95]) {
    for (const z of [-0.3, 0.3]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 12), wheelMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(x, 0.12, z);
      wheel.castShadow = true;
      g.add(wheel);
    }
  }

  g.userData.length = 2.3;
  g.userData.width = 0.6;
  return g;
}

export function createLog(length: number): THREE.Group {
  const g = new THREE.Group();
  const bark = new THREE.MeshStandardMaterial({
    color: 0x6d4c2f,
    roughness: 0.95,
    metalness: 0.0,
  });
  const end = new THREE.MeshStandardMaterial({
    color: 0xc4a574,
    roughness: 0.8,
  });

  const log = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.24, length, 14),
    bark,
  );
  log.rotation.z = Math.PI / 2;
  log.position.y = 0.12;
  log.castShadow = true;
  log.receiveShadow = true;
  g.add(log);

  for (const side of [-1, 1]) {
    const cap = new THREE.Mesh(new THREE.CircleGeometry(0.23, 14), end);
    cap.rotation.y = (Math.PI / 2) * side;
    cap.position.set((side * length) / 2, 0.12, 0);
    g.add(cap);
  }

  // Knots
  for (let i = 0; i < 3; i++) {
    const knot = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0x4e3422, roughness: 1 }),
    );
    knot.position.set((Math.random() - 0.5) * length * 0.6, 0.28, (Math.random() - 0.5) * 0.15);
    g.add(knot);
  }

  g.userData.length = length;
  return g;
}

export function createTurtleGroup(count: number, diving = false): THREE.Group {
  const g = new THREE.Group();
  const spacing = 0.55;
  const shellMat = new THREE.MeshStandardMaterial({
    color: diving ? 0x3e6b4a : 0x4a7c59,
    roughness: 0.7,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0x6b8f3a,
    roughness: 0.65,
  });

  for (let i = 0; i < count; i++) {
    const t = new THREE.Group();
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), shellMat);
    shell.scale.set(1.2, 0.55, 1.1);
    shell.position.y = 0.1;
    shell.castShadow = true;
    t.add(shell);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), skinMat);
    head.position.set(0.2, 0.08, 0);
    t.add(head);

    for (const z of [-0.14, 0.14]) {
      const flipper = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.1), skinMat);
      flipper.position.set(0, 0.04, z);
      t.add(flipper);
    }

    t.position.x = (i - (count - 1) / 2) * spacing;
    g.add(t);
  }

  g.userData.length = count * spacing + 0.2;
  g.userData.diving = diving;
  return g;
}

export function createAlligator(): THREE.Group {
  const g = new THREE.Group();
  const hideMat = new THREE.MeshStandardMaterial({
    color: 0x2f5a28,
    roughness: 0.82,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x1e3d1a,
    roughness: 0.88,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0xc4b86a,
    roughness: 0.75,
  });
  const toothMat = new THREE.MeshStandardMaterial({
    color: 0xf5f0e0,
    roughness: 0.35,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xd4e157,
    emissive: 0x556600,
    emissiveIntensity: 0.35,
    roughness: 0.4,
  });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.3 });

  // Long tapered body
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.85, 6, 12), hideMat);
  torso.rotation.z = Math.PI / 2;
  torso.position.set(-0.05, 0.14, 0);
  torso.castShadow = true;
  g.add(torso);

  const belly = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.7, 4, 10), bellyMat);
  belly.rotation.z = Math.PI / 2;
  belly.position.set(-0.05, 0.04, 0);
  g.add(belly);

  // Thick neck into head
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.3), hideMat);
  neck.position.set(0.45, 0.14, 0);
  neck.castShadow = true;
  g.add(neck);

  // Long snout (upper jaw) — the classic alligator silhouette
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.14, 0.26), hideMat);
  snout.position.set(0.92, 0.16, 0);
  snout.castShadow = true;
  g.add(snout);

  const snoutTip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.2), darkMat);
  snoutTip.position.set(1.28, 0.15, 0);
  g.add(snoutTip);

  // Nostrils
  for (const z of [-0.05, 0.05]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), darkMat);
    nostril.position.set(1.32, 0.2, z);
    g.add(nostril);
  }

  // Lower jaw (animated)
  const jaw = new THREE.Group();
  jaw.name = "jaw";
  jaw.position.set(0.58, 0.08, 0);
  const jawMesh = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.24), bellyMat);
  jawMesh.position.set(0.35, -0.02, 0);
  jawMesh.castShadow = true;
  jaw.add(jawMesh);

  // Teeth along both jaws
  for (let i = 0; i < 7; i++) {
    const upper = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.07, 5), toothMat);
    upper.rotation.x = Math.PI;
    upper.position.set(0.62 + i * 0.09, 0.08, i % 2 === 0 ? 0.08 : -0.08);
    g.add(upper);

    const lower = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.06, 5), toothMat);
    lower.position.set(0.28 + i * 0.085, 0.03, i % 2 === 0 ? -0.07 : 0.07);
    jaw.add(lower);
  }
  g.add(jaw);

  // Raised bump eyes (very readable as a gator)
  for (const z of [-0.1, 0.1]) {
    const socket = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), darkMat);
    socket.position.set(0.48, 0.28, z);
    socket.castShadow = true;
    g.add(socket);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), eyeMat);
    eye.position.set(0.5, 0.32, z);
    g.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), pupilMat);
    pupil.scale.set(0.5, 1.2, 1);
    pupil.position.set(0.53, 0.33, z);
    g.add(pupil);
  }

  // Dorsal scutes / ridges down the back
  for (let i = 0; i < 8; i++) {
    const scute = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.1, 4), darkMat);
    scute.position.set(-0.55 + i * 0.14, 0.32, 0);
    g.add(scute);
    if (i % 2 === 0) {
      for (const z of [-0.08, 0.08]) {
        const side = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.07, 4), darkMat);
        side.position.set(-0.55 + i * 0.14, 0.28, z);
        g.add(side);
      }
    }
  }

  // Legs
  for (const [x, z] of [
    [0.15, 0.2],
    [0.15, -0.2],
    [-0.35, 0.2],
    [-0.35, -0.2],
  ] as const) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.1, 3, 6), hideMat);
    leg.position.set(x, 0.06, z);
    leg.rotation.x = z > 0 ? -0.6 : 0.6;
    g.add(leg);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.1), darkMat);
    foot.position.set(x + 0.04, 0.02, z * 1.15);
    g.add(foot);
  }

  // Long tapering tail
  const tailBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.1, 0.55, 8), hideMat);
  tailBase.rotation.z = Math.PI / 2;
  tailBase.position.set(-0.75, 0.12, 0);
  tailBase.castShadow = true;
  g.add(tailBase);

  const tailTip = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.03, 0.55, 8), hideMat);
  tailTip.rotation.z = Math.PI / 2;
  tailTip.position.set(-1.25, 0.1, 0);
  tailTip.castShadow = true;
  g.add(tailTip);

  for (let i = 0; i < 5; i++) {
    const ridge = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.08, 4), darkMat);
    ridge.position.set(-0.95 - i * 0.12, 0.22 - i * 0.01, 0);
    g.add(ridge);
  }

  g.userData.length = 2.6;
  return g;
}

export function createFly(): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.4, metalness: 0.2 }),
  );
  body.position.y = 0.35;
  g.add(body);

  const wingMat = new THREE.MeshStandardMaterial({
    color: 0xccffff,
    transparent: true,
    opacity: 0.55,
    roughness: 0.2,
  });
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.CircleGeometry(0.1, 10), wingMat);
    wing.position.set(side * 0.08, 0.38, 0);
    wing.rotation.y = side * 0.5;
    wing.name = side > 0 ? "wingR" : "wingL";
    g.add(wing);
  }
  return g;
}

export function createSnake(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x6b8e23, roughness: 0.55 });
  const pattern = new THREE.MeshStandardMaterial({ color: 0x3d5a1a, roughness: 0.6 });

  for (let i = 0; i < 8; i++) {
    const seg = new THREE.Mesh(new THREE.SphereGeometry(0.09 - i * 0.004, 10, 8), i % 2 ? pattern : mat);
    seg.position.set(i * 0.14 - 0.5, 0.08, Math.sin(i * 0.8) * 0.05);
    seg.castShadow = true;
    g.add(seg);
  }
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), mat);
  head.position.set(-0.62, 0.1, 0);
  g.add(head);
  g.userData.length = 1.2;
  return g;
}
