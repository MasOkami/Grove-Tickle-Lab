import { texture } from "./room.js";

// Project only at the instant of contact. A small skinned patch keeps the ink
// attached to the same vertices through animation, facial poses and camera orbits.
function mark(app, hit, text, color, size, vertical) {
  const { entry, point, normal } = hit;
  const source = entry.mesh,
    base = source.geometry;
  const axis = point.clone().setFromMatrixColumn(app.stage.camera.matrixWorld, 1);
  const horizontal = axis.clone().cross(normal).normalize();
  const up = normal.clone().cross(horizontal).normalize();
  const axisX = vertical ? up.clone().negate() : horizontal;
  const axisY = vertical ? horizontal : up;
  const w = size * 0.0038,
    h = w * 0.285;
  const { index, positions, count } = entry;
  const coords = new Float32Array(2 * count),
    depth = new Float32Array(count);
  const v = point.clone();
  for (const i of entry.used || indexRange(count)) {
    v.fromArray(positions, 3 * i).sub(point);
    coords[i * 2] = v.dot(axisX) / w + 0.5;
    coords[i * 2 + 1] = v.dot(axisY) / h + 0.5;
    depth[i] = v.dot(normal);
  }
  const selected = [],
    vertices = [],
    lookup = new Map();
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i],
      b = index[i + 1],
      c = index[i + 2];
    if (Math.max(Math.abs(depth[a]), Math.abs(depth[b]), Math.abs(depth[c])) > Math.max(0.046, w * 0.31))
      continue;
    const ax = coords[a * 2],
      bx = coords[b * 2],
      cx = coords[c * 2];
    const ay = coords[a * 2 + 1],
      by = coords[b * 2 + 1],
      cy = coords[c * 2 + 1];
    if (
      Math.max(ax, bx, cx) < 0 ||
      Math.min(ax, bx, cx) > 1 ||
      Math.max(ay, by, cy) < 0 ||
      Math.min(ay, by, cy) > 1
    )
      continue;
    if ((bx - ax) * (cy - ay) - (cx - ax) * (by - ay) <= 0) continue;
    for (const index of [a, b, c]) {
      if (!lookup.has(index)) {
        lookup.set(index, vertices.length);
        vertices.push(index);
      }
      selected.push(lookup.get(index));
    }
  }
  if (!selected.length) return;
  const geom = new base.constructor();
  const Attr = app.stage.ring.geometry.attributes.uv.constructor;
  function subset(attr) {
    const n = attr.itemSize,
      values = new Float32Array(vertices.length * n);
    for (let i = 0; i < vertices.length; i++)
      for (let j = 0; j < n; j++) values[i * n + j] = attr.getComponent(vertices[i], j);
    return new Attr(values, n);
  }
  for (const key of ["position", "normal", "skinWeight", "skinIndex"])
    geom.setAttribute(key, subset(base.attributes[key]));
  geom.setAttribute(
    "uv",
    new Attr(
      vertices.flatMap((i) => [coords[2 * i], coords[2 * i + 1]]),
      2,
    ),
  );
  geom.setIndex(selected);
  geom.morphTargetsRelative = base.morphTargetsRelative;
  for (const key of ["position", "normal"])
    if (base.morphAttributes[key]) geom.morphAttributes[key] = base.morphAttributes[key].map(subset);
  const map = texture(app.stage, 768, 216, (ctx, width, height) => {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = color;
    ctx.font = "italic bold 158px Georgia,serif";
    const factor = Math.min(1, (width - 70) / Math.max(1, ctx.measureText(text).width));
    ctx.translate(width / 2, height * 0.515);
    ctx.scale(factor, Math.max(0.67, factor));
    ctx.fillText(text, 0, 0);
  });
  const material = new app.stage.floor.material.constructor({
    map,
    transparent: true,
    alphaTest: 0.02,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
    roughness: 0.72,
    metalness: 0.04,
    envMapIntensity: 0.2,
    clippingPlanes: source.material.clippingPlanes,
  });
  const mesh = source.clone(false);
  mesh.name = "Grove · Ink";
  mesh.geometry = geom;
  mesh.material = material;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.morphTargetInfluences = source.morphTargetInfluences;
  source.parent.add(mesh);
  return {
    mesh,
    source,
    dispose() {
      mesh.removeFromParent();
      geom.dispose();
      material.dispose();
      map.dispose();
    },
  };
}
function* indexRange(n) {
  for (let i = 0; i < n; i++) yield i;
}

