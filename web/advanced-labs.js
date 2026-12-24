presets.push(...lessons.slice(7).map((l) => l.controls));
function contrast() {
  const cases = {
    week1: [90],
    week2: [0],
    week3: [6, 10],
    week4: [null, null, 1],
    week5: [null, 0],
    week6: [null, null, 0],
    week7: [null, null, 10],
    week8: [null, 1],
    week9: [null, null, 8],
    week10: [null, 64],
    week11: [180],
    week12: [1],
    week13: [0],
    week14: [2],
    week15: [8],
    "week11-nav": [0],
    "week12-nav": [null, null, 1],
    "week13-nav": [10, 0.5, -0.3],
    "week14-nav": [null, 2],
    "week15-nav": [1.25],
    "week16-nav": [null, 350],
    week17: [120],
    week18: [1, 2, 2],
    week19: [0.6],
    week20: [null, 0.75],
    week21: [90],
    week22: [1, 0, 0],
    week23: [1, 0, 6],
    week24: [null, 100],
  };
  const alt = cases[lessons[day].hash];
  const revert = alt.every((v, i) => v == null || v === values[i]);
  alt.forEach((v, i) => {
    if (v == null) return;
    const spec = presets[day][i];
    values[i] = revert ? (spec[3] ?? spec[2]) : v;
  });
  $$(".params select").forEach((e) => (e.selectedIndex = values[e.dataset.index]));
  draw();
}
const blue = "#38668f",
  orange = "#ed601e",
  green = "#178262",
  ink = "#344355";
const series = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const label = (x, y, t, c = ink, anchor = "middle", size = 16) =>
  `<text x="${x}" y="${y}" fill="${c}" font-size="${size}" font-weight="550" text-anchor="${anchor}">${t}</text>`;
const segment = (x, y, u, v, c = "#d7dfe7", w = 1, dash = "") =>
  `<path d="M${x} ${y}L${u} ${v}" stroke="${c}" stroke-width="${w}" stroke-dasharray="${dash}"/>`;
