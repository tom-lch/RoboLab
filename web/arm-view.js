// The 14 original OBJ meshes live in arm-data.js. The gripper below is a
// separate classroom tool attached to link7, with its tip at z = 160 mm.
function createArmView() {
  const colors = ["#df433d", "#06946a", "#236ed7"];
  const geometry = [...parts];
  function box(cx, cy, cz, w, d, h, white = false, link = 7) {
    const p = [],
      n = [],
      f = [];
    for (let k = 0; k < 3; k++)
      for (const sign of [-1, 1]) {
        const i = p.length / 3;
        for (const [a, b] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ]) {
          const u = [0, 0, 0];
          u[k] = sign;
          n.push(...u);
          u[(k + 1) % 3] = a;
          u[(k + 2) % 3] = b;
          p.push(cx + (u[0] * w) / 2, cy + (u[1] * d) / 2, cz + (u[2] * h) / 2);
        }
        f.push(i, i + 1, i + 2, i, i + 2, i + 3);
      }
    geometry.push([link, white, new Float32Array(p), new Float32Array(n), new Uint16Array(f)]);
  }
  box(0, 0, 67, 68, 60, 26, true);
  box(0, 0, 92, 96, 55, 30);
  for (const s of [-1, 1]) {
    const finger = s < 0 ? 8 : 9;
    box(s * 37, 0, 126, 13, 23, 40, false, finger);
    box(s * 31, 0, 152, 25, 23, 16, false, finger);
  }
  // Each viewer reuses its GPU context across route changes.
  const surface = document.createElement("canvas");
  let gpu;
  function initGPU() {
    const gl = surface.getContext("webgl", { alpha: true, antialias: true });
    if (!gl) return null;
    const program = gl.createProgram();
    function shader(type, source) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, source);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(program, sh);
      gl.deleteShader(sh);
    }
    shader(
      gl.VERTEX_SHADER,
      `
      attribute vec3 position,normal;
      uniform mat3 rot;
      uniform vec3 center,scale;
      varying vec3 N;
      void main(){
        vec3 v=center+rot*position*scale;
        gl_Position=vec4(v.x,-v.y,v.z,1.);
        N=rot*normal;
      }`,
    );
    shader(
      gl.FRAGMENT_SHADER,
      `
      precision mediump float;
      varying vec3 N;
      uniform vec3 albedo;
      void main(){
        vec3 n=normalize(N);
        float a=max(0.,dot(n,normalize(vec3(-.45,-.76,-.54))));
        float b=max(0.,dot(n,normalize(vec3(.84,-.44,-.27))));
        float spec=pow(max(0.,dot(n,normalize(vec3(-.25,-.45,-.86)))),36.);
        float rim=pow(1.-abs(n.z),3.);
        vec3 color=albedo*(.55+.50*a+.35*b-.13*n.y)+vec3(.21*spec+.08*rim);
        gl_FragColor=vec4(color,1.);
      }`,
    );
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    const loc = (key) => gl.getUniformLocation(program, key);
    const rot = loc("rot"),
      scale = loc("scale"),
      center = loc("center"),
      albedo = loc("albedo");
    function upload(data, kind = gl.ARRAY_BUFFER) {
      const buffer = gl.createBuffer();
      gl.bindBuffer(kind, buffer);
      gl.bufferData(kind, data, gl.STATIC_DRAW);
      return buffer;
    }
    const meshes = geometry.map(([id, white, p, n, f]) => [
      id,
      white,
      upload(p),
      upload(n),
      upload(f, gl.ELEMENT_ARRAY_BUFFER),
      f.length,
    ]);
    const pos = gl.getAttribLocation(program, "position"),
      normal = gl.getAttribLocation(program, "normal");
    function attr(slot, data) {
      gl.bindBuffer(gl.ARRAY_BUFFER, data);
      gl.enableVertexAttribArray(slot);
      gl.vertexAttribPointer(slot, 3, gl.FLOAT, false, 0, 0);
    }
    return (info, pr, w, h, dpr) => {
      if (surface.width !== Math.round(w * dpr) || surface.height !== Math.round(h * dpr)) {
        surface.width = Math.round(w * dpr);
        surface.height = Math.round(h * dpr);
      }
      gl.viewport(0, 0, surface.width, surface.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform3f(scale, (2 * pr.k) / w, (2 * pr.k) / h, 1 / 2500);
      for (const [id, white, p, n, f, count] of meshes) {
        const link = info.links[id],
          m = mm(pr.R, link.R),
          [x, y, z] = pr.pt(link.p);
        gl.uniform3f(center, (2 * x) / w - 1, (2 * y) / h - 1, z / (pr.k * 2500));
        gl.uniformMatrix3fv(rot, false, [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]);
        gl.uniform3fv(albedo, white ? [0.91, 0.94, 0.98] : [0.38, 0.42, 0.48]);
        attr(pos, p);
        attr(normal, n);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, f);
        gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
      }
    };
  }
  const soft = document.createElement("canvas");
  let repaint;
  surface.onwebglcontextlost = (e) => {
    e.preventDefault();
    gpu = null;
    repaint?.();
  };
  surface.onwebglcontextrestored = () => {
    gpu = initGPU();
    repaint?.();
  };
  function layer(el, w, h, dpr) {
    el.width = Math.round(w * dpr);
    el.height = Math.round(h * dpr);
    const c = el.getContext("2d");
    c.scale(dpr, dpr);
    c.lineCap = "round";
    c.lineJoin = "round";
    return c;
  }
  function line(c, a, b, color, width = 1, dash = []) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.setLineDash(dash);
    c.beginPath();
    c.moveTo(a[0], a[1]);
    c.lineTo(b[0], b[1]);
    c.stroke();
    c.setLineDash([]);
  }
  function grid(c, pr) {
    for (let i = -1500; i <= 1500; i += 100) {
      const col = i ? "#c7d5e17a" : "#9bb0c48a";
      line(c, pr.pt([i, -1500, 0]), pr.pt([i, 1500, 0]), col);
      line(c, pr.pt([-1500, i, 0]), pr.pt([1500, i, 0]), col);
    }
    const [x, y] = pr.pt([0, 0, 0]);
    c.save();
    c.translate(x, y);
    c.scale(1, 0.35);
    const r = pr.k * 180;
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, "#1e334a85");
    g.addColorStop(1, "#40546700");
    c.fillStyle = g;
    c.fillRect(-r, -r, 2 * r, 2 * r);
    c.restore();
  }
  function circle(c, [x, y], r, color, stroke = "white", width = 1.4) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke();
  }
  function arrow(c, from, to, color, wide) {
    const [x, y] = to,
      angle = Math.atan2(y - from[1], x - from[0]);
    if (Math.hypot(y - from[1], x - from[0]) < 5) {
      circle(c, to, 2.2, color);
      return;
    }
    line(c, from, to, "#ffffffca", wide + 2);
    line(c, from, to, color, wide);
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(2, 0);
    c.lineTo(-6, -3.5);
    c.lineTo(-6, 3.5);
    c.fill();
    c.restore();
  }
  function draw(el, info, { az, elv, zoom, frames, selected, focusTool }, marks, request) {
    repaint = request;
    if (gpu === undefined) {
      try {
        gpu = initGPU();
      } catch (error) {
        console.warn(error);
        gpu = null;
      }
    }
    const w = el.clientWidth,
      h = el.clientHeight,
      dpr = Math.min(2, window.devicePixelRatio || 1);
    if (!w || !h) return [];
    const display = gpu ? surface : soft;
    if (display.parentNode !== el) el.children[1].replaceWith(display);
    const origins = [...info.links, { p: info.tcp, R: info.R }];
    const unit = project(az, elv, 0, 0, 1);
    const pts = origins.map((o) => unit.pt(o.p));
    if (marks?.camera) pts.push(unit.pt(marks.camera), ...marks.board.map(unit.pt));
    if (marks?.direction) pts.push(...marks.conveyor.map(unit.pt));
    if (marks?.point) pts.push(unit.pt(marks.point));
    if (marks?.path) pts.push(...marks.path.map(unit.pt));
    const bounds = (i) => [Math.min(...pts.map((p) => p[i])), Math.max(...pts.map((p) => p[i]))];
    const [l, r] = bounds(0),
      [t, b] = bounds(1);
    const k = focusTool ? Math.min(w,h) / 320 : zoom * Math.min((w - 78) / (r - l + 135), (h - 72) / (b - t + 142), 0.68);
    const [cx, cy] = focusTool ? unit.pt(info.tcp) : [(r + l) / 2, (b + t) / 2];
    const pr = project(az, elv, w / 2 - k * cx, h / 2 - k * cy, k);
    const floor = layer(el.firstElementChild, w, h, dpr);
    grid(floor, pr);
    function polygon(points, fill, stroke) {
      floor.beginPath();
      for (const p of points) {
        const [x, y] = pr.pt(p);
        floor.lineTo(x, y);
      }
      floor.closePath();
      floor.fillStyle = fill;
      floor.strokeStyle = stroke;
      floor.fill();
      floor.stroke();
    }
    if (marks?.board) polygon(marks.board, "#c0e5db", "#187864");
    if (marks?.plane) polygon(marks.plane, "#b4d7ddab", "#538597");
    if (marks?.conveyor) {
      polygon(marks.conveyor, "#d6e1eb", "#819bb1");
      for (const [a, b] of marks.slats) line(floor, pr.pt(a), pr.pt(b), "#9cb2c1", 1);
      if (marks.bottom) {
        arrow(floor, pr.pt(marks.direction[0]), pr.pt(marks.direction[1]), "#146497", 2.5);
        circle(floor, pr.pt(marks.shadow), 5, "#00755e", "#fff", 1);
        const corners = marks.tray.map(pr.pt);
        const depth = (i) => corners[i][2] + corners[(i + 1) % 4][2];
        for (const i of [0, 1, 2, 3].sort((a, b) => depth(b) - depth(a))) {
          const j = (i + 1) % 4;
          polygon([marks.bottom[i], marks.bottom[j], marks.tray[j], marks.tray[i]], "#238c81", "#176f63");
        }
      }
      polygon(marks.tray, "#63c5b5", "#176f63");
    }
    // Only the render mesh gets two extra frames. FK and the teaching TCP stay on link 7.
    const wrist = info.links[7];
    const fingers = [-1, 1].map((sign) => ({
      R: wrist.R,
      p: add(wrist.p, dot3(wrist.R, [sign * ((marks?.jawGap ?? 37) - 37) / 2, 0, 0])),
    }));
    const meshPose = { links: [...info.links, ...fingers] };
    if (gpu) gpu(meshPose, pr, w, h, dpr);
    else rasterMesh(meshPose, pr, Math.min(dpr, 1.4), geometry, soft, w, h);
    const c = layer(el.lastElementChild, w, h, dpr);
    const screen = origins.map((o) => pr.pt(o.p));
    if (marks) {
      const { point, radius, path, chord } = marks;
      if (marks.aim) circle(c, pr.pt(marks.aim), 12, "transparent", "#7942aa", 2);
      if (marks.camera) {
        const optical = pr.pt(marks.camera);
        line(c, screen[7], optical, "#3f5b71", 3);
        marks.board.forEach((p, i) => {
          const active = marks.focus === i;
          const color = active ? "#c84d13" : "#0d849a";
          line(c, optical, pr.pt(p), color, active ? 2 : 1, active ? [] : [4,3]);
          circle(c, pr.pt(p), active ? 4.6 : 3, color);
        });
        circle(c, optical, 6, "#1676b7", "#ffffff", 2);
      }
      if (marks.plane) {
        const vector = (direction, length, color) =>
          arrow(c, screen[8], pr.pt(add(info.tcp, direction.map((d) => (d * length) / k))), color, 3);
        vector(marks.tangent, 58, "#12689b");
        if (marks.force > 0) vector(marks.reaction, 55, "#d55018");
      }
      if (chord) line(c, pr.pt(chord[0]), pr.pt(chord[1]), "#176b9e", 2, [5, 4]);
      if (path)
        for (let j = 1; j < path.length; j++) line(c, pr.pt(path[j - 1]), pr.pt(path[j]), "#a14fc3", 2);
      if (point) {
        const target = pr.pt(point);
        line(c, screen[8], target, "#c66a22", 1.8, [5, 4]);
        circle(c, target, Math.max(5, (radius || 0) * k), "#ffad5044", "#e3701a", 2);
      }
    }
    const hits = [],
      taken = [];
    const show = (i) => frames === "all" || i === 8 || i === 0 || i === selected;
    const order = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((i) => show(i) && i !== selected).concat(selected);
    for (const i of order) {
      const o = origins[i],
        p = screen[i],
        focus = i === selected;
      if (focusTool && (p[0] < 0 || p[0] > w || p[1] < 0 || p[1] > h)) continue;
      if (frames !== "none") {
        const len = (focus ? 44 : i === 8 ? 32 : 22) * (w < 400 ? 0.8 : 1);
        for (let j = 0; j < 3; j++) {
          const tip = pr.pt(
            add(
              o.p,
              [0, 1, 2].map((d) => (o.R[3 * d + j] * len) / k),
            ),
          );
          arrow(c, p, tip, colors[j], focus || i === 8 ? 2.7 : 1.9);
        }
      }
      if (focus) circle(c, p, 9, "#fa7b1924", "#f87525", 2);
      circle(c, p, focus ? 4.8 : 3, focus ? "#f3691d" : "#283e55");
      if (i > 0 && i < 8) hits.push({ i, x: p[0], y: p[1] });
    }
    // Put leaders away from other origins and already placed name tags.
    for (const i of order.reverse()) {
      if (frames === "none" && i !== selected && i !== 8) continue;
      const [x, y] = screen[i],
        focus = i === selected,
        word = i === 0 ? "基座" : i === 8 ? "TCP" : "J" + i;
      if (focusTool && (x < 0 || x > w || y < 0 || y > h)) continue;
      const dx = i === 0 || i === 8 ? 20 : 14;
      const available = (u, v) =>
        u >= dx + 2 &&
        u <= w - dx - 2 &&
        v >= 11 &&
        v <= h - 11 &&
        !taken.some((a) => Math.abs(a[0] - u) < dx + a[2] + 3 && Math.abs(a[1] - v) < 22) &&
        !screen.some((p) => Math.abs(p[0] - u) < dx + 14 && Math.abs(p[1] - v) < 18);
      let pos;
      for (const d of [47, 68, 90, 115]) {
        for (const a of [-0.38, 0.38, -0.85, 0.85, 0, 1.25, -1.25]) {
          for (const side of [x < w / 2 ? -1 : 1, x < w / 2 ? 1 : -1]) {
            const u = x + side * d * Math.cos(a),
              v = y + d * Math.sin(a);
            if (available(u, v)) {
              pos = [u, v];
              break;
            }
          }
          if (pos) break;
        }
        if (pos) break;
      }
      if (!pos) continue;
      const [u, v] = pos;
      taken.push([u, v, dx]);
      line(c, [x + (u - x) * 0.32, y + (v - y) * 0.32], pos, focus ? "#d46019" : "#718498a6", 1.1);
      c.beginPath();
      c.roundRect(u - dx, v - 9, dx * 2, 18, 5);
      c.fillStyle = focus ? "#ea6119" : i === 8 ? "#203850" : "#fffffff2";
      c.fill();
      c.strokeStyle = focus ? "#ed611e" : "#a7b8ca";
      c.lineWidth = 0.8;
      c.stroke();
      c.textAlign = "center";
      c.fillStyle = focus || i === 8 ? "white" : "#334d66";
      c.font = "600 11px system-ui";
      c.fillText(word, u, v + 4);
      if (i > 0 && i < 8) hits.push({ i, x: u, y: v });
    }
    return hits;
  }
  return { draw };
}
const armView = createArmView();
