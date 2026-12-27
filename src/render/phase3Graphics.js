// Phase 3 Photorealistic Graphics Helpers (ES Module, 100% offline)

/**
 * Generates 4 pixel-aligned selective window metalness maps matching
 * gtaFacadeTextures / gtaFacadeRoughnessTextures / gtaFacadeNormalTextures.
 * Bright pixels = reflective glass windows; near-black = matte stone/brick/concrete mullions.
 */
export function createFacadeMetalnessTextures(THREE, makeCanvasTex) {
  return [
    // Slot 0: Modern Midtown glass curtain-wall skyscraper (high glass reflection)
    makeCanvasTex(256, 512, (ctx, w, h) => {
      ctx.fillStyle = '#0e0e0e';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 22) {
        for (let x = 4; x < w; x += 18) {
          ctx.fillStyle = '#e8e8e8';
          ctx.fillRect(x, y + 6, 13, 14);
        }
      }
    }, THREE.RepeatWrapping, THREE.RepeatWrapping, 1, 2),

    // Slot 1: Classic limestone / Art Deco tower (matte stone + reflective windows)
    makeCanvasTex(256, 512, (ctx, w, h) => {
      ctx.fillStyle = '#060606';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 28) {
        for (let x = 10; x < w - 8; x += 26) {
          ctx.fillStyle = '#d4d4d4';
          ctx.fillRect(x, y + 9, 12, 13);
        }
      }
    }, THREE.RepeatWrapping, THREE.RepeatWrapping, 1, 2),

    // Slot 2: SoHo / Tribeca red-brick & brownstone loft (matte brick + reflective windows)
    makeCanvasTex(256, 512, (ctx, w, h) => {
      ctx.fillStyle = '#040404';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 34) {
        for (let x = 14; x < w - 12; x += 32) {
          ctx.fillStyle = '#c8c8c8';
          ctx.fillRect(x, y + 9, 14, 18);
        }
      }
    }, THREE.RepeatWrapping, THREE.RepeatWrapping, 1, 2),

    // Slot 3: Wall Street / FiDi corporate granite & ribbon-glass tower
    makeCanvasTex(256, 512, (ctx, w, h) => {
      ctx.fillStyle = '#0c0c0c';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 20) {
        for (let x = 9; x < w - 4; x += 32) {
          ctx.fillStyle = '#ececec';
          ctx.fillRect(x, y + 4, 20, 11);
        }
      }
    }, THREE.RepeatWrapping, THREE.RepeatWrapping, 1, 2)
  ];
}

/**
 * Returns time-of-day tuned PostFX + exposure + road wetness parameters.
 */
export function getPostFxPreset(todKey, isOpenWorld) {
  if (!isOpenWorld) {
    return {
      bloomThreshold: 0.88,
      bloomStrength: 0.26,
      vignetteStrength: 0.14,
      exposure: 1.10,
      roadRoughness: 0.68,
      roadEnvIntensity: 0.85
    };
  }
  if (todKey === 'night') {
    return {
      bloomThreshold: 0.74,
      bloomStrength: 0.44,
      vignetteStrength: 0.28,
      exposure: 1.12,
      roadRoughness: 0.82,
      roadEnvIntensity: 1.45
    };
  }
  if (todKey === 'sunset') {
    return {
      bloomThreshold: 0.82,
      bloomStrength: 0.34,
      vignetteStrength: 0.22,
      exposure: 1.12,
      roadRoughness: 0.86,
      roadEnvIntensity: 1.25
    };
  }
  // day (crisp dry sunlit asphalt, zero dark navy mirror glare)
  return {
    bloomThreshold: 0.98,
    bloomStrength: 0.12,
    vignetteStrength: 0.10,
    exposure: 1.08,
    roadRoughness: 0.96,
    roadEnvIntensity: 0.36
  };
}

/**
 * Configures DirectionalLight shadow frustum for sharp player-tracking Open-World shadows
 * while keeping Grand Prix shadow coverage 100% unchanged.
 */
export function configureShadowFrustum(dirLight, isOpenWorld) {
  if (!dirLight || !dirLight.shadow) return;
  const cam = dirLight.shadow.camera;
  if (isOpenWorld) {
    cam.left = -140;
    cam.right = 140;
    cam.top = 140;
    cam.bottom = -140;
    cam.near = 10;
    cam.far = 1150;
    dirLight.shadow.bias = -0.00045;
    dirLight.shadow.normalBias = 0.06;
  } else {
    cam.left = -260;
    cam.right = 260;
    cam.top = 260;
    cam.bottom = -260;
    cam.near = 10;
    cam.far = 500;
    dirLight.shadow.bias = 0;
    dirLight.shadow.normalBias = 0;
  }
  cam.updateProjectionMatrix();
}

/**
 * Iconic NYC Manhattan street steam vents (2 total meshes: 1 InstancedMesh grates + 1 Points plume).
 * Placed near Midtown, Times Square, Herald Square, SoHo, and Wall Street avenues.
 */
