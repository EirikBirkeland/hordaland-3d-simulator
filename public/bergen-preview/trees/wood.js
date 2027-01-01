const TAU = Math.PI * 2;
const relief = { beech: 0.034, oak: 0.105, birch: 0.048, spruce: 0.072 };

export function woodBuilder(THREE, random, species) {
  const positions = [], uv = [], colors = [], indices = [], seams = [];
  const roughness = relief[species] ?? 0.07;
  const axis = new THREE.Vector3();
  const across = new THREE.Vector3();
  const around = new THREE.Vector3();
  const rotation = new THREE.Quaternion();

  function branch(path, sides = 6, shade = 1) {
    // Skip repeated knots so a collapsed internode cannot corrupt the frame.
    const knots = [], directions = [], distances = [];
    let length = 0, maxRadius = 0;
    for (const knot of path) {
      const last = knots[knots.length - 1];
      if (last) {
        const d = new THREE.Vector3(knot[0] - last[0], knot[1] - last[1], knot[2] - last[2]);
        const step = d.length();
        if (step < 1e-6) continue;
        length += step;
        directions.push(d.multiplyScalar(1 / step));
      }
      knots.push(knot);
      distances.push(length);
      maxRadius = Math.max(maxRadius, knot[3]);
    }
    if (knots.length < 2 || maxRadius <= 0) return;

    const u0 = random(), v0 = random(), phase = random() * TAU;
    const twist = (random() - 0.5) * 0.16;
    // Full wraps on trunks. Sample a smaller patch on fine twigs to retain grain size.
    const wraps = Math.max(1, Math.round(TAU * maxRadius / 1.4));
    const span = maxRadius >= 0.13 ? wraps : Math.max(0.035, maxRadius / 0.13);
    const ridges = Array.from({ length: sides }, () => random() - 0.5);
    const stride = sides + 1;

    axis.copy(directions[0]);
    if (Math.abs(axis.y) < 0.9) across.set(0, 1, 0);
    else across.set(1, 0, 0);
    across.cross(axis).normalize().applyAxisAngle(axis, phase);
    const tangent = new THREE.Vector3();
    for (let i = 0; i < knots.length; i++) {
      const [x, y, z, radius] = knots[i];
      const distance = distances[i];
      if (i) {
        tangent.copy(directions[i - 1]);
        if (directions[i]) tangent.add(directions[i]);
        if (tangent.lengthSq() < 1e-8) tangent.copy(directions[i - 1]);
        tangent.normalize();
        // Minimal rotation keeps the grain continuous across bends and inflections.
        rotation.setFromUnitVectors(axis, tangent);
        across.applyQuaternion(rotation);
        axis.copy(tangent);
      }
      around.crossVectors(axis, across).normalize();
      across.crossVectors(around, axis).normalize();

      const start = positions.length / 3;
      seams.push(start, start + sides);
      const root = Math.max(0, 1 - Math.max(0, y) / 1.35);
      const mature = Math.min(1, radius / 0.15);
      const run = distance * twist;
      for (let j = 0; j <= sides; j++) {
        const k = j % sides;
        const angle = TAU * k / sides;
        const grain = angle + phase + run;
        const flute = Math.sin(3 * grain + 0.28 * distance) * 0.48
          + Math.cos(2 * grain - phase) * 0.36
          + ridges[k] * (0.85 + 0.25 * Math.sin(2 * distance + angle));
        const swell = Math.max(0, Math.cos(5 * angle + phase)) ** 2;
        const r = Math.max(0, radius) * (1 + roughness * flute
          + (sides >= 12 ? 0.18 * mature * root * root * swell : 0));
        const a = r * Math.cos(angle), b = r * Math.sin(angle);
        const dy = a * across.y + b * around.y;
        positions.push(x + a * across.x + b * around.x, y + dy, z + a * across.z + b * around.z);
        uv.push(u0 + span * (j / sides + run / TAU), v0 + distance / 2);
        const underside = Math.min(0, dy / Math.max(1e-6, r));
        const light = shade * (1 + roughness * flute * 1.35 - 0.24 * root * root
          + 0.15 * underside - 0.08 * Math.exp(-distance / Math.max(0.03, maxRadius)));
        colors.push(light, light, light);

        if (i && j < sides) {
          const lower = start + j - stride, upper = start + j;
          // Circumferential tangent crossed with lengthwise tangent faces out.
          if (knots[i - 1][3] > 0) indices.push(lower, lower + 1, upper);
          if (radius > 0) indices.push(lower + 1, upper + 1, upper);
        }
      }
    }
  }

  function finish() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    // The duplicate UV column shares lighting with the first column.
    const normals = geometry.getAttribute('normal');
    const n = new THREE.Vector3(), other = new THREE.Vector3();
    for (let i = 0; i < seams.length; i += 2) {
      const first = seams[i], last = seams[i + 1];
      n.fromBufferAttribute(normals, first).add(other.fromBufferAttribute(normals, last)).normalize();
      normals.setXYZ(first, n.x, n.y, n.z);
      normals.setXYZ(last, n.x, n.y, n.z);
    }
    return geometry;
  }

  return { branch, finish };
}
