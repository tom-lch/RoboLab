// Keep equal scales on both axes when comparing lengths, angles, and singular values.
function mathPlane(scale, unit) {
  const xy = ([x, y]) => [340 + x * scale, 215 - y * scale];
  const spacing = scale * unit;
  const grid = [];
  for (let x = 340 % spacing; x <= 610; x += spacing)
    if (x >= 70) grid.push(segment(x, 81, x, 349, "#e7ecf1"));
  for (let y = 215 % spacing; y <= 349; y += spacing)
    if (y >= 81) grid.push(segment(70, y, 610, y, "#e7ecf1"));
  const axes =
    grid.join("") +
    segment(70, 215, 610, 215, "#a9b8c8", 1.5) +
    segment(340, 81, 340, 349, "#a9b8c8", 1.5) +
    label(626, 219, "x") +
    label(340, 73, "y");
  const arrow = (from, to, color, w = 3) => {
    const [u, v] = xy(from),
      [x, y] = xy(to);
    const t = Math.atan2(y - v, x - u);
    const wing = (angle) => [x - 10 * Math.cos(t + angle), y - 10 * Math.sin(t + angle)];
    return (
      segment(u, v, x, y, color, w) +
      (Math.hypot(x - u, y - v) > 12
        ? trace([wing(0.48), [x, y], wing(-0.48)], color, w)
        : point(x, y, color, 4))
    );
  };
  return { axes, xy, arrow };
}
function foundationLab(n, a, b, c) {
  const origin = [0, 0],
    rotate = ([x, y]) => [
      Math.cos(a * deg) * x - Math.sin(a * deg) * y,
      Math.sin(a * deg) * x + Math.cos(a * deg) * y,
    ];
  const pair = (p) => "$(" + p.map((v) => fmt(v, 2)).join(", ") + ")$";
  if (n === 1) {
    const { axes, arrow, xy } = mathPlane(23, 1),
      u = [b, c],
      v = rotate(u);
    const graph = svg(
      axes +
        trace([[0, v[1]], v, [v[0], 0]].map(xy), "#f6b590", 1.6) +
        arrow(origin, u, blue, 4) +
        arrow(origin, v, orange) +
        label(100, 106, "每格 1"),
    );
    return [
      graph,
      "旋转结果",
      resultLines(["输出", pair(v)], ["原长度", fmt(norm(u), 3)], ["新长度", fmt(norm(v), 3)]),
      "蓝 · 输入　橙 · 旋转后",
      "先预测逆时针转 $90^\\circ$ 后的两个分量，再点切换对照。把输入换成 $(1,0)$ 和 $(0,1)$，读出旋转矩阵的两列。",
    ];
  }
  if (n === 2) {
    const { axes, arrow, xy } = mathPlane(0.45, 50),
      t = [b, c],
      p = add(t, rotate([100, 0])),
      q = rotate([100 + b, c]);
    return [
      svg(
        axes +
          arrow(origin, t, blue) +
          arrow(t, p, orange) +
          segment(340, 215, ...xy(q), "#8d97a4", 2, "5 4") +
          point(...xy(q), "#8292a7", 7) +
          point(...xy(p), orange, 5) +
          label(138, 105, "每格 50 mm"),
      ),
      "坐标结果 (mm)",
      resultLines(["先转后移", pair(p)], ["先移后转", pair(q)], ["相距", fmt(norm(sub(p, q)))]),
      "橙 · 正确顺序　灰 · 反序",
      "蓝箭头指向局部原点，橙箭头表示旋转后的局部 x 方向。把旋转调到 $0^\\circ$，验证何时两种次序重合。",
    ];
  }
  if (n === 3) {
    const q = [...poses.pick];
    q[a] += b * deg;
    const start = forward(poses.pick),
      end = forward(q);
    const t = end.R.reduce((s, v, i) => s + v * start.R[i], 0);
    const angle = Math.acos(Math.min(1, Math.max(-1, (t - 1) / 2))) / deg;
    return [
      armFrame(q, c, a),
      "相对抓取 A",
      resultLines(
        ["位移", fmt(norm(sub(end.tcp, start.tcp)), 2) + " mm"],
        ["转角", fmt(angle, 2) + "°"],
        ["TCP 高度", fmt(end.tcp[2], 2) + " mm"],
      ),
      "橙圈 · 当前关节　蓝点 · TCP",
      "选 J1 和 J7，保持同一个角度增量。工具点在第七轴轴线上，转动 J7 时重点看夹具方向。",
    ];
  }
  if (n === 4) {
    const r = Math.hypot(a, b),
      ok = r >= 50 && r <= 550;
    const target = [a, b],
      { xy, axes } = mathPlane(0.23, 100);
    let out = point(340, 215, "#e4edf5", 550 * 0.23) + point(340, 215, "#fafbfd", 50 * 0.23) + axes;
    const q2 = ok
      ? Math.acos(Math.max(-1, Math.min(1, (r * r - 300 ** 2 - 250 ** 2) / (2 * 300 * 250)))) *
        (c ? -1 : 1)
      : 0;
    const q1 = Math.atan2(b, a) - Math.atan2(250 * Math.sin(q2), 300 + 250 * Math.cos(q2));
    if (ok) {
      const elbow = [300 * Math.cos(q1), 300 * Math.sin(q1)];
      out += trace([origin, elbow, target].map(xy), blue, 8) + point(...xy(elbow), orange, 8);
    }
    out +=
      point(340, 215, ink, 7) +
      point(...xy(target), ok ? green : "#d65535", 7) +
      label(140, 105, "每格 100 mm");
    return [
      svg(out),
      ok ? "可达" : "超出工作空间",
      resultLines(
        ["目标距离", fmt(r) + " mm"],
        ["肩角", ok ? fmt(q1 / deg) + "°" : "—"],
        ["肘角", ok ? fmt(q2 / deg) + "°" : "—"],
      ),
      "浅蓝 · 可达域　橙点 · 肘部",
      "切换两组解，目标点保持不动。将 Y 调为 0，沿 X 穿过 50 和 550 mm 两个边界，检查解的数量。",
    ];
  }
  if (n === 5) {
    const t = a * deg,
      s = (a + b) * deg;
    const j1 = [-300 * Math.sin(t) - 250 * Math.sin(s), 300 * Math.cos(t) + 250 * Math.cos(s)];
    const j2 = [-250 * Math.sin(s), 250 * Math.cos(s)];
    const sum = norm(j1) ** 2 + norm(j2) ** 2,
      det = Math.abs(300 * 250 * Math.sin(b * deg));
    const hi = Math.sqrt((sum + Math.sqrt(Math.max(0, sum ** 2 - 4 * det ** 2))) / 2),
      lo = det / hi;
    const gain = lo === 0 ? 0 : lo / (lo ** 2 + c ** 2);
    const { axes, xy } = mathPlane(0.21, 100);
    const ellipse = series(181, (i) =>
      xy(j1.map((v, k) => v * Math.cos(i * 2 * deg) + j2[k] * Math.sin(i * 2 * deg))),
    );
    return [
      svg(
        axes +
          trace(ellipse, blue, 4) +
          segment(...xy([0, 0]), ...xy(j1), orange, 3) +
          point(...xy(j1), orange) +
          mathLabel(122, 102, "\\operatorname{rank}(J)=" + (lo ? 2 : 1)),
      ),
      "单位角速度映射",
      resultLines(["长轴半径", fmt(hi, 2)], ["短轴半径", fmt(lo, 2)], ["短轴逆增益", fmt(gain, 5)]),
      "每格 100 mm/s · 橙色为第一列",
      "把肘角调为 $0^\\circ$，观察椭圆退化成线段。固定肘角 $2^\\circ$，只改变阻尼，比较逆增益。图中单位关节速度为 1 rad/s。",
    ];
  }
  if (n === 6) {
    const speed = (t) => (c ? (a / c) * (1 - Math.exp((-c * t) / b)) : (a * t) / b);
    const line = series(201, (i) => [i / 100, speed(i / 100)]);
    return [
      curves(
        [
          line,
          [
            [0, 0],
            [2, (2 * a) / b],
          ],
        ],
        "时间 (s)",
        "角速度 (rad/s)",
      ),
      "从静止起步",
      resultLines(
        ["初始加速度", fmt(a / b, 2) + " rad/s²"],
        ["2 秒速度", fmt(speed(2), 2) + " rad/s"],
        ["稳态速度", c ? fmt(a / c, 2) + " rad/s" : a ? "无稳态" : "0 rad/s"],
      ),
      "蓝 · 所选阻尼　橙 · 无阻尼",
      "把阻尼降到零，观察速度怎样变化。恢复阻尼，改变惯量，看两秒后是否已接近稳态速度。",
    ];
  }
  if (n === 7) {
    let q = 0,
      v = 0,
      acc = 0,
      peak = 0,
      iae = 0;
    const line = [[0, 0]];
    for (let i = 1; i <= 4000; i++) {
      const e = 1 - q;
      acc += e * 0.001;
      iae += Math.abs(e) * 0.001;
      v += (a * e + c * acc - b * v - 1 - 0.2 * v) * 0.01;
      q += v * 0.001;
      peak = Math.max(peak, q);
      if (i % 10 === 0) line.push([i / 1000, q]);
    }
    return [
      curves(
        [
          line,
          [
            [0, 1],
            [4, 1],
          ],
        ],
        "时间 (s)",
        "关节角 (rad)",
      ),
      "4 秒观察窗",
      resultLines(
        ["超调比例", fmt(100 * Math.max(0, peak - 1)) + "%"],
        ["终点误差", fmt(1 - q, 4) + " rad"],
        ["误差积分", fmt(iae, 3) + " rad·s"],
      ),
      "蓝 · 关节响应　橙 · 目标",
      "本例持续受到 1 N·m 的反向负载。加入积分观察静差变化。调低微分时注意振荡，避免只凭终点误差打分。",
    ];
  }
  if (n === 8) {
    const line = series(241, (i) => {
      const u = i / 240;
      return [
        u * b,
        [
          a * u ** 3 * (10 - 15 * u + 6 * u * u),
          (a / b) * 30 * u * u * (1 - u) ** 2,
          (a / b ** 2) * 60 * u * (1 - u) * (1 - 2 * u),
        ][c],
      ];
    });
    const v = (15 * a) / (8 * b),
      acc = (10 * a) / (Math.sqrt(3) * b * b);
    return [
      curves([line], "时间 (s)", ["位置 (mm)", "速度 (mm/s)", "加速度 (mm/s²)"][c]),
      v <= 200 && acc <= 400 ? "满足两项约束" : "超出约束",
      resultLines(
        ["峰值速度", fmt(v) + " mm/s"],
        ["峰值加速度", fmt(acc) + " mm/s²"],
        [
          "时长下界",
          fmt(Math.max((15 * a) / 1600, Math.sqrt((10 * a) / (400 * Math.sqrt(3)))), 3) + " s",
        ],
      ),
      "五次插值 · 两端静止",
      "给定速度和加速度上限分别为 200 mm/s、400 mm/s²。把时长减半，分别观察两个峰值。",
    ];
  }
  if (n === 9) {
    const v = [((60 + a) * (800 + b)) / 600 - 80 + c, 0.15 * b];
    const { axes, xy, arrow } = mathPlane(9, 2);
    return [
      svg(
        point(340, 215, "#d9eee6", 45) +
          axes +
          arrow(origin, v, orange) +
          point(...xy(v), orange) +
          label(138, 103, "每格 2 mm"),
      ),
      "相对基准点",
      resultLines(
        ["平面偏差", fmt(norm(v), 2) + " mm"],
        ["高度偏差", fmt(-b) + " mm"],
        ["X 一阶余项", fmt((a * b) / 600, 3) + " mm"],
      ),
      "绿色 · 平面 5 mm 容差",
      "默认水平偏差 3 px。叠加外参误差观察是否越界，再增加深度误差，比较一阶预测和精确计算。",
    ];
  }
  const noise = [2, -4, 3, 0, -2, 4, -3, 1, 2, -1, 3, -4, 1, 0, -2, 3, -1, 2, -2, 0];
  let x = 0,
    P = 25,
    sum = 0,
    K;
  const raw = [],
    truth = [];
  const estimates = noise.map((err, i) => {
    const goal = i < 10 ? 0 : c,
      z = goal + err;
    raw.push([i + 1, z]);
    truth.push([i + 1, goal]);
    P += a;
    K = P / (P + b);
    x += K * (z - x);
    P *= 1 - K;
    sum += (x - goal) ** 2;
    return [i + 1, x];
  });
  return [
    curves([estimates, raw, truth], "帧号", "位置 (mm)"),
    "20 帧估计",
    resultLines(
      ["末帧增益", fmt(K, 3)],
      ["末帧估计", fmt(x, 2) + " mm"],
      ["整体 RMSE", fmt(Math.sqrt(sum / 20), 3) + " mm"],
    ),
    "蓝 · 估计　橙 · 观测　绿 · 真值",
    "第 11 帧目标移动。固定真实观测，调高假定的测量方差，观察跳变后的滞后。再把过程方差改小，观察估计是否还跟得上。",
  ];
}
