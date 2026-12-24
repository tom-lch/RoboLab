let values = [],
  view = 0,
  timer = null,
  phase = 0;
function stopLab() {
  clearInterval(timer);
  timer = null;
}
const presets = [
  [
    ["水平像素 u", 300, 460, 380, 1, "px"],
    ["垂直像素 v", 70, 230, 150, 1, "px"],
    ["光轴深度 Z", 720, 880, 800, 1, "mm"],
    ["外参偏移 $\\Delta x$", -15, 15, 0, 1, "mm"],
  ],
  [
    ["参考姿态", ["抓取解 A", "抓取解 B", "预抓取"], 0],
    ["关节", ["J1", "J2", "J3", "J4", "J5", "J6", "J7"], 3],
    ["关节增量", -15, 15, 0, 1, "°"],
    ["视角", -120, 40, -45, 1, "°"],
  ],
  [
    ["规划路径", ["直接搬运", "抬升后搬运"], 0],
    ["执行进度", 0, 100, 50, 0.1, "%"],
    ["视角", -110, 15, -62, 1, "°"],
  ],
  [
    ["运动时长", 0.5, 3, 1, 0.1, "s"],
    ["比例增益 $K_p$", 10, 90, 40, 1, ""],
    ["微分增益 $K_d$", 0, 8, 3.8, 0.1, ""],
  ],
  [
    ["实验条件", ["正常取放", "观测过期一次", "目标不可达", "用户取消"], 0],
    ["外参偏移 $\\Delta x$", -15, 15, 0, 1, "mm"],
    ["回放进度", 0, 100, 0, 1, "%"],
  ],
  [
    ["观测帧数", 1, 5, 5, 1, "帧"],
    ["像素噪声 $\\sigma$", 0, 8, 3, 0.5, "px"],
    ["外参偏移 $\\Delta x$", -12, 12, 0, 1, "mm"],
  ],
  [
    ["观测条件", ["精确观测", "随机噪声", "系统偏差"], 1],
    ["估计方式", ["单帧 A1", "五帧均值 A2"], 0],
    ["查看目标", 1, 10, 1, 1, "号"],
  ],
];
function setupLab(reset = true) {
  stopLab();
  phase = 0;
  if (reset) {
    view = 0;
    values = presets[day].map((a) => a[3] ?? a[2]);
  }
  const tabs = [["空间示意", "像素平面"], null, null, ["位置误差", "关节力矩"], null, null, null][day];
  $("#sim").innerHTML =
    `<div class="stage"><div class="stagebar">${tabs ? `<div class="switch">${tabs.map((s, i) => `<button data-view="${i}" class="${i === view ? "selected" : ""}">${icon(i ? "scan-line" : "box", 15)}${s}</button>`).join("")}</div>` : `<span>${icon("box")}${days[day][4]}</span>`}<button data-act="expand" aria-label="切换全屏" title="切换全屏">${icon(document.body.classList.contains("expanded") ? "minimize-2" : "maximize-2", 17)}</button></div><div id="drawing"></div><div class="stagefoot"><span id="caption"></span><button id="play"></button></div></div>
 <div class="params"><div class="paramtitle"><strong>${icon("sliders-horizontal")}参数调节</strong><button data-act="reset">${icon("rotate-ccw", 14)}重置</button></div>
 ${presets[day].map(([t, min, max, v, step, unit], i) => (Array.isArray(min) ? `<label>${t}<select data-index="${i}">${min.map((n, k) => `<option value="${k}" ${values[i] === k ? "selected" : ""}>${n}</option>`).join("")}</select></label>` : `<label class="slide"><span>${inlineMath(t)}</span><output></output><input type="range" min="${min}" max="${max}" step="${step}" data-index="${i}" value="${values[i]}"></label>`)).join("")}
 <div id="output" class="output" aria-live="polite"></div></div>`;
  $("#sim").oninput = (e) => {
    stopLab();
    phase = 0;
    values[e.target.dataset.index] = Number(e.target.value);
    draw();
  };
  $$(".switch button").forEach(
    (b) =>
      (b.onclick = () => {
        view = +b.dataset.view;
        setupLab(false);
      }),
  );
  $("#play").onclick = playLab;
  draw();
}
function draw() {
  $$(".params .slide input").forEach((el) => {
    const i = +el.dataset.index;
    el.value = values[i];
    el.style.setProperty("--pct", (100 * (el.value - el.min)) / (el.max - el.min) + "%");
    el.previousElementSibling.textContent = el.value + " " + presets[day][i][5];
  });
  const [diagram, head, result, caption, tip] = day >= 7 ? advancedLab() : day ? otherLab() : visionLab();
  $("#drawing").innerHTML = diagram;
  $("#output").innerHTML = `<h4>${icon("crosshair", 16)}${head}</h4>${result}`;
  $("#caption").innerHTML = inlineMath(caption);
  $("#insight").innerHTML =
    icon("lightbulb", 21) +
    `<div><strong>${day === 0 && phase ? ["", "反投影", "坐标变换", "误差判断"][phase] : "观察提示"}</strong>${inlineMath(tip)}</div>`;
  if (day >= 7) {
    $("#play").innerHTML =
      day === 12 ? icon("download", 14) + "导出 60 条数据" : icon("activity", 14) + "切换对照";
    return;
  }
  $("#play").innerHTML = timer
    ? icon("pause", 14) + "暂停"
    : icon(day === 6 ? "download" : day === 3 ? "activity" : "play", 14) +
      ["分步演示", "切换逆解", "播放路径", "切换 P / PD", "播放任务", "逐帧采样", "导出 60 条数据"][day];
}
function playLab() {
  if (day >= 7) return day === 12 ? exportBatch() : contrast();
  if (timer) {
    stopLab();
    draw();
    return;
  }
  if (day === 6) {
    exportBatch();
    return;
  }
  if (day === 3) {
    values[2] = values[2] ? 0 : 3.8;
    draw();
    return;
  }
  if (day === 0) {
    phase = (phase % 3) + 1;
    draw();
    return;
  }
  const i = [0, 0, 1, 0, 2, 0][day],
    end = [0, 0, 100, 0, 100, 5][day];
  if (day === 1) {
    values[2] = 0;
    values[0] = values[0] === 0 ? 1 : 0;
    $("#sim select").value = values[0];
    draw();
    return;
  }
  if (values[i] >= end) values[i] = day === 5 ? 1 : 0;
  timer = setInterval(
    () => {
      values[i] = Math.min(end, values[i] + 1);
      if (values[i] >= end) stopLab();
      draw();
    },
    day === 5 ? 650 : day === 4 ? 64 : 45,
  );
  draw();
}
function svg(inner) {
  return `<svg viewBox="0 0 680 425" font-size="15" fill="#4d5a69" role="img" aria-label="${days[day][4]}">${inner}</svg>`;
}
function visionLab() {
  const [u, v, z, b] = values,
    xyz = [300 + ((u - 320) * z) / 600 + b, ((240 - v) * z) / 600, 800 - z],
    error = norm(sub(xyz.slice(0, 2), base));
  const diagram = !view
    ? scene(u, v, z, b, phase)
    : svg(`<g transform="translate(138 62) scale(.63)">
 <rect width="640" height="480" rx="6" fill="#edf5fc" stroke="#8aa5bd" stroke-width="2"/>
 ${Array.from({ length: 9 }, (_, i) => `<path d="M0 ${i * 60}H640M${i * 80} 0V480" stroke="#ccdae5"/>`).join("")}
 <path d="M320 0V480M0 240H640" stroke="#7597b6" stroke-width="2" stroke-dasharray="6"/>
 <path d="M320 240H${u}V${v}" stroke="#ef6827" fill="none" stroke-width="3"/>
 <circle cx="320" cy="240" r="6" fill="#3a7bd3"/><circle cx="${u}" cy="${v}" r="10" fill="#ef6827"/>
 <g font-size="21">${mathLabel(47, 30, "(0,0)", 20)}<text x="567" y="29">u →</text><text x="12" y="460">v ↓</text><text x="168" y="275" text-anchor="end">主点</text>${mathLabel(237, 275, "(320,240)", 20)}${mathLabel(u, v - 19, `P=(${u},${v})`, 20, "#b6460b")}</g></g>`);
  return [
    diagram,
    "基座坐标 (mm)",
    `<div class="values">${xyz.map((n, i) => `<b><span>${"XYZ"[i]}</span>${fmt(n)}</b>`).join("")}</div>`,
    ["空间关系示意 · 非等比例", "01 / 03　像素 → 相机", "02 / 03　相机 → 基座", "03 / 03　误差检查"][
      phase
    ].replace("空间关系示意 · 非等比例", view ? "成像平面 · $640\\times480$" : "空间关系示意 · 非等比例"),
    [
      `当前平面误差为 ${fmt(error, 2)} mm。试着把水平像素调到 383 px，观察 X 的变化。再把外参平移 8 mm，看看误差是否超过 5 mm 的抓取容差。`,
      `从主点出发，水平偏移 ${u - 320} px，竖直偏移 ${v - 240} px。乘以深度 ${z} mm，再除以焦距 600 px，得到相机坐标 $(${fmt(xyz[0] - 300 - b)}, ${fmt(-xyz[1])}, ${z})$ mm。`,
      `将相机的 y、z 取反，再加基座平移 $(${300 + b}, 0, 800)$ mm。基座坐标是 $(${xyz.map((n) => fmt(n)).join(", ")})$ mm。`,
      `与 $(380,120)$ mm 相比，平面误差为 ${fmt(error, 2)} mm，${error > 5 ? "已超过" : "未超过"} 5 mm。这里只评估定位，执行时还要考虑跟踪误差。`,
    ][phase],
  ];
}
const resultLines = (...rows) =>
  rows
    .map(([label, v]) => `<p class="metric"><span>${label}</span><b>${inlineMath(String(v))}</b></p>`)
    .join("");
