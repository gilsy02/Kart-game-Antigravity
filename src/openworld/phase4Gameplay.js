// Phase 4: GTA V-Style NYC Open-World Living City Module (ES Module, 100% offline)
// - Camera View Modes ([C]: Chase / Hood / Cockpit / Free Orbit, [B]: Rear View)
// - Live Traffic-Light Cycle & NPC Traffic Stop-at-Red Logic
// - 240 Sidewalk Pedestrians (InstancedMesh, frustumCulled=false, player-dodge AI)
// - 44 Destructible NYC Street Props (InstancedMesh cones & bins, frustumCulled=false)
// - Dynamic Weather ([G]: Clear / Rain / Fog) + Stunt Jump Distance

export const CAMERA_MODE_ORDER = ['chase', 'hood', 'cockpit', 'orbit'];
export const WEATHER_MODE_ORDER = ['clear', 'rain', 'fog'];

export const CAMERA_MODE_LABELS = {
  kr: { chase: '🎥 3인칭 [C]', hood: '🎥 보닛 [C]', cockpit: '🎥 운전석 [C]', orbit: '🎥 자유회전 [C]' },
  en: { chase: '🎥 Chase [C]', hood: '🎥 Hood [C]', cockpit: '🎥 Cockpit [C]', orbit: '🎥 Orbit [C]' },
  es: { chase: '🎥 3ª Pers. [C]', hood: '🎥 Capó [C]', cockpit: '🎥 Cabina [C]', orbit: '🎥 Órbita [C]' }
};

export const WEATHER_MODE_LABELS = {
  kr: { clear: '☀️ 맑음 [G]', rain: '🌧️ 비 [G]', fog: '🌫️ 안개 [G]' },
  en: { clear: '☀️ Clear [G]', rain: '🌧️ Rain [G]', fog: '🌫️ Fog [G]' },
  es: { clear: '☀️ Despejado [G]', rain: '🌧️ Lluvia [G]', fog: '🌫️ Niebla [G]' }
};

/**
 * Computes global 14-second NYC intersection traffic light cycle.
 * 0..6s: N-S Green, E-W Red | 6..7s: N-S Yellow | 7..13s: E-W Green, N-S Red | 13..14s: E-W Yellow
 */
export function getTrafficSignalState(timeSec) {
  const cyc = ((timeSec % 14) + 14) % 14;
  return {
    nsGreen: cyc < 6.0,
    nsYellow: cyc >= 6.0 && cyc < 7.0,
    ewGreen: cyc >= 7.0 && cyc < 13.0,
    ewYellow: cyc >= 13.0
  };
}

/**
 * Returns true if an NPC vehicle should brake/stop for a red traffic light ahead.
 */
export function shouldNpcStopForRedLight(car, sp, timeSec) {
  if (!sp || !car) return false;
  const sig = getTrafficSignalState(timeSec);
  const movingNS = Math.abs(car.dirZ) > Math.abs(car.dirX);
  if (movingNS) {
    if (sig.nsGreen) return false;
    for (let i = 0; i < sp.streets.length; i++) {
      const sz = sp.streets[i];
      const d = (sz - car.z) * Math.sign(car.dirZ);
      if (d > 14.0 && d < 24.5) return true;
    }
  } else {
    if (sig.ewGreen) return false;
    if (car.x > 815 && car.x < 1435) return false;
    for (let i = 0; i < sp.avenues.length; i++) {
      const ax = sp.avenues[i];
      const d = (ax - car.x) * Math.sign(car.dirX);
      if (d > 14.0 && d < 24.5) return true;
    }
  }
  return false;
}

/**
 * Computes desired camera position & lookAt target for Chase / Hood / Cockpit / Orbit / Rear View.
 * Strictly preserves 0° horizon roll (anti-motion-sickness invariant).
 */
export function computeOpenWorldCameraPose(opts) {
  const {
    mode, rearView, orbitYaw, orbitPitch, orbitDist,
    kartPos, heading, smoothY, slopeSin, crashKickY, baseDist, baseHeight
  } = opts;
  const sinH = Math.sin(heading);
  const cosH = Math.cos(heading);

  if (rearView) {
    return {
      pos: [kartPos.x + sinH * 8.2, smoothY + 3.4 + crashKickY, kartPos.z + cosH * 8.2],
      look: [kartPos.x - sinH * 14.0, smoothY + 1.35, kartPos.z - cosH * 14.0],
      snap: true
    };
  }

  if (mode === 'hood') {
    return {
      pos: [kartPos.x + sinH * 0.95, smoothY + 1.52 + crashKickY * 0.35, kartPos.z + cosH * 0.95],
      look: [kartPos.x + sinH * 28.0, smoothY + 1.28 + slopeSin * 8.5, kartPos.z + cosH * 28.0],
      snap: true
    };
  }

  if (mode === 'cockpit') {
    return {
      pos: [kartPos.x - sinH * 0.15, smoothY + 1.38 + crashKickY * 0.25, kartPos.z - cosH * 0.15],
      look: [kartPos.x + sinH * 26.0, smoothY + 1.24 + slopeSin * 8.0, kartPos.z + cosH * 26.0],
      snap: true
    };
  }

  if (mode === 'orbit') {
    const yaw = heading + orbitYaw;
    const cp = Math.cos(orbitPitch);
    const sp = Math.sin(orbitPitch);
    const r = Math.max(5.5, Math.min(18.0, orbitDist || 10.5));
    return {
      pos: [
        kartPos.x - Math.sin(yaw) * cp * r,
        smoothY + 1.6 + sp * r + crashKickY,
        kartPos.z - Math.cos(yaw) * cp * r
      ],
      look: [kartPos.x, smoothY + 1.35, kartPos.z],
      snap: false
    };
  }

  // Default: smooth GTA-style 3rd-person Chase camera
  const slopeCamLift = -slopeSin * baseDist * 0.38;
  return {
    pos: [
      kartPos.x - sinH * baseDist,
      smoothY + baseHeight + slopeCamLift + crashKickY,
      kartPos.z - cosH * baseDist
    ],
    look: [
      kartPos.x + sinH * 5.2,
      smoothY + 1.45 + slopeSin * 4.2,
      kartPos.z + cosH * 5.2
    ],
    snap: false
  };
}

