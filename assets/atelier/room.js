// Grove's display room. Reuse the game's Three.js instance and its PMREM.
// All textures for the cabinet are local, procedural and shared across themes.
const looks = {
  ember: {
    cloth: 0x672331,
    seat: 0x41171e,
    timber: 0xffe3d1,
    brass: 0xdba966,
    key: 0xffe2bf,
    edge: 0xffaf6a,
    bounce: 0xaebfea,
    sky: 0xffe2c6,
    floor: 0x50292b,
    dark: "#0e080b",
    glow: "#723628",
  },
  fern: {
    cloth: 0x114b44,
    seat: 0x112f2f,
    timber: 0xd6b9a1,
    brass: 0xe1be77,
    key: 0xffeed3,
    edge: 0x99ffdc,
    bounce: 0xa0cbd9,
    sky: 0xe7faef,
    floor: 0x253635,
    dark: "#060e10",
    glow: "#1e5c54",
  },
  dusk: {
    cloth: 0x223965,
    seat: 0x16223d,
    timber: 0x9189a3,
    brass: 0xc5b69e,
    key: 0xffdfcf,
    edge: 0x8dcaff,
    bounce: 0x92baff,
    sky: 0xd3e2ff,
    floor: 0x272643,
    dark: "#060914",
    glow: "#243c69",
  },
};

export function texture(stage, w, h, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext("2d"), w, h);
  const tex = new stage.floorAlpha.constructor(canvas);
  tex.colorSpace = "srgb";
  tex.anisotropy = Math.min(4, stage.maxAnisotropy);
  return tex;
}

function surfaces(stage) {
  let seed = 37;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tau = Math.PI * 2;
  const wood = texture(stage, 1024, 160, (ctx, w, h) => {
    const data = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const u = (x / w) * tau;
        const v =
          y +
          2.2 * Math.sin(u + y * 0.018) +
          0.62 * Math.sin(u * 4 + y * 0.082) +
          0.14 * Math.sin(u * 7);
        const grain =
          6 * Math.sin(v * 1.7 + Math.cos(v * 2.8)) +
          4 * Math.sin(v * 3.7) +
          6 * Math.sin(v * 0.27) +
          4 * Math.sin(v * 0.13 + u);
        const k = 1 + (grain + random() * 9 - 5) / 84;
        const trim = Math.min(y, h - 1 - y);
        const l = trim < 3 ? 0.57 : trim < 6 ? 1.42 : trim < 13 ? 0.72 : trim < 16 ? 1.12 : 1;
        const f = k * l * (0.86 + 0.14 * Math.sin((tau * y) / h));
        data.data.set([109 * f, 58 * f, 36 * f, 255], (y * w + x) * 4);
      }
    ctx.putImageData(data, 0, 0);
  });
  const leather = texture(stage, 512, 512, (ctx, w, h) => {
    const data = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const a = x / w,
          b = y / h;
        const u = Math.abs(Math.sin(Math.PI * (a + b))),
          v = Math.abs(Math.sin(Math.PI * (a - b)));
        const seam = Math.min(u, v),
          tuft = Math.sqrt(u * u + v * v);
        const k =
          156 +
          65 * Math.pow(u * v, 0.27) +
          random() * 22 +
          14 * Math.sin(tau * a) * Math.cos(tau * b) -
          80 * Math.exp(-seam * 31) -
          55 * Math.exp(-tuft * 4.5);
        data.data.set([k, k, k, 255], 4 * (y * w + x));
      }
    ctx.putImageData(data, 0, 0);
    ctx.beginPath();
    for (let i = -1; i < 2; i++) {
      ctx.moveTo(0, w * i);
      ctx.lineTo(w, w * (i + 1));
      ctx.moveTo(0, w * (i + 1));
      ctx.lineTo(w, w * i);
    }
    ctx.setLineDash([10, 6]);
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = "#ffffff77";
    ctx.stroke();
    for (const x of [0, 256, 512])
      for (const y of [0, 256, 512]) {
        if ((x + y) % 512) continue;
        const g = ctx.createRadialGradient(x - 2, y - 4, 0, x, y, 14);
        ["#fff", "#c5c5c5", "#252525", "#777", "#1110"].forEach((c, i) =>
          g.addColorStop([0, 0.45, 0.58, 0.75, 1][i], c),
        );
        ctx.fillStyle = g;
        ctx.fillRect(x - 16, y - 16, 32, 32);
      }
  });
  leather.wrapS = leather.wrapT = 1000;
  const inlay = texture(stage, 256, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, h);
    ["#705638", "#fff4ce", "#805936", "#ffebac", "#735538"].forEach((s, i) =>
      g.addColorStop(i * 0.25, s),
    );
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.translate(128, 128);
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2);
      c.strokeStyle = "#392214";
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(-118, -118);
      c.lineTo(118, -118);
      c.stroke();
      c.beginPath();
      c.moveTo(-91, -96);
      c.quadraticCurveTo(-3, -85, 0, -32);
      c.quadraticCurveTo(3, -85, 91, -96);
      c.lineTo(0, -108);
      c.closePath();
      c.fillStyle = "#362313";
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(-75, -75);
      c.lineTo(-10, -45);
      c.lineTo(-45, -10);
      c.closePath();
      c.stroke();
    }
    c.fillStyle = "#302019";
    c.beginPath();
    c.arc(0, 0, 29, 0, tau);
    c.fill();
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, 22, 0, tau);
    c.fill();
  });
  return { wood, leather, inlay };
}

