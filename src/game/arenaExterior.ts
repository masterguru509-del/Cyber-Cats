import * as THREE from 'three';
import type { ProceduralTextureSet } from './textures';

export interface ExteriorEnvironment {
  group: THREE.Group;
  setVisible: (visible: boolean) => void;
  update: (dt: number, elapsed: number) => void;
  dispose: () => void;
}

interface QueueWalker {
  root: THREE.Group;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  laneX: number;
  progress: number; // 0..1 from plaza curb into entrance lobby
  speed: number;
  phase: number;
}

interface SecurityGuardRig {
  root: THREE.Group;
  rightArm: THREE.Group;
  head: THREE.Group;
  phase: number;
}

interface MovingCar {
  group: THREE.Group;
  baseX: number;
  baseZ: number;
  dir: number;
  speed: number;
  phase: number;
}

export function createArenaExterior(
  scene: THREE.Scene,
  textures: ProceduralTextureSet,
  enableShadows: boolean,
): ExteriorEnvironment {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Shared exterior PBR materials
  const pavementMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.plazaPavement,
      roughness: 0.42,
      metalness: 0.28,
    }),
  );
  const concreteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85, metalness: 0.14 }),
  );
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.34, metalness: 0.84 }),
  );
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0x92400e,
      emissiveIntensity: 0.25,
      metalness: 0.86,
      roughness: 0.22,
    }),
  );
  const facadeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.buildingFacade,
      roughness: 0.52,
      metalness: 0.45,
      side: THREE.DoubleSide,
    }),
  );
  const lobbyGlowMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xfef3c7, transparent: true, opacity: 0.38 }),
  );
  const velvetRopeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.72, metalness: 0.1 }),
  );
  const cyanNeonMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  const amberNeonMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
  const redTailMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xef4444 }));
  const headlightMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfffbeb }));

  // Street/plaza elevation
  const PLAZA_Y = -1.65;

  // 1) Wet Neon Plaza & Boulevard Asphalt
  const plazaGround = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(140, 140)), pavementMat);
  plazaGround.rotation.x = -Math.PI / 2;
  plazaGround.position.set(0, PLAZA_Y, 16);
  plazaGround.receiveShadow = enableShadows;
  group.add(plazaGround);

  // Raised concrete pedestrian promenade & grand steps up to doors
  const sidewalk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(44, 0.26, 22)), concreteMat);
  sidewalk.position.set(0, PLAZA_Y + 0.13, 33);
  group.add(sidewalk);

  const step1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16, 0.24, 5.2)), concreteMat);
  step1.position.set(0, PLAZA_Y + 0.38, 26.8);
  group.add(step1);

  const step2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13.5, 0.26, 3.6)), concreteMat);
  step2.position.set(0, PLAZA_Y + 0.62, 25.0);
  group.add(step2);

  // Road divider & glowing crosswalk strips
  const curbMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 }));
  const curbLine = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(82, 0.14, 0.5)), curbMat);
  curbLine.position.set(0, PLAZA_Y + 0.07, 44.2);
  group.add(curbLine);

  const stripeGeo = trackGeo(new THREE.PlaneGeometry(0.95, 4.2));
  const stripeMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.75 }));
  for (let i = -3; i <= 3; i++) {
    const cw = new THREE.Mesh(stripeGeo, stripeMat);
    cw.rotation.x = -Math.PI / 2;
    cw.position.set(i * 1.85, PLAZA_Y + 0.02, 47.4);
    group.add(cw);
  }

  // 2) Monumental Arena Exterior Shell (leaves central glass entrance portal clear at z=+22..+26)
  const shellGeo = trackGeo(
    new THREE.CylinderGeometry(24.0, 24.8, 12.8, 44, 1, true, 0.26, Math.PI * 2 - 0.52),
  );
  const shellMesh = new THREE.Mesh(shellGeo, facadeMat);
  shellMesh.position.set(0, 4.6, 0);
  group.add(shellMesh);

  // Exterior Roof Crown Ring
  const crownRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(24.2, 0.55, 8, 48)),
    darkMetalMat,
  );
  crownRing.rotation.x = Math.PI / 2;
  crownRing.position.y = 11.1;
  group.add(crownRing);

  const crownNeon = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(24.55, 0.12, 6, 48)),
    amberNeonMat,
  );
  crownNeon.rotation.x = Math.PI / 2;
  crownNeon.position.y = 11.15;
  group.add(crownNeon);

  // Grand Entrance Portal Towers & Marquee Canopy (z = +23.5 .. +27.5, clear 7.8m central fly-in tunnel!)
  const pylonGeo = trackGeo(new THREE.BoxGeometry(2.4, 12.6, 3.8));
  [-5.2, 5.2].forEach((px) => {
    const pylon = new THREE.Mesh(pylonGeo, darkMetalMat);
    pylon.position.set(px, 4.65, 25.0);
    group.add(pylon);

    const trim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 11.6, 0.18)), cyanNeonMat);
    trim.position.set(px + (px < 0 ? 1.22 : -1.22), 4.65, 26.85);
    group.add(trim);
  });

  // Illuminated Entrance Canopy Overhang (y = 5.4, leaving y = -0.8..+5.1 completely open for fly-through)
  const canopy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.2, 0.85, 5.2)), darkMetalMat);
  canopy.position.set(0, 5.75, 26.6);
  group.add(canopy);

  const marqueeFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(13.8, 2.55)),
    trackMat(new THREE.MeshBasicMaterial({ map: textures.arenaMarquee })),
  );
  marqueeFace.position.set(0, 7.25, 28.45);
  group.add(marqueeFace);

  const marqueeBacking = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(14.3, 2.85, 0.45)),
    darkMetalMat,
  );
  marqueeBacking.position.set(0, 7.25, 28.18);
  group.add(marqueeBacking);

  // Warm illuminated glass atrium floor & side fins inside the portal
  const lobbyFloorGlow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(8.8, 6.2)), lobbyGlowMat);
  lobbyFloorGlow.rotation.x = -Math.PI / 2;
  lobbyFloorGlow.position.set(0, PLAZA_Y + 0.78, 22.8);
  group.add(lobbyFloorGlow);

  // Towering Main-Event Hero Billboard above the entrance (target of Act 3 zoom!)
  const heroBillboardMat = trackMat(
    new THREE.MeshBasicMaterial({ map: textures.eventPosterBillboard }),
  );
  const heroPosterFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(13.6, 6.4, 0.5)),
    darkMetalMat,
  );
  heroPosterFrame.position.set(0, 11.95, 27.1);
  group.add(heroPosterFrame);

  const heroPosterScreen = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(12.9, 5.9)),
    heroBillboardMat,
  );
  heroPosterScreen.position.set(0, 11.95, 27.38);
  group.add(heroPosterScreen);

  // 3) Sweeping Rooftop Searchlights (4 animated nocturnal sky beams)
  const searchlightMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const searchBeamGeo = trackGeo(new THREE.ConeGeometry(2.2, 26, 14, 1, true));
  searchBeamGeo.translate(0, 13, 0);
  const searchlights: Array<{ pivot: THREE.Group; phase: number; baseZ: number }> = [];
  [
    [-12, 18],
    [12, 18],
    [-19, -8],
    [19, -8],
  ].forEach(([sx, sz], idx) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx, 11.2, sz);
    const housing = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.55, 0.8, 10)), darkMetalMat);
    pivot.add(housing);
    const beam = new THREE.Mesh(searchBeamGeo, searchlightMat);
    pivot.add(beam);
    group.add(pivot);
    searchlights.push({ pivot, phase: idx * 1.4, baseZ: sx < 0 ? -0.22 : 0.22 });
  });

  // 4) City Street Billboards (City Sponsor Ads + Secondary Fight Posters)
  const plazaSignPostGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.34, 7.6, 10));
  const cityAdMats = textures.cityAdBillboards.map((tex) =>
    trackMat(new THREE.MeshBasicMaterial({ map: tex })),
  );

  const placeStreetBillboard = (
    x: number,
    z: number,
    rotY: number,
    w: number,
    h: number,
    yCenter: number,
    mat: THREE.Material,
  ) => {
    const bbGroup = new THREE.Group();
    bbGroup.position.set(x, PLAZA_Y, z);
    bbGroup.rotation.y = rotY;

    const pole = new THREE.Mesh(plazaSignPostGeo, darkMetalMat);
    pole.position.y = 3.8;
    bbGroup.add(pole);

    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.5, h + 0.45, 0.38)), darkMetalMat);
    frame.position.y = yCenter;
    bbGroup.add(frame);

    const face = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, h)), mat);
    face.position.set(0, yCenter, 0.21);
    bbGroup.add(face);

    const backFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, h)), mat);
    backFace.position.set(0, yCenter, -0.21);
    backFace.rotation.y = Math.PI;
    bbGroup.add(backFace);

    group.add(bbGroup);
  };

  placeStreetBillboard(-19.5, 42.5, 0.42, 7.2, 3.6, 6.4, cityAdMats[0]);
  placeStreetBillboard(19.5, 42.5, -0.42, 7.2, 3.6, 6.4, cityAdMats[1]);
  placeStreetBillboard(-13.8, 30.0, 0.24, 6.8, 3.4, 6.0, heroBillboardMat);
  placeStreetBillboard(13.8, 30.0, -0.24, 6.8, 3.4, 6.0, cityAdMats[0]);
  placeStreetBillboard(-26.0, 56.0, 0.55, 8.2, 4.0, 7.2, heroBillboardMat);
  placeStreetBillboard(26.0, 56.0, -0.55, 8.2, 4.0, 7.2, cityAdMats[1]);

  // 5) Distant Neon City Skyline Towers
  const towerMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x090f1e, roughness: 0.75, metalness: 0.3 }),
  );
  const windowStripMatA = trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  const windowStripMatB = trackMat(new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
  const skyTowers = [
    [-46, 36, 12, 34, 12],
    [-42, 6, 14, 44, 14],
    [-44, -26, 12, 38, 12],
    [46, 36, 12, 36, 12],
    [42, 6, 14, 48, 14],
    [44, -26, 12, 32, 12],
    [-24, -46, 16, 40, 14],
    [24, -46, 16, 42, 14],
    [0, -54, 18, 52, 14],
    [-58, 56, 14, 28, 14],
    [58, 56, 14, 30, 14],
    [-34, 72, 11, 24, 11],
    [34, 72, 11, 26, 11],
  ];
  skyTowers.forEach(([tx, tz, tw, th, td], idx) => {
    const bldg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(tw, th, td)), towerMat);
    bldg.position.set(tx, PLAZA_Y + th * 0.5, tz);
    group.add(bldg);

    const roofStrip = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(tw + 0.25, 0.35, td + 0.25)),
      idx % 2 === 0 ? windowStripMatA : windowStripMatB,
    );
    roofStrip.position.set(tx, PLAZA_Y + th - 0.6, tz);
    group.add(roofStrip);

    // Subtle vertical illuminated skyscraper spine
    const spine = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.32, th * 0.72, 0.32)),
      idx % 3 === 0 ? windowStripMatB : windowStripMatA,
    );
    spine.position.set(tx + (tx < 0 ? tw * 0.51 : -tw * 0.51), PLAZA_Y + th * 0.52, tz + td * 0.3);
    group.add(spine);
  });

  // 6) Composite Parked & Arriving Luxury Cyber-Cars Along Plaza Avenue (9 Vehicles)
  const carChassisGeo = trackGeo(new THREE.BoxGeometry(4.3, 0.72, 1.95));
  const carCabinGeo = trackGeo(new THREE.BoxGeometry(2.15, 0.58, 1.65));
  const carWheelGeo = trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 12));
  const carHeadGeo = trackGeo(new THREE.BoxGeometry(0.12, 0.16, 0.42));
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0x09111f, roughness: 0.14, metalness: 0.5, clearcoat: 0.9 }),
  );
  const tireMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0b0f17, roughness: 0.85 }));
  const carPaintMats = [
    trackMat(new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.24, metalness: 0.75, clearcoat: 0.8 })),
    trackMat(new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, roughness: 0.24, metalness: 0.6, clearcoat: 0.8 })),
    trackMat(new THREE.MeshPhysicalMaterial({ color: 0x991b1b, roughness: 0.26, metalness: 0.68, clearcoat: 0.8 })),
    trackMat(new THREE.MeshPhysicalMaterial({ color: 0x0369a1, roughness: 0.24, metalness: 0.72, clearcoat: 0.8 })),
    trackMat(new THREE.MeshPhysicalMaterial({ color: 0xd97706, roughness: 0.28, metalness: 0.7, clearcoat: 0.8 })),
  ];

  const buildCar = (paintIdx: number, lengthScale = 1): THREE.Group => {
    const car = new THREE.Group();
    const chassis = new THREE.Mesh(carChassisGeo, carPaintMats[paintIdx % carPaintMats.length]);
    chassis.position.y = 0.58;
    chassis.scale.x = lengthScale;
    car.add(chassis);

    const cabin = new THREE.Mesh(carCabinGeo, glassMat);
    cabin.position.set(-0.15 * lengthScale, 1.15, 0);
    cabin.scale.x = lengthScale * 0.95;
    car.add(cabin);

    [
      [-1.35 * lengthScale, 0.36, -0.92],
      [-1.35 * lengthScale, 0.36, 0.92],
      [1.35 * lengthScale, 0.36, -0.92],
      [1.35 * lengthScale, 0.36, 0.92],
    ].forEach(([wx, wy, wz]) => {
      const w = new THREE.Mesh(carWheelGeo, tireMat);
      w.rotation.x = Math.PI / 2;
      w.position.set(wx, wy, wz);
      car.add(w);
    });

    [-0.65, 0.65].forEach((hz) => {
      const hl = new THREE.Mesh(carHeadGeo, headlightMat);
      hl.position.set(2.14 * lengthScale, 0.62, hz);
      car.add(hl);

      const tl = new THREE.Mesh(carHeadGeo, redTailMat);
      tl.position.set(-2.14 * lengthScale, 0.65, hz);
      car.add(tl);
    });

    return car;
  };

  // Static parked VIP vehicles along curb
  const parkedCarConfigs: Array<[number, number, number, number, number]> = [
    [-16.5, 46.2, 0.06, 0, 1.18],
    [-10.2, 46.0, -0.04, 1, 1.0],
    [10.8, 46.1, Math.PI + 0.05, 2, 1.0],
    [17.2, 46.3, Math.PI - 0.04, 3, 1.12],
    [-23.5, 49.5, 0.14, 4, 1.0],
    [23.5, 49.5, Math.PI - 0.12, 0, 1.22],
    [-6.5, 53.5, -0.08, 2, 1.0],
  ];
  parkedCarConfigs.forEach(([cx, cz, ry, paint, lScale]) => {
    const car = buildCar(paint, lScale);
    car.position.set(cx, PLAZA_Y, cz);
    car.rotation.y = ry;
    group.add(car);
  });

  // 2 slowly cruising / arriving cyber-sedans on the boulevard lane
  const movingCars: MovingCar[] = [];
  [
    { x: -18, z: 51.4, dir: 1, speed: 4.8, paint: 1 },
    { x: 18, z: 55.2, dir: -1, speed: 5.4, paint: 3 },
  ].forEach((cfg, idx) => {
    const car = buildCar(cfg.paint, 1.05);
    car.position.set(cfg.x, PLAZA_Y, cfg.z);
    car.rotation.y = cfg.dir > 0 ? 0 : Math.PI;
    group.add(car);
    movingCars.push({
      group: car,
      baseX: cfg.x,
      baseZ: cfg.z,
      dir: cfg.dir,
      speed: cfg.speed,
      phase: idx * 3.5,
    });
  });

  // 7) Ticket Booths, Velvet Ropes & Cyber-Cat Security Guards (Bouncers)
  const boothSignMat = trackMat(new THREE.MeshBasicMaterial({ map: textures.ticketBoothSign }));
  [-6.8, 6.8].forEach((bx) => {
    const booth = new THREE.Group();
    booth.position.set(bx, PLAZA_Y + 0.26, 33.4);

    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 1.05, 2.0)), darkMetalMat);
    base.position.y = 0.52;
    booth.add(base);

    const glass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 1.2, 1.8)), glassMat);
    glass.position.y = 1.65;
    booth.add(glass);

    const roof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.9, 0.42, 2.3)), darkMetalMat);
    roof.position.y = 2.45;
    booth.add(roof);

    const sign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.6, 0.56)), boothSignMat);
    sign.position.set(0, 2.48, 1.18);
    booth.add(sign);

    group.add(booth);
  });

  // Gold Stanchion Posts & Red Velvet Ropes guiding queues into doors
  const postGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.06, 1.0, 8));
  const ropeGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 2.4, 8));
  [-4.2, -1.2, 1.2, 4.2].forEach((rx) => {
    for (let zStep = 28; zStep <= 40; zStep += 2.4) {
      const post = new THREE.Mesh(postGeo, goldMat);
      post.position.set(rx, PLAZA_Y + 0.76, zStep);
      group.add(post);

      if (zStep < 40) {
        const rope = new THREE.Mesh(ropeGeo, velvetRopeMat);
        rope.rotation.x = Math.PI / 2;
        rope.position.set(rx, PLAZA_Y + 1.04, zStep + 1.2);
        group.add(rope);
      }
    }
  });

  // 4 Broad-Shouldered Arena Security Guards at the entrance & velvet ropes
  const guardVestMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0b0f19, roughness: 0.45, metalness: 0.4 }),
  );
  const guardFurMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x64748b, map: textures.citizenFur, roughness: 0.72 }),
  );
  const securityGuards: SecurityGuardRig[] = [];
  const guardCoords: Array<[number, number, number]> = [
    [-3.6, 27.6, 0.25],
    [3.6, 27.6, -0.25],
    [-4.6, 35.8, 0.45],
    [4.6, 35.8, -0.45],
  ];
  guardCoords.forEach(([gx, gz, gyaw], idx) => {
    const gRoot = new THREE.Group();
    const yBase = gz < 29 ? PLAZA_Y + 0.65 : PLAZA_Y + 0.26;
    gRoot.position.set(gx, yBase, gz);
    gRoot.rotation.y = gyaw;

    const legs = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.85, 0.26)), darkMetalMat);
    legs.position.y = 0.42;
    gRoot.add(legs);

    const torso = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.74, 0.34)), guardVestMat);
    torso.position.y = 1.18;
    gRoot.add(torso);

    // Gold "SECURITY" chest badge
    const badge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.08, 0.04)), goldMat);
    badge.position.set(0.14, 1.32, 0.18);
    gRoot.add(badge);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.72, 0);
    const cranium = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 12, 10)), guardFurMat);
    headGroup.add(cranium);
    const visor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.048, 0.06)), amberNeonMat);
    visor.position.set(0, 0.02, 0.14);
    headGroup.add(visor);
    gRoot.add(headGroup);

    const leftArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.15, 0.62, 0.15)), guardVestMat);
    leftArm.position.set(-0.37, 1.14, 0);
    leftArm.rotation.z = 0.14;
    gRoot.add(leftArm);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.37, 1.4, 0);
    const rArmMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.15, 0.6, 0.15)), guardVestMat);
    rArmMesh.position.y = -0.26;
    rightArm.add(rArmMesh);
    gRoot.add(rightArm);

    group.add(gRoot);
    securityGuards.push({ root: gRoot, rightArm, head: headGroup, phase: idx * 1.6 });
  });

  // 8) Animated Queues of Ticketed Spectators Walking Into the Arena (36 Walkers)
  const walkerBodyGeo = trackGeo(new THREE.BoxGeometry(0.36, 0.56, 0.24));
  const walkerLimbGeo = trackGeo(new THREE.BoxGeometry(0.12, 0.44, 0.12));
  const walkerHeadGeo = trackGeo(new THREE.SphereGeometry(0.135, 10, 8));
  const walkerJacketMats = [
    trackMat(new THREE.MeshStandardMaterial({ color: 0x0284c7, map: textures.crowdHoodie, roughness: 0.7 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xb91c1c, map: textures.crowdBomber, roughness: 0.62 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, map: textures.crowdSuit, roughness: 0.5 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x0d9488, map: textures.crowdJersey, roughness: 0.68 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x7e22ce, map: textures.crowdHoodie, roughness: 0.7 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xd97706, map: textures.crowdBomber, roughness: 0.62 })),
  ];
  const walkerFurMats = [
    trackMat(new THREE.MeshStandardMaterial({ color: 0xe6edf5, map: textures.citizenFur, roughness: 0.74 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xe69a4e, map: textures.citizenFur, roughness: 0.74 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x475569, map: textures.citizenFurTuxedo, roughness: 0.74 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xf3e4c3, map: textures.citizenFurSiamese, roughness: 0.74 })),
  ];

  const queueWalkers: QueueWalker[] = [];
  const walkerCount = 36;
  for (let i = 0; i < walkerCount; i++) {
    const wRoot = new THREE.Group();
    const jMat = walkerJacketMats[i % walkerJacketMats.length];
    const fMat = walkerFurMats[(i * 3) % walkerFurMats.length];

    const body = new THREE.Mesh(walkerBodyGeo, jMat);
    body.position.y = 0.92;
    wRoot.add(body);

    const head = new THREE.Mesh(walkerHeadGeo, fMat);
    head.position.y = 1.35;
    wRoot.add(head);

    const lArm = new THREE.Mesh(walkerLimbGeo, jMat);
    lArm.position.set(-0.24, 0.9, 0);
    const rArm = new THREE.Mesh(walkerLimbGeo, jMat);
    rArm.position.set(0.24, 0.9, 0);
    const lLeg = new THREE.Mesh(walkerLimbGeo, darkMetalMat);
    lLeg.position.set(-0.1, 0.42, 0);
    const rLeg = new THREE.Mesh(walkerLimbGeo, darkMetalMat);
    rLeg.position.set(0.1, 0.42, 0);
    wRoot.add(lArm, rArm, lLeg, rLeg);

    // Every 3rd fan holds a glowing smartphone or cyan/red scarf accent
    if (i % 3 === 0) {
      const phone = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.14, 0.02)), cyanNeonMat);
      phone.position.set(0.24, 1.15, 0.18);
      wRoot.add(phone);
    }

    const lane = i % 2 === 0 ? -2.7 : 2.7;
    const laneJitter = ((i * 17) % 5 - 2) * 0.24;
    wRoot.rotation.y = Math.PI; // facing toward entrance (-Z)
    group.add(wRoot);
    queueWalkers.push({
      root: wRoot,
      leftArm: lArm,
      rightArm: rArm,
      leftLeg: lLeg,
      rightLeg: rLeg,
      laneX: lane + laneJitter,
      progress: i / walkerCount,
      speed: 0.055 + (i % 4) * 0.008,
      phase: i * 0.72,
    });
  }

  const update = (dt: number, elapsed: number) => {
    if (!group.visible) return;

    // Sweep rooftop searchlights dramatically into night sky
    for (let i = 0; i < searchlights.length; i++) {
      const sl = searchlights[i];
      sl.pivot.rotation.x = -0.32 + Math.sin(elapsed * 0.75 + sl.phase) * 0.26;
      sl.pivot.rotation.z = sl.baseZ + Math.cos(elapsed * 0.58 + sl.phase) * 0.22;
    }

    // Cruise boulevard vehicles
    for (let i = 0; i < movingCars.length; i++) {
      const mc = movingCars[i];
      const span = 64;
      const offset = ((elapsed * mc.speed + mc.phase * 8) % span) - span * 0.5;
      mc.group.position.x = offset * mc.dir;
    }

    // Security guards check tickets & scan plaza
    for (let i = 0; i < securityGuards.length; i++) {
      const g = securityGuards[i];
      g.head.rotation.y = Math.sin(elapsed * 1.1 + g.phase) * 0.35;
      g.rightArm.rotation.x = -0.45 + Math.max(0, Math.sin(elapsed * 2.2 + g.phase)) * -0.55;
    }

    // Ticket queue fans step forward toward entrance portal & up steps
    for (let i = 0; i < queueWalkers.length; i++) {
      const w = queueWalkers[i];
      w.progress = (w.progress + dt * w.speed) % 1;
      const zPos = THREE.MathUtils.lerp(43.8, 22.0, w.progress);
      const stepLift = zPos < 25.4 ? 0.65 : zPos < 28.4 ? 0.4 : 0.26;
      const swing = Math.sin(elapsed * 6.4 + w.phase) * 0.36;

      w.root.position.set(w.laneX, PLAZA_Y + stepLift + Math.abs(swing) * 0.04, zPos);
      w.leftLeg.rotation.x = swing;
      w.rightLeg.rotation.x = -swing;
      w.leftArm.rotation.x = -swing * 0.7;
      w.rightArm.rotation.x = swing * 0.7;
    }
  };

  return {
    group,
    setVisible: (v: boolean) => {
      group.visible = v;
    },
    update,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      scene.remove(group);
    },
  };
}
