import * as THREE from 'three';
import { MANHATTAN_SPEC } from '../config/openWorldSpec.js';

export function distToSegment2D(px, pz, ax, az, bx, bz) {
  const abx = bx - ax, abz = bz - az;
  const lenSq = abx * abx + abz * abz || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (pz - az) * abz) / lenSq));
  return Math.hypot(px - (ax + abx * t), pz - (az + abz * t));
}

// AASHTO-style C1-continuous parabolic vertical curve profile:
// Sag transition [0, a] -> Constant grade [a, b] -> Parabolic crest [b, 1] (symmetric across midspan)
export const BRIDGE_PROFILE_A = 0.16;
export const BRIDGE_PROFILE_B = 0.78;
export const BRIDGE_PROFILE_M = 2.0 / (1.0 + BRIDGE_PROFILE_B - BRIDGE_PROFILE_A);

export function getBridgeY(x, br = MANHATTAN_SPEC.bridge) {
  const span = br.endX - br.startX;
  if (span <= 0) return 0;
  const u = THREE.MathUtils.clamp((x - br.startX) / span, 0, 1);
  const s = 2.0 * Math.min(u, 1.0 - u);
  const a = BRIDGE_PROFILE_A, b = BRIDGE_PROFILE_B, m = BRIDGE_PROFILE_M;
  let f;
  if (s <= a) {
    f = 0.5 * m * (s * s) / a;
  } else if (s <= b) {
    f = 0.5 * m * a + m * (s - a);
  } else {
    const d = 1.0 - s;
    f = 1.0 - 0.5 * m * (d * d) / (1.0 - b);
  }
  return br.maxH * f;
}

export function getBridgeSlopeX(x, br = MANHATTAN_SPEC.bridge) {
  if (x <= br.startX || x >= br.endX) return 0;
  const span = br.endX - br.startX;
  const halfSpan = span * 0.5;
  const u = (x - br.startX) / span;
  const sign = u <= 0.5 ? 1.0 : -1.0;
  const s = 2.0 * Math.min(u, 1.0 - u);
  const a = BRIDGE_PROFILE_A, b = BRIDGE_PROFILE_B, m = BRIDGE_PROFILE_M;
  let dfds;
  if (s <= a) {
    dfds = m * (s / a);
  } else if (s <= b) {
    dfds = m;
  } else {
    dfds = m * ((1.0 - s) / (1.0 - b));
  }
  return sign * (br.maxH * dfds) / halfSpan;
}

export function getBridgeCurvatureX(x, br = MANHATTAN_SPEC.bridge) {
  if (!br || x <= br.startX || x >= br.endX) return 0;
  const span = br.endX - br.startX;
  const halfSpan = span * 0.5;
  const u = (x - br.startX) / span;
  const s = 2.0 * Math.min(u, 1.0 - u);
  const a = BRIDGE_PROFILE_A, b = BRIDGE_PROFILE_B, m = BRIDGE_PROFILE_M;
  let d2fds2 = 0;
  if (s < a) {
    d2fds2 = m / a;
  } else if (s > b) {
    d2fds2 = -m / (1.0 - b);
  }
  return (br.maxH * d2fds2) / (halfSpan * halfSpan);
}

export function getBrooklynBridgeY(x) {
  return getBridgeY(x, MANHATTAN_SPEC.bridge);
}

export function getBrooklynBridgeSlopeX(x) {
  return getBridgeSlopeX(x, MANHATTAN_SPEC.bridge);
}

export function getOpenWorldSurfaceInfo(x, z, currentY = null) {
  const sp = MANHATTAN_SPEC;
  // 1) Elevated East River Bridges (3D height-aware: never snap cars underneath elevated spans!)
  for (let i = 0; i < sp.bridges.length; i++) {
    const br = sp.bridges[i];
    if (x >= br.startX && x <= br.endX && Math.abs(z - br.z) <= br.halfW + 1.8) {
      const y = getBridgeY(x, br);
      const deckY = y + 0.04;
      const underDeck = (currentY !== null && deckY >= 2.6 && currentY < deckY - 2.4);
      if (!underDeck) {
        const onEdge = Math.abs(z - br.z) > br.halfW - 1.2;
        return {
          surfaceY: deckY,
          type: onEdge ? 'curb' : 'road',
          onBridge: true,
          bridgeId: br.id,
          bridgeRef: br,
          slopeX: getBridgeSlopeX(x, br),
          curvatureX: getBridgeCurvatureX(x, br)
        };
      }
    }
  }
  // 2) Road grid check: Manhattan Avenues, Cross-Streets, DUMBO Brooklyn grid, Broadway diagonal
  let minRoadDist = Infinity;
  for (let i = 0; i < sp.avenues.length; i++) {
    const ax = sp.avenues[i];
    const zStart = (ax === 0) ? -520 : -1620;
    if (z >= zStart - 13 && z <= 1534) {
      minRoadDist = Math.min(minRoadDist, Math.abs(x - ax));
    }
  }
  for (let i = 0; i < sp.streets.length; i++) {
    const sz = sp.streets[i];
    if (x >= -824 && x <= 824) {
      minRoadDist = Math.min(minRoadDist, Math.abs(z - sz));
    }
  }
  for (let i = 0; i < sp.dumboAvenues.length; i++) {
    const dax = sp.dumboAvenues[i];
    if (z >= sp.dumboZMin - 13 && z <= sp.dumboZMax + 13) {
      minRoadDist = Math.min(minRoadDist, Math.abs(x - dax));
    }
  }
  for (let i = 0; i < sp.dumboStreets.length; i++) {
    const dsz = sp.dumboStreets[i];
    if (x >= 1426 && x <= 1734) {
      minRoadDist = Math.min(minRoadDist, Math.abs(z - dsz));
    }
  }
  const bDist = distToSegment2D(x, z, sp.broadwayA.x, sp.broadwayA.z, sp.broadwayB.x, sp.broadwayB.z);
  if (bDist <= sp.broadwayW * 0.5 + 2.0) {
    return { surfaceY: 0.035, type: bDist > sp.broadwayW * 0.5 - 0.5 ? 'curb' : 'road', onBridge: false, slopeX: 0 };
  }
  if (minRoadDist <= sp.halfRoadW) {
    return { surfaceY: 0.03, type: minRoadDist > sp.halfRoadW - 0.6 ? 'curb' : 'road', onBridge: false, slopeX: 0 };
  }
  // 3) Central Park green lawn (outside Reservoir)
  const cp = sp.centralPark;
  if (x >= cp.minX && x <= cp.maxX && z >= cp.minZ && z <= cp.maxZ) {
    return { surfaceY: 0.014, type: 'grass', onBridge: false, slopeX: 0 };
  }
  // 4) Drivable urban concrete plaza / sidewalk
  return { surfaceY: 0.0, type: 'curb', onBridge: false, slopeX: 0 };
}