/**
 * Builds and manages GTA V-style living NYC systems within a tight mesh budget (+5 meshes total):
 * - 240 Sidewalk Pedestrians (2 InstancedMeshes, frustumCulled=false)
 * - 44 Destructible NYC Street Props (2 InstancedMeshes, frustumCulled=false)
 * - Dynamic Rain Particles (1 Points)
 */
export function createPhase4OpenWorldSystems(THREE, sp, markDisposable, options = {}) {
  const { onToast, getLang, gltfLoader } = options;
  const group = new THREE.Group();
  const dummy = new THREE.Object3D();

  const loadBest = (key) => {
    try { return parseFloat(localStorage.getItem(key) || '0') || 0; } catch { return 0; }
  };
  const saveBest = (key, val) => {
    try { localStorage.setItem(key, String(val)); } catch {}
  };

  // ============================================================
  // 1) 600 Articulated Sidewalk Pedestrians with GTA V-style Proximity Streaming
  // ============================================================
  const pedList = [];
  const pedAvenues = [-810, -540, -270, 0, 270, 540, 810];
  const pedStreets = [-1020, -520, -260, -60, 220, 560, 880, 1220, 1520];
  const dumboAvenues = [1440, 1720];
  const dumboStreets = [260, 560, 880, 1220];
  let pSeed = 90421;
  const pRand = () => { pSeed = (pSeed * 1664525 + 1013904223) >>> 0; return pSeed / 4294967296; };

  const recyclePedNearPlayer = (ped, px, pz) => {
    const onBrooklyn = px > 1120;
    const avs = onBrooklyn ? dumboAvenues : pedAvenues;
    const sts = onBrooklyn ? dumboStreets : pedStreets;
    if (pRand() < 0.62) {
      let bestA = avs[0], bestD = Infinity;
      const candidates = [];
      for (let k = 0; k < avs.length; k++) {
        const d = Math.abs(avs[k] - px);
        if (d < 290) candidates.push(avs[k]);
        if (d < bestD) { bestD = d; bestA = avs[k]; }
      }
      const ax = candidates.length ? candidates[Math.floor(pRand() * candidates.length)] : bestA;
      const side = pRand() > 0.5 ? 1 : -1;
      const baseCoord = ax + side * (13.4 + pRand() * 3.0);
      const zMin = onBrooklyn ? 240 : ((ax === 0) ? -500 : -1540);
      const zMax = onBrooklyn ? 1240 : 1480;
      const zOff = (pRand() > 0.5 ? 1 : -1) * (28 + pRand() * 185);
      ped.axis = 'z';
      ped.sideSign = side;
      ped.baseCoord = baseCoord;
      ped.x = baseCoord;
      ped.z = Math.max(zMin, Math.min(zMax, pz + zOff));
      ped.minBound = zMin;
      ped.maxBound = zMax;
      ped.dir = pRand() > 0.5 ? 1 : -1;
      ped.dodgeOffset = 0;
    } else {
      let bestS = sts[0], bestD = Infinity;
      const candidates = [];
      for (let k = 0; k < sts.length; k++) {
        const d = Math.abs(sts[k] - pz);
        if (d < 290) candidates.push(sts[k]);
        if (d < bestD) { bestD = d; bestS = sts[k]; }
      }
      const sz = candidates.length ? candidates[Math.floor(pRand() * candidates.length)] : bestS;
      const side = pRand() > 0.5 ? 1 : -1;
      const baseCoord = sz + side * (13.4 + pRand() * 2.8);
      const xMin = onBrooklyn ? 1420 : -800;
      const xMax = onBrooklyn ? 1740 : 800;
      const xOff = (pRand() > 0.5 ? 1 : -1) * (28 + pRand() * 185);
      ped.axis = 'x';
      ped.sideSign = side;
      ped.baseCoord = baseCoord;
      ped.x = Math.max(xMin, Math.min(xMax, px + xOff));
      ped.z = baseCoord;
      ped.minBound = xMin;
      ped.maxBound = xMax;
      ped.dir = pRand() > 0.5 ? 1 : -1;
      ped.dodgeOffset = 0;
    }
  };

  // Spawn 600 bustling NYC pedestrians (auto-streamed around player for true Manhattan crowd density)
  for (let i = 0; i < 600; i++) {
    const ped = {
      axis: 'z', x: 0, z: 0, baseCoord: 0,
      minBound: -1500, maxBound: 1480,
      dir: 1, speed: 1.35 + pRand() * 1.25,
      phase: pRand() * Math.PI * 2,
      dodgeOffset: 0,
      sideSign: (i % 2 === 0) ? 1 : -1,
      isJaywalker: pRand() < 0.14,
      shopTimer: 0,
      shopCooldown: 4 + pRand() * 14
    };
    recyclePedNearPlayer(ped, 0, -60);
    pedList.push(ped);
  }

  // Articulated 3D NYC Civilian Pedestrians (rounded human proportions: torso, head, hair, swinging arms & legs)
  const pedTorsoGeo = markDisposable(new THREE.CapsuleGeometry(0.18, 0.30, 6, 10));
  pedTorsoGeo.scale(1.18, 1.0, 0.68);
  const pedHeadGeo = markDisposable(new THREE.SphereGeometry(0.145, 12, 10));
  const pedHairGeo = markDisposable(new THREE.SphereGeometry(0.156, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62));
  const pedLegGeo = markDisposable(new THREE.CapsuleGeometry(0.072, 0.56, 5, 8));
  pedLegGeo.translate(0, -0.35, 0); // Hip pivot at y=0
  const pedArmGeo = markDisposable(new THREE.CapsuleGeometry(0.056, 0.40, 5, 8));
  pedArmGeo.translate(0, -0.24, 0); // Shoulder pivot at y=0

  const pedClothMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, metalness: 0.04 }));
  const pedPantsMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, metalness: 0.02 }));
  const pedSkinMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.68, metalness: 0.02 }));
  const pedHairMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0.05 }));

  const nPeds = pedList.length;
  const pedTorsoInst = new THREE.InstancedMesh(pedTorsoGeo, pedClothMat, nPeds);
  const pedHeadInst = new THREE.InstancedMesh(pedHeadGeo, pedSkinMat, nPeds);
  const pedHairInst = new THREE.InstancedMesh(pedHairGeo, pedHairMat, nPeds);
  const pedLegLInst = new THREE.InstancedMesh(pedLegGeo, pedPantsMat, nPeds);
  const pedLegRInst = new THREE.InstancedMesh(pedLegGeo, pedPantsMat, nPeds);
  const pedArmLInst = new THREE.InstancedMesh(pedArmGeo, pedClothMat, nPeds);
  const pedArmRInst = new THREE.InstancedMesh(pedArmGeo, pedClothMat, nPeds);
  const pedParts = [pedTorsoInst, pedHeadInst, pedHairInst, pedLegLInst, pedLegRInst, pedArmLInst, pedArmRInst];
  pedParts.forEach((m) => {
    m.frustumCulled = false;
    m.castShadow = true;
    group.add(m);
  });

  const coatColors = [
    0x1e3a5f, 0x2d3748, 0x8b2635, 0x2f5233, 0x7c4a2d, 0x4a5568,
    0xb7791f, 0x553c7b, 0x2c5e5e, 0xd6d3d1, 0x1f2937, 0x4b5563
  ];
  const pantsColors = [0x1e293b, 0x27364b, 0x334155, 0x3f3f46, 0x4b4237, 0x172554];
  const skinTones = [0xf1c29b, 0xe0ac69, 0xc68642, 0x8d5524, 0xf5d0b5];
  const hairColors = [0x1a1412, 0x3b2618, 0x5c3a21, 0xa17a46, 0x6b7280];
  const cTmp = new THREE.Color();
  pedList.forEach((_, i) => {
    cTmp.setHex(coatColors[i % coatColors.length]);
    pedTorsoInst.setColorAt(i, cTmp);
    pedArmLInst.setColorAt(i, cTmp);
    pedArmRInst.setColorAt(i, cTmp);
    cTmp.setHex(pantsColors[(i * 3) % pantsColors.length]);
    pedLegLInst.setColorAt(i, cTmp);
    pedLegRInst.setColorAt(i, cTmp);
    cTmp.setHex(skinTones[i % skinTones.length]);
    pedHeadInst.setColorAt(i, cTmp);
    cTmp.setHex(hairColors[(i * 5) % hairColors.length]);
    pedHairInst.setColorAt(i, cTmp);
  });
  pedParts.forEach((m) => { if (m.instanceColor) m.instanceColor.needsUpdate = true; });

  // Diverse GTA-Style Real 3D Civilian Pool (loads all GLBs from models/real/civilians/manifest.json)
  // Auto-normalizes height (1.66m-1.84m), plants feet on sidewalk (y=0), and varies outfit tints so no two clones look identical!
  const realPedPool = [];
  let realPedReady = false;
  if (gltfLoader) {
    (async () => {
      try {
        const [skelMod, manRes] = await Promise.all([
          import('three/addons/utils/SkeletonUtils.js'),
          fetch('models/real/civilians/manifest.json').catch(() => null)
        ]);
        const cloneSkinned = skelMod && skelMod.clone;
        if (!cloneSkinned || !manRes || !manRes.ok) return;
        const files = await manRes.json();
        if (!Array.isArray(files) || !files.length) return;
        const selected = files.slice(0, 18);
        const tintPalette = [
          0xffffff, 0xe8ecf2, 0xf3e8d8, 0xdbe6f0, 0xf2dede,
          0xe2eadc, 0xeadff2, 0xd8dee9, 0xf5ecd7, 0xdbe4e8
        ];
        const loadedGltfs = [];
        await Promise.all(selected.map((fname) => new Promise((resolve) => {
          gltfLoader.load(`models/real/civilians/${fname}`, (gltf) => {
            loadedGltfs.push(gltf);
            resolve();
          }, undefined, () => resolve());
        })));
        if (!loadedGltfs.length) return;

        const targetSlots = 36;
        const boxTmp = new THREE.Box3();
        const sizeTmp = new THREE.Vector3();
        for (let k = 0; k < targetSlots; k++) {
          const gltf = loadedGltfs[k % loadedGltfs.length];
          const anims = gltf.animations || [];
          const walkClip = anims.find((a) => /walk/i.test(a.name))
            || anims.find((a) => /run|jog/i.test(a.name))
            || anims[0];
          const model = cloneSkinned(gltf.scene);
          model.updateMatrixWorld(true);
          boxTmp.setFromObject(model);
          boxTmp.getSize(sizeTmp);
          const rawH = Math.max(0.25, sizeTmp.y || 1.75);
          const desiredH = 1.66 + ((k * 37) % 19) * 0.01; // 1.66m .. 1.84m varied heights
          const normScale = desiredH / rawH;
          const widthJitter = 0.94 + ((k * 17) % 13) * 0.01;
          model.scale.set(normScale * widthJitter, normScale, normScale * widthJitter);
          const yOffset = -boxTmp.min.y * normScale;
          model.visible = false;

          const tintHex = tintPalette[k % tintPalette.length];
          model.traverse((c) => {
            if (c.isMesh) {
              c.castShadow = true;
              c.receiveShadow = true;
              c.frustumCulled = false;
              if (c.material && k >= loadedGltfs.length) {
                if (Array.isArray(c.material)) {
                  c.material = c.material.map((m) => {
                    const cl = m.clone();
                    if (cl.color) cl.color.multiply(new THREE.Color(tintHex));
                    return cl;
                  });
                } else {
                  const cl = c.material.clone();
                  if (cl.color) cl.color.multiply(new THREE.Color(tintHex));
                  c.material = cl;
                }
              }
            }
          });
          const mixer = new THREE.AnimationMixer(model);
          if (walkClip) {
            const act = mixer.clipAction(walkClip);
            act.time = (k * 0.29) % Math.max(0.5, walkClip.duration || 1.0);
            act.play();
          }
          group.add(model);
          realPedPool.push({ model, mixer, yawFix: 0, yOffset });
        }
        realPedReady = realPedPool.length > 0;
      } catch (_) {}
    })();
  }

  // ============================================================
  // 1B) Living NYC Streetscape (frustumCulled=false, Broadway & Central Park cleared):
  //     Storefront Awnings, Outdoor Sidewalk Cafes, Open-Stair MTA Subway Entrances,
  //     Open-Front NYC Bus Stop Shelters, Detailed NYC Street Food Carts
  // ============================================================
  const nycAvs = [-540, -270, 0, 270, 540];
  const nycSts = [-520, -260, -60, 220, 560, 880];
  const isClearOfBroadway = (px, pz, pad) => {
    // Diagonal Broadway from (-270, -520) to (240, 880)
    const ax = -270, az = -520, bx = 240, bz = 880;
    const abx = bx - ax, abz = bz - az;
    const lenSq = abx * abx + abz * abz;
    const t = Math.max(0, Math.min(1, ((px - ax) * abx + (pz - az) * abz) / lenSq));
    const dx = px - (ax + t * abx), dz = pz - (az + t * abz);
    return (dx * dx + dz * dz) > (pad * pad);
  };
  const awningData = [];
  const cafeData = [];
  const subwayData = [];
  const shelterData = [];
  const cartData = [];

  for (let ai = 0; ai < nycAvs.length; ai++) {
    const ax = nycAvs[ai];
    for (let si = 0; si < nycSts.length - 1; si++) {
      const zMid = (nycSts[si] + nycSts[si + 1]) * 0.5;
      const zSpan = nycSts[si + 1] - nycSts[si];
      if (zSpan < 140) continue;
      if (ax === 0 && zMid < -500) continue;
      // Storefront awnings along both sides of mid-block avenues
      for (let side = -1; side <= 1; side += 2) {
        const awX = ax + side * 20.0;
        if (isClearOfBroadway(awX, zMid - 34, 24)) {
          awningData.push({ x: awX, z: zMid - 34, side, ci: (ai + si * 2 + (side > 0 ? 1 : 0)) % 5 });
        }
        if (isClearOfBroadway(awX, zMid + 34, 24)) {
          awningData.push({ x: awX, z: zMid + 34, side, ci: (ai * 2 + si + (side > 0 ? 2 : 0)) % 5 });
        }
        // Outdoor sidewalk cafe tables & umbrellas
        if ((ai + si) % 2 === 0) {
          const cfX = ax + side * 16.4;
          if (isClearOfBroadway(cfX, zMid - 28, 24)) cafeData.push({ x: cfX, z: zMid - 28, ci: (ai + si) % 5 });
          if (isClearOfBroadway(cfX, zMid + 28, 24)) cafeData.push({ x: cfX, z: zMid + 28, ci: (ai + si + 2) % 5 });
        }
      }
      // Mid-block NYC bus stop shelter (alternating sides)
      const busSide = (ai + si) % 2 === 0 ? 1 : -1;
      const shX = ax + busSide * 13.4;
      if (isClearOfBroadway(shX, zMid, 26)) {
        shelterData.push({ x: shX, z: zMid, side: busSide });
      }
    }
    // Intersection corners: Iconic NYC MTA Subway Entrances & Street Food / Hot Dog Carts
    for (let si = 0; si < nycSts.length; si++) {
      const sz = nycSts[si];
      if (ax === 0 && sz < -500) continue;
      if ((ai + si) % 2 === 0 && isClearOfBroadway(ax + 16.4, sz + 19.2, 26)) {
        subwayData.push({ x: ax + 16.4, z: sz + 19.2 });
      }
      if ((ai + si) % 3 === 1 && isClearOfBroadway(ax - 15.0, sz - 22.4, 26)) {
        cartData.push({ x: ax - 15.0, z: sz - 22.4, ci: (ai + si) % 4 });
      }
    }
  }

  const awningColors = [0xb91c1c, 0x15803d, 0x1d4ed8, 0xd97706, 0x7e22ce];
  const awningGeo = markDisposable(new THREE.BoxGeometry(3.4, 0.24, 14.0));
  const awningMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0.06 }));
  const awningInst = new THREE.InstancedMesh(awningGeo, awningMat, awningData.length);
  awningInst.frustumCulled = false;
  awningData.forEach((a, idx) => {
    dummy.position.set(a.x, 3.65, a.z);
    dummy.rotation.set(0, 0, a.side * 0.24);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    awningInst.setMatrixAt(idx, dummy.matrix);
    cTmp.setHex(awningColors[a.ci]);
    awningInst.setColorAt(idx, cTmp);
  });
  awningInst.instanceMatrix.needsUpdate = true;
  if (awningInst.instanceColor) awningInst.instanceColor.needsUpdate = true;
  group.add(awningInst);

  // Outdoor Sidewalk Cafe Tables (thin tabletop + full-height pole + mounted umbrella — no floating parts!)
  const tableTopGeo = markDisposable(new THREE.CylinderGeometry(0.76, 0.76, 0.08, 12));
  const tableTopMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.48, metalness: 0.15 }));
  const tableInst = new THREE.InstancedMesh(tableTopGeo, tableTopMat, cafeData.length);
  tableInst.frustumCulled = false;

  const poleGeo = markDisposable(new THREE.CylinderGeometry(0.045, 0.065, 2.45, 8));
  const poleMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.75 }));
  const poleInst = new THREE.InstancedMesh(poleGeo, poleMat, cafeData.length);
  poleInst.frustumCulled = false;

  const umbGeo = markDisposable(new THREE.ConeGeometry(1.52, 0.45, 10));
  const umbMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75, metalness: 0.05 }));
  const umbInst = new THREE.InstancedMesh(umbGeo, umbMat, cafeData.length);
  umbInst.frustumCulled = false;

  cafeData.forEach((c, idx) => {
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.position.set(c.x, 0.78, c.z);
    dummy.updateMatrix();
    tableInst.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(c.x, 1.225, c.z);
    dummy.updateMatrix();
    poleInst.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(c.x, 2.48, c.z);
    dummy.updateMatrix();
    umbInst.setMatrixAt(idx, dummy.matrix);
    cTmp.setHex(awningColors[c.ci]);
    umbInst.setColorAt(idx, cTmp);
  });
  tableInst.instanceMatrix.needsUpdate = true;
  poleInst.instanceMatrix.needsUpdate = true;
  umbInst.instanceMatrix.needsUpdate = true;
  if (umbInst.instanceColor) umbInst.instanceColor.needsUpdate = true;
  group.add(tableInst);
  group.add(poleInst);
  group.add(umbInst);

  // Classic NYC MTA Subway Entrances (Open Dark Stairwell + 3-Sided Forest-Green Railing + Lamp Post + Green Globe)
  const subPitGeo = markDisposable(new THREE.BoxGeometry(2.3, 0.14, 4.9));
  const subPitMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.95, metalness: 0.05 }));
  const subPitInst = new THREE.InstancedMesh(subPitGeo, subPitMat, subwayData.length);
  subPitInst.frustumCulled = false;

  const subRailGeo = markDisposable(new THREE.BoxGeometry(1, 1, 1));
  const subRailMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.45, metalness: 0.55 }));
  const subRailInst = new THREE.InstancedMesh(subRailGeo, subRailMat, subwayData.length * 3);
  subRailInst.frustumCulled = false;

  const subPoleGeo = markDisposable(new THREE.CylinderGeometry(0.065, 0.085, 2.68, 8));
  const subPoleInst = new THREE.InstancedMesh(subPoleGeo, subRailMat, subwayData.length);
  subPoleInst.frustumCulled = false;

  const subGlobeGeo = markDisposable(new THREE.SphereGeometry(0.32, 10, 8));
  const subGlobeMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 1.4, roughness: 0.25 }));
  const subGlobeInst = new THREE.InstancedMesh(subGlobeGeo, subGlobeMat, subwayData.length);
  subGlobeInst.frustumCulled = false;

  subwayData.forEach((s, idx) => {
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.position.set(s.x, 0.08, s.z);
    dummy.updateMatrix();
    subPitInst.setMatrixAt(idx, dummy.matrix);
    // Left, right, and back green iron perimeter railings (front stays open for stairs)
    dummy.position.set(s.x - 1.22, 0.58, s.z);
    dummy.scale.set(0.14, 1.12, 5.1);
    dummy.updateMatrix();
    subRailInst.setMatrixAt(idx * 3, dummy.matrix);
    dummy.position.set(s.x + 1.22, 0.58, s.z);
    dummy.scale.set(0.14, 1.12, 5.1);
    dummy.updateMatrix();
    subRailInst.setMatrixAt(idx * 3 + 1, dummy.matrix);
    dummy.position.set(s.x, 0.58, s.z + 2.50);
    dummy.scale.set(2.58, 1.12, 0.14);
    dummy.updateMatrix();
    subRailInst.setMatrixAt(idx * 3 + 2, dummy.matrix);

    dummy.scale.set(1, 1, 1);
    dummy.position.set(s.x - 1.22, 1.34, s.z - 2.35);
    dummy.updateMatrix();
    subPoleInst.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(s.x - 1.22, 2.76, s.z - 2.35);
    dummy.updateMatrix();
    subGlobeInst.setMatrixAt(idx, dummy.matrix);
  });
  subPitInst.instanceMatrix.needsUpdate = true;
  subRailInst.instanceMatrix.needsUpdate = true;
  subPoleInst.instanceMatrix.needsUpdate = true;
  subGlobeInst.instanceMatrix.needsUpdate = true;
  group.add(subPitInst);
  group.add(subRailInst);
  group.add(subPoleInst);
  group.add(subGlobeInst);

  // Open-Front NYC Bus Stop Shelters (flat metal roof + back glass wall + 2 front steel posts + wooden bench)
  const shRoofGeo = markDisposable(new THREE.BoxGeometry(1.75, 0.14, 5.2));
  const shFrameMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.78 }));
  const shRoofInst = new THREE.InstancedMesh(shRoofGeo, shFrameMat, shelterData.length);
  shRoofInst.frustumCulled = false;

  const shGlassGeo = markDisposable(new THREE.BoxGeometry(0.10, 2.42, 4.9));
  const shGlassMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.18, metalness: 0.25, transparent: true, opacity: 0.42 }));
  const shGlassInst = new THREE.InstancedMesh(shGlassGeo, shGlassMat, shelterData.length);
  shGlassInst.frustumCulled = false;

  const shPostGeo = markDisposable(new THREE.CylinderGeometry(0.055, 0.055, 2.48, 8));
  const shPostInst = new THREE.InstancedMesh(shPostGeo, shFrameMat, shelterData.length * 2);
  shPostInst.frustumCulled = false;

  const shBenchGeo = markDisposable(new THREE.BoxGeometry(0.52, 0.46, 3.2));
  const shBenchMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.75, metalness: 0.08 }));
  const shBenchInst = new THREE.InstancedMesh(shBenchGeo, shBenchMat, shelterData.length);
  shBenchInst.frustumCulled = false;

  shelterData.forEach((sh, idx) => {
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.position.set(sh.x, 2.52, sh.z);
    dummy.updateMatrix();
    shRoofInst.setMatrixAt(idx, dummy.matrix);
    // Back glass panel sits on the building-facing side; front stays open toward the road
    dummy.position.set(sh.x + sh.side * 0.78, 1.24, sh.z);
    dummy.updateMatrix();
    shGlassInst.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(sh.x - sh.side * 0.74, 1.24, sh.z - 2.32);
    dummy.updateMatrix();
    shPostInst.setMatrixAt(idx * 2, dummy.matrix);
    dummy.position.set(sh.x - sh.side * 0.74, 1.24, sh.z + 2.32);
    dummy.updateMatrix();
    shPostInst.setMatrixAt(idx * 2 + 1, dummy.matrix);
    dummy.position.set(sh.x + sh.side * 0.36, 0.24, sh.z);
    dummy.updateMatrix();
    shBenchInst.setMatrixAt(idx, dummy.matrix);
  });
  shRoofInst.instanceMatrix.needsUpdate = true;
  shGlassInst.instanceMatrix.needsUpdate = true;
  shPostInst.instanceMatrix.needsUpdate = true;
  shBenchInst.instanceMatrix.needsUpdate = true;
  group.add(shRoofInst);
  group.add(shGlassInst);
  group.add(shPostInst);
  group.add(shBenchInst);

  // NYC Street Food / Hot Dog & Halal Carts (stainless body + wheels + central pole + colored canopy)
  const cartBodyGeo = markDisposable(new THREE.BoxGeometry(1.35, 0.92, 2.35));
  const cartBodyMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0xdbe4ee, roughness: 0.28, metalness: 0.78 }));
  const cartInst = new THREE.InstancedMesh(cartBodyGeo, cartBodyMat, cartData.length);
  cartInst.frustumCulled = false;

  const cartWheelGeo = markDisposable(new THREE.CylinderGeometry(0.28, 0.28, 1.52, 10));
  cartWheelGeo.rotateZ(Math.PI * 0.5);
  const cartWheelMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9, metalness: 0.1 }));
  const cartWheelInst = new THREE.InstancedMesh(cartWheelGeo, cartWheelMat, cartData.length);
  cartWheelInst.frustumCulled = false;

  const cartMastGeo = markDisposable(new THREE.CylinderGeometry(0.05, 0.05, 1.45, 8));
  const cartMastInst = new THREE.InstancedMesh(cartMastGeo, poleMat, cartData.length);
  cartMastInst.frustumCulled = false;

  const cartRoofGeo = markDisposable(new THREE.ConeGeometry(1.45, 0.42, 4));
  cartRoofGeo.rotateY(Math.PI * 0.25);
  const cartRoofMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0.05 }));
  const cartRoofInst = new THREE.InstancedMesh(cartRoofGeo, cartRoofMat, cartData.length);
  cartRoofInst.frustumCulled = false;

  const cartRoofColors = [0xdc2626, 0xeab308, 0x2563eb, 0x16a34a];
  cartData.forEach((ct, idx) => {
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.position.set(ct.x, 0.78, ct.z);
    dummy.updateMatrix();
    cartInst.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(ct.x, 0.28, ct.z);
    dummy.updateMatrix();
    cartWheelInst.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(ct.x, 1.72, ct.z);
    dummy.updateMatrix();
    cartMastInst.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(ct.x, 2.48, ct.z);
    dummy.updateMatrix();
    cartRoofInst.setMatrixAt(idx, dummy.matrix);
    cTmp.setHex(cartRoofColors[ct.ci]);
    cartRoofInst.setColorAt(idx, cTmp);
  });
  cartInst.instanceMatrix.needsUpdate = true;
  cartWheelInst.instanceMatrix.needsUpdate = true;
  cartMastInst.instanceMatrix.needsUpdate = true;
  cartRoofInst.instanceMatrix.needsUpdate = true;
  if (cartRoofInst.instanceColor) cartRoofInst.instanceColor.needsUpdate = true;
  group.add(cartInst);
  group.add(cartWheelInst);
  group.add(cartMastInst);
  group.add(cartRoofInst);

  // ============================================================
  // 2) Destructible NYC Street Props: 24 Traffic Cones + 20 Trash Bins (2 InstancedMeshes)
  // ============================================================
  const cones = [];
  const bins = [];
  const propAvenues = [-540, -270, 0, 270, 540];
  for (let i = 0; i < 24; i++) {
    const ax = propAvenues[i % propAvenues.length];
    const side = (i % 2 === 0) ? 1 : -1;
    const z = -440 + Math.floor(i / 5) * 320 + (i % 3) * 42;
    cones.push({
      ox: ax + side * 12.1, oz: z,
      x: ax + side * 12.1, y: 0.42, z,
      vx: 0, vy: 0, vz: 0, rx: 0, rz: 0, vrx: 0, vrz: 0,
      hit: false, respawn: 0
    });
  }
  for (let i = 0; i < 20; i++) {
    const ax = propAvenues[i % propAvenues.length];
    const side = (i % 2 === 0) ? -1 : 1;
    const z = -380 + Math.floor(i / 4) * 330 + (i % 4) * 36;
    bins.push({
      ox: ax + side * 13.4, oz: z,
      x: ax + side * 13.4, y: 0.52, z,
      vx: 0, vy: 0, vz: 0, rx: 0, rz: 0, vrx: 0, vrz: 0,
      hit: false, respawn: 0
    });
  }

  const coneGeo = markDisposable(new THREE.ConeGeometry(0.32, 0.84, 8));
  const coneMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 }));
  const coneInst = new THREE.InstancedMesh(coneGeo, coneMat, cones.length);
  coneInst.frustumCulled = false;
  coneInst.castShadow = true;

  const binGeo = markDisposable(new THREE.CylinderGeometry(0.38, 0.34, 1.04, 8));
  const binMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.52, metalness: 0.45 }));
  const binInst = new THREE.InstancedMesh(binGeo, binMat, bins.length);
  binInst.frustumCulled = false;
  binInst.castShadow = true;
  group.add(coneInst, binInst);

  // ============================================================
  // 3) Dynamic Rain Particle System (1 Points draw call)
  // ============================================================
  const rainCount = 700;
  const rainPos = new Float32Array(rainCount * 3);
  const rainOffX = new Float32Array(rainCount);
  const rainOffZ = new Float32Array(rainCount);
  const rainY = new Float32Array(rainCount);
  for (let i = 0; i < rainCount; i++) {
    rainOffX[i] = (pRand() - 0.5) * 95;
    rainOffZ[i] = (pRand() - 0.5) * 95;
    rainY[i] = pRand() * 34;
    rainPos[i * 3] = rainOffX[i];
    rainPos[i * 3 + 1] = rainY[i];
    rainPos[i * 3 + 2] = rainOffZ[i];
  }
  const rainGeo = markDisposable(new THREE.BufferGeometry());
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = markDisposable(new THREE.PointsMaterial({
    color: 0xcbe4ff,
    size: 0.42,
    transparent: true,
    opacity: 0.65,
    depthWrite: false
  }));
  const rainPoints = new THREE.Points(rainGeo, rainMat);
  rainPoints.visible = false;
  rainPoints.frustumCulled = false;
  group.add(rainPoints);

  // Stunt jump distance tracker (GTA V style Insane Stunt Bonus)
  let wasAirborne = false;
  let jumpStartX = 0;
  let jumpStartZ = 0;
  let bestJumpM = loadBest('mk3d_ow_best_jump_m');

  function updatePropList(list, inst, baseHalfY, playerPos, playerSpeed, dt) {
    const px = playerPos.x, pz = playerPos.z;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (!p.hit) {
        const dx = p.x - px, dz = p.z - pz;
        if (dx * dx + dz * dz < 4.4 && playerSpeed > 0.08) {
          const dist = Math.hypot(dx, dz) || 1;
          const imp = Math.min(28, 10 + playerSpeed * 22);
          p.hit = true;
          p.respawn = 18.0;
          p.vx = (dx / dist) * imp + (pRand() - 0.5) * 4;
          p.vz = (dz / dist) * imp + (pRand() - 0.5) * 4;
          p.vy = 7.5 + playerSpeed * 6.5;
          p.vrx = (pRand() - 0.5) * 14;
          p.vrz = (pRand() - 0.5) * 14;
        }
      } else {
        p.vy -= 26.0 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.rx += p.vrx * dt;
        p.rz += p.vrz * dt;
        if (p.y < baseHalfY) {
          p.y = baseHalfY;
          p.vy = Math.abs(p.vy) * 0.35;
          p.vx *= 0.65;
          p.vz *= 0.65;
          p.vrx *= 0.65;
          p.vrz *= 0.65;
        }
        p.respawn -= dt;
        if (p.respawn <= 0) {
          p.hit = false;
          p.x = p.ox; p.y = baseHalfY; p.z = p.oz;
          p.vx = p.vy = p.vz = p.rx = p.rz = p.vrx = p.vrz = 0;
        }
      }
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(p.rx, 0, p.rz);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  }

  function update(dt, timeSec, playerKart, playerKmh, weatherMode) {
    if (!playerKart) return;
    const lang = getLang ? getLang() : 'kr';
    const px = playerKart.pos.x;
    const py = playerKart.pos.y;
    const pz = playerKart.pos.z;

    // 1) Update 600 Living NYC Pedestrians (crosswalk waiting, jaywalking, storefront browsing, real 3D GLB LOD)
    dummy.rotation.order = 'YXZ';
    const sig = getTrafficSignalState(timeSec);
    const streamRadiusSq = 250 * 250;
    const realRadiusSq = 95 * 95;
    let realUsed = 0;
    for (let i = 0; i < pedList.length; i++) {
      const ped = pedList[i];
      let dpx = ped.x - px, dpz = ped.z - pz;
      if (dpx * dpx + dpz * dpz > streamRadiusSq) {
        recyclePedNearPlayer(ped, px, pz);
        dpx = ped.x - px; dpz = ped.z - pz;
      }

      // Check crosswalk traffic signal compliance vs. occasional NYC jaywalking (~14%)
      const onBk = ped.x > 1120;
      let waitAtCurb = false;
      let jaywalking = false;
      let nearIntersection = false;
      if (ped.axis === 'z') {
        const sts = onBk ? dumboStreets : pedStreets;
        for (let k = 0; k < sts.length; k++) {
          const dCross = (sts[k] - ped.z) * ped.dir;
          if (Math.abs(dCross) < 22) nearIntersection = true;
          if (dCross > 11.8 && dCross < 16.5 && !sig.nsGreen) {
            if (ped.isJaywalker) jaywalking = true;
            else waitAtCurb = true;
            break;
          }
        }
      } else {
        const avs = onBk ? dumboAvenues : pedAvenues;
        for (let k = 0; k < avs.length; k++) {
          const dCross = (avs[k] - ped.x) * ped.dir;
          if (Math.abs(dCross) < 22) nearIntersection = true;
          if (dCross > 11.8 && dCross < 16.5 && !sig.ewGreen) {
            if (ped.isJaywalker) jaywalking = true;
            else waitAtCurb = true;
            break;
          }
        }
      }

      // Periodic mid-block storefront / outdoor café browsing
      let browsingShop = false;
      if (!waitAtCurb && !jaywalking) {
        if (ped.shopTimer > 0) {
          ped.shopTimer -= dt;
          browsingShop = true;
        } else {
          ped.shopCooldown -= dt;
          if (ped.shopCooldown <= 0 && !nearIntersection) {
            ped.shopTimer = 3.2 + (i % 7) * 0.45;
            ped.shopCooldown = 14 + (i % 11) * 1.4;
            browsingShop = true;
          }
        }
      }

      const isStopped = waitAtCurb || browsingShop;
      const stepSpd = jaywalking ? ped.speed * 1.72 : ped.speed;
      let yaw = 0;
      if (ped.axis === 'z') {
        if (!isStopped) {
          ped.z += ped.dir * stepSpd * dt;
          if (ped.z > ped.maxBound) { ped.z = ped.maxBound; ped.dir = -1; }
          else if (ped.z < ped.minBound) { ped.z = ped.minBound; ped.dir = 1; }
        }
        const dx = ped.x - px, dz = ped.z - pz;
        const targetDodge = (dx * dx + dz * dz < 110) ? (Math.sign(dx || 1) * 2.8) : 0;
        ped.dodgeOffset += (targetDodge - ped.dodgeOffset) * Math.min(1, dt * 6);
        ped.x = ped.baseCoord + ped.dodgeOffset;
        yaw = browsingShop ? (ped.sideSign > 0 ? Math.PI * 0.5 : -Math.PI * 0.5) : (ped.dir > 0 ? 0 : Math.PI);
      } else {
        if (!isStopped) {
          ped.x += ped.dir * stepSpd * dt;
          if (ped.x > ped.maxBound) { ped.x = ped.maxBound; ped.dir = -1; }
          else if (ped.x < ped.minBound) { ped.x = ped.minBound; ped.dir = 1; }
        }
        const dx = ped.x - px, dz = ped.z - pz;
        const targetDodge = (dx * dx + dz * dz < 110) ? (Math.sign(dz || 1) * 2.8) : 0;
        ped.dodgeOffset += (targetDodge - ped.dodgeOffset) * Math.min(1, dt * 6);
        ped.z = ped.baseCoord + ped.dodgeOffset;
        yaw = browsingShop ? (ped.sideSign > 0 ? 0 : Math.PI) : (ped.dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
      }

      const distSqNow = (ped.x - px) * (ped.x - px) + (ped.z - pz) * (ped.z - pz);
      if (realPedReady && realUsed < realPedPool.length && distSqNow < realRadiusSq) {
        const slot = realPedPool[realUsed++];
        slot.model.visible = true;
        slot.model.position.set(ped.x, slot.yOffset || 0.02, ped.z);
        slot.model.rotation.set(0, yaw + slot.yawFix, 0);
        if (!isStopped) {
          slot.mixer.update(dt * (stepSpd / 1.55));
        }
        dummy.scale.set(0, 0, 0);
        dummy.position.set(ped.x, -50, ped.z);
        dummy.updateMatrix();
        pedTorsoInst.setMatrixAt(i, dummy.matrix);
        pedHeadInst.setMatrixAt(i, dummy.matrix);
        pedHairInst.setMatrixAt(i, dummy.matrix);
        pedLegLInst.setMatrixAt(i, dummy.matrix);
        pedLegRInst.setMatrixAt(i, dummy.matrix);
        pedArmLInst.setMatrixAt(i, dummy.matrix);
        pedArmRInst.setMatrixAt(i, dummy.matrix);
        continue;
      }

      const stride = isStopped ? 0 : Math.sin(timeSec * (4.6 + stepSpd * 1.4) + ped.phase);
      const bob = Math.abs(stride) * 0.055;
      const legSwing = stride * 0.48;
      const armSwing = -stride * 0.38;
      const rx = Math.cos(yaw); // local +X right vector in world
      const rz = -Math.sin(yaw);
      dummy.scale.set(1, 1, 1);

      // Torso (center y=1.00)
      dummy.position.set(ped.x, 1.00 + bob, ped.z);
      dummy.rotation.set(0.05, yaw, 0);
      dummy.updateMatrix();
      pedTorsoInst.setMatrixAt(i, dummy.matrix);

      // Head (center y=1.45) & Hair Cap
      dummy.position.set(ped.x, 1.45 + bob, ped.z);
      dummy.rotation.set(0, yaw, 0);
      dummy.updateMatrix();
      pedHeadInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(ped.x, 1.47 + bob, ped.z);
      dummy.updateMatrix();
      pedHairInst.setMatrixAt(i, dummy.matrix);

      // Left & Right Legs (hip pivot at y=0.72)
      dummy.position.set(ped.x - rx * 0.11, 0.72 + bob, ped.z - rz * 0.11);
      dummy.rotation.set(legSwing, yaw, 0);
      dummy.updateMatrix();
      pedLegLInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(ped.x + rx * 0.11, 0.72 + bob, ped.z + rz * 0.11);
      dummy.rotation.set(-legSwing, yaw, 0);
      dummy.updateMatrix();
      pedLegRInst.setMatrixAt(i, dummy.matrix);

      // Left & Right Arms (shoulder pivot at y=1.24)
      dummy.position.set(ped.x - rx * 0.27, 1.24 + bob, ped.z - rz * 0.27);
      dummy.rotation.set(armSwing, yaw, 0.06);
      dummy.updateMatrix();
      pedArmLInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(ped.x + rx * 0.27, 1.24 + bob, ped.z + rz * 0.27);
      dummy.rotation.set(-armSwing, yaw, -0.06);
      dummy.updateMatrix();
      pedArmRInst.setMatrixAt(i, dummy.matrix);
    }
    for (let k = realUsed; k < realPedPool.length; k++) {
      realPedPool[k].model.visible = false;
    }
    pedParts.forEach((m) => { m.instanceMatrix.needsUpdate = true; });

    // 2) Update Destructible Cones & Bins
    updatePropList(cones, coneInst, 0.42, playerKart.pos, Math.abs(playerKart.forwardSpeed || 0), dt);
    updatePropList(bins, binInst, 0.52, playerKart.pos, Math.abs(playerKart.forwardSpeed || 0), dt);

    // 3) Stunt Jump Distance Toast
    if (playerKart.isAirborne && !wasAirborne) {
      wasAirborne = true;
      jumpStartX = px;
      jumpStartZ = pz;
    } else if (!playerKart.isAirborne && wasAirborne) {
      wasAirborne = false;
      const distM = Math.hypot(px - jumpStartX, pz - jumpStartZ);
      if (distM >= 16.0) {
        const isBest = distM > bestJumpM;
        if (isBest) {
          bestJumpM = Math.round(distM * 10) / 10;
          saveBest('mk3d_ow_best_jump_m', bestJumpM);
        }
        if (onToast) {
          const rec = isBest ? (lang === 'kr' ? ' (최고기록!)' : ' (BEST!)') : '';
          onToast(lang === 'kr'
            ? `🚀 스턴트 점프 ${distM.toFixed(1)}m${rec}`
            : `🚀 Stunt Jump ${distM.toFixed(1)}m${rec}`, '#fb923c');
        }
      }
    }

    // 4) Dynamic Rain Particles following player
    const isRain = weatherMode === 'rain';
    rainPoints.visible = isRain;
    if (isRain) {
      const arr = rainGeo.attributes.position.array;
      for (let i = 0; i < rainCount; i++) {
        rainY[i] -= 34.0 * dt;
        if (rainY[i] < 0) rainY[i] += 34.0;
        const i3 = i * 3;
        arr[i3] = px + rainOffX[i];
        arr[i3 + 1] = py + rainY[i];
        arr[i3 + 2] = pz + rainOffZ[i];
      }
      rainGeo.attributes.position.needsUpdate = true;
    }
  }

  return { group, update };
}
