// Render-only tessellation for the fine preset. Do not replace the original
// skeleton, hit-test buffers, joint weights or morph targets in the asset.
function refine(source, Attr) {
  const { position, normal, skinIndex, skinWeight } = source.attributes;
  const count = position.count,
    index = source.index.array;
  const edges = new Map(),
    pairs = [];
  const output = new Uint32Array(index.length * 4);
  function halfway(i, j) {
    const a = Math.min(i, j),
      b = Math.max(i, j);
    const key = a * count + b;
    let result = edges.get(key);
    if (result === undefined) {
      result = count + pairs.length / 2;
      pairs.push(a, b);
      edges.set(key, result);
    }
    return result;
  }
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i],
      b = index[i + 1],
      c = index[i + 2],
      ab = halfway(a, b),
      bc = halfway(b, c),
      ca = halfway(c, a);
    output.set([a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca], 4 * i);
  }
  const total = count + pairs.length / 2;
  const mesh = new source.constructor();
  mesh.setIndex(Array.from(output));
  const linear = (attribute) => {
    const k = attribute.itemSize,
      values = new Float32Array(k * total);
    for (let i = 0; i < count; i++)
      for (let j = 0; j < k; j++) values[i * k + j] = attribute.getComponent(i, j);
    for (let i = 0; i < pairs.length; i += 2)
      for (let j = 0; j < k; j++)
        values[(count + i / 2) * k + j] =
          0.5 * (values[pairs[i] * k + j] + values[pairs[i + 1] * k + j]);
    return new Attr(values, k);
  };
  const pos = linear(position),
    norm = linear(normal);
  const p = pos.array,
    n = norm.array;
  mesh.setAttribute("position", pos);
  mesh.setAttribute("normal", norm);
  mesh.setAttribute("uv", linear(source.attributes.uv));
  const ids = new Float32Array(4 * total),
    weights = new Float32Array(4 * total);
  const byPosition = new Map(),
    sharp = new Set();
  for (let i = 0; i < count; i++) {
    for (let j = 0; j < 4; j++) {
      ids[4 * i + j] = skinIndex.getComponent(i, j);
      weights[4 * i + j] = skinWeight.getComponent(i, j);
    }
    // Preserve hard edges between UV islands.
    const k = 3 * i,
      key = p[k] + "," + p[k + 1] + "," + p[k + 2],
      prior = byPosition.get(key);
    if (prior === undefined) byPosition.set(key, k);
    else if (n[prior] * n[k] + n[prior + 1] * n[k + 1] + n[prior + 2] * n[k + 2] < 0.995) {
      sharp.add(k);
      sharp.add(prior);
    }
  }
  const joints = new Map();
  for (let i = 0; i < pairs.length; i += 2) {
    const ia = pairs[i],
      ib = pairs[i + 1],
      mid = count + i / 2;
    const a = ia * 3,
      b = ib * 3,
      k = mid * 3;
    const dx = p[b] - p[a],
      dy = p[b + 1] - p[a + 1],
      dz = p[b + 2] - p[a + 2];
    const dot = n[a] * n[b] + n[a + 1] * n[b + 1] + n[a + 2] * n[b + 2];
    if (dot > 0.4 && !sharp.has(a) && !sharp.has(b)) {
      // Blend the two tangent-plane projections; leave deliberate creases intact.
      const u = 0.12 * (dx * n[a] + dy * n[a + 1] + dz * n[a + 2]);
      const v = 0.12 * (dx * n[b] + dy * n[b + 1] + dz * n[b + 2]);
      for (let j = 0; j < 3; j++) p[k + j] += v * n[b + j] - u * n[a + j];
    }
    joints.clear();
    for (let side = 0; side < 2; side++)
      for (let j = 0; j < 4; j++) {
        const offset = 4 * pairs[i + side] + j;
        if (weights[offset] > 0)
          joints.set(ids[offset], (joints.get(ids[offset]) || 0) + weights[offset]);
      }
    const sorted = [...joints].sort((x, y) => y[1] - x[1] || x[0] - y[0]);
    const limit = Math.min(4, sorted.length);
    let sum = 0;
    for (let j = 0; j < limit; j++) sum += sorted[j][1];
    for (let j = 0; j < limit; j++) {
      ids[mid * 4 + j] = sorted[j][0];
      weights[mid * 4 + j] = sorted[j][1] / sum;
    }
  }
  mesh.setAttribute("skinIndex", new Attr(ids, 4));
  mesh.setAttribute("skinWeight", new Attr(weights, 4));
  for (const key of ["position", "normal"])
    if (source.morphAttributes[key]) mesh.morphAttributes[key] = source.morphAttributes[key].map(linear);
  mesh.morphTargetsRelative = source.morphTargetsRelative;
  return mesh;
}

export function fineDetails(app) {
  const { stage } = app;
  const render = stage.render.bind(stage);
  const cache = new WeakMap();
  const Attr = stage.ring.geometry.attributes.uv.constructor;
  stage.render = function () {
    if (stage.quality !== "high" || app.state.zones || app.characterId !== "grove") return render();
    const swap = [];
    try {
      app.character.root.traverse((obj) => {
        if (
          !obj.isSkinnedMesh ||
          (!/^grove_body$|^wall:foot/.test(obj.name) && obj.name !== "Grove · Ink")
        )
          return;
        const original = obj.geometry;
        if (!original.index || !original.attributes.uv) return;
        let smooth = cache.get(original);
        if (!smooth) {
          smooth = refine(original, Attr);
          cache.set(original, smooth);
          original.addEventListener("dispose", () => {
            smooth.dispose();
            cache.delete(original);
          });
        }
        swap.push([obj, original]);
        obj.geometry = smooth;
      });
      render();
    } finally {
      for (const [obj, original] of swap) obj.geometry = original;
    }
  };
}
