import { PLAYER_VEHICLES } from '../config/openWorldSpec.js';

export function getKartObbExtents(kart) {
  const spec = (kart && kart.vehicleSpec) || PLAYER_VEHICLES[kart && kart.vehicleKey] || PLAYER_VEHICLES['kart-oobi'];
  return {
    halfW: (spec && spec.halfW) || 1.05,
    halfL: (spec && spec.halfL) || 2.10,
    mass: (spec && spec.mass) || 1.0
  };
}

export function satObbVsObb2D(ax, az, aFx, aFz, aLx, aLz, aHL, aHW, bx, bz, bFx, bFz, bLx, bLz, bHL, bHW) {
  const dx = ax - bx;
  const dz = az - bz;
  const axes = [
    [aFx, aFz],
    [aLx, aLz],
    [bFx, bFz],
    [bLx, bLz]
  ];
  let minOverlap = Infinity;
  let bestNx = 0, bestNz = 0;
  for (let k = 0; k < 4; k++) {
    const ux = axes[k][0], uz = axes[k][1];
    const dist = dx * ux + dz * uz;
    const rA = Math.abs(aFx * ux + aFz * uz) * aHL + Math.abs(aLx * ux + aLz * uz) * aHW;
    const rB = Math.abs(bFx * ux + bFz * uz) * bHL + Math.abs(bLx * ux + bLz * uz) * bHW;
    const overlap = (rA + rB) - Math.abs(dist);
    if (overlap <= 0) return null;
    if (overlap < minOverlap) {
      minOverlap = overlap;
      const sgn = dist >= 0 ? 1 : -1;
      bestNx = ux * sgn;
      bestNz = uz * sgn;
    }
  }
  return { nx: bestNx, nz: bestNz, pen: minOverlap };
}