const point = (x, y, c, r = 6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const box = (x, y, w, h, c, r = 5) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="${r}"/>`;
const trace = (pairs, c, w = 3) =>
  `<polyline points="${pairs.map((p) => p.join(",")).join(" ")}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
function curves(lines, xTitle, yTitle, marker) {
  const pairs = lines.flat(),
    xmax = Math.max(...pairs.map((p) => p[0])),
    hi = Math.max(0.01, ...pairs.map((p) => p[1])),
    lo = Math.min(0, ...pairs.map((p) => p[1]));
  const x = (t) => 82 + (526 * t) / xmax,
    y = (v) => 309 - (194 * (v - lo)) / (hi - lo);
  let out = label(82, 87, yTitle, ink, "start") + label(608, 358, xTitle, ink, "end");
  for (let i = 0; i <= 4; i++) {
    const v = lo + ((hi - lo) * i) / 4,
      t = (i * xmax) / 4;
    out +=
      segment(82, y(v), 608, y(v)) +
      label(70, y(v) + 5, fmt(v, hi - lo < 1 ? 3 : 1), ink, "end", 14) +
      label(x(t), 334, fmt(t, 2), ink, "middle", 14);
  }
  out += segment(82, y(0), 608, y(0), "#a2b1bf", 1.5);
  lines.forEach(
    (line, i) =>
      (out += trace(
        line.map(([t, v]) => [x(t), y(v)]),
        [blue, orange, green][i],
      )),
  );
  if (marker)
    out +=
      segment(x(marker[0]), 105, x(marker[0]), 310, orange, 1.5, "5 4") +
      point(x(marker[0]), y(marker[1]), orange);
  return svg(out);
}
function flowDiagram(events, shown = events.length) {
  const step = 540 / events.length;
  return svg(
    segment(70 + step / 2, 210, 610 - step / 2, 210, "#c7d3df", 3) +
      events
        .map((t, i) => {
          const x = 70 + step * (i + 0.5),
            color =
              i >= shown
                ? "#c4ccd6"
                : /失败|耗尽|过期|偏离|失效|不可达/.test(t)
                  ? orange
                  : t === "成功"
                    ? green
                    : blue;
          return (
            point(x, 210, color, 19) +
            label(x, 216, i + 1, "white") +
            label(x, 261, t, color) +
            (i === shown - 1 ? label(x, 165, "当前", color) : "")
          );
        })
        .join(""),
  );
}
function budgetChart(items, limit, unit) {
  const total = items.reduce((s, [t, v]) => s + v, 0),
    k = 460 / Math.max(total, limit, 1);
  let start = 100,
    out = box(100, 179, 460, 50, "#e9eef3");
  items.forEach(([t, v], i) => {
    const c = [blue, orange, green][i],
      x = 145 + 185 * i;
    out +=
      box(start, 179, v * k, 50, c, 0) +
      point(x - 56, 298, c) +
      label(x - 43, 303, t + " " + fmt(v, 2), ink, "start");
    start += v * k;
  });
  const x = 100 + k * limit;
  return svg(
    out +
      segment(x, 150, x, 245, ink, 2, "4 3") +
      label(x, 133, "预算 " + limit + " " + unit) +
      label(100, 252, "0"),
  );
}
function advancedLab() {
  const [a, b, c, d] = values,
    { n, track } = lessons[day];
  if (n <= 10) return foundationLab(n, a, b, c);
  if (track === "nav") return navigationLab(n, a, b, c);
  if (n === 11) {
    const q = [poses.pick, poses.alt, poses.above][b],
      p = forward(q, a);
    return [
      armFrame(q, c, -1, null, [380, 120, 0], "", a),
      "工具高度",
      resultLines(
        ["link7", fmt(p.links[7].p[2]) + " mm"],
        ["TCP", fmt(p.tcp[2]) + " mm"],
        ["相对原高度", fmt(160 - a) + " mm"],
      ),
      "橙点 · 目标　蓝点 · TCP",
      "保持关节角不动，把 160 mm 调成 180 mm。工具朝下，因此长度增加会降低 TCP。负高度表示穿过教学桌面。",
    ];
  }
  if (n === 12) {
    const q = a ? poses.alt : poses.pick;
    const margins = q.map((v, i) => Math.min(v - chain[i][3][0], chain[i][3][1] - v) / deg),
      m = Math.min(...margins),
      i = margins.indexOf(m);
    const delta = norm(sub(forward(poses.alt).links[4].p, forward(poses.pick).links[4].p));
    return [
      armFrame(q, c, i),
      "最小余量 · J" + (i + 1),
      resultLines(
        ["角度余量", fmt(m, 2) + "°"],
        ["两解 J4 间距", fmt(delta) + " mm"],
        ["阈值筛选", m >= b ? "保留" : "排除"],
      ),
      "橙圈 · 余量最小的轴",
      "切换 A、B，对比关节限位和肘部位置。余量通过后还需检查整条接近路径。",
    ];
  }
  if (n === 13) {
    const samples = series(1001, (i) => {
      const info = forward(pathQ(routes[a], i / 1000));
      return [i / 10, Math.min(gap(info), norm(sub(info.tcp, obstacle)) - 45 - b - c)];
    });
    const worst = samples.reduce((a, b) => (a[1] < b[1] ? a : b)),
      here = samples[d * 10];
    return [
      curves([samples], "进度 (%)", "最小净距 (mm)", here),
      "携物包络",
      resultLines(
        ["当前位置", fmt(here[1]) + " mm"],
        ["全程最小", fmt(worst[1]) + " mm"],
        ["最低点", worst[0] + "%"],
      ),
      "1,001 个采样点 · 橙点为当前值",
      "将进度拖到曲线最低点。净距小于零表示代理几何重叠。改用抬升路径后，再试着增大工件半径。",
    ];
  }
  if (n === 14) {
    const sim = (k) => motion(poses.above, poses.pick, a, 40, k, true);
    const pd = sim(b),
      p = sim(0);
    return [
      curves([pd.samples, p.samples], "时间 (s)", "位置误差 (mm)"),
      "误差峰值",
      resultLines(
        ["所选增益", fmt(pd.peak, 2) + " mm"],
        ["纯 P", fmt(p.peak, 2) + " mm"],
        ["剩余预算", fmt(c - pd.peak, 2) + " mm"],
      ),
      "蓝 · 所选增益　橙 · 纯 P",
      "先将微分增益调为 0，两条曲线重合。再改变运动时长，比较峰值与保持段末尾的偏差。",
    ];
  }
  if (n === 15) {
    const k = (b * c) / (b + c),
      force = a * k;
    return [
      curves(
        [
          [
            [0, 0],
            [12, k * 12],
          ],
          [
            [0, 0],
            [12, c * 12],
          ],
        ],
        "指令压入量 (mm)",
        "平衡力 (N)",
        [a, force],
      ),
      "两段串联",
      resultLines(
        ["平衡力", fmt(force, 2) + " N"],
        ["工具压缩", fmt(force / b, 2) + " mm"],
        ["环境压缩", fmt(force / c, 2) + " mm"],
      ),
      "蓝 · 串联　橙 · 刚性工具",
      "两段变形相加等于指令压入量。比较环境刚度增加时两条线的斜率。该静态近似不提供真机力控参数。",
    ];
  }
  if (n === 16) return otherLab();
  return sharedLab(n, a, b, c);
}

function plane(points) {
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1]);
  const x0 = Math.min(0, ...xs),
    x1 = Math.max(0, ...xs),
    y0 = Math.min(0, ...ys),
    y1 = Math.max(0, ...ys);
  const k = Math.min(465 / (x1 - x0 || 1), 210 / (y1 - y0 || 0.01));
  const xy = ([x, y]) => [340 + (x - (x0 + x1) / 2) * k, 213 - (y - (y0 + y1) / 2) * k];
  const [u, v] = xy([0, 0]),
    unit = k < 80 ? 1 : 0.5;
  const axes =
    segment(70, v, 610, v) +
    segment(u, 85, u, 338) +
    label(617, v + 4, "x") +
    label(u, 75, "y") +
    segment(78, 352, 78 + k * unit, 352, ink, 2) +
    label(88 + k * unit, 357, unit + " m", ink, "start", 14);
  return { xy, axes, k };
}
function navigationLab(n, a, b, c) {
  if (n === 11 || n === 15) {
    const steer = n === 11,
      k = steer ? Math.tan(a * deg) / b : (2 * b) / (a * a);
    const angle = steer ? 4 * c * k : 2 * Math.asin(b / a);
    const pts = series(121, (i) => {
      const t = i / 120,
        r = angle * t;
      return k ? [Math.sin(r) / k, (1 - Math.cos(r)) / k] : [(steer ? 4 * c : a) * t, 0];
    });
    const { xy, axes } = plane(pts),
      end = pts.at(-1),
      start = xy([0, 0]),
      last = xy(end);
    const graph = svg(
      axes +
        (steer ? "" : segment(...start, ...last, orange, 2, "6 5")) +
        trace(pts.map(xy), blue, 4) +
        point(...start, blue) +
        point(...last, orange) +
        segment(...last, last[0] + 25 * Math.cos(angle), last[1] - 25 * Math.sin(angle), orange, 3),
    );
    if (steer)
      return [
        graph,
        "4 秒后",
        resultLines(
          ["转弯半径", k ? fmt(Math.abs(1 / k), 2) + " m" : "直行"],
          ["航向变化", fmt(angle / deg) + "°"],
          ["行驶距离", fmt(4 * c) + " m"],
        ),
        "蓝 · 起点　橙 · 终点朝向",
        "改变速度，半径保持不变。图会自动缩放，比较左下角的米制比例尺。",
      ];
    return [
      graph,
      "纯追踪",
      resultLines(
        ["目标纵向距离", fmt(end[0], 2) + " m"],
        ["曲率", fmt(k, 3) + " /m"],
        ["转向角", fmt(Math.atan(k * c) / deg) + "°"],
      ),
      "虚线 · 前视距离　实线 · 圆弧",
      "保持横向偏差，把前视距离加倍，要求的曲率会变成原来的四分之一。图中未施加车辆转角限制。",
    ];
  }
  if (n === 12) {
    const res = c ? 0.5 : 0.25,
      dx = (b * Math.cos(a * deg)) / res,
      dy = (b * Math.sin(a * deg)) / res,
      ix = Math.round(dx),
      iy = Math.round(dy);
    const cell = c ? 20 : 10;
    let out = "";
    const ray = series(ix + 1, (i) => Math.round((iy * i) / ix));
    for (let j = -6 * Number(2 - c); j <= 6 * (2 - c); j++)
      for (let i = -10 * (2 - c); i <= 10 * (2 - c); i++) {
        const hit = i === ix && j === iy,
          pass = ray[i] === j;
        out += box(
          340 + cell * (i - 0.5),
          213 - cell * (j + 0.5),
          cell - 1,
          cell - 1,
          hit ? orange : pass ? "#8cbbe0" : "#e5eaf0",
          0.8,
        );
      }
    out +=
      segment(340, 213, 340 + cell * dx, 213 - cell * dy, blue, 1.5) +
      point(340, 213, blue, 5) +
      point(340 + cell * dx, 213 - cell * dy, orange, 4);
    return [
      svg(out),
      "以传感器格为原点",
      resultLines(
        ["命中格", "$(" + ix + ", " + iy + ")$"],
        ["空闲格", ix + " 格"],
        ["中心量化误差", fmt(res * Math.hypot(dx - ix, dy - iy), 3) + " m"],
      ),
      "浅蓝 · 空闲　橙 · 占据　灰 · 未知",
      "视窗横向覆盖约 10 m，传感器格中心为 $(0,0)$。沿主轴逐格取最近的网格中心。尝试改变分辨率，观察终点的量化误差。",
    ];
  }
  if (n === 13) {
    const src = [
      [-2, -1],
      [-1, -1],
      [0, -1],
      [1, -1],
      [1, 0],
      [1, 1],
      [1, 2],
    ];
    const transform = (angle, x, y) =>
      src.map(([u, v]) => [
        u * Math.cos(angle * deg) - v * Math.sin(angle * deg) + x,
        u * Math.sin(angle * deg) + v * Math.cos(angle * deg) + y,
      ]);
    const ref = transform(10, 0.5, -0.3),
      cur = transform(a, b, c),
      { xy, axes } = plane([...ref, ...cur]);
    const err = ref.map((p, i) => norm(sub(p, cur[i])));
    return [
      svg(
        axes +
          ref
            .map(
              (p, i) =>
                segment(...xy(p), ...xy(cur[i]), "#9caebe", 2, "4 3") +
                point(...xy(p), blue, 8) +
                point(...xy(cur[i]), orange, 5),
            )
            .join(""),
      ),
      "7 对对应点",
      resultLines(
        ["RMSE", fmt(norm(err) / Math.sqrt(7), 3) + " m"],
        ["最大偏差", fmt(Math.max(...err), 3) + " m"],
      ),
      "蓝 · 地图　橙 · 补偿后的扫描",
      "先将两组点的拐角对齐，再看长边方向。切换对照可查看已知刚体变换下的零残差。",
    ];
  }
  if (n === 14) return gridSearch(a, b, c);
  const left = c - a * b - 90;
  return [
    budgetChart(
      [
        ["定位", 50],
        ["跟踪", 40],
        ["延迟", a * b],
      ],
      c,
      "mm",
    ),
    "净距预算",
    resultLines(
      ["延迟位移", fmt(a * b) + " mm"],
      ["剩余", fmt(left) + " mm"],
      ["判定", left > 0 ? "尚有余量" : "余量不足"],
    ),
    "虚线 · 可用净距",
    "在 1 m/s、300 mm 净距下，把延迟拉到 210 ms。定位、跟踪和延迟三项恰好用完整个预算。",
  ];
}
function gridSearch(width, radius, dijkstra) {
  const W = 21,
    H = 11,
    start = 3 * W + 3,
    goal = 3 * W + 17,
    top = Math.floor((H - width) / 2);
  const cells = series(W * H, (i) => {
    const x = i % W,
      y = Math.floor(i / W);
    const wall = x === 10 && (y < top || y >= top + width);
    const blocked =
      Math.min(x, W - 1 - x, y, H - 1 - y) < radius ||
      (Math.abs(x - 10) <= radius && (y < top + radius || y >= top + width - radius));
    return { x, y, wall, blocked, g: Infinity, h: dijkstra ? 0 : Math.abs(x - 17) + Math.abs(y - 3) };
  });
  const queue = [start],
    seen = new Set();
  cells[start].g = 0;
  while (queue.length) {
    const score = (i) => cells[i].g + cells[i].h;
    queue.sort((i, j) => score(i) - score(j) || cells[i].h - cells[j].h);
    const i = queue.shift();
    seen.add(i);
    if (i === goal) break;
    const { x, y, g } = cells[i];
    for (const j of [i + 1, i + W, i - 1, i - W]) {
      const v = cells[j];
      if (!v || v.blocked || Math.abs(v.x - x) + Math.abs(v.y - y) !== 1 || v.g <= g + 1) continue;
      v.g = g + 1;
      v.parent = i;
      if (!queue.includes(j)) queue.push(j);
    }
  }
  const xy = (i) => [100 + cells[i].x * 24, 213 + (cells[i].y - 5) * 24];
  const path = [];
  if (seen.has(goal)) for (let i = goal; i !== undefined; i = cells[i].parent) path.push(xy(i));
  const map = cells
    .map((v, i) => {
      const [x, y] = xy(i);
      return box(
        x - 11.5,
        y - 11.5,
        23,
        23,
        v.wall ? "#656f7b" : v.blocked ? "#ffe2cd" : seen.has(i) ? "#d1e4f5" : "#e9edf2",
        2,
      );
    })
    .join("");
  return [
    svg(
      map +
        (path.length ? trace(path, blue, 4) : "") +
        point(...xy(start), blue, 8) +
        point(...xy(goal), orange, 8),
    ),
    path.length ? "已找到路径" : "不可达",
    resultLines(
      ["通道可用", Math.max(0, width - radius * 2) + " 格"],
      ["最短步数", path.length ? path.length - 1 : "—"],
      ["出队节点", seen.size + " 个"],
    ),
    "蓝点 · 起点　橙点 · 终点",
    "浅蓝色为出队格，浅橙色为车体中心不能进入的区域。固定半径切换搜索算法，比较步数与出队数。",
  ];
}

