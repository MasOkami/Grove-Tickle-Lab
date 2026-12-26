import { fineDetails } from "./finish.js";
import { lightRoom } from "./room.js";
import { inkTool } from "./ink.js";

const byId = (id) => document.getElementById(id);
const iconPaths = {
  reset: "M3 10a9 9 0 1 1 2 8M3 4v6h6",
  controls: "M3 6h4m4 0h10M3 12h12m4 0h2M3 18h6m4 0h8M7 4v4h4V4zM15 10v4h4v-4zM9 16v4h4v-4z",
  hide: "M8 3H3v5m18 0V3h-5M3 16v5h5m8 0h5v-5",
  hand: "M6.2 12V5.8C6.2 3.7 9 3.7 9 5.8v5M9 6V3.8c0-2.3 3-2.3 3 0v7m0-5.9c0-2.2 3-2.2 3 0v6.4m0-4.1c0-2.1 3-2.1 3 0v7.1c0 4-1.8 5-2 7H8c0-2-3.4-5-5-9-1-2.7 1.4-3.4 3.2-.3L8 14.5",
  feather:
    "M3 21 16.5 7.5M6 18c0-5 1.5-9 5-12 3-2.5 6-3 10-3-.3 2.3-.6 4.7-1.8 7l-4 1.5 2.6.5c-2.8 4-7 6-11.8 6Z",
  brush:
    "M12 11 19.5 3a1.6 1.6 0 0 1 2.2 2.2L14 13m-5-2 2-2 5 5-2 2zm0 0c-5 1-3.5 6-7 8 5 3 11 1 12-3m-6 1-2 2",
  ink: "m3 21 3-10 8-4 3 3-4 8-10 3zm11-14 4-4 3 3-4 4M3 21l5-5m1-2a1 1 0 1 0 .1 0Z",
  put: "m4 15 0 5h16v-5M12 3v12m-5-5 5 5 5-5",
  stop: "M6 6h12v12H6z",
  camera: "M3 7h4l2-3h6l2 3h4v13H3zM8 13a4 4 0 1 0 8 0 4 4 0 1 0-8 0",
  palette: "M12 2 9 9l-7 3 7 3 3 7 3-7 7-3-7-3zM19 2v4m-2-2h4",
  close: "m6 6 12 12M6 18 18 6",
  snap: "M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4",
};
function svg(id) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="' +
    (id === "stop" ? "currentColor" : "none") +
    '"><path d="' +
    iconPaths[id] +
    '"/></svg>'
  );
}
const crest =
  '<svg class="crest" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M24 5 14 17 13 8 4 3l5 17 6 5 3 12 6 6 6-6 3-12 6-5 5-17-9 5-1 9z"/><path d="m10 16 10 7 4-9 4 9 10-7M18 26l4 3m8-3-4 3m-5 6 3 2 3-2M9 25l4 12 5 3m21-15-4 12-5 3"/></svg>';