export function createManhattanSteamSystem(THREE, softParticleSpriteTex, markDisposable) {
  // Placed strictly along roadside curbsides (never on crosswalks or center traffic lanes)
  const ventCoords = [
    [-11.8, -112], [11.8, 128], [-258.2, -230], [-258.2, 118],
    [281.8, -142], [281.8, 286], [-528.2, 138], [551.8, 146],
    [11.8, 496], [11.8, 818], [-258.2, 622], [281.8, 942],
    [11.8, 1126], [-258.2, 1248]
  ];

  const group = new THREE.Group();

  // 1) Iron street manhole base (1 draw call)
  const grateGeo = markDisposable(new THREE.CylinderGeometry(0.62, 0.66, 0.05, 12));
  const grateMat = markDisposable(new THREE.MeshStandardMaterial({
    color: 0x262b33,
    roughness: 0.62,
    metalness: 0.72
  }));
  const grateInst = new THREE.InstancedMesh(grateGeo, grateMat, ventCoords.length);
  grateInst.frustumCulled = false;

  // 2) Iconic NYC orange ConEd steam chimney stack (1 draw call)
  const stackGeo = markDisposable(new THREE.CylinderGeometry(0.24, 0.28, 1.55, 10));
  const stackMat = markDisposable(new THREE.MeshStandardMaterial({
    color: 0xf97316,
    roughness: 0.48,
    metalness: 0.15
  }));
  const stackInst = new THREE.InstancedMesh(stackGeo, stackMat, ventCoords.length);
  stackInst.frustumCulled = false;

  const dummy = new THREE.Object3D();
  ventCoords.forEach(([vx, vz], i) => {
    dummy.position.set(vx, 0.035, vz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    grateInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(vx, 0.80, vz);
    dummy.updateMatrix();
    stackInst.setMatrixAt(i, dummy.matrix);
  });
  grateInst.instanceMatrix.needsUpdate = true;
  stackInst.instanceMatrix.needsUpdate = true;
  group.add(grateInst, stackInst);

  // 3) Soft, wispy rising steam plumes from top of chimney stacks (1 draw call)
  const perVent = 8;
  const total = ventCoords.length * perVent;
  const positions = new Float32Array(total * 3);
  const phases = new Float32Array(total);
  const driftX = new Float32Array(total);
  const driftZ = new Float32Array(total);
  const originsX = new Float32Array(total);
  const originsZ = new Float32Array(total);

  let idx = 0;
  for (let v = 0; v < ventCoords.length; v++) {
    const [vx, vz] = ventCoords[v];
    for (let k = 0; k < perVent; k++) {
      originsX[idx] = vx;
      originsZ[idx] = vz;
      phases[idx] = (k / perVent) + ((v * 0.173) % 1) * 0.1;
      const ang = (v * 2.3 + k * 1.1);
      driftX[idx] = Math.cos(ang) * 0.42;
      driftZ[idx] = Math.sin(ang) * 0.42;
      positions[idx * 3] = vx;
      positions[idx * 3 + 1] = 1.65 + (k / perVent) * 4.2;
      positions[idx * 3 + 2] = vz;
      idx++;
    }
  }

  const steamGeo = markDisposable(new THREE.BufferGeometry());
  steamGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const steamMat = markDisposable(new THREE.PointsMaterial({
    color: 0xe2e8f0,
    size: 2.65,
    map: softParticleSpriteTex,
    transparent: true,
    opacity: 0.10,
    depthWrite: false,
    blending: THREE.NormalBlending
  }));
  const steamPoints = new THREE.Points(steamGeo, steamMat);
  steamPoints.frustumCulled = false;
  group.add(steamPoints);

  function update(dt, timeSec, todKey) {
    const posArr = steamGeo.attributes.position.array;
    const speed = 0.22;
    for (let i = 0; i < total; i++) {
      let ph = phases[i] + dt * speed;
      if (ph >= 1.0) ph -= 1.0;
      phases[i] = ph;
      const h = ph * 4.5;
      const spread = 0.14 + ph * 1.10;
      const sway = Math.sin(timeSec * 1.2 + i * 0.7) * 0.25 * ph;
      const i3 = i * 3;
      posArr[i3] = originsX[i] + driftX[i] * spread + sway;
      posArr[i3 + 1] = 1.62 + h;
      posArr[i3 + 2] = originsZ[i] + driftZ[i] * spread + sway * 0.6;
    }
    steamGeo.attributes.position.needsUpdate = true;

    if (todKey === 'night') {
      steamMat.color.setHex(0xcbd5e1);
      steamMat.opacity = 0.10;
    } else if (todKey === 'sunset') {
      steamMat.color.setHex(0xffe4c4);
      steamMat.opacity = 0.12;
    } else {
      steamMat.color.setHex(0xf1f5f9);
      steamMat.opacity = 0.09;
    }
  }

  return { group, update };
}
