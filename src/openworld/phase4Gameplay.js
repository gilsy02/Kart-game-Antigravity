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
  const { onToast, getLang } = options;
  const group = new THREE.Group();
  const dummy = new THREE.Object3D();

  const loadBest = (key) => {
    try { return parseFloat(localStorage.getItem(key) || '0') || 0; } catch { return 0; }
  };
  const saveBest = (key, val) => {
    try { localStorage.setItem(key, String(val)); } catch {}
  };

  // ============================================================
  // 1) 240 Sidewalk Pedestrians across Manhattan & Central Park (2 InstancedMeshes)
  // ============================================================
  const pedList = [];
  const pedAvenues = [-810, -540, -270, 0, 270, 540, 810];
  const pedStreets = [-520, -200, 220, 560, 880, 1180];
  let pSeed = 90421;
  const pRand = () => { pSeed = (pSeed * 1664525 + 1013904223) >>> 0; return pSeed / 4294967296; };

  // 180 pedestrians along all Manhattan avenues (dense Midtown/Times Sq/Central Park sidewalks)
  for (let i = 0; i < 180; i++) {
    const ax = pedAvenues[i % pedAvenues.length];
    const side = (i % 2 === 0) ? 1 : -1;
    const baseCoord = ax + side * (13.6 + pRand() * 2.8);
    const zMin = (ax === 0) ? -500 : -1480;
    const zMax = 1440;
    const z = zMin + pRand() * (zMax - zMin);
    const dir = pRand() > 0.5 ? 1 : -1;
    const speed = 1.35 + pRand() * 1.15;
    pedList.push({
      axis: 'z',
      x: baseCoord, z, baseCoord,
      minBound: zMin, maxBound: zMax,
      dir, speed,
      phase: pRand() * Math.PI * 2,
      dodgeOffset: 0
    });
  }
  // 60 pedestrians walking east-west along cross-streets & Central Park South
  for (let i = 0; i < 60; i++) {
    const sz = pedStreets[i % pedStreets.length];
    const side = (i % 2 === 0) ? 1 : -1;
    const baseCoord = sz + side * (13.6 + pRand() * 2.6);
    const xMin = -780;
    const xMax = 780;
    const x = xMin + pRand() * (xMax - xMin);
    const dir = pRand() > 0.5 ? 1 : -1;
    const speed = 1.35 + pRand() * 1.10;
    pedList.push({
      axis: 'x',
      x, z: baseCoord, baseCoord,
      minBound: xMin, maxBound: xMax,
      dir, speed,
      phase: pRand() * Math.PI * 2,
      dodgeOffset: 0
    });
  }

  const pedTorsoGeo = markDisposable(new THREE.CylinderGeometry(0.24, 0.28, 1.15, 7));
  const pedTorsoMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 }));
  const pedHeadGeo = markDisposable(new THREE.SphereGeometry(0.19, 7, 6));
  const pedHeadMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.65 }));
  const pedTorsoInst = new THREE.InstancedMesh(pedTorsoGeo, pedTorsoMat, pedList.length);
  const pedHeadInst = new THREE.InstancedMesh(pedHeadGeo, pedHeadMat, pedList.length);
  pedTorsoInst.frustumCulled = false;
  pedHeadInst.frustumCulled = false;
  pedTorsoInst.castShadow = true;

  const coatColors = [
    0x1e3a8a, 0x334155, 0x991b1b, 0x065f46, 0x7c2d12, 0x475569,
    0xca8a04, 0x6b21a8, 0x0f766e, 0xbe185d, 0x1d4ed8, 0x3f6212
  ];
  const skinTones = [0xf1c29b, 0xe0ac69, 0xc68642, 0x8d5524, 0xf5d0b5];
  const cTmp = new THREE.Color();
  pedList.forEach((_, i) => {
    cTmp.setHex(coatColors[i % coatColors.length]);
    pedTorsoInst.setColorAt(i, cTmp);
    cTmp.setHex(skinTones[i % skinTones.length]);
    pedHeadInst.setColorAt(i, cTmp);
  });
  if (pedTorsoInst.instanceColor) pedTorsoInst.instanceColor.needsUpdate = true;
  if (pedHeadInst.instanceColor) pedHeadInst.instanceColor.needsUpdate = true;
  group.add(pedTorsoInst, pedHeadInst);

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

    // 1) Update 240 Sidewalk Pedestrians
    for (let i = 0; i < pedList.length; i++) {
      const ped = pedList[i];
      if (ped.axis === 'z') {
        ped.z += ped.dir * ped.speed * dt;
        if (ped.z > ped.maxBound) { ped.z = ped.maxBound; ped.dir = -1; }
        else if (ped.z < ped.minBound) { ped.z = ped.minBound; ped.dir = 1; }
        const dx = ped.x - px, dz = ped.z - pz;
        const targetDodge = (dx * dx + dz * dz < 110) ? (Math.sign(dx || 1) * 2.8) : 0;
        ped.dodgeOffset += (targetDodge - ped.dodgeOffset) * Math.min(1, dt * 6);
        ped.x = ped.baseCoord + ped.dodgeOffset;
        dummy.rotation.set(0, ped.dir > 0 ? 0 : Math.PI, 0);
      } else {
        ped.x += ped.dir * ped.speed * dt;
        if (ped.x > ped.maxBound) { ped.x = ped.maxBound; ped.dir = -1; }
        else if (ped.x < ped.minBound) { ped.x = ped.minBound; ped.dir = 1; }
        const dx = ped.x - px, dz = ped.z - pz;
        const targetDodge = (dx * dx + dz * dz < 110) ? (Math.sign(dz || 1) * 2.8) : 0;
        ped.dodgeOffset += (targetDodge - ped.dodgeOffset) * Math.min(1, dt * 6);
        ped.z = ped.baseCoord + ped.dodgeOffset;
        dummy.rotation.set(0, ped.dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, 0);
      }

      const bob = Math.abs(Math.sin(timeSec * 6.5 + ped.phase)) * 0.08;
      dummy.scale.set(1, 1, 1);
      dummy.position.set(ped.x, 0.58 + bob, ped.z);
      dummy.updateMatrix();
      pedTorsoInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(ped.x, 1.32 + bob, ped.z);
      dummy.updateMatrix();
      pedHeadInst.setMatrixAt(i, dummy.matrix);
    }
    pedTorsoInst.instanceMatrix.needsUpdate = true;
    pedHeadInst.instanceMatrix.needsUpdate = true;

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