// Local-space falloff supplies contact shade even with mobile shadows disabled.
function shade(mat, key, code, contacts) {
  mat.customProgramCacheKey = () => key;
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 roomPos;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nroomPos = (modelMatrix*vec4(transformed,1.)).xyz;",
      );
    if (contacts) {
      shader.uniforms.groveContact = { value: contacts };
      shader.fragmentShader = "uniform vec4 groveContact[8];\n" + shader.fragmentShader;
    }
    shader.fragmentShader =
      "varying vec3 roomPos;\n" +
      shader.fragmentShader.replace("#include <opaque_fragment>", code + "\n#include <opaque_fragment>");
  };
  mat.needsUpdate = true;
}
const bodyShader = `
  float grazing = pow(1.0-clamp(dot(normal,normalize(vViewPosition)),0.0,1.0),3.0);
  float backlight = smoothstep(-0.42,0.93,normal.y - normal.x*0.45);
  outgoingLight += (diffuseColor.rgb+0.035)*grazing*(0.10+backlight*0.29);
  outgoingLight *= mix(0.78,1.0,smoothstep(-0.85,0.05,normal.y));
`;
const contactShade = `
  float grooveShade = 0.;
  for(int k=0;k<8;k++) {
    vec3 d=roomPos-groveContact[k].xyz;
    grooveShade=max(grooveShade,clamp(1.-dot(d,d)*groveContact[k].w,0.,1.));
  }
  outgoingLight *= 1.-.46*grooveShade*grooveShade;
`;
const wallShade = `
  float sleeve = smoothstep(.18,.31,abs(roomPos.x))*(1.-smoothstep(.5,.61,abs(roomPos.x)));
  outgoingLight *= 1.-sleeve*.79*(1.-smoothstep(-.20,-.055,roomPos.z));
  outgoingLight *= .61+.39*smoothstep(.99,1.057,roomPos.y);
`;
const liningShader = `
  vec2 v = roomPos.xy-vec2(0.,1.345);
  float edge = max(abs(v.x)/.89,abs(v.y)/.495);
  float fade = 1.0-.68*smoothstep(.69,1.04,edge);
  vec2 p = vec2(abs(v.x),v.y);
  float torso = length((v-vec2(.035,-.025))/vec2(.49,.54));
  float feet = length((p-vec2(.7,-.10))/vec2(.145,.16));
  float arms = length((p-vec2(.315,.09))/vec2(.21,.16));
  float occ = smoothstep(.6,1.5,min(min(torso,arms),feet));
  float glow = exp(-4.*abs(v.y-.34)-1.3*v.x*v.x);
  outgoingLight *= mix(fade*(.45+.55*occ),.85,smoothstep(-.19,.16,roomPos.z));
  outgoingLight += diffuseColor.rgb*glow*.54;
`;
const outsideShader = `
  vec2 p=roomPos.xy-vec2(0.,1.345);
  vec2 q=abs(p);
  float panel=abs(fract((q.x-.978)/.28)-.5)*2.;
  float fillet=.5+.5*smoothstep(.006,.09,1.-panel);
  float bevel=1.+.55*smoothstep(.89,.92,panel)*(1.-smoothstep(.93,.96,panel));
  float pool=exp(-2.5*length((q-vec2(1.06,.34))*vec2(1.6,.94)));
  float edge=length(max(q-vec2(.975,.58),vec2(0.)));
  outgoingLight*=fillet*bevel*(.21+pool*.72)*(.42+.58*smoothstep(.0,.06,edge));
`;
function cabinet(wall, maps, theme) {
  const parts = wall.group.children;
  const find = (hex) => parts.find((m) => m.material?.color.getHex() === hex)?.material;
  const liner = find(0x0e4a50),
    band = find(0x155a60),
    brass = find(0xc9a55c),
    outside = find(0x2c221e);
  const frames = parts.filter((m) => m.isMesh && m.geometry.type === "BoxGeometry" && m.material.map);
  if (!liner || !band || !brass || !outside || !frames.length) return null;
  const timber = frames[0].material;
  for (const m of parts) if (m.isMesh && m.position.y > 1.79) m.castShadow = false;
  timber.map = maps.wood;
  timber.roughness = 0.56;
  liner.map = maps.leather;
  liner.normalScale.set(0.57, 0.57);
  liner.roughness = 0.72;
  shade(liner, "grove.quilt", liningShader);
  shade(outside, "grove.panels", outsideShader);
  brass.metalness = 0.82;
  brass.roughness = 0.32;
  brass.envMapIntensity = 1.05;
  band.roughness = 0.56;
  band.metalness = 0.08;
  const detail = brass.clone();
  detail.map = maps.inlay;
  detail.metalness = 0.68;
  wall._own.push(detail);
  for (const m of parts) {
    if (
      m.material === brass &&
      m.geometry.type === "BoxGeometry" &&
      Math.abs(m.position.x) > 0.93 &&
      m.position.z > 0.28
    )
      m.material = detail;
    if (
      m.material === brass &&
      Math.abs(m.position.x) > 0.91 &&
      m.geometry.type === "BoxGeometry" &&
      Math.abs(m.position.x) < 0.93
    )
      m.scale.y = 0.5;
    if (
      m.material === brass &&
      m.position.x === 0 &&
      m.geometry.type === "BoxGeometry" &&
      Math.abs(m.position.y - 1.345) > 0.52 &&
      m.geometry.parameters.width > 1
    )
      m.scale.y = 0.5;
    if (m.geometry?.type === "PlaneGeometry" && m.material.map && m.position.z > 0.28) {
      m.material.envMapIntensity = 1.65;
      m.material.metalness = 0.38;
    }
  }
  // Keep the rack indicator in the selected room palette.
  const baseUpdate = wall.update.bind(wall);
  wall.update = (dt, selected) => {
    baseUpdate(dt, selected);
    for (const item of wall.rack) {
      const disc = item.disc.material;
      disc.color.copy(item.id === selected ? brass.color : band.color);
      disc.opacity = item.id === selected ? 0.81 : 0.45;
      disc.transparent = true;
    }
  };
  const style = { liner, band, brass, detail, timber, outside };
  changeCabinet(style, theme);
  return style;
}
function changeCabinet(parts, t) {
  if (!parts) return;
  parts.liner.color.setHex(t.cloth);
  parts.band.color.setHex(t.seat);
  parts.timber.color.setHex(t.timber);
  parts.outside.color.setHex(t.timber).multiplyScalar(0.032);
  parts.brass.color.setHex(t.brass);
  parts.detail.color.setHex(t.brass);
}

