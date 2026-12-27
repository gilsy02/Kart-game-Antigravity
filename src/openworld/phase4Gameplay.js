// Phase 4: Open-World Freedom Expansion (ES Module, 100% offline)
// - Camera View Modes ([C]: Chase / Hood / Cockpit / Free Orbit, [B]: Rear View)
// - Live Traffic-Light Cycle & NPC Traffic Stop-at-Red Logic
// - Sidewalk Pedestrians (InstancedMesh, player-dodge AI)
// - Destructible Street Props (InstancedMesh cones & bins with launch/tumble physics)
// - Free-Roam Activities: Speed Traps, Stunt Jump Distance, Drift Combos, 10-Checkpoint Street Race ([F])
// - Dynamic Weather ([G]: Clear / Rain / Fog)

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

export const RACE_BTN_LABELS = {
  kr: { idle: '🏁 스트리트 레이스 [F]', active: '🏁 레이스 중단 [F]' },
  en: { idle: '🏁 Street Race [F]', active: '🏁 Stop Race [F]' },
  es: { idle: '🏁 Carrera [F]', active: '🏁 Detener [F]' }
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
    // Do not stop on elevated East River bridges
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

  // Default: classic anti-motion-sickness 3rd-person Chase view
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
 * Builds and manages all Phase 4 Open-World dynamic systems within a strict mesh budget (+9 meshes):
 * - 48 Sidewalk Pedestrians (2 InstancedMeshes)
 * - 36 Destructible Street Props (2 InstancedMeshes)
 * - 4 Speed Trap Gates (2 InstancedMeshes)
 * - 10-Checkpoint Street Race (2 reusable Meshes)
 * - Dynamic Rain Particles (1 Points)
 */
export function createPhase4OpenWorldSystems(THREE, sp, markDisposable, options = {}) {
  const { getSurfaceInfo, onToast, getLang } = options;
  const group = new THREE.Group();
  const dummy = new THREE.Object3D();

  const loadBest = (key) => {
    try { return parseFloat(localStorage.getItem(key) || '0') || 0; } catch { return 0; }
  };
  const saveBest = (key, val) => {
    try { localStorage.setItem(key, String(val)); } catch {}
  };

  // ============================================================
  // 1) Sidewalk Pedestrians (48 NPCs, 2 InstancedMeshes)
  // ============================================================
  const pedList = [];
  const pedAvenues = [-540, -270, 0, 270, 540];
  let pSeed = 90421;
  const pRand = () => { pSeed = (pSeed * 1664525 + 1013904223) >>> 0; return pSeed / 4294967296; };

  for (let i = 0; i < 48; i++) {
    const ax = pedAvenues[i % pedAvenues.length];
    const side = (i % 2 === 0) ? 1 : -1;
    const baseX = ax + side * (14.4 + pRand() * 2.4);
    const zMin = (ax === 0) ? -480 : -920;
    const zMax = 1180;
    const z = zMin + pRand() * (zMax - zMin);
    const dir = pRand() > 0.5 ? 1 : -1;
    const speed = 1.45 + pRand() * 0.95;
    pedList.push({
      x: baseX, baseX, z, zMin, zMax, dir, speed,
      phase: pRand() * Math.PI * 2,
      dodgeOffset: 0
    });
  }

  const pedTorsoGeo = markDisposable(new THREE.CylinderGeometry(0.24, 0.28, 1.12, 7));
  const pedTorsoMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 }));
  const pedHeadGeo = markDisposable(new THREE.SphereGeometry(0.19, 7, 6));
  const pedHeadMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.65 }));
  const pedTorsoInst = new THREE.InstancedMesh(pedTorsoGeo, pedTorsoMat, pedList.length);
  const pedHeadInst = new THREE.InstancedMesh(pedHeadGeo, pedHeadMat, pedList.length);
  const coatColors = [0x1e3a8a, 0x334155, 0x991b1b, 0x065f46, 0x7c2d12, 0x475569, 0xca8a04, 0x6b21a8];
  const cTmp = new THREE.Color();
  pedList.forEach((_, i) => {
    cTmp.setHex(coatColors[i % coatColors.length]);
    pedTorsoInst.setColorAt(i, cTmp);
  });
  if (pedTorsoInst.instanceColor) pedTorsoInst.instanceColor.needsUpdate = true;
  pedTorsoInst.castShadow = true;
  group.add(pedTorsoInst, pedHeadInst);

  // ============================================================
  // 2) Destructible NYC Street Props: 20 Traffic Cones + 16 Trash Bins (2 InstancedMeshes)
  // ============================================================
  const cones = [];
  const bins = [];
  const propAvenues = [-540, -270, 0, 270, 540];
  for (let i = 0; i < 20; i++) {
    const ax = propAvenues[i % propAvenues.length];
    const side = (i % 2 === 0) ? 1 : -1;
    const z = -420 + Math.floor(i / 5) * 340 + (i % 3) * 44;
    cones.push({
      ox: ax + side * 12.1, oz: z,
      x: ax + side * 12.1, y: 0.42, z,
      vx: 0, vy: 0, vz: 0, rx: 0, rz: 0, vrx: 0, vrz: 0,
      hit: false, respawn: 0
    });
  }
  for (let i = 0; i < 16; i++) {
    const ax = propAvenues[i % propAvenues.length];
    const side = (i % 2 === 0) ? -1 : 1;
    const z = -340 + Math.floor(i / 4) * 360 + (i % 4) * 38;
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
  coneInst.castShadow = true;

  const binGeo = markDisposable(new THREE.CylinderGeometry(0.38, 0.34, 1.04, 8));
  const binMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.52, metalness: 0.45 }));
  const binInst = new THREE.InstancedMesh(binGeo, binMat, bins.length);
  binInst.castShadow = true;
  group.add(coneInst, binInst);

  // ============================================================
  // 3) Speed Trap Gates (4 Iconic Straights, 2 InstancedMeshes)
  // ============================================================
  const speedTraps = [
    { id: 'midtown', nameKr: '미드타운 5번가', nameEn: 'Midtown 5th Ave', x: 0, z: 60, rotY: 0, radius: 13.5, cooldown: 0 },
    { id: 'fidi', nameKr: '월스트리트 대로', nameEn: 'Wall St Straight', x: 270, z: 1040, rotY: 0, radius: 13.5, cooldown: 0 },
    { id: 'manhattanBr', nameKr: '맨해튼 브릿지 정상', nameEn: 'Manhattan Br. Crest', x: 1125, z: 560, rotY: Math.PI / 2, radius: 12.0, cooldown: 0 },
    { id: 'brooklynBr', nameKr: '브루클린 브릿지 정상', nameEn: 'Brooklyn Br. Crest', x: 1125, z: 880, rotY: Math.PI / 2, radius: 12.0, cooldown: 0 }
  ];
  let bestTrapKmh = loadBest('mk3d_ow_best_trap_kmh');

  const trapPostGeo = markDisposable(new THREE.BoxGeometry(0.42, 6.2, 0.42));
  const trapPostMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.35 }));
  const trapBarGeo = markDisposable(new THREE.BoxGeometry(23.5, 0.42, 0.45));
  const trapBarMat = markDisposable(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  const trapPostInst = new THREE.InstancedMesh(trapPostGeo, trapPostMat, speedTraps.length * 2);
  const trapBarInst = new THREE.InstancedMesh(trapBarGeo, trapBarMat, speedTraps.length);
  speedTraps.forEach((tr, i) => {
    const sy = getSurfaceInfo ? getSurfaceInfo(tr.x, tr.z, 20).surfaceY : 0;
    const cosR = Math.cos(tr.rotY), sinR = Math.sin(tr.rotY);
    [-11.5, 11.5].forEach((off, sIdx) => {
      dummy.position.set(tr.x + cosR * off, sy + 3.1, tr.z - sinR * off);
      dummy.rotation.set(0, tr.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      trapPostInst.setMatrixAt(i * 2 + sIdx, dummy.matrix);
    });
    dummy.position.set(tr.x, sy + 6.1, tr.z);
    dummy.rotation.set(0, tr.rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    trapBarInst.setMatrixAt(i, dummy.matrix);
  });
  trapPostInst.instanceMatrix.needsUpdate = true;
  trapBarInst.instanceMatrix.needsUpdate = true;
  group.add(trapPostInst, trapBarInst);

  // ============================================================
  // 4) 10-Checkpoint Manhattan Street Race (2 reusable Meshes)
  // ============================================================
  const checkpoints = [
    { x: 0, z: -200 },
    { x: 270, z: -200 },
    { x: 540, z: 220 },
    { x: 810, z: 560 },
    { x: 1125, z: 560 },
    { x: 1440, z: 720 },
    { x: 1125, z: 880 },
    { x: 540, z: 880 },
    { x: 0, z: 880 },
    { x: 0, z: 220 }
  ];
  const cpRingGeo = markDisposable(new THREE.TorusGeometry(6.8, 0.42, 10, 28));
  cpRingGeo.rotateX(Math.PI / 2);
  const cpRingMat = markDisposable(new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.88 }));
  const cpRingMesh = new THREE.Mesh(cpRingGeo, cpRingMat);
  cpRingMesh.visible = false;

  const cpBeamGeo = markDisposable(new THREE.CylinderGeometry(1.1, 3.8, 65, 12, 1, true));
  const cpBeamMat = markDisposable(new THREE.MeshBasicMaterial({
    color: 0xfef08a, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false
  }));
  const cpBeamMesh = new THREE.Mesh(cpBeamGeo, cpBeamMat);
  cpBeamMesh.visible = false;
  group.add(cpRingMesh, cpBeamMesh);

  const race = {
    active: false,
    idx: 0,
    elapsed: 0,
    bestSec: loadBest('mk3d_ow_best_race_sec')
  };

  function positionActiveCheckpoint() {
    const cp = checkpoints[race.idx];
    if (!cp) return;
    const sy = getSurfaceInfo ? getSurfaceInfo(cp.x, cp.z, 20).surfaceY : 0;
    cpRingMesh.position.set(cp.x, sy + 1.1, cp.z);
    cpBeamMesh.position.set(cp.x, sy + 32.5, cp.z);
  }

  function toggleStreetRace() {
    const lang = getLang ? getLang() : 'kr';
    race.active = !race.active;
    cpRingMesh.visible = race.active;
    cpBeamMesh.visible = race.active;
    if (race.active) {
      race.idx = 0;
      race.elapsed = 0;
      positionActiveCheckpoint();
      if (onToast) {
        onToast(lang === 'kr'
          ? '🏁 맨해튼 스트리트 레이스 시작! (체크포인트 1/10)'
          : '🏁 Manhattan Street Race Started! (CP 1/10)', '#facc15');
      }
    } else if (onToast) {
      onToast(lang === 'kr' ? '🏁 스트리트 레이스 종료' : '🏁 Street Race Cancelled', '#94a3b8');
    }
    return race.active;
  }

  // ============================================================
  // 5) Dynamic Rain Particle System (1 Points draw call)
  // ============================================================
  const rainCount = 650;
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

  // ============================================================
  // 6) Stunt Jump & Drift Combo Trackers
  // ============================================================
  let wasAirborne = false;
  let jumpStartX = 0;
  let jumpStartZ = 0;
  let bestJumpM = loadBest('mk3d_ow_best_jump_m');
  let driftTimer = 0;
  let driftScore = 0;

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

    // 1) Update Sidewalk Pedestrians
    for (let i = 0; i < pedList.length; i++) {
      const ped = pedList[i];
      ped.z += ped.dir * ped.speed * dt;
      if (ped.z > ped.zMax) { ped.z = ped.zMax; ped.dir = -1; }
      else if (ped.z < ped.zMin) { ped.z = ped.zMin; ped.dir = 1; }

      const dx = ped.x - px, dz = ped.z - pz;
      const distSq = dx * dx + dz * dz;
      const targetDodge = (distSq < 110) ? (Math.sign(dx || 1) * 2.8) : 0;
      ped.dodgeOffset += (targetDodge - ped.dodgeOffset) * Math.min(1, dt * 6);
      ped.x = ped.baseX + ped.dodgeOffset;

      const bob = Math.abs(Math.sin(timeSec * 6.5 + ped.phase)) * 0.08;
      dummy.rotation.set(0, ped.dir > 0 ? 0 : Math.PI, 0);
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

    // 3) Speed Trap Checks
    for (let i = 0; i < speedTraps.length; i++) {
      const tr = speedTraps[i];
      if (tr.cooldown > 0) {
        tr.cooldown -= dt;
        continue;
      }
      const d2 = (px - tr.x) ** 2 + (pz - tr.z) ** 2;
      if (d2 < tr.radius * tr.radius && playerKmh >= 60) {
        tr.cooldown = 8.0;
        const kmhInt = Math.round(playerKmh);
        const isRecord = kmhInt > bestTrapKmh;
        if (isRecord) {
          bestTrapKmh = kmhInt;
          saveBest('mk3d_ow_best_trap_kmh', bestTrapKmh);
        }
        if (onToast) {
          const title = lang === 'kr' ? tr.nameKr : tr.nameEn;
          const rec = isRecord ? (lang === 'kr' ? ' 🏆 신기록!' : ' 🏆 NEW BEST!') : '';
          onToast(`📸 ${title} ${kmhInt} km/h${rec}`, isRecord ? '#facc15' : '#38bdf8');
        }
      }
    }

    // 4) Stunt Jump Distance Tracker
    if (playerKart.isAirborne && !wasAirborne) {
      wasAirborne = true;
      jumpStartX = px;
      jumpStartZ = pz;
    } else if (!playerKart.isAirborne && wasAirborne) {
      wasAirborne = false;
      const distM = Math.hypot(px - jumpStartX, pz - jumpStartZ);
      if (distM >= 14.0) {
        const isBest = distM > bestJumpM;
        if (isBest) {
          bestJumpM = Math.round(distM * 10) / 10;
          saveBest('mk3d_ow_best_jump_m', bestJumpM);
        }
        if (onToast) {
          const rec = isBest ? (lang === 'kr' ? ' 🏆 최고기록!' : ' 🏆 BEST!') : '';
          onToast(lang === 'kr'
            ? `🚀 스턴트 점프 ${distM.toFixed(1)}m!${rec}`
            : `🚀 Stunt Jump ${distM.toFixed(1)}m!${rec}`, '#fb923c');
        }
      }
    }

    // 5) Open-World Drift Combo Tracker
    if (playerKart.isDrifting && playerKmh > 65 && !playerKart.isAirborne) {
      driftTimer += dt;
      driftScore += playerKmh * dt * 2.8;
    } else {
      if (driftTimer >= 1.35 && driftScore >= 320 && onToast) {
        const pts = Math.round(driftScore);
        onToast(lang === 'kr'
          ? `🔥 드리프트 콤보 +${pts.toLocaleString()} PTS`
          : `🔥 Drift Combo +${pts.toLocaleString()} PTS`, '#f472b6');
      }
      driftTimer = 0;
      driftScore = 0;
    }

    // 6) Checkpoint Street Race
    if (race.active) {
      race.elapsed += dt;
      cpRingMesh.rotation.z = timeSec * 1.4;
      const cp = checkpoints[race.idx];
      if (cp) {
        const d2 = (px - cp.x) ** 2 + (pz - cp.z) ** 2;
        if (d2 < 15.5 * 15.5) {
          race.idx++;
          if (race.idx >= checkpoints.length) {
            race.active = false;
            cpRingMesh.visible = false;
            cpBeamMesh.visible = false;
            const fin = Math.round(race.elapsed * 100) / 100;
            const isBest = race.bestSec <= 0 || fin < race.bestSec;
            if (isBest) {
              race.bestSec = fin;
              saveBest('mk3d_ow_best_race_sec', fin);
            }
            if (onToast) {
              const rec = isBest ? (lang === 'kr' ? ' 🏆 신기록!' : ' 🏆 NEW BEST!') : '';
              onToast(lang === 'kr'
                ? `🏁 스트리트 레이스 완주! ${fin.toFixed(2)}초${rec}`
                : `🏁 Street Race Complete! ${fin.toFixed(2)}s${rec}`, '#4ade80');
            }
          } else {
            positionActiveCheckpoint();
            if (onToast) {
              onToast(lang === 'kr'
                ? `✅ 체크포인트 ${race.idx}/${checkpoints.length} (${race.elapsed.toFixed(1)}초)`
                : `✅ Checkpoint ${race.idx}/${checkpoints.length} (${race.elapsed.toFixed(1)}s)`, '#facc15');
            }
          }
        }
      }
    }

    // 7) Dynamic Rain Particles following player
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

  function getActiveCheckpoint() {
    return race.active ? checkpoints[race.idx] : null;
  }

  return {
    group,
    update,
    toggleStreetRace,
    getActiveCheckpoint,
    getRaceState: () => ({ ...race, total: checkpoints.length })
  };
}