const grid = (pr) =>
  Array.from({ length: 17 }, (_, i) => {
    const coord = (p) => pr.pt(p).slice(0, 2).join(",");
    const a = i * 75 - 600;
    return `<path d="M${coord([a, -600, 0])} L${coord([a, 600, 0])} M${coord([-600, a, 0])} L${coord([600, a, 0])}" stroke="#e0e5eb"/>`;
  }).join("");
function armFrame(q, az = -45, highlight = -1, route = null, obj = null, msg = "", tool = 160) {
  const pr = project(az * deg, 0.3, 186, 316, 0.395),
    info = forward(q, tool);
  const dot = (p, r, color) => {
    let [x, y] = pr.pt(p);
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" fill-opacity=".4" stroke="${color}" stroke-width="1.6"/>`;
  };
  let guide = "";
  if (route) {
    const path = Array.from({ length: 81 }, (_, i) =>
      pr
        .pt(forward(pathQ(route, i / 80)).tcp)
        .slice(0, 2)
        .join(","),
    ).join(" ");
    guide =
      `<polyline points="${path}" fill="none" stroke="#ee6823" stroke-width="2.5" stroke-dasharray="5 4"/>` +
      dot(obstacle, 45 * pr.k, "#e14835");
  }
  const [x, y] = pr.pt(info.tcp),
    [a, b] = pr.pt(info.links[highlight + 1]?.p || info.tcp);
  return svg(`<defs><clipPath id="floor"><rect x="15" y="145" width="428" height="223" rx="20"/></clipPath></defs>
 <g clip-path="url(#floor)">${grid(pr)}</g>
 ${overlay(q, highlight, route, msg)}${armArt(info, pr, timer ? 1 : 2)}${guide}${obj ? dot(obj, 8, "#ef6a22") : ""}
 ${dot(info.tcp, 5, "#1685de")}<text x="${x + 20}" y="${y + 11}" fill="#236fb7" font-weight="600">TCP</text>
 ${highlight < 0 ? "" : `<circle cx="${a}" cy="${b}" r="17" fill="#ff7c351f" stroke="#f1651d" stroke-width="2"/><path d="M${a} ${b}l-42 -20h-26" fill="none" stroke="#eb6019"/><text x="${a - 88}" y="${b - 16}" fill="#d35216" font-weight="700">J${highlight + 1}</text>`}`);
}
function otherLab() {
  const [a, b, c, d] = values;
  if (day === 1) {
    const q = [...poses[["pick", "alt", "above"][a]]];
    q[b] += c * deg;
    const p = forward(q),
      R0 = forward(poses[["pick", "alt", "above"][a]]).R,
      rotationError =
        Math.acos(Math.min(1, Math.max(-1, (R0.reduce((sum, x, i) => sum + x * p.R[i], 0) - 1) / 2))) / deg,
      diff = norm(sub(p.tcp, [380, 120, a === 2 ? 140 : 0]));
    return [
      armFrame(q, d, b),
      "TCP 坐标 (mm)",
      resultLines(
        ["位置", "$(" + p.tcp.map((x) => fmt(x, 1)).join(", ") + ")$"],
        ["位移", fmt(diff, 2) + " mm"],
        ["姿态变化", fmt(rotationError, 2) + "°"],
      ),
      "Flexiv Rizon 4 · 七轴正运动学",
      `当前关节角（°）为 $[${q.map((x) => fmt(x / deg)).join(",\\allowbreak ")}]$。切换 A、B，工具位姿保持相同，肘部却改变了位置。把 J7 旋转 $10^\\circ$，观察轴线上 TCP 的位置和姿态。`,
    ];
  }
  if (day === 2) {
    const r = routes[a],
      q = pathQ(r, b / 100),
      g = gap(forward(q));
    const worst = Math.min(...routeGaps(r));
    return [
      armFrame(q, c, -1, r),
      "碰撞检查 (mm)",
      resultLines(
        ["当前净间距", fmt(g)],
        ["全程最小", fmt(worst)],
        ["路径判定", worst <= 0 ? "存在碰撞" : "采样通过"],
      ),
      "红球为障碍物 · 橙线为 TCP 路径",
      `${g <= 0 ? "当前位置已与障碍相交。" : "当前采样点未接触障碍。"}检查全程 1,001 个采样点，比较直接搬运和抬升搬运。这里只检测球体与连杆包络的间距。`,
    ];
  }
  if (day === 3) {
    const m = motion(poses.above, poses.pick, a, b, c, true),
      col = view ? 2 : 1;
    const limit = Math.max(0.01, ...m.samples.map((p) => Math.abs(p[col]))) * 1.1;
    const Y = (y) => (view ? 208 : 350) - (y / limit) * (view ? 136 : 279);
    const xy = m.samples.map((p) => [78 + (p[0] * 540) / (a + 0.5), Y(p[col])].join(",")).join(" ");
    const lines = Array.from({ length: 5 }, (_, i) => {
      const y = limit * (view ? 1 - i / 2 : 1 - i / 4);
      return `<path d="M78 ${Y(y)}h540" stroke="#cfd7de"/><text x="65" y="${Y(y) + 4}" text-anchor="end">${fmt(y, 2)}</text><text x="${78 + i * 135}" y="372" text-anchor="middle">${fmt(((a + 0.5) * i) / 4, 2)} s</text>`;
    }).join("");
    return [
      svg(
        `<text x="78" y="55">${view ? "J1 力矩 (N·m)" : "TCP 误差 (mm)"}</text>${lines}<polyline points="${xy}" fill="none" stroke="#ec631d" stroke-width="3"/>`,
      ),
      "七轴简化模型",
      resultLines(
        ["峰值误差", fmt(m.peak, 2) + " mm"],
        ["保持后误差", fmt(m.samples.at(-1)[1], 4) + " mm"],
        ["各轴最大力矩", fmt(m.torque, 2) + " N·m"],
      ),
      "末段含 0.5 s 保持时间",
      `当前使用 ${c ? "PD" : "纯 P"} 控制。把时长从 1 s 调到 2 s，对照峰值。曲线由简化独立关节模型计算，增益不适用于实机。`,
    ];
  }
  if (day === 4) {
    const goal = approach([380 + b, 120]),
      s = c / 100;
    const fail = a === 2 || a === 3,
      miss = Math.abs(b) > 5;
    let q = poses.above,
      msg = "观测",
      obj = [...base, 0],
      detail = "等待确认";
    if (s >= 0.09) msg = a === 1 && s < 0.16 ? "重采样" : "求解与规划";
    if (s >= 0.2) {
      if (fail) {
        msg = a === 2 ? "不可达 · 结束" : "取消 · 结束";
        detail = "不执行";
      } else {
        msg = "接近";
        q = mix(poses.above, goal, Math.min(1, (s - 0.2) / 0.25));
        if (s >= 0.45) {
          msg = miss ? "抓空 · 结束" : "闭合与确认";
          detail = miss ? "禁止搬运" : "夹取成功";
        }
        if (s >= 0.54 && !miss) {
          const t = Math.min(3, (s - 0.54) / 0.14),
            j = Math.min(2, Math.floor(t));
          const list = [goal, poses.above, poses.end, poses.place];
          q = mix(list[j], list[j + 1], t - j);
          msg = s < 0.96 ? "搬运" : "释放与验证";
          obj = sub(forward(q).tcp, [b, 0, 0]);
          if (s >= 0.96) detail = "放置完成";
        }
      }
    }
    return [
      armFrame(q, -55, -1, null, obj, msg),
      "任务状态",
      resultLines(["阶段", msg], ["确认", detail]),
      "状态机示意 · 非等时回放",
      `${a === 1 ? "首帧过期后，先补采一帧。" : ""}设定的外参偏移为 ${b} mm。夹取成功后保持物体相对 TCP 的偏移，抓空时物体留在原处。此处按几何位姿演示，执行误差见第 7 天。`,
    ];
  }
  if (day === 5) {
    const pts = observations(0, b, c).slice(0, a),
      avg = mean(pts);
    const k = Math.min(11, 135 / Math.max(...pts.map(norm)));
    const points = pts
      .map(([x, y]) => `<circle cx="${340 + x * k}" cy="${212 - y * k}" r="7" fill="#3284d6" opacity=".65"/>`)
      .join("");
    return [
      svg(
        `<path d="M90 212h500M340 65v292" stroke="#c4ced7" stroke-dasharray="6"/><circle cx="340" cy="212" r="${5 * k}" fill="#21926b0d" stroke="#149365" stroke-dasharray="5 4"/><text x="91" y="90" fill="#198361">绿圈 · 5 mm 容差</text>${points}<circle cx="${340 + avg[0] * k}" cy="${212 - avg[1] * k}" r="9" fill="#f66c28" stroke="white" stroke-width="2"/><path d="M328 212h24M340 200v24" stroke="#151c28" stroke-width="2.4"/><text x="582" y="237">X</text><text x="354" y="76">Y</text>`,
      ),
      "平面误差",
      resultLines(["首帧", fmt(norm(pts[0]), 2) + " mm"], ["均值", fmt(norm(avg), 2) + " mm"]),
      "蓝点 · 单帧　橙点 · 均值",
      days[day][5] + " 试着把噪声设为 0、外参偏移设为 8 mm。此时观测点完全重合。",
    ];
  }
  const start = 20 * a + 10 * b,
    rows = evaluate().slice(start, start + 10),
    r = rows[c - 1];
  const boxes = rows
    .map(([idx, , , , , , , , ok], i) => {
      const x = 75 + (i % 5) * 110,
        y = 115 + Math.floor(i / 5) * 100;
      return `<g transform="translate(${x} ${y})"><rect width="92" height="82" rx="10" fill="${ok ? "#e3f3ed" : "#ffebe2"}" stroke="${c === idx ? "#272f39" : "none"}" stroke-width="2"/><text x="46" y="30" text-anchor="middle">目标 ${num(i)}</text><text x="46" y="59" fill="${ok ? "#107854" : "#ce4812"}" font-weight="650" text-anchor="middle">${ok ? "成功" : "抓空"}</text></g>`;
    })
    .join("");
  return [
    svg(boxes),
    "目标 " + num(c - 1) + " · " + r[9],
    resultLines(
      ["定位误差", fmt(r[3], 2) + " mm"],
      ["峰值跟踪误差", fmt(r[4], 2) + " mm"],
      ["组内成功", rows.filter((x) => x[8]).length + " / 10"],
    ),
    "离线计算 · 固定测试集",
    `黑色边框标出正在查看的样本。切换 A1 与 A2，对比同一个目标。随机噪声组的 04、07、08 号由抓空变为成功，固定偏差无法被均值消除。`,
  ];
}
function overlay(q, highlight, route, msg) {
  const header = (s, y) =>
    `<text x="476" y="${y}" font-size="16" font-weight="600" fill="#394556">${s}</text>`;
  if ([1, 7, 8].includes(day) || lessons[day].n === 3)
    return (
      header("关节角度", 91) +
      q
        .map((a, i) => {
          const y = 125 + 31 * i,
            color = i === highlight ? "#ef6724" : "#71839a";
          const [lo, hi] = chain[i][3];
          return `<g fill="${color}" font-size="14"><text x="476" y="${y}">J${i + 1}</text><rect x="506" y="${y - 7}" width="70" height="4" rx="2" fill="#dce3ea"/><circle cx="${506 + (70 * (a - lo)) / (hi - lo)}" cy="${y - 5}" r="4"/><text x="642" text-anchor="end" y="${y}">${fmt(a / deg)}°</text></g>`;
        })
        .join("")
    );
  if (day === 2) {
    const g = routeGaps(route),
      mx = Math.max(...g),
      mn = Math.min(0, ...g),
      y = (v) => 249 - (117 * (v - mn)) / (mx - mn);
    const line = g
      .filter((_, i) => i % 5 === 0)
      .map((v, i) => [467 + i * 0.89, y(v)].join(","))
      .join(" ");
    const x = 467 + values[1] * 1.78;
    return (
      header("净间距 · mm", 107) +
      `<rect x="467" y="${y(0)}" width="178" height="${249 - y(0)}" fill="#fcede5"/><path d="M467 132V249H645" stroke="#bac4cf" fill="none"/><path d="M467 ${y(0)}H645" stroke="#dc573b" stroke-dasharray="5 3"/><polyline stroke="#415f82" stroke-width="2.5" fill="none" points="${line}"/><path d="M${x} 132V249" stroke="#ef6724"/><circle cx="${x}" cy="${y(g[Math.round(values[1] * 10)])}" r="5" fill="#ee6420"/><text x="460" y="${y(0) + 4}" text-anchor="end">0</text><text x="467" y="273">0%</text><text x="645" text-anchor="end" y="273">100%</text>`
    );
  }
  const seq = ["观测", "求解与规划", "接近", "闭合与确认", "搬运", "释放与验证"];
  const idx =
    msg === "重采样" ? 0 : msg.includes("结束") ? (msg.startsWith("抓空") ? 3 : 1) : seq.indexOf(msg);
  seq[idx] = msg;
  return (
    header("任务状态", 86) +
    `<path d="M487 120V305" stroke="#d3dbe3" stroke-width="2"/>` +
    seq
      .map((s, i) => {
        const y = 121 + i * 37;
        return `<circle cx="487" cy="${y - 4}" r="7" fill="${i === idx ? "#f36823" : i < idx ? "#2b9670" : "#c5ced8"}" stroke="white" stroke-width="2"/><text x="507" y="${y}" fill="${i === idx ? "#d65513" : i < idx ? "#246b55" : "#7a8897"}" font-weight="${i === idx ? 650 : 450}">${s}</text>`;
      })
      .join("")
  );
}
const gapsCache = new Map();
function routeGaps(route) {
  if (!gapsCache.has(route))
    gapsCache.set(
      route,
      Array.from({ length: 1001 }, (_, i) => gap(forward(pathQ(route, i / 1000)))),
    );
  return gapsCache.get(route);
}