function sharedLab(n, a, b, c) {
  if (n === 17) {
    const age = a + b;
    return [
      budgetChart(
        [
          ["传输", a],
          ["推理", b],
        ],
        c,
        "ms",
      ),
      "时效校验",
      resultLines(
        ["数据年龄", age + " ms"],
        ["剩余时间", c - age + " ms"],
        ["判断", age <= c ? "通过" : "过期"],
      ),
      "虚线 · 有效期终点",
      "图中假设变换可用、版本匹配且没有排队。把传输时间从 30 调到 120 ms，观察可靠送达的帧何时失效。",
    ];
  }
  if (n === 18) {
    const attempts = a === 1 ? Math.min(b, c + 1) : 0;
    const end = ["成功", b > c ? "预算耗尽" : "成功", "不可达", "取消确认"][a];
    const events = ["提交", ...series(attempts, () => "过期"), end];
    return [
      flowDiagram(events),
      "请求状态",
      resultLines(["重试次数", Math.min(attempts, c)], ["最终状态", end]),
      "按请求 ID 合并重复事件",
      "连续过期只影响过期场景。把预算从 1 调为 2，观察第三次请求是否能拿到新数据。不可达与取消直接结束。",
    ];
  }
  if (n === 19) {
    const score = (g) => 10 * g ** b - c * series(b, (i) => g ** i).reduce((s, v) => s + v, 0);
    const v = score(a);
    return [
      curves(
        [
          series(101, (i) => [i / 100, score(i / 100)]),
          [
            [0, 5],
            [1, 5],
          ],
        ],
        "折扣因子",
        "回报",
        [a, v],
      ),
      "当前回报",
      resultLines(
        ["立即 A", 5],
        ["延迟 B", fmt(v, 3)],
        ["偏好", Math.abs(v - 5) < 1e-8 ? "持平" : v > 5 ? "B" : "A"],
      ),
      "蓝 · 延迟 B　橙 · 立即 A",
      "橙点是当前折扣下的 B。曲线与水平线的交点对应偏好翻转，改变步数后再找一次。",
    ];
  }
  if (n === 20) {
    let e = 0;
    const line = series(c + 1, (i) => [i, i ? (e = b * e + a) : 0]);
    return [
      curves(
        [
          line,
          [
            [0, a],
            [c, a],
          ],
        ],
        "执行步数",
        "偏差 (mm)",
      ),
      "闭环误差",
      resultLines(
        ["单步偏差", a + " mm"],
        ["累计偏差", fmt(e, 2) + " mm"],
        ["放大倍数", a ? fmt(e / a, 2) : "—"],
      ),
      "蓝 · 自行执行　橙 · 单步预测",
      "将系数从 0.75 调到 1.1。相同的单步预测偏差，放在不同反馈条件下，会产生完全不同的累积结果。",
    ];
  }
  if (n === 21) {
    const xy = ([x, y]) => [340 + x * 74, 213 - y * 74];
    const path = (h) =>
      series(401, (i) => {
        const x = i / 100 - 2;
        return [x, h * Math.cos((Math.PI * x) / 4)];
      });
    const p = path(b),
      q = path(-b),
      avg = path((a / 50 - 1) * b);
    const gap = (pts) => Math.min(...pts.map(norm)) - c;
    const graph = svg(
      point(340, 213, "#ffdecb", c * 74) +
        label(340, 218, "障碍", "#b05420", "middle", 14) +
        trace(p.map(xy), blue) +
        trace(q.map(xy), blue) +
        trace(avg.map(xy), orange, 4) +
        point(...xy(p[0]), blue) +
        point(...xy(p.at(-1)), green),
    );
    return [
      graph,
      "采样净距",
      resultLines(
        ["示范", fmt(gap(p), 3) + " m"],
        ["均值", fmt(gap(avg), 3) + " m"],
        ["均值路径", gap(avg) > 1e-9 ? "可通过" : "触碰或重叠"],
      ),
      "蓝 · 两种示范　橙 · 均值",
      "先确保两种示范都有正净距，再改变比例。图中只展示条件均值的局限，没有训练扩散模型。",
    ];
  }
  if (n === 22) {
    const target = c
      ? "重新观测"
      : a === 1
        ? "左侧"
        : a === 2
          ? b === 2
            ? "右侧"
            : "目标缺失"
          : b
            ? "左侧"
            : "请求澄清";
    const graph = svg(
      label(340, 105, presets[day][0][1][a], ink, "middle", 20) +
        box(75, 277, 530, 12, "#cfd8e0") +
        [blue, [blue, orange, green][b]]
          .map((color, i) => {
            const x = 210 + i * 260,
              t = i ? "右侧" : "左侧";
            return (
              box(x - 48, 181, 96, 96, c && i ? "#d1d9e2" : color, 8) +
              (c && i ? label(x, 236, "遮挡") : "") +
              label(x, 322, t + (target === t ? "  ✓" : ""), target === t ? green : ink)
            );
          })
          .join(""),
    );
    return [
      graph,
      "规则判断",
      resultLines(["指代结果", target], ["允许生成候选", target.endsWith("侧") ? "是" : "否"]),
      "左、右均按图像坐标",
      "试试两块同色、目标缺失和右侧遮挡。即使能确定目标，也需要单独验证动作可行性。",
    ];
  }
  if (n === 23) {
    const seq =
      a === 1 && !b
        ? ["观测", "观测失效"]
        : a === 2
          ? ["观测", "校验", "规划失败"]
          : [
              "观测",
              ...(a === 1 ? ["重采"] : []),
              "校验",
              "规划",
              ...(a === 3 ? ["执行偏离", "验收失败"] : ["执行", "成功"]),
            ];
    const shown = Math.min(c, seq.length);
    return [
      flowDiagram(seq, shown),
      "事件日志",
      resultLines(
        ["已回放", shown + " / " + seq.length],
        ["当前事件", seq[shown - 1]],
        ["终态", shown < seq.length ? "进行中" : seq.at(-1)],
      ),
      "灰色 · 待回放事件",
      "先选择故障，再从第 1 步向后拖动。观察首次异常与最终失败是否在同一步出现。终态之后不再推进。",
    ];
  }
  return comparisonLab(a, b, c);
}
function comparisonLab(interval, cost, limit) {
  const batch = (retry) =>
    series(20, (j) => {
      const i = j + 1,
        stale = i % interval === 0;
      const t = 80 + 10 * (i % 5) + (stale ? cost : 0),
        fail = stale && !retry;
      return {
        ok: !fail && t <= limit,
        t: fail ? 30 : Math.min(limit, t),
        cause: fail ? "过期" : t > limit ? "超时" : "成功",
      };
    });
  const A = batch(false),
    B = batch(true);
  let graph = label(340, 97, "同列对应同一场景", ink);
  const stats = [A, B].map((rows, i) => {
    const y = 161 + i * 90,
      ts = rows.map((r) => r.t).sort((a, b) => a - b);
    graph +=
      label(48, y + 6, i ? "B" : "A") +
      rows
        .map((r, j) => {
          const x = 78 + j * 28;
          return (
            box(x - 12, y - 18, 24, 36, r.ok ? "#dcefe7" : r.cause === "过期" ? "#ffe2cf" : "#f8c6c0") +
            label(x, y + 5, num(j), r.ok ? green : "#bc441b", "middle", 13)
          );
        })
        .join("");
    return rows.filter((r) => r.ok).length + "/20 · " + ts[18] + " ms";
  });
  graph += ["成功", "过期", "超时"]
    .map(
      (s, i) =>
        box(194 + i * 111, 315, 17, 17, ["#dcefe7", "#ffe2cf", "#f8c6c0"][i]) +
        label(238 + i * 111, 330, s),
    )
    .join("");
  return [
    svg(graph),
    "成功数 · P95",
    resultLines(
      ["A", stats[0]],
      ["B", stats[1]],
      ["救回", B.filter((r, i) => r.ok && !A[i].ok).length + " 例"],
    ),
    "A · 直接退出　B · 单次重采",
    "将重采开销增至 100 ms。哪些过期样本被救回，哪些转成超时？快速失败可能让耗时更低，因此要把成功率与 P95 放在一起看。",
  ];
}