export function lightRoom(app, themeName) {
  const stage = app.stage,
    renderer = stage.renderer;
  const maps = surfaces(stage);
  const sky = stage.scene.children.find((x) => x.isHemisphereLight);
  const fill = stage.scene.children.find(
    (x) => x.isDirectionalLight && x !== stage.keyLight && x !== stage.rim,
  );
  const seen = new WeakSet();
  const contacts = new Float32Array(32);
  function addContact(i, v, id) {
    const r = id === "hand" ? 0.061 : id === "brush" ? 0.044 : 0.027;
    contacts[4 * i] = v.x;
    contacts[4 * i + 1] = v.y;
    contacts[4 * i + 2] = v.z;
    contacts[4 * i + 3] = 1 / (r * r);
  }
  function updateContacts() {
    contacts.fill(100);
    if (app.wallTools) {
      const items = app.wallTools.instances;
      for (let i = 0; i < Math.min(items.length, 8); i++)
        addContact(i, items[i].contact, items[i].toolId);
    } else if (app.stim?.active && app.interaction?.hit.hit) {
      addContact(0, app.interaction.hit.point, app.tool.id);
    }
  }
  let theme = looks[themeName] || looks.ember;
  let parts = null;
  function light() {
    const wall = !!app.wall;
    const { scene, keyLight: key, pictureLight: spot, rim } = stage;
    renderer.toneMapping = 4;
    renderer.toneMappingExposure = 0.95;
    scene.environmentIntensity = wall ? 0.265 : 0.32;
    if (sky) {
      sky.color.setHex(theme.sky);
      sky.groundColor.setHex(theme.floor);
      sky.intensity = 0.49;
    }
    if (fill) {
      fill.position.set(3.2, 1.8, 1.4);
      fill.color.setHex(theme.bounce);
      fill.intensity = 0.57;
    }
    key.color.setHex(theme.key);
    key.intensity = wall ? 2.35 : 2.95;
    key.position.set(-2.65, wall ? 3.5 : 3.7, 3.05);
    key.target.position.set(0, wall ? 1.3 : 1, 0);
    key.target.updateMatrixWorld();
    key.shadow.normalBias = 0.008;
    key.shadow.bias = -0.00022;
    key.shadow.radius = 3.8;
    Object.assign(
      key.shadow.camera,
      wall
        ? { left: -1.18, right: 1.18, top: 0.89, bottom: -0.9 }
        : { left: -1.8, right: 1.8, top: 1.55, bottom: -1.47 },
    );
    key.shadow.camera.updateProjectionMatrix();
    // Soft edge light independent of the cabinet's lamp.
    rim.color.setHex(theme.edge);
    rim.intensity = wall ? 3.25 : 3.15;
    rim.position.set(1.8, 2.6, -2.6);
    spot.castShadow = false;
    spot.position.set(0, 1.87, 0.42);
    spot.target.position.set(0, 1.33, -0.14);
    spot.target.updateMatrixWorld();
    spot.intensity = wall ? 0.26 : 0;
    spot.angle = 1.21;
    spot.penumbra = 0.9;
    spot.color.setHex(theme.key);
    stage.ring.material.color.setHex(theme.brass);
    stage.floor.material.color.setHex(theme.floor);
    document.body.style.background =
      "radial-gradient(ellipse at 50% 40%," + theme.glow + "," + theme.dark + " 78%)";
    document.documentElement.style.setProperty(
      "--wine",
      "#" + theme.cloth.toString(16).padStart(6, "0"),
    );
  }
  function dress() {
    if (app.wall) parts = cabinet(app.wall, maps, theme);
    else parts = null;
    for (const mesh of app.character.meshes.concat((app.wall?.views || []).map((x) => x.mesh))) {
      const mat = mesh.material;
      if (!mat || seen.has(mat) || !mat.name?.startsWith("M_grove_")) continue;
      seen.add(mat);
      if (mat.name === "M_grove_eye") {
        mat.emissiveIntensity = 0.89;
        mat.envMapIntensity = 1.2;
        continue;
      }
      if (mat.name !== "M_grove_body") continue;
      // Grove packs occlusion / roughness / metalness in RGB.
      if (mat.roughnessMap) {
        mat.aoMap = mat.roughnessMap;
        mat.aoMapIntensity = 0.86;
      }
      mat.emissiveIntensity = 0.36;
      mat.roughness = 1.17;
      mat.metalness = 0.66;
      mat.normalScale.set(0.92, -0.92);
      mat.envMapIntensity = 0.42;
      const behind = mat === app.wall?.wallMaterial;
      shade(
        mat,
        behind ? "grove.edge.wall" : "grove.edge",
        bodyShader + contactShade + (behind ? wallShade : ""),
        contacts,
      );
    }
    light();
  }
  const setQuality = stage.setQuality.bind(stage);
  stage.setQuality = (value) => {
    setQuality(value);
    light();
  };
  return {
    dress,
    updateContacts,
    select(name) {
      theme = looks[name] || looks.ember;
      changeCabinet(parts, theme);
      light();
    },
  };
}
