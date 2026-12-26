/**
 * An irregular comet nucleus — a lumpy, slightly bilobate body like a real one
 * (67P, Halley), instead of a sphere that reads as a ball far away and breaks
 * into spikes when the surface-displacement shader hits it up close.
 *
 * The shape is baked once into an icosphere: each vertex is pushed out by a
 * smooth sum of sines (low-frequency lumps) plus a gentle elongation, then
 * normals are recomputed so lighting shows the real form. Equirectangular UVs
 * are generated so a rocky map still wraps cleanly.
 */
import * as THREE from 'three';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createCometNucleus(radius: number, seed = 1): THREE.Mesh {
  const geo = new THREE.IcosahedronGeometry(radius, 5);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const rand = mulberry32(seed);

  // a few gentle low-frequency lumps (a potato, not a star)
  const lumps = Array.from({ length: 5 }, () => {
    const u = rand() * Math.PI * 2;
    const c = rand() * 2 - 1;
    const s = Math.sqrt(1 - c * c);
    return {
      axis: new THREE.Vector3(s * Math.cos(u), s * Math.sin(u), c),
      freq: 1.1 + rand() * 1.6,
      phase: rand() * Math.PI * 2,
      amp: 0.05 + rand() * 0.09,
    };
  });

  const v = new THREE.Vector3();
  const d = new THREE.Vector3();
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    d.copy(v).normalize();
    let bump = 0;
    for (const l of lumps) bump += l.amp * Math.sin(d.dot(l.axis) * l.freq * 1.6 + l.phase);
    // elongate into a peanut/potato (comets are rarely round)
    const elong = 1 + 0.2 * d.x * d.x - 0.1 * d.y * d.y;
    const r = radius * elong * (1 + bump);
    v.copy(d).multiplyScalar(r);
    pos.setXYZ(i, v.x, v.y, v.z);
    // equirectangular uv from direction
    uv.setXY(i, (Math.atan2(d.z, d.x) / (Math.PI * 2)) + 0.5, Math.asin(THREE.MathUtils.clamp(d.y, -1, 1)) / Math.PI + 0.5);
  }
  pos.needsUpdate = true;
  uv.needsUpdate = true;
  geo.computeVertexNormals();

  // Real comet nuclei are among the darkest bodies known (~4% albedo). A dark,
  // matte material lets the baked lumps read as the shape under sunlight.
  return new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({ color: 0x4a443c, roughness: 1, metalness: 0, flatShading: false })
  );
}