const prefKey = "grove.lights";
function saved(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function save(key, v) {
  try {
    localStorage.setItem(key, v);
  } catch {}
}
function buttonIcon(btn, id, label) {
  btn.title = label;
  btn.setAttribute("aria-label", label);
  btn.innerHTML = svg(id) + "<span>" + label + "</span>";
}
export function setup(app) {
  const { ui, appEl: root, stage } = app;
  const txt = (en, zh) => (app.i18n.lang === "zh" ? zh : en);
  const query = app.params;
  const appearance = query.get("room") || saved(prefKey);
  const theme = ["ember", "fern", "dusk"].includes(appearance) ? appearance : "ember";
  const light = lightRoom(app, theme);
  fineDetails(app);
  const sheet = byId("dock");
  const nav = root.querySelector(".topnav");
  const left = byId("panel-left");
  const logo = root.querySelector(".masthead");
  const tools = byId("actions-tools");
  const actions = root.querySelector(".actions");
  const css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = new URL("./atelier.css", import.meta.url);
  css.onload = () => {
    if (app.loaded) app.layout(true);
  };
  document.head.append(css);
  document.title = "Grove · Tickle Lab";
  root.classList.add("atelier");
  for (const title of root.querySelectorAll('[data-i18n="title"]')) {
    title.removeAttribute("data-i18n");
    title.textContent = "Grove";
  }
  for (const eyebrow of root.querySelectorAll('[data-i18n="eyebrow"]')) {
    eyebrow.removeAttribute("data-i18n");
    eyebrow.textContent = "Tickle Lab";
  }
  logo.insertAdjacentHTML("afterbegin", crest);
  root.querySelector(".loading-box").insertAdjacentHTML("afterbegin", crest);
  const modes = root.querySelector(".modes");
  modes.setAttribute("data-ui", "");
  root.appendChild(modes);
  left.prepend(byId("tool-card"));
  nav.prepend(byId("btn-sheet"));
  nav.prepend(byId("btn-reset-view"));
  const html = (en, zh) =>
    '<span class="loc" data-en="' + en + '" data-zh="' + zh + '">' + en + "</span>";
  nav.insertAdjacentHTML(
    "afterbegin",
    `
    <label class="choice" id="rooms">${svg("palette")}<span id="room-label"></span><select id="room" aria-label="Lighting">
      <option value="ember">Ember</option><option value="fern">Jade</option><option value="dusk">Moonlight</option></select></label>
    <label class="choice" id="views">${svg("camera")}<span id="shot-label"></span><select id="shot" aria-label="Camera"></select></label>`,
  );
  left.insertAdjacentHTML(
    "afterbegin",
    `
    <div class="sheet-head"><h2>${html("Controls", "设置")}</h2><button type="button" id="dismiss" class="plain" aria-label="Close">${svg("close")}</button></div>
    <section class="card">
      <div class="quality"><label for="quality" class="label">${html("Rendering", "画质")}</label>
      <select id="quality"><option value="auto">Auto</option><option value="high">Fine</option><option value="medium">Balanced</option><option value="low">Lite</option></select></div>
      <div class="row utility"><button type="button" class="btn" id="capture">${svg("snap")}${html("Save image", "保存图片")}</button></div>
    </section>`,
  );
  left.querySelector(".utility").append(byId("btn-lang"));
  byId("panel-right").insertAdjacentHTML(
    "beforeend",
    '<a class="classic" href="?classic=1">' + html("Open classic view", "经典版") + "</a>",
  );
  const room = byId("room"),
    shot = byId("shot"),
    quality = byId("quality");
  const ink = inkTool(app, svg, txt);
  const compactViews = document.createElement("div");
  compactViews.id = "quick-shots";
  compactViews.setAttribute("data-ui", "");
  root.append(compactViews);
  for (const [key, en, zh] of [
    ["overview", "Full", "全景"],
    ["torso", "Torso", "上身"],
    ["portrait", "Portrait", "肖像"],
    ["feet", "Feet", "足部"],
  ]) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.dataset.shot = key;
    btn.innerHTML = html(en, zh);
    btn.onclick = () => moveShot(key);
    compactViews.append(btn);
  }
  const links = {
    "btn-hide": "hide",
    "btn-reset-view": "reset",
    "btn-sheet": "controls",
    "btn-stop": "stop",
  };
  function icons() {
    if (app.wall) {
      for (const btn of byId("camera-presets").children) {
        const key = btn.dataset.preset;
        if (key === "portrait" || key === "angleL" || key === "angleR")
          btn.textContent = txt(...shots[key]);
      }
    }
    for (const [id, key] of Object.entries(links)) {
      const btn = byId(id);
      buttonIcon(btn, key, app.i18n.t(btn.dataset.i18n));
    }
    buttonIcon(
      byId("btn-putdown"),
      "put",
      app.i18n.t(byId("btn-putdown").getAttribute("aria-pressed") === "true" ? "pickUp" : "putDown"),
    );
    for (const btn of byId("tool-list").children) buttonIcon(btn, btn.dataset.tool, btn.textContent);
  }
  function translations() {
    root.querySelectorAll(".loc").forEach((n) => {
      n.textContent = txt(n.dataset.en, n.dataset.zh);
    });
    [...room.options].forEach(
      (n, i) => (n.textContent = txt(["Ember", "Jade", "Moonlight"][i], ["余烬", "翡翠", "月光"][i])),
    );
    [...quality.options].forEach(
      (n, i) =>
        (n.textContent = txt(
          ["Auto", "Fine", "Balanced", "Lite"][i],
          ["自动", "精细", "均衡", "轻量"][i],
        )),
    );
    byId("room-label").textContent = room.selectedOptions[0].text;
    byId("shot-label").textContent = txt("Camera", "镜头");
    ink.translate();
    icons();
    fillShots();
  }
  room.value = theme;
  room.onchange = () => {
    save(prefKey, room.value);
    light.select(room.value);
    byId("room-label").textContent = room.selectedOptions[0].text;
  };
  const shots = {
    overview: ["Full display", "全景"],
    torso: ["Torso", "上身"],
    portrait: ["Portrait", "肖像"],
    angleL: ["Left angle", "左侧"],
    angleR: ["Right angle", "右侧"],
    feet: ["Feet", "足部"],
  };
  function fillShots() {
    const keys = app.wall ? Object.keys(shots) : app.camera.presetNames();
    shot.replaceChildren(new Option(txt("Camera", "镜头"), ""));
    for (const key of keys) shot.add(new Option(app.wall ? txt(...shots[key]) : app.i18n.t(key), key));
    shot.options[0].disabled = true;
  }
  function moveShot(key) {
    if (app.loaded)
      app.camera.goTo(key, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0.01 : 0.72);
  }
  shot.onchange = () => {
    if (shot.value) moveShot(shot.value);
    shot.selectedIndex = 0;
  };
  const narrow = () => innerWidth / innerHeight < 0.83;
  function fitCamera() {
    if (!app.wall) return;
    app.wallCfg.camera.presets.torso.fitWidth = narrow() ? 0.91 : 1.22;
    app.wallCfg.camera.presets.portrait.fitWidth = narrow() ? 0.54 : 0.66;
    app.camera.defaultPreset = narrow() ? "torso" : "overview";
    app.layout(true);
  }
  let portrait = narrow();
  window.addEventListener("resize", () => {
    if (portrait !== narrow()) {
      portrait = narrow();
      requestAnimationFrame(fitCamera);
    }
  });
  byId("camera-presets").addEventListener("click", (e) => {
    if (!e.target.dataset.preset) return;
    const key = e.target.dataset.preset;
    ui.setSheet(false);
    moveShot(key);
  });
  const q0 = query.get("q") || saved("grove.quality");
  quality.value = ["high", "low", "medium"].includes(q0) ? q0 : "auto";
  function changeQuality() {
    const name = quality.value;
    app.adaptive = name === "auto";
    Object.assign(app.perf, { time: 0, level: 0, frames: 0 });
    stage.setPixelRatioCap(2);
    stage.setQuality(app.adaptive ? (app.isMobile() ? "medium" : "high") : name);
  }
  quality.onchange = () => {
    save("grove.quality", quality.value);
    changeQuality();
  };
  if (quality.value !== "auto" && stage.quality !== quality.value) changeQuality();
  byId("dismiss").onclick = () => {
    ui.setSheet(false);
    byId("btn-sheet").focus();
  };
  // Keep all previous sliders and GLB tools available in a single drawer.
  const layout = ui._layoutClasses.bind(ui);
  ui._layoutClasses = () => {
    layout();
    root.classList.add("compact");
    root.classList.toggle("sheet-side", innerWidth >= 760);
    root.classList.toggle("sheet-bottom", innerWidth < 760);
    if (byId("tool-list") !== tools.firstElementChild) tools.prepend(byId("tool-list"));
  };
  const refresh = ui.refresh.bind(ui);
  ui.refresh = () => {
    refresh();
    icons();
  };
  function bounds() {
    const mobile = innerWidth < 760,
      short = innerHeight < 500;
    const hidden = root.classList.contains("ui-hidden");
    const top = hidden
      ? 0
      : Math.ceil(Math.max(nav.getBoundingClientRect().bottom, modes.getBoundingClientRect().bottom)) +
        (short ? 2 : 9);
    const bottom = hidden
      ? 0
      : Math.ceil(innerHeight - actions.getBoundingClientRect().top) +
        (short ? 3 : 9) +
        (app.wall && innerWidth / innerHeight < 0.83 && innerHeight > 590 ? 66 : 0);
    const drawer = ui.state.sheet && !hidden;
    return {
      top,
      bottom: drawer && mobile ? Math.max(bottom, sheet.offsetHeight + 6) : bottom,
      left: 0,
      right: drawer && !mobile ? sheet.offsetWidth : 0,
    };
  }
  ui.insets = bounds;
  ui._layoutClasses();
  translations();
  app.i18n.onChange(translations);
  // Close the drawer before the next tap interacts with the model.
  root.addEventListener(
    "pointerdown",
    (e) => {
      if (e.target === app.canvas && ui.state.sheet) {
        app.wallTools?._resetPointers();
        ui.setSheet(false);
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true,
  );
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.target.closest?.("dialog")) {
        e.stopImmediatePropagation();
        return;
      }
      if (e.key === "Escape" && (ui.state.sheet || ink.pending())) {
        ink.cancel();
        ui.setSheet(false);
        e.stopImmediatePropagation();
      }
    },
    true,
  );
  byId("capture").onclick = () => {
    const canvas = app.canvas;
    ui.setSheet(false);
    // Resolve the layout transition before capturing a frame with no UI.
    if (app.camera.anim) app.camera.update(1);
    const renderer = stage.renderer;
    const originalRatio = renderer.getPixelRatio();
    const photoRatio = Math.min(2, 2560 / Math.max(canvas.clientWidth, canvas.clientHeight));
    const ratio = Math.max(originalRatio, photoRatio);
    if (ratio !== originalRatio) renderer.setPixelRatio(ratio);
    const out = document.createElement("canvas");
    out.width = canvas.width;
    out.height = canvas.height;
    const ctx = out.getContext("2d");
    const g = ctx.createRadialGradient(
      out.width / 2,
      out.height * 0.4,
      0,
      out.width / 2,
      out.height * 0.4,
      out.height,
    );
    g.addColorStop(0, { ember: "#723628", fern: "#1e5c54", dusk: "#243c69" }[room.value]);
    g.addColorStop(1, "#0b090c");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, out.width, out.height);
    try {
      stage.render();
      ctx.drawImage(canvas, 0, 0);
    } finally {
      if (ratio !== originalRatio) {
        renderer.setPixelRatio(originalRatio);
        stage.render();
      }
    }
    out.toBlob((file) => {
      if (!file) {
        ui.toast(txt("Could not save image", "无法保存图片"));
        return;
      }
      const link = document.createElement("a");
      link.href = URL.createObjectURL(file);
      link.download = "Grove-" + room.value + ".png";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    });
  };
  let last;
  function configure() {
    light.dress();
    ink.sync();
    if (app.wall) {
      const cam = app.wallCfg.camera;
      Object.assign(cam.fit, { top: 0.586, bottom: 0.586, topZ: 0.275, bottomZ: 0.275, width: 2.03 });
      cam.limits.max[1] = 1.66;
      app.camera.limits.max.y = 1.66;
      app.camera.controls.minDistance = 0.68;
      const additional = {
        portrait: {
          theta: 0.09,
          phi: 1.52,
          target: [0, 1.557, 0.064],
          fitHeight: 0.5,
          fitWidth: 0.66,
          planeZ: 0.18,
        },
        angleL: {
          theta: -0.38,
          phi: 1.5,
          target: [-0.1, 1.36, 0.04],
          fitHeight: 0.91,
          fitWidth: 1.25,
          planeZ: 0.18,
        },
        angleR: {
          theta: 0.38,
          phi: 1.5,
          target: [0.1, 1.36, 0.04],
          fitHeight: 0.91,
          fitWidth: 1.25,
          planeZ: 0.18,
        },
      };
      Object.assign(cam.presets, additional);
      Object.assign(app.camera.presets, additional);
      ui.setPresets(app.camera.presetNames());
      icons();
    }
    fillShots();
    if (app.wall) fitCamera();
    else app.layout(true);
    if (app.wall && app.wallTools) app.wallTools._resetPointers();
  }
  let currentShot;
  const step = app.step.bind(app);
  app.step = function (dt) {
    const current = app.wall || app.character;
    if (current && current !== last) {
      last = current;
      configure();
    }
    step(dt);
    light.updateContacts();
    if (app.camera.preset !== currentShot) {
      currentShot = app.camera.preset;
      for (const btn of compactViews.children)
        btn.setAttribute("aria-pressed", String(btn.dataset.shot === currentShot));
    }
  };
}