export function inkTool(app, svg, txt) {
  const root = app.appEl,
    $ = (id) => document.getElementById(id);
  const stamps = [];
  let pending = false;
  $("actions-tools").insertAdjacentHTML(
    "beforeend",
    '<button type="button" class="seg" id="ink" aria-pressed="false">' +
      svg("ink") +
      "<span>Ink</span></button>",
  );
  root.insertAdjacentHTML(
    "beforeend",
    `
    <button type="button" id="ink-cancel" class="btn" hidden data-ui></button>
    <dialog id="ink-dialog" aria-labelledby="ink-heading">
      <form id="ink-form">
        <div class="sheet-head"><h2 id="ink-heading"></h2><button class="plain" type="button" id="ink-close" aria-label="Close">${svg("close")}</button></div>
        <input class="ink-field" id="ink-text" required maxlength="18" autocomplete="off" spellcheck="false">
        <div class="ink-config">
        <label for="ink-size" id="size-label"></label><input type="range" id="ink-size" min="24" max="80" value="54">
        <select id="ink-dir" class="ink-field"><option value="h">Horizontal</option><option value="v">Vertical</option></select>
        </div>
        <div class="ink-choices"><div id="swatches"></div><button type="button" class="btn" id="undo-ink"></button></div>
        <button type="submit" class="btn primary" id="ink-apply"></button>
      </form>
    </dialog>`,
  );
  const choice = $("ink-dir"),
    dialog = $("ink-dialog"),
    input = $("ink-text"),
    undo = $("undo-ink"),
    ink = $("ink");
  const colors = ["#1c1124", "#9f1535", "#fff4d5", "#ffe17a", "#007872"];
  let color = colors[0];
  for (const value of colors) {
    const node = document.createElement("button");
    node.type = "button";
    node.style.setProperty("--swatch", value);
    node.setAttribute("aria-pressed", String(value === color));
    node.onclick = () => {
      color = value;
      for (const x of $("swatches").children) x.setAttribute("aria-pressed", String(x === node));
    };
    $("swatches").append(node);
  }
  function translate() {
    ink.title = txt("Ink", "墨水");
    ink.setAttribute("aria-label", ink.title);
    ink.querySelector("span").textContent = ink.title;
    $("ink-heading").textContent = txt("Ink stamp", "墨水印记");
    input.placeholder = txt("Your text", "输入文字");
    input.setAttribute("aria-label", input.placeholder);
    $("size-label").textContent = txt("Size", "大小");
    choice.options[0].textContent = txt("Horizontal", "横向");
    choice.options[1].textContent = txt("Vertical", "竖向");
    choice.setAttribute("aria-label", txt("Direction", "方向"));
    $("ink-apply").textContent = txt("Choose a spot", "选择位置");
    $("ink-cancel").textContent = txt(
      "Tap Grove to add ink  ·  Cancel ×",
      "点击角色添加文字  ·  取消 ×",
    );
    undo.textContent = txt("Undo", "撤销");
    [...$("swatches").children].forEach((node, i) => {
      node.title = txt(
        ["Black", "Red", "Ivory", "Gold", "Green"][i],
        ["黑色", "红色", "象牙白", "金色", "绿色"][i],
      );
      node.setAttribute("aria-label", node.title);
    });
  }
  function arm(value) {
    pending = value;
    root.classList.toggle("inking", value);
    $("ink-cancel").hidden = !value;
    ink.setAttribute("aria-pressed", String(value));
    if (value && app.interaction) {
      app.interaction.setPressing(false);
      app.interaction.pointer.inside = false;
    }
  }
  function cancel() {
    arm(false);
  }
  ink.onclick = () => {
    if (pending) {
      cancel();
      return;
    }
    undo.disabled = stamps.length === 0;
    dialog.showModal();
    input.focus();
  };
  $("ink-form").onsubmit = (event) => {
    event.preventDefault();
    if (!input.value.trim()) {
      input.focus();
      return;
    }
    dialog.close();
    arm(true);
  };
  $("ink-close").onclick = () => dialog.close();
  $("ink-cancel").onclick = cancel;
  undo.onclick = () => {
    stamps.pop()?.dispose();
    undo.disabled = !stamps.length;
  };
  dialog.onclick = (e) => {
    if (e.target === dialog) dialog.close();
  };
  for (const id of ["btn-reset", "btn-stop", "btn-putdown", "btn-hide", "tool-list", "btn-sheet"]) {
    $(id).addEventListener(
      "click",
      () => {
        if (pending) cancel();
      },
      true,
    );
  }
  $("btn-reset").addEventListener("click", () => {
    while (stamps.length) stamps.pop().dispose();
  });
  // Capture a stamp before the normal tool / orbit handlers see the press.
  window.addEventListener(
    "pointerdown",
    (e) => {
      if (!pending || e.target !== app.canvas || e.button !== 0 || app.ui.state.sheet) return;
      app.wallTools?._resetPointers();
      e.stopImmediatePropagation();
      e.preventDefault();
      const bounds = app.canvas.getBoundingClientRect();
      const ray = app.wallTools?.raycaster || app.interaction?.raycaster;
      if (!ray) return;
      ray.near = 0;
      ray.far = Infinity;
      ray.setFromCamera(
        {
          x: (2 * (e.clientX - bounds.left)) / bounds.width - 1,
          y: 1 - (2 * (e.clientY - bounds.top)) / bounds.height,
        },
        app.stage.camera,
      );
      app.picker.update();
      const hit = app.picker.raycast(ray.ray, 0);
      const valid =
        hit.hit &&
        hit.entry.mesh.material?.name === "M_grove_body" &&
        (!app.wall || app.wall.occluderDistance(ray) > hit.distance);
      const stamp =
        valid &&
        mark(app, hit, input.value.trim(), color, Number($("ink-size").value), choice.value === "v");
      if (!stamp) {
        app.ui.toast(txt("Select a visible area on Grove.", "请选择角色身上的可见区域"), 1800);
        return;
      }
      stamp.mesh.renderOrder = 1 + (stamps.at(-1)?.mesh.renderOrder || 0);
      stamps.push(stamp);
      if (stamps.length > 8) stamps.shift().dispose();
      cancel();
    },
    true,
  );
  return {
    cancel,
    pending: () => pending,
    translate,
    sync() {
      cancel();
      for (let i = stamps.length - 1; i >= 0; i--) {
        const stamp = stamps[i];
        if (!app.picker.entries.some((e) => e.mesh === stamp.source)) {
          stamp.dispose();
          stamps.splice(i, 1);
          continue;
        }
        stamp.mesh.material.clippingPlanes = stamp.source.material.clippingPlanes;
        stamp.mesh.material.needsUpdate = true;
      }
    },
  };
}
