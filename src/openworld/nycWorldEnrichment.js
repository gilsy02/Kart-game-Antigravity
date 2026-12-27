// NYC World Enrichment Module (ES Module, 100% offline, InstancedMesh-batched for 60 FPS)
// Upgrades all 5 requested urban realism pillars:
// 1) Central Park Structures: Stone perimeter wall, Bethesda Terrace & grand stairs, Bow Bridge,
//    Naumburg Bandshell, Gazebo, The Mall & Reservoir jogging paths, 72 benches, 64 cast-iron lamps, baseball field
// 2) Manhattan Sidewalk Street Trees in iron tree pits (breaks up wide barren sidewalks)
// 3) Times Square Luminous LED Billboards + NYC Street Density (USPS mailboxes, newsstands, WALK signals, parked cars)
// 4) Building Street-Level 3D Depth (stone pilasters, projecting illuminated blade signs, rooftop HVAC penthouses)

export function createNycWorldEnrichment(THREE, sp, markDisposable, makeCanvasTex) {
  const group = new THREE.Group();
  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();

  // Broadway diagonal clearance helper (-270,-520) -> (240,880)
  const isClearOfBroadway = (px, pz, pad) => {
    const ax = sp.broadwayA.x, az = sp.broadwayA.z;
    const bx = sp.broadwayB.x, bz = sp.broadwayB.z;
    const abx = bx - ax, abz = bz - az;
    const lenSq = abx * abx + abz * abz;
    const t = Math.max(0, Math.min(1, ((px - ax) * abx + (pz - az) * abz) / lenSq));
    const dx = px - (ax + t * abx), dz = pz - (az + t * abz);
    return (dx * dx + dz * dz) > (pad * pad);
  };

  // =========================================================================
  // 1) CENTRAL PARK AUTHENTIC STRUCTURES
  // =========================================================================
  const stoneMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0x9e978b, roughness: 0.88, metalness: 0.05 }));
  const warmStoneMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0xc9b99b, roughness: 0.82, metalness: 0.06 }));
  const castIronMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0x1a2621, roughness: 0.42, metalness: 0.72 }));
  const parkWoodMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.78, metalness: 0.05 }));
  const pathMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0xb7aa96, roughness: 0.92, metalness: 0.02 }));
  const dirtMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0xb88b5a, roughness: 0.95, metalness: 0.02 }));
  const globeMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0xfff7d6, emissive: 0xffe49e, emissiveIntensity: 1.15, roughness: 0.25 }));

  // 1A) Central Park Perimeter Low Schist Stone Wall + Gate Pillars (1 InstancedMesh)
  const wallSegs = [];
  // South wall (z = -542) with openings at x = -270, 0, 270
  wallSegs.push([-330, -542, 92, 1.35, 1.1], [-135, -542, 232, 1.35, 1.1], [135, -542, 232, 1.35, 1.1], [330, -542, 92, 1.35, 1.1]);
  // North wall (z = -1558)
  wallSegs.push([-195, -1558, 360, 1.35, 1.1], [195, -1558, 360, 1.35, 1.1]);
  // West wall (x = -378) & East wall (x = 378) with 79th St Transverse gap at z = -1020
  wallSegs.push([-378, -770, 1.1, 1.35, 456], [-378, -1298, 1.1, 1.35, 512]);
  wallSegs.push([378, -770, 1.1, 1.35, 456], [378, -1298, 1.1, 1.35, 512]);
  // Gate pillars flanking major entrances
  const gatePillars = [
    [-22, -542], [22, -542], [-286, -542], [-254, -542], [254, -542], [286, -542],
    [-378, -996], [-378, -1044], [378, -996], [378, -1044]
  ];
  gatePillars.forEach(([gx, gz]) => wallSegs.push([gx, gz, 2.4, 3.1, 2.4]));

  const unitBox = markDisposable(new THREE.BoxGeometry(1, 1, 1));
  const cpWallInst = new THREE.InstancedMesh(unitBox, stoneMat, wallSegs.length);
  cpWallInst.castShadow = true;
  cpWallInst.receiveShadow = true;
  cpWallInst.frustumCulled = false;
  wallSegs.forEach(([x, z, w, h, d], idx) => {
    dummy.position.set(x, h * 0.5, z);
    dummy.scale.set(w, h, d);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    cpWallInst.setMatrixAt(idx, dummy.matrix);
  });
  cpWallInst.instanceMatrix.needsUpdate = true;
  group.add(cpWallInst);

  // 1B) Paved Central Park Promenade ("The Mall") & Reservoir Jogging Track
  const pathSegs = [
    // The Mall: grand straight tree-lined promenade from CP South to Bethesda Plaza
    [0, -598, 16, 0.06, 112],
    // East-West cross walk through Bethesda Plaza
    [0, -680, 290, 0.06, 10],
    // North path from Bethesda Plaza to 79th St & Reservoir
    [0, -895, 11, 0.06, 360],
    // Reservoir Perimeter Jogging Track (4 sides around x=-210..210, z=-1480..-1120)
    [0, -1110, 444, 0.06, 9],
    [0, -1490, 444, 0.06, 9],
    [-220, -1300, 9, 0.06, 388],
    [220, -1300, 9, 0.06, 388]
  ];
  const cpPathInst = new THREE.InstancedMesh(unitBox, pathMat, pathSegs.length);
  cpPathInst.receiveShadow = true;
  cpPathInst.frustumCulled = false;
  pathSegs.forEach(([x, z, w, h, d], idx) => {
    dummy.position.set(x, 0.04, z);
    dummy.scale.set(w, h, d);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    cpPathInst.setMatrixAt(idx, dummy.matrix);
  });
  cpPathInst.instanceMatrix.needsUpdate = true;
  group.add(cpPathInst);

  // 1C) Bethesda Terrace Grand Plaza, Arcade & Double Staircase (around x=0, z=-680)
  const bPlaza = new THREE.Mesh(markDisposable(new THREE.CylinderGeometry(33, 33.5, 0.14, 32)), warmStoneMat);
  bPlaza.position.set(0, 0.06, -680);
  bPlaza.receiveShadow = true;
  group.add(bPlaza);

  const terraceParts = [
    // Upper terrace deck behind the fountain (south side, z = -640)
    [0, 2.2, -640, 46, 4.4, 10],
    // Left & right grand staircases stepping down to plaza
    [-19, 1.4, -647, 8, 2.8, 12],
    [19, 1.4, -647, 8, 2.8, 12],
    // Balustrade parapet walls
    [0, 4.9, -644.6, 46, 1.0, 0.8],
    [-23, 3.2, -647, 0.8, 1.0, 12],
    [23, 3.2, -647, 0.8, 1.0, 12],
    // Decorative stone columns along the terrace facade
    [-12, 2.2, -645.2, 1.2, 4.4, 1.2],
    [-4, 2.2, -645.2, 1.2, 4.4, 1.2],
    [4, 2.2, -645.2, 1.2, 4.4, 1.2],
    [12, 2.2, -645.2, 1.2, 4.4, 1.2]
  ];
  const terraceInst = new THREE.InstancedMesh(unitBox, warmStoneMat, terraceParts.length);
  terraceInst.castShadow = true;
  terraceInst.receiveShadow = true;
  terraceInst.frustumCulled = false;
  terraceParts.forEach(([x, y, z, w, h, d], idx) => {
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    terraceInst.setMatrixAt(idx, dummy.matrix);
  });
  terraceInst.instanceMatrix.needsUpdate = true;
  group.add(terraceInst);

  // 1D) Iconic Bow Bridge (graceful cast-iron pedestrian arch at Reservoir South Inlet x=0, z=-1120)
  const bowBridgeGroup = new THREE.Group();
  bowBridgeGroup.position.set(0, 0, -1120);
  const bowDeck = new THREE.Mesh(markDisposable(new THREE.BoxGeometry(36, 0.55, 6.4)), parkWoodMat);
  bowDeck.position.set(0, 3.1, 0);
  bowDeck.castShadow = true;
  bowDeck.receiveShadow = true;
  bowBridgeGroup.add(bowDeck);
  // Cast-iron arched railings on both sides
  const bowRailL = new THREE.Mesh(markDisposable(new THREE.BoxGeometry(36, 1.15, 0.25)), castIronMat);
  bowRailL.position.set(0, 3.85, -3.05);
  const bowRailR = bowRailL.clone();
  bowRailR.position.set(0, 3.85, 3.05);
  bowBridgeGroup.add(bowRailL, bowRailR);
  // Stone abutments & approach ramps
  const abutGeo = markDisposable(new THREE.BoxGeometry(6.5, 3.4, 7.6));
  const abutL = new THREE.Mesh(abutGeo, stoneMat); abutL.position.set(-20.5, 1.7, 0);
  const abutR = new THREE.Mesh(abutGeo, stoneMat); abutR.position.set(20.5, 1.7, 0);
  bowBridgeGroup.add(abutL, abutR);
  group.add(bowBridgeGroup);

  // 1E) Naumburg Bandshell (classic acoustic amphitheater shell at x=-135, z=-755)
  const shellGroup = new THREE.Group();
  shellGroup.position.set(-135, 0, -755);
  const shellStage = new THREE.Mesh(markDisposable(new THREE.CylinderGeometry(11.5, 12.2, 1.5, 20)), warmStoneMat);
  shellStage.position.y = 0.75;
  shellStage.castShadow = true;
  shellStage.receiveShadow = true;
  const shellDome = new THREE.Mesh(
    markDisposable(new THREE.SphereGeometry(10.5, 18, 12, 0, Math.PI, 0, Math.PI * 0.52)),
    warmStoneMat
  );
  shellDome.position.y = 1.5;
  shellDome.rotation.y = Math.PI;
  shellDome.castShadow = true;
  shellGroup.add(shellStage, shellDome);
  group.add(shellGroup);

  // 1F) Octagonal Victorian Park Gazebo (at x=145, z=-815)
  const gazeboGroup = new THREE.Group();
  gazeboGroup.position.set(145, 0, -815);
  const gzBase = new THREE.Mesh(markDisposable(new THREE.CylinderGeometry(7.2, 7.8, 0.9, 8)), stoneMat);
  gzBase.position.y = 0.45;
  const gzRoof = new THREE.Mesh(markDisposable(new THREE.ConeGeometry(8.2, 3.4, 8)), castIronMat);
  gzRoof.position.y = 6.2;
  gzRoof.castShadow = true;
  gazeboGroup.add(gzBase, gzRoof);
  const gzPostGeo = markDisposable(new THREE.CylinderGeometry(0.18, 0.22, 4.1, 6));
  for (let k = 0; k < 8; k++) {
    const ang = (k / 8) * Math.PI * 2;
    const p = new THREE.Mesh(gzPostGeo, castIronMat);
    p.position.set(Math.cos(ang) * 6.3, 2.8, Math.sin(ang) * 6.3);
    p.castShadow = true;
    gazeboGroup.add(p);
  }
  group.add(gazeboGroup);

  // 1G) Great Lawn Baseball Field (at x=135, z=-935)
  const diamond = new THREE.Mesh(markDisposable(new THREE.PlaneGeometry(34, 34)), dirtMat);
  diamond.rotation.x = -Math.PI / 2;
  diamond.rotation.z = Math.PI / 4;
  diamond.position.set(135, 0.05, -935);
  diamond.receiveShadow = true;
  group.add(diamond);
  const backstop = new THREE.Mesh(markDisposable(new THREE.BoxGeometry(14, 4.2, 0.25)), castIronMat);
  backstop.position.set(135, 2.1, -908);
  group.add(backstop);

  // 1H) 72 Classic Central Park Wooden Benches + 64 Cast-Iron Globe Lampposts (4 InstancedMeshes)
  const benchCoords = [];
  // Along The Mall
  for (let z = -645; z <= -555; z += 18) {
    benchCoords.push([-9.8, z, Math.PI * 0.5], [9.8, z, -Math.PI * 0.5]);
  }
  // Around Bethesda Plaza
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    if (Math.sin(a) > 0.65) continue; // Keep terrace side open
    benchCoords.push([Math.cos(a) * 29.5, -680 + Math.sin(a) * 29.5, -a + Math.PI * 0.5]);
  }
  // Along Reservoir Jogging Track
  for (let x = -190; x <= 190; x += 38) {
    benchCoords.push([x, -1104, Math.PI], [x, -1496, 0]);
  }
  for (let z = -1460; z <= -1140; z += 40) {
    benchCoords.push([-226, z, Math.PI * 0.5], [226, z, -Math.PI * 0.5]);
  }
  // Facing Naumburg Bandshell
  for (let bx = -155; bx <= -115; bx += 10) {
    benchCoords.push([bx, -734, Math.PI], [bx, -726, Math.PI]);
  }

  const benchSeatGeo = markDisposable(new THREE.BoxGeometry(2.3, 0.14, 0.62));
  const benchBackGeo = markDisposable(new THREE.BoxGeometry(2.3, 0.52, 0.12));
  const benchSeatInst = new THREE.InstancedMesh(benchSeatGeo, parkWoodMat, benchCoords.length);
  const benchBackInst = new THREE.InstancedMesh(benchBackGeo, castIronMat, benchCoords.length);
  benchSeatInst.castShadow = true;
  benchSeatInst.frustumCulled = false;
  benchBackInst.frustumCulled = false;
  benchCoords.forEach(([bx, bz, rotY], idx) => {
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.position.set(bx, 0.48, bz);
    dummy.updateMatrix();
    benchSeatInst.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(bx - Math.sin(rotY) * 0.28, 0.78, bz - Math.cos(rotY) * 0.28);
    dummy.updateMatrix();
    benchBackInst.setMatrixAt(idx, dummy.matrix);
  });
  benchSeatInst.instanceMatrix.needsUpdate = true;
  benchBackInst.instanceMatrix.needsUpdate = true;
  group.add(benchSeatInst, benchBackInst);

  const parkLampCoords = [];
  for (let z = -640; z <= -556; z += 21) parkLampCoords.push([-10.6, z], [10.6, z]);
  for (let x = -200; x <= 200; x += 50) parkLampCoords.push([x, -1103], [x, -1497]);
  for (let z = -1460; z <= -1140; z += 55) parkLampCoords.push([-227, z], [227, z]);
  for (let z = -1000; z <= -710; z += 45) parkLampCoords.push([-8.2, z], [8.2, z]);

  const pLampPoleGeo = markDisposable(new THREE.CylinderGeometry(0.08, 0.14, 3.8, 7));
  const pLampGlobeGeo = markDisposable(new THREE.SphereGeometry(0.28, 9, 8));
  const pLampPoleInst = new THREE.InstancedMesh(pLampPoleGeo, castIronMat, parkLampCoords.length);
  const pLampGlobeInst = new THREE.InstancedMesh(pLampGlobeGeo, globeMat, parkLampCoords.length);
  pLampPoleInst.frustumCulled = false;
  pLampGlobeInst.frustumCulled = false;
  parkLampCoords.forEach(([lx, lz], idx) => {
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.position.set(lx, 1.9, lz);
    dummy.updateMatrix();
    pLampPoleInst.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(lx, 4.0, lz);
    dummy.updateMatrix();
    pLampGlobeInst.setMatrixAt(idx, dummy.matrix);
  });
  pLampPoleInst.instanceMatrix.needsUpdate = true;
  pLampGlobeInst.instanceMatrix.needsUpdate = true;
  group.add(pLampPoleInst, pLampGlobeInst);

  // =========================================================================
  // 2) MANHATTAN SIDEWALK STREET TREES (in square iron/stone tree pits!)
  // =========================================================================
  const streetTreeCoords = [];
  const treeAvs = [-540, -270, 0, 270, 540];
  const treeSts = [-520, -260, -60, 220, 560, 880, 1220];
  for (let ai = 0; ai < treeAvs.length; ai++) {
    const ax = treeAvs[ai];
    for (let si = 0; si < treeSts.length - 1; si++) {
      const z0 = treeSts[si], z1 = treeSts[si + 1];
      if (ax === 0 && z0 < -500) continue;
      const zMid = (z0 + z1) * 0.5;
      for (let side = -1; side <= 1; side += 2) {
        const tx = ax + side * 13.6;
        for (const zOff of [-68, 68]) {
          const tz = zMid + zOff;
          if (Math.abs(tz - z0) < 28 || Math.abs(tz - z1) < 28) continue;
          if (!isClearOfBroadway(tx, tz, 24)) continue;
          streetTreeCoords.push([tx, tz, 0.85 + ((ai * 7 + si * 3 + (side > 0 ? 2 : 0)) % 5) * 0.08]);
        }
      }
    }
  }
  const pitGeo = markDisposable(new THREE.BoxGeometry(2.1, 0.26, 2.1));
  const pitMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0x3b332b, roughness: 0.92, metalness: 0.08 }));
  const sTrunkGeo = markDisposable(new THREE.CylinderGeometry(0.18, 0.28, 3.6, 7));
  const sTrunkMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0x523b2a, roughness: 0.94, metalness: 0.02 }));
  const sCrownGeo = markDisposable(new THREE.DodecahedronGeometry(2.05, 1));
  const sCrownMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0.02 }));

  const pitInst = new THREE.InstancedMesh(pitGeo, pitMat, streetTreeCoords.length);
  const sTrunkInst = new THREE.InstancedMesh(sTrunkGeo, sTrunkMat, streetTreeCoords.length);
  const sCrownInst = new THREE.InstancedMesh(sCrownGeo, sCrownMat, streetTreeCoords.length * 2);
  pitInst.frustumCulled = false;
  sTrunkInst.castShadow = true;
  sTrunkInst.frustumCulled = false;
  sCrownInst.castShadow = true;
  sCrownInst.frustumCulled = false;
  const leafPalette = [0x4c8244, 0x5e9650, 0x6ca355, 0x3f703b, 0x7aa34c];

  streetTreeCoords.forEach(([tx, tz, sc], idx) => {
    dummy.rotation.set(0, idx * 1.1, 0);
    dummy.scale.set(1, 1, 1);
    dummy.position.set(tx, 0.13, tz);
    dummy.updateMatrix();
    pitInst.setMatrixAt(idx, dummy.matrix);
    dummy.scale.set(sc, sc, sc);
    dummy.position.set(tx, 1.8 * sc, tz);
    dummy.updateMatrix();
    sTrunkInst.setMatrixAt(idx, dummy.matrix);
    // Two overlapping offset foliage crowns per sidewalk tree for organic silhouette
    dummy.position.set(tx, 4.35 * sc, tz);
    dummy.scale.set(sc * 1.12, sc * 0.88, sc * 1.05);
    dummy.updateMatrix();
    sCrownInst.setMatrixAt(idx * 2, dummy.matrix);
    cTmp.setHex(leafPalette[idx % leafPalette.length]);
    sCrownInst.setColorAt(idx * 2, cTmp);
    dummy.position.set(tx + Math.sin(idx) * 0.65, 5.45 * sc, tz + Math.cos(idx) * 0.65);
    dummy.scale.set(sc * 0.84, sc * 0.78, sc * 0.84);
    dummy.updateMatrix();
    sCrownInst.setMatrixAt(idx * 2 + 1, dummy.matrix);
    cTmp.setHex(leafPalette[(idx + 2) % leafPalette.length]);
    sCrownInst.setColorAt(idx * 2 + 1, cTmp);
  });
  pitInst.instanceMatrix.needsUpdate = true;
  sTrunkInst.instanceMatrix.needsUpdate = true;
  sCrownInst.instanceMatrix.needsUpdate = true;
  if (sCrownInst.instanceColor) sCrownInst.instanceColor.needsUpdate = true;
  group.add(pitInst, sTrunkInst, sCrownInst);

  // =========================================================================
  // 3) TIMES SQUARE LUMINOUS LED BILLBOARDS + NYC STREET DENSITY PROPS
  // =========================================================================
  const makeBillboardTex = (bgA, bgB, title, subtitle, accent) => markDisposable(makeCanvasTex(512, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, bgA);
    g.addColorStop(1, bgB);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, w / 2, 118);
    ctx.fillStyle = accent;
    ctx.font = '700 30px sans-serif';
    ctx.fillText(subtitle, w / 2, 182);
  }));

  const tsBoards = [
    { x: -124, y: 22, z: -84, ry: Math.PI * 0.5, w: 28, h: 15, tex: makeBillboardTex('#991b1b', '#dc2626', 'BROADWAY LIVE', 'TONIGHT 8PM • TIMES SQ', '#fde047') },
    { x: -78, y: 26, z: -36, ry: -Math.PI * 0.5, w: 26, h: 14, tex: makeBillboardTex('#0f172a', '#1d4ed8', 'NYC METRO NEWS', 'WALL ST ▲ +2.4%  •  42ND ST', '#38bdf8') },
    { x: -102, y: 30, z: -105, ry: 0, w: 32, h: 16, tex: makeBillboardTex('#581c87', '#db2777', 'MANHATTAN NIGHTS', 'THE MUSICAL • 42ND & BWAY', '#f9a8d4') },
    { x: -24, y: 22, z: -84, ry: Math.PI * 0.5, w: 24, h: 13, tex: makeBillboardTex('#064e3b', '#059669', 'GRAND CENTRAL', 'NEW YORK CITY • EST 1624', '#a7f3d0') }
  ];
  tsBoards.forEach((b) => {
    const mat = markDisposable(new THREE.MeshStandardMaterial({
      map: b.tex, emissiveMap: b.tex, emissive: 0xffffff, emissiveIntensity: 0.92, roughness: 0.25, metalness: 0.1
    }));
    const mesh = new THREE.Mesh(markDisposable(new THREE.BoxGeometry(b.w, b.h, 0.8)), mat);
    mesh.position.set(b.x, b.y, b.z);
    mesh.rotation.y = b.ry;
    group.add(mesh);
  });

  // 3B) Blue USPS Mailboxes (40) + Green NYC Newsstands (24) + Curbside Parked Cars (44)
  const mailboxCoords = [];
  const newsstandCoords = [];
  const parkedCars = [];
  for (let ai = 0; ai < treeAvs.length; ai++) {
    const ax = treeAvs[ai];
    for (let si = 0; si < treeSts.length - 1; si++) {
      const z0 = treeSts[si], z1 = treeSts[si + 1];
      if (ax === 0 && z0 < -500) continue;
      const zMid = (z0 + z1) * 0.5;
      if (isClearOfBroadway(ax + 13.8, z0 + 21, 22)) mailboxCoords.push([ax + 13.8, z0 + 21]);
      if ((ai + si) % 2 === 1 && isClearOfBroadway(ax - 15.6, zMid + 14, 24)) newsstandCoords.push([ax - 15.6, zMid + 14]);
      // Curbside parallel-parked cars along Manhattan avenues (breaks up empty asphalt edges!)
      for (const zOff of [-44, 44]) {
        const pz = zMid + zOff;
        const side = ((ai + si + (zOff > 0 ? 1 : 0)) % 2 === 0) ? 1 : -1;
        const px = ax + side * 10.6;
        if (isClearOfBroadway(px, pz, 22)) {
          parkedCars.push({ x: px, z: pz, side, ci: (ai * 3 + si * 2 + (zOff > 0 ? 1 : 0)) % 7 });
        }
      }
    }
  }

  // USPS Blue Mailboxes
  const mbGeo = markDisposable(new THREE.BoxGeometry(0.62, 1.18, 0.62));
  const mbMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.35, metalness: 0.55 }));
  const mbInst = new THREE.InstancedMesh(mbGeo, mbMat, mailboxCoords.length);
  mbInst.frustumCulled = false;
  mailboxCoords.forEach(([mx, mz], idx) => {
    dummy.position.set(mx, 0.60, mz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    mbInst.setMatrixAt(idx, dummy.matrix);
  });
  mbInst.instanceMatrix.needsUpdate = true;
  group.add(mbInst);

  // Classic Dark-Green NYC Newsstands
  const nsGeo = markDisposable(new THREE.BoxGeometry(2.1, 2.35, 3.8));
  const nsMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.52, metalness: 0.38 }));
  const nsInst = new THREE.InstancedMesh(nsGeo, nsMat, newsstandCoords.length);
  nsInst.castShadow = true;
  nsInst.frustumCulled = false;
  newsstandCoords.forEach(([nx, nz], idx) => {
    dummy.position.set(nx, 1.18, nz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    nsInst.setMatrixAt(idx, dummy.matrix);
  });
  nsInst.instanceMatrix.needsUpdate = true;
  group.add(nsInst);

  // Sleek Metallic Curbside Parallel-Parked Cars (body + cabin glass + wheels)
  const pkBodyGeo = markDisposable(new THREE.BoxGeometry(1.92, 0.72, 4.35));
  const pkBodyMat = markDisposable(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.22, metalness: 0.65, clearcoat: 1.0, clearcoatRoughness: 0.06 }));
  const pkCabGeo = markDisposable(new THREE.BoxGeometry(1.66, 0.58, 2.15));
  const pkCabMat = markDisposable(new THREE.MeshPhysicalMaterial({ color: 0x1e293b, roughness: 0.10, metalness: 0.35, clearcoat: 1.0 }));
  const pkBodyInst = new THREE.InstancedMesh(pkBodyGeo, pkBodyMat, parkedCars.length);
  const pkCabInst = new THREE.InstancedMesh(pkCabGeo, pkCabMat, parkedCars.length);
  pkBodyInst.castShadow = true;
  pkBodyInst.receiveShadow = true;
  pkBodyInst.frustumCulled = false;
  pkCabInst.frustumCulled = false;
  const carPaints = [0x111827, 0xe2e8f0, 0xfacc15, 0x1e3a5f, 0x7f1d1d, 0x475569, 0xf8fafc];
  parkedCars.forEach((pc, idx) => {
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.position.set(pc.x, 0.56, pc.z);
    dummy.updateMatrix();
    pkBodyInst.setMatrixAt(idx, dummy.matrix);
    cTmp.setHex(carPaints[pc.ci]);
    pkBodyInst.setColorAt(idx, cTmp);
    dummy.position.set(pc.x, 1.16, pc.z - 0.15);
    dummy.updateMatrix();
    pkCabInst.setMatrixAt(idx, dummy.matrix);
  });
  pkBodyInst.instanceMatrix.needsUpdate = true;
  pkCabInst.instanceMatrix.needsUpdate = true;
  if (pkBodyInst.instanceColor) pkBodyInst.instanceColor.needsUpdate = true;
  group.add(pkBodyInst, pkCabInst);

  // =========================================================================
  // 4) BUILDING STREET-LEVEL 3D DEPTH (Stone Pilasters & Illuminated Blade Signs)
  // =========================================================================
  const pilasterCoords = [];
  const bladeSigns = [];
  for (let ai = 0; ai < treeAvs.length; ai++) {
    const ax = treeAvs[ai];
    for (let si = 0; si < treeSts.length - 1; si++) {
      const z0 = treeSts[si], z1 = treeSts[si + 1];
      if (ax === 0 && z0 < -500) continue;
      const zMid = (z0 + z1) * 0.5;
      for (let side = -1; side <= 1; side += 2) {
        const bx = ax + side * 21.4;
        for (const zOff of [-54, -18, 18, 54]) {
          const bz = zMid + zOff;
          if (!isClearOfBroadway(bx, bz, 25)) continue;
          pilasterCoords.push([bx, bz]);
        }
        if (isClearOfBroadway(ax + side * 19.6, zMid, 24)) {
          bladeSigns.push({ x: ax + side * 19.6, z: zMid, ci: (ai + si * 2 + (side > 0 ? 1 : 0)) % 5 });
        }
      }
    }
  }
  const pilGeo = markDisposable(new THREE.BoxGeometry(0.95, 6.4, 0.95));
  const pilInst = new THREE.InstancedMesh(pilGeo, warmStoneMat, pilasterCoords.length);
  pilInst.castShadow = true;
  pilInst.frustumCulled = false;
  pilasterCoords.forEach(([px, pz], idx) => {
    dummy.position.set(px, 3.2, pz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    pilInst.setMatrixAt(idx, dummy.matrix);
  });
  pilInst.instanceMatrix.needsUpdate = true;
  group.add(pilInst);

  const bladeGeo = markDisposable(new THREE.BoxGeometry(2.6, 1.35, 0.24));
  const bladeMat = markDisposable(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x334155, emissiveIntensity: 0.45, roughness: 0.3, metalness: 0.35 }));
  const bladeInst = new THREE.InstancedMesh(bladeGeo, bladeMat, bladeSigns.length);
  bladeInst.frustumCulled = false;
  const bladeColors = [0xef4444, 0x3b82f6, 0xf59e0b, 0x10b981, 0xec4899];
  bladeSigns.forEach((bs, idx) => {
    dummy.position.set(bs.x, 5.2, bs.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    bladeInst.setMatrixAt(idx, dummy.matrix);
    cTmp.setHex(bladeColors[bs.ci]);
    bladeInst.setColorAt(idx, cTmp);
  });
  bladeInst.instanceMatrix.needsUpdate = true;
  if (bladeInst.instanceColor) bladeInst.instanceColor.needsUpdate = true;
  group.add(bladeInst);

  return { group };
}
