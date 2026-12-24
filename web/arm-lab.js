// Quaternion of a row-major rotation matrix, scalar first. Choose the
// largest component to keep the conversion stable near a half turn.
function armQuaternion(r) {
  const [a, b, c, d, e, f, g, h, i] = r;
  const rows = [
    [1 + a + e + i, h - f, c - g, d - b],
    [h - f, 1 + a - e - i, b + d, c + g],
    [c - g, b + d, 1 - a + e - i, f + h],
    [d - b, c + g, f + h, 1 - a - e + i],
  ];
  const k = rows.map((row, j) => row[j]);
  const v = rows[k.indexOf(Math.max(...k))];
  return v.map((x) => x / norm(v));
}
let disposeArm = () => {};
function mountArm(lesson) {
  const root = $("#armLab"),
    find = (s) => root.querySelector(s);
  const daily = ["视觉投影", "关节运动", "避障", "位置反馈", "异常恢复", "示范采样", "配对验证"];
  const names = lesson.n ? units[day].map((u) => u[0]) : [daily[day] + " · 观察", daily[day] + " · 对照"];
  const research = researchFor(lesson);
  if (research) names.push("研究 · " + research.lab);
  const start = ["week3", "week5", "week9", "week15", "week24", "day2", "day7"].includes(lesson.hash)
    ? "pick"
    : "above";
  const configs = { ...poses, home: [0, 0, 0, 1.57, 0, 0, 0], open: heroQ, zero: Array(7).fill(0) };
  const origin = { az: -0.74, elv: 0.33, zoom: 1 };
  const view = { ...origin, selected: lesson.n === 6 || lesson.n === 15 ? 2 : 1, frames: "all" };
  const buttons = (items, key) => items.map(([k, v]) => `<button data-${key}="${k}">${v}</button>`).join("");
  root.innerHTML = `<div class="arm-head">
    <strong>${icon("box", 19)} Flexiv Rizon 4 <small>3D · 离线</small></strong>
    <div><button data-go="sim">专题实验 ↓</button><button data-wide title="放大演示" aria-label="放大演示">${icon("maximize-2", 16)}</button></div>
    </div>
    <div class="arm-layout">
      <div class="arm-left">
        <div class="arm-camera">
          <label>坐标系 <select aria-label="坐标系显示"><option value="all">全部关节</option><option value="focus">选中关节</option><option value="none">隐藏轴线</option></select></label>
          <div class="arm-legend"><b>X</b><b>Y</b><b>Z</b></div>
          <div>${buttons(
            [
              ["out", "−"],
              ["in", "+"],
              ["fit", "复位视角"],
            ],
            "camera",
          )}</div>
        </div>
        <div class="arm-window" role="img" aria-label="Rizon 4 三维关节模型。横向拖动关节点调角度，拖动空白处旋转视角"><canvas></canvas><canvas></canvas><canvas></canvas></div>
        <div class="arm-instruction">横拖关节点调角度 · 拖空白旋转视角 · 网格 100 mm</div>
        <div class="arm-pose"><div><b>TCP</b><span>基座系 · mm</span></div><div class="arm-xyz"></div>
        <div>四元数</div><div class="arm-quat"></div></div>
        <div class="arm-compact"></div>
      </div>
      <div class="arm-controls">
        <div class="arm-tools"><select aria-label="选择机械臂姿态">${Object.entries({
          above: "预抓取",
          pick: "抓取 A",
          alt: "抓取 B",
          place: "放置",
          open: "展开",
          home: "模型 Home",
          zero: "零位",
          manual: "自定义姿态",
        })
          .map(([k, v]) => `<option value="${k}" ${k === "manual" ? "disabled" : ""}>${v}</option>`)
          .join("")}</select>
        <button data-initial>${icon("rotate-ccw", 14)}重置</button></div>
        <div class="arm-ranges">${chain
          .map(
            ([, , axis, [lo, hi]], k) => `<div class="arm-joint">
        <button data-joint="${k}" title="查看 J${k + 1} 坐标系">J${k + 1} <span>${"XYZ"[axis]}</span></button>
        <input aria-label="J${k + 1} 角度（度）" type="range" step="any" min="${lo / deg}" max="${hi / deg}"><output></output></div>`,
          )
          .join("")}</div>
        <div class="arm-focus"><b></b><span></span><div class="arm-origin"></div><div class="arm-trig"></div>
        <div class="arm-step"><span>选中轴微调</span>${buttons(
          [
            [-10, "−10°"],
            [-1, "−1°"],
            [1, "+1°"],
            [10, "+10°"],
          ],
          "step",
        )}</div></div>
      </div>
    </div>
    <div class="arm-lesson">
      <div class="arm-topics">${buttons(
        names.map((s, k) => [k, "0" + (k + 1) + "　" + s]),
        "lens",
      )}</div>
      <div class="arm-result"><div class="arm-eq"></div><div class="arm-numbers"></div></div>
      <div class="arm-hint"></div>
      ${researchControl(research)}
    </div>
    <details class="arm-more"><summary><span>查看实时矩阵 · 关节变换、末端位姿与 ${typeset("6\\times 7")} 雅可比</span></summary>
      <div class="arm-matrix"></div>
    </details>
    <div class="arm-source">Rizon 4 · <a href="web/rizon4/flexiv_rizon4.xml" target="_blank">MJCF</a> / OBJ 网格　示例夹爪沿 J7 局部 Z 轴伸出 160 mm。仅作运动学演示，不检查自碰撞，不连接真机。</div>`;
  const panel = find(".arm-window"),
    poseSelect = find(".arm-tools select");
  const rows = [...root.querySelectorAll(".arm-joint")],
    sliders = rows.map((row) => row.querySelector("input"));
  let q = [...configs[start]],
    lens = 0,
    hits = [],
    drag = null,
    frame = 0,
    closed = false;
  poseSelect.value = start;
  const controls = find(".research-control");
  const parameter = controls?.querySelector("input");
  if (parameter) parameter.oninput = request;
  function formula(el, src) {
    if (el.dataset.src === src) return;
    el.innerHTML = typeset(src);
    el.dataset.src = src;
  }
  const fixed = (n, d) => Number(n.toFixed(d)).toFixed(d).replace("-", "−");
  function matrix(s) {
    const mat = (rows) =>
      String.raw`\begin{bmatrix}${rows.map((r) => r.join("&")).join("\\\\")}\end{bmatrix}`;
    const raw = String.raw,
      f = (n, d = 3) => fmt(n, d);
    const tr = (R, p) =>
      mat(
        [0, 1, 2]
          .map((k) => [...R.slice(k * 3, k * 3 + 3).map((x) => f(x)), f(p[k], 2)])
          .concat([[0, 0, 0, 1]]),
      );
    const { q, index: i, info, columns, axis } = s,
      j = i + 1;
    const R = info.links[j].R;
    const a = info.links[i].R;
    const rel = mm([a[0], a[3], a[6], a[1], a[4], a[7], a[2], a[5], a[8]], R);
    const dynamic = [
      raw`{}^{${i}}T_{${j}}=T_{\rm fixed} R_{${"xyz"[chain[i][2]]}}(q_{${j}})=${tr(rel, chain[i][0])}`,
      raw`{}^BT_{${j}}=\prod_{k=1}^{${j}}{}^{k-1}T_k=${tr(R, info.links[j].p)}`,
      raw`{}^BT_T={}^BT_7\,T_z(160)=${tr(info.R, info.tcp)}`,
      raw`J_{${j}}=\begin{bmatrix}a_{${j}}\times (p_T-p_{${j}})\\a_{${j}}\end{bmatrix},\quad a_{${j}}=${mat(axis.map((x) => [f(x)]))}`,
      raw`J=${mat(
        Array.from({ length: 6 }, (_, d) =>
          columns.map((col, k) => {
            const val = f(col[d], d < 3 ? 2 : 4);
            return k === i ? raw`\textcolor{#cf510f}{${val}}` : val;
          }),
        ),
      )}`,
    ];
    find(".arm-matrix").innerHTML =
      `<p>前三列是局部 X、Y、Z 轴在参考系下的方向，最后一列是原点坐标（mm）。B 表示基座，T 表示工具。固定变换包含模型的安装朝向和偏移。</p>${dynamic.map((eq, k) => `${k === 3 ? "<p>雅可比上三行是线速度项（mm/rad），下三行是角速度项。橙色列随选中关节切换，a 是转轴在基座系中的方向。</p>" : ""}<div>${typeset(eq)}</div>`).join("")}`;
  }
  function drawArm() {
    frame = 0;
    if (closed) return;
    const i = view.selected - 1;
    const s = armState(q, i),
      demo =
        lens === 2
          ? researchDemo(research, s, Number(parameter.value))
          : armLesson(lesson.hash, s, lens === 1);
    if (controls) {
      controls.hidden = lens !== 2;
      if (!controls.hidden) researchReadout(controls, research, demo);
    }
    hits = armView.draw(panel, s.info, view, demo.marks, request);
    function fields(keys, values, places) {
      return values.map((n, k) => `<span><i>${keys[k]}</i>${fixed(n, places)}</span>`).join("");
    }
    find(".arm-xyz").innerHTML = fields("XYZ", s.p, 2);
    find(".arm-quat").innerHTML = fields("wxyz", armQuaternion(s.info.R), 4);
    rows.forEach((row, k) => {
      const a = q[k] / deg,
        el = sliders[k];
      el.value = a;
      el.style.setProperty("--pct", (100 * (a - el.min)) / (el.max - el.min) + "%");
      row.lastElementChild.textContent = fixed(a, 2) + "°";
      row.firstElementChild.setAttribute("aria-pressed", i === k);
      row.classList.toggle("chosen", i === k);
    });
    const axis = "XYZ"[chain[i][2]];
    const pos = s.info.links[i + 1].p.map((x) => fmt(x, 1)).join(", ");
    find(".arm-focus b").textContent = `J${i + 1} · 局部 ${axis} 轴`;
    find(".arm-focus>span").textContent = fixed(q[i], 4) + " rad";
    formula(find(".arm-origin"), `{}^Bp_${i + 1}=(${pos})\\,\\mathrm{mm}`);
    formula(
      find(".arm-trig"),
      String.raw`\cos q_{${i + 1}}=${fmt(Math.cos(q[i]), 4)},\quad\sin q_{${i + 1}}=${fmt(Math.sin(q[i]), 4)}`,
    );
    root
      .querySelectorAll("[data-lens]")
      .forEach((b) => b.setAttribute("aria-pressed", lens === +b.dataset.lens));
    formula(find(".arm-eq"), demo.eq);
    formula(find(".arm-numbers"), demo.substitution);
    if (root.clientWidth <= 715) formula(find(".arm-compact"), demo.substitution);
    find(".arm-hint").innerHTML = (lesson.track === "nav" ? "假设搭载移动底盘。" : "") + inlineMath(demo.why);
    if (find("details").open) matrix(s);
  }
  function request() {
    if (!closed && !frame) frame = requestAnimationFrame(drawArm);
  }
  function move(k, value) {
    const [lo, hi] = chain[k][3];
    view.selected = k + 1;
    q[k] = Math.min(hi, Math.max(lo, value));
    poseSelect.value = "manual";
    request();
  }
  sliders.forEach((el, k) => {
    el.oninput = () => move(k, Number(el.value) * deg);
    el.onfocus = () => {
      view.selected = k + 1;
      request();
    };
    el.onkeydown = (e) => {
      if (!["ArrowLeft", "ArrowDown", "ArrowRight", "ArrowUp"].includes(e.key)) return;
      e.preventDefault();
      move(k, q[k] + (e.shiftKey ? 0.1 : 1) * deg * (["ArrowRight", "ArrowUp"].includes(e.key) ? 1 : -1));
    };
  });
  const widen = (b) => {
    root.classList.toggle("arm-wide", b);
    document.body.classList.toggle("show-arm", b);
    find("[data-wide]").innerHTML = icon(b ? "minimize-2" : "maximize-2", 16);
    find("[data-wide]").setAttribute("aria-label", b ? "退出放大" : "放大演示");
    find("[data-wide]").title = b ? "退出放大" : "放大演示";
    request();
  };
  function topic(k, sample = false) {
    lens = k;
    if (sample && research) {
      const example = researchPose(research);
      q = example.q;
      view.selected = example.selected;
      poseSelect.value = example.preset;
      parameter.value = research.control[3];
      Object.assign(view, origin);
    }
    request();
  }
  root.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const d = b.dataset;
    if ("wide" in d) widen(!root.classList.contains("arm-wide"));
    if ("go" in d) widen(false);
    if ("joint" in d) view.selected = +d.joint + 1;
    if ("lens" in d) topic(+d.lens);
    if ("sample" in d) topic(2, true);
    if ("step" in d) move(view.selected - 1, q[view.selected - 1] + Number(d.step) * deg);
    if ("initial" in d) {
      poseSelect.value = start;
      q = [...configs[start]];
      Object.assign(view, origin);
      view.selected = lesson.n === 6 || lesson.n === 15 ? 2 : 1;
      find(".arm-camera select").value = view.frames = "all";
    }
    if (d.camera === "fit") Object.assign(view, origin);
    else if (d.camera)
      view.zoom = Math.min(3, Math.max(0.55, view.zoom * (d.camera === "in" ? 1.2 : 1 / 1.2)));
    request();
  };
  root.querySelector("details").ontoggle = request;
  document
    .querySelectorAll("[data-show-arm]")
    .forEach((b) => (b.onclick = () => topic(+b.dataset.showArm, b.hasAttribute("data-example"))));
  poseSelect.onchange = () => {
    q = [...configs[poseSelect.value]];
    request();
  };
  find(".arm-camera select").onchange = (e) => {
    view.frames = e.target.value;
    request();
  };
  function hit(e) {
    const r = panel.getBoundingClientRect(),
      x = e.clientX - r.left,
      y = e.clientY - r.top;
    const nearest = hits
      .map((a) => ({ i: a.i, d: Math.hypot(a.x - x, a.y - y) }))
      .sort((a, b) => a.d - b.d)[0];
    return nearest && nearest.d <= 16 ? nearest.i : 0;
  }
  panel.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    const j = hit(e);
    panel.setPointerCapture(e.pointerId);
    drag = { j, x: e.clientX, y: e.clientY, a: q[j - 1], az: view.az, elv: view.elv };
    if (j) view.selected = j;
    request();
  };
  panel.onpointermove = (e) => {
    if (!e.isPrimary) return;
    if (!drag) {
      panel.style.cursor = hit(e) ? "ew-resize" : "grab";
      return;
    }
    const dx = e.clientX - drag.x;
    if (drag.j) move(drag.j - 1, drag.a + dx * 0.6 * deg);
    else {
      view.az = drag.az + dx * 0.009;
      view.elv = Math.max(-1.56, Math.min(1.56, drag.elv + (e.clientY - drag.y) * 0.009));
      request();
    }
  };
  panel.onlostpointercapture = () => (drag = null);
  const escape = (e) => {
    if (e.key === "Escape" && root.classList.contains("arm-wide")) widen(false);
  };
  window.addEventListener("keydown", escape);
  const resize = new ResizeObserver(request);
  resize.observe(panel);
  disposeArm = () => {
    closed = true;
    resize.disconnect();
    cancelAnimationFrame(frame);
    window.removeEventListener("keydown", escape);
    document.body.classList.remove("show-arm");
  };
  drawArm();
  // Preview a workshop's FK result without changing a stored pose.
  return (angles) => {
    if (closed || angles.length !== 7 || !angles.every((a, i) =>
      Number.isFinite(a) && a >= chain[i][3][0] && a <= chain[i][3][1])) return;
    if (!find("[data-return-lab]")) {
      const back = document.createElement("button");
      back.dataset.go = "deepLab";
      back.dataset.returnLab = "";
      back.textContent = "返回原理实验 ↓";
      find(".arm-lesson").prepend(back);
    }
    q = [...angles];
    poseSelect.value = "manual";
    view.selected = 1;
    request();
  };
}
