// Offline eye-in-hand exercise. Positions in mm, angular quantities in radians.
// Rotations map local coordinates into the parent frame. Twists are linear first.
const cameraLab = (() => {
  const fields = [
    ["闭环方法", ["IBVS · 图像误差", "PBVS · 位姿误差"], 0],
    ["回放时间（s）", 0, 4, 0, 0.04],
    ["观察角点", ["A · 左上", "B · 右上", "C · 右下", "D · 左下"], 0],
    ["增益（1/s）", 0.5, 2.5, 1.5, 0.1],
    ["IBVS 深度倍率", 0.5, 1.5, 1, 0.05],
    ["手眼绕 Y 偏差（°）", -10, 10, 0, 1],
    ...[-3, 3, 0, 0, 0, 0, 32].map((initial, i) => [
      `J${i + 1} 初始偏移（°）`,
      i === 6 ? -65 : -10,
      i === 6 ? 65 : 10,
      initial,
      1,
    ]),
  ];
  const dot = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0);
  const scale = (a, s) => a.map((x) => x * s);
  const unit = (a) => scale(a, 1 / norm(a));
  const cross = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a];
  const tr = (R) => [R[0], R[3], R[6], R[1], R[4], R[7], R[2], R[5], R[8]];
  const transform = (T, p) => add(T.p, dot3(T.R, p));
  const times = (T, U) => ({ R: mm(T.R, U.R), p: transform(T, U.p) });
  const inverse = (T) => ({ R: tr(T.R), p: scale(dot3(tr(T.R), T.p), -1) });
  const rotvec = (R) => {
    const a = Math.acos(Math.max(-1, Math.min(1, (R[0] + R[4] + R[8] - 1) / 2)));
    return scale([R[7] - R[5], R[2] - R[6], R[3] - R[1]], a < 1e-6 ? 0.5 : a / (2 * Math.sin(a)));
  };
  // Use the shared Cholesky solver with columns of the design matrix.
  function fit(cols, y, mu) {
    return solveDamped(
      cols.map((a, i) => cols.map((b, j) => dot(a, b) + (i === j ? mu * mu : 0))),
      cols.map((a) => dot(a, y)),
    );
  }
  const columns = (rows) => rows[0].map((_, j) => rows.map((row) => row[j]));
  const mount = (a) => ({
    R: [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)],
    p: [55, 0, -90],
  });
  const tool = (info) => ({ R: info.R, p: info.tcp });
  const target = { R: [1, 0, 0, 0, -1, 0, 0, 0, -1], p: [435, 120, 0] };
  const half = 32,
    focal = 500,
    length = 230,
    h = 0.04;
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  const board = corners.map(([x, y]) => transform(target, [x * half, y * half, 0]));
  const goal = { R: eye, p: [0, 0, length] };
  const desired = corners.map(([x, y]) => [(x * half) / length, (y * half) / length]);
  const pixel = ([x, y]) => [320 + focal * x, 240 + focal * y];
  function observe(q) {
    const state = armState(q, 0),
      E = tool(state.info),
      C = times(E, mount(0)),
      inv = inverse(C);
    const points = board.map((p) => transform(inv, p));
    const xy = points.map(([x, y, z]) => [x / z, y / z]);
    const visible = points.every(
      ([x, y, z]) => z > 0 && Math.abs(x) * focal < 320 * z && Math.abs(y) * focal < 240 * z,
    );
    return { state, E, C, points, xy, visible };
  }
  function interaction([x, y], z) {
    return [
      [-1 / z, 0, x / z, x * y, -1 - x * x, y],
      [0, -1 / z, y / z, 1 + y * y, -x * y, -x],
    ];
  }
  // Calibrated planar pose from 4 ordered correspondences. Fix H33=1,
  // solve in unit-square coordinates and recover metric scale from the half-side.
  function planarPose(xy) {
    const rows = corners.flatMap(([a, b], i) => {
      const [x, y] = xy[i];
      return [
        [a, b, 1, 0, 0, 0, -x * a, -x * b],
        [0, 0, 0, a, b, 1, -y * a, -y * b],
      ];
    });
    const [a, b, c, d, e, f, g, k] = fit(columns(rows), xy.flat(), 1e-8);
    const u = [a, d, g],
      v = [b, e, k],
      r1 = unit(u),
      r2 = unit(sub(v, scale(r1, dot(r1, v))));
    return { R: tr([...r1, ...r2, ...cross(r1, r2)]), p: scale([c, f, 1], (2 * half) / (norm(u) + norm(v))) };
  }
  function cameraColumns(view, X) {
    const offset = dot3(view.E.R, X.p),
      rotation = tr(mm(view.E.R, X.R));
    return view.state.columns.map((col) => {
      const w = col.slice(3);
      return [...dot3(rotation, add(col.slice(0, 3), cross(w, offset))), ...dot3(rotation, w)];
    });
  }
  const normalize = (v) => v.map((x, i) => (i < 3 ? x / length : x));
  const physical = (v) => v.map((x, i) => (i < 3 ? x * length : x));
  function run(mode, gain, ratio, bias, delta) {
    const X = mount(bias * deg);
    let q = poses.above.map((x, i) => x + delta[i] * deg);
    const frames = [];
    let stop = "";
    for (let tick = 0; tick <= 100; tick++) {
      const view = observe(q),
        { xy, points, C, E, visible } = view;
      const err = sub(xy.flat(), desired.flat());
      const rms = (focal * norm(err)) / 2;
      if (!visible) stop = "角点离开画面，停止更新。请减小初始关节偏移。";
      if (q.some((v, j) => v < chain[j][3][0] || v > chain[j][3][1])) stop = "超出示例关节范围，停止更新。";
      const frame = { q, C, xy, rms, points, tcp: E.p, t: tick * h, stop };
      if (stop) {
        frames.push(frame);
        break;
      }
      const P = planarPose(xy),
        difference = times(P, inverse(goal));
      const rotation = rotvec(difference.R);
      const L = xy.flatMap((s, i) => interaction(s, points[i][2] * (mode === 0 ? ratio : 1)));
      const J = cameraColumns(view, X);
      const command =
        mode === 0
          ? fit(
              columns(L).map((v, j) => scale(v, j < 3 ? length : 1)),
              scale(err, -gain),
              0.008,
            )
          : scale(normalize([...difference.p, ...rotation]), gain);
      const rates = fit(J.map(normalize), command, 0.01);
      const factor = Math.min(1, 1 / Math.max(...rates.map(Math.abs)));
      const dq = scale(rates, factor);
      const next = add(q, scale(dq, h));
      const reconstruction = times(times(E, X), P);
      Object.assign(frame, {
        L,
        J,
        dq,
        command: physical(command),
        rotation,
        translation: difference.p,
        calibration: norm(sub(reconstruction.p, target.p)),
        factor,
      });
      frames.push(frame);
      if (next.some((v, j) => v < chain[j][3][0] || v > chain[j][3][1])) {
        frame.stop = "下一步会越过关节限位，保留当前姿态。";
        break;
      }
      q = next;
    }
    return frames;
  }
  let cached;
  function compare(args) {
    const key = args.slice(3, 13).join("/");
    if (cached?.key !== key) {
      const [gain, ratio, bias, ...delta] = args.slice(3, 13);
      cached = { key, runs: [0, 1].map((m) => run(m, gain, ratio, bias, delta)) };
    }
    return cached.runs;
  }

  // Solve AX=XB from two independent relative rotations. Use three extra poses
  // as a held-out board consistency check, not as observations in the solve.
  function calibrate(singleAxis, bias = 0) {
    function sample(j, a) {
      const q = poses.above.slice();
      q[j] += a * deg;
      const view = observe(q);
      if (!view.visible) throw new Error("标定板不可见");
      return { E: view.E, P: planarPose(view.xy) };
    }
    const initial = sample(6, 0);
    const pairs = [sample(6, 18), singleAxis ? sample(6, -12) : sample(5, 7)].map(({ E, P }) => {
      const A = times(inverse(initial.E), E),
        B = times(initial.P, inverse(P));
      return { A, B, a: rotvec(A.R), b: rotvec(B.R) };
    });
    function basis(a, b) {
      const i = unit(a),
        k = unit(cross(a, b));
      return tr([...i, ...cross(k, i), ...k]);
    }
    const [u, v] = pairs;
    const spread = norm(cross(unit(u.a), unit(v.a)));
    if (spread < 1e-6) return { spread, valid: false };
    const R = mm(basis(u.a, v.a), tr(basis(u.b, v.b)));
    const rows = pairs.flatMap(({ A }) =>
      [0, 3, 6].map((i) => sub(A.R.slice(i, i + 3), eye.slice(i, i + 3))),
    );
    const rhs = pairs.flatMap(({ A, B }) => sub(dot3(R, B.p), A.p));
    const p = fit(columns(rows), rhs, 1e-8);
    const X = { R: mm(R, mount(bias * deg).R), p };
    const checks = [sample(6, -20), sample(5, -5), sample(0, 4)];
    const positions = checks.map(({ E, P }) => times(times(E, X), P).p);
    const distances = positions.map((pos) => norm(sub(pos, target.p)));
    return {
      valid: true,
      spread,
      R,
      p,
      distances,
      drift: Math.max(...positions.map((pos) => norm(sub(pos, positions[0])))),
    };
  }
  const names = "ABCD";
  const colors = ["#0d7494", "#c35121"];
  function imagePanel(run, idx, focus, mode) {
    const f = run[idx],
      pixels = f.xy.map(pixel),
      goals = desired.map(pixel);
    const pair = ([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`;
    const lines = pixels
      .map(([u, v], i) => {
        const [x, y] = goals[i];
        const trace = run
          .slice(0, idx + 1)
          .map((s) => pair(pixel(s.xy[i])))
          .join(" ");
        return `<polyline points="${trace}" fill="none" stroke="#8ddacb" stroke-width="3" opacity=".7"/>
        <path d="M${x} ${y}L${u} ${v}" stroke="#ffc085" stroke-dasharray="5 4" stroke-width="2"/>
        <circle cx="${x}" cy="${y}" r="8" stroke="#70f1cb" stroke-width="3" fill="none"/>
        <circle cx="${u}" cy="${v}" r="${focus === i ? 10 : 6}" fill="${focus === i ? "#ff984b" : "#fafbff"}"/>
        <text x="${u + 12}" y="${v - 9}" fill="white" font-size="22">${names[i]}</text><circle data-eye-point="${i}" cx="${u}" cy="${v}" r="19" fill="transparent" style="cursor:pointer"/>`;
      })
      .join("");
    return `<div class="eye-image"><svg viewBox="0 0 640 480" role="img" aria-label="模拟相机图像，实心点为当前角点，绿色圆环为期望位置">
      <defs><pattern id="pixelGrid" patternUnits="userSpaceOnUse" width="40" height="40"><path d="M0 40V0H40" stroke="#314d64" fill="none"/></pattern></defs>
      <rect width="640" height="480" fill="#142e43"/><rect width="640" height="480" fill="url(#pixelGrid)"/>
      <path d="M0 240H640 M320 0V480" stroke="#68859c" stroke-dasharray="5 6"/>
      <polygon points="${goals.map(pair).join(" ")}" fill="none" stroke="#70f1cb" stroke-width="2" stroke-dasharray="7 6"/>
      <polygon points="${pixels.map(pair).join(" ")}" fill="#ffffff12" stroke="#f6f9ff" stroke-width="2"/>
      ${lines}
      <g font-size="21" fill="#c3d9ea"><text x="20" y="34">${mode ? "PBVS" : "IBVS"} · ${f.t.toFixed(2)} s</text><text x="620" y="34" text-anchor="end">640 × 480</text><text x="18" y="460">u →　 v ↓</text><text x="620" y="460" text-anchor="end">${f.rms.toFixed(2)} px</text></g></svg></div>`;
  }
  function curves(runs, idx, mode) {
    const high = Math.max(1, Math.ceil(Math.max(...runs.flatMap((r) => r.map((f) => f.rms)))));
    const x = (i) => 48 + 5.5 * i,
      y = (n) => 137 - (114 * n) / high;
    return `<div class="eye-curves"><strong>四角像素误差 · RMS</strong>
     <div>${runs.map((r, i) => `<span style="color:${colors[i]}">${i ? "PBVS" : "IBVS"}　${r[Math.min(idx, r.length - 1)].rms.toFixed(2)} px${idx >= r.length ? "（停止）" : ""}</span>`).join("")}</div>
     <svg viewBox="0 0 620 171" role="img" aria-label="四秒内两种控制的像素均方根误差">
     <path d="M48 23H598 M48 137H598" stroke="#b8cad7"/>
     <g font-size="16" fill="#496277"><text x="40" y="28" text-anchor="end">${high}</text><text x="40" y="140" text-anchor="end">0</text>
     ${[0, 1, 2, 3, 4].map((t) => `<text x="${x(t * 25)}" y="160" text-anchor="middle">${t}s</text>`).join("")}</g>
     ${runs.map((r, i) => `<polyline points="${r.map((f, k) => x(k) + "," + y(f.rms).toFixed(2)).join(" ")}" fill="none" stroke="${colors[i]}" stroke-width="${i === mode ? 3.5 : 2.4}" ${i ? 'stroke-dasharray="7 5"' : ""}/>`).join("")}
     <path d="M${x(idx)} 16V137" stroke="#667c8e" stroke-dasharray="4 4"/>
     <circle cx="${x(idx)}" cy="${y(runs[mode][idx].rms)}" r="5" fill="${colors[mode]}"/></svg></div>`;
  }
  function panel(labels) {
    return `<div class="deep-fields control-play">${labels.slice(0, 2).join("")}<button type="button" data-replay>从头播放</button></div>
    <div class="control-stage eye-stage">
      <div class="path-view" tabindex="0" role="group" aria-label="Rizon 4 腕部相机与标定板，拖动或按方向键旋转视角，Home 恢复"><canvas></canvas><canvas></canvas><canvas></canvas></div>
      <div class="control-plots"></div></div>
    <div class="contact-key">拖动机械臂视图旋转观察，点击画面角点切换矩阵。<br>蓝点 · 光心　紫线 · 光心轨迹　实心点 · 当前角点　绿圈 · 目标角点</div>
    <div class="deep-fields contact-settings">${labels.slice(2, 6).join("")}</div>
    <details class="eye-joints"><summary>调整七个关节的起始姿态</summary><div class="deep-fields contact-settings">${labels.slice(6, 13).join("")}</div></details>
    <div class="eye-cases"><button data-eye-case="0">深度低估一半</button><button data-eye-case="1">手眼偏转 5°</button><button data-eye-case="2">增大腕部转角</button></div>
    <div class="eye-calib">${labels[13]}</div><div class="eye-validation"></div>`;
  }
  fields.push(["手眼采样", ["两根不同旋转轴", "只转 J7（退化）"], 0]);
  const vector = (v) => v.map((x) => fmt(x, 3)).join(",");
  function result(args, metrics, formula, preview) {
    const [mode, time, focus, , ratio, bias] = args;
    const runs = compare(args),
      run = runs[mode],
      idx = Math.min(run.length - 1, Math.round(time / h)),
      f = run[idx];
    const marks = { camera: f.C.p, board, focus, path: run.slice(0, idx + 1).map((a) => a.C.p) };
    const plots = imagePanel(run, idx, focus, mode);
    const stats = curves(runs, idx, mode);
    const [u, v] = pixel(f.xy[focus]),
      [x, y] = f.xy[focus],
      Z = f.points[focus][2];
    const cal = calibrate(args[13] === 1, bias);
    const calInfo = cal.valid
      ? `<p>用三组姿态解算相机相对 TCP 的位姿，再向解出的旋转注入 ${bias}° 偏差。下方显示三次独立观测中板中心相对基准的偏差。</p>` +
        formula(String.raw`{}^Et_C=(${vector(cal.p)})^\top\,\mathrm{mm}`) +
        metrics(
          ["留出姿态 1", fmt(cal.distances[0], 2) + " mm"],
          ["留出姿态 2", fmt(cal.distances[1], 2) + " mm"],
          ["留出姿态 3", fmt(cal.distances[2], 2) + " mm"],
        )
      : '<p class="eye-warning">两次相对旋转共轴，沿该轴的平移无法辨识。标定解已拒绝，主实验继续使用独立的教学外参。请切回两根不同旋转轴。</p>';
    if (f.stop)
      return {
        q: f.q,
        marks,
        plots,
        calInfo,
        html: `<p class="eye-warning">${f.t.toFixed(2)} s · ${f.stop}</p>` + stats,
      };
    const rows = f.L.slice(2 * focus, 2 * focus + 2);
    const imageRows = rows.map((row) => f.J.map((col) => focal * dot(row, col)));
    const pixelRate = imageRows.map((r) => dot(r, f.dq));
    const mat = (rows) =>
      String.raw`\begin{bmatrix}${rows.map((row) => row.map((v) => fmt(v, 5)).join("&")).join("\\\\")}\end{bmatrix}`;
    const label = names[focus];
    const liveError =
      mode === 0
        ? formula(String.raw`e_{${label}}= (${vector(sub(f.xy[focus], desired[focus]))})^\top`)
        : formula(String.raw`t_e=(${vector(f.translation)})^\top\,\mathrm{mm}`) +
          formula(String.raw`\phi=(${vector(f.rotation)})^\top\,\mathrm{rad}`);

    const html =
      metrics(
        ["四角 RMS", f.rms.toFixed(2) + " px"],
        ["相机位置误差", fmt(norm(f.translation), 2) + " mm"],
        ["朝向误差", fmt(norm(f.rotation) / deg, 2) + "°"],
        ["板中心重建误差", fmt(f.calibration, 2) + " mm"],
      ) +
      stats +
      `<p>${mode ? "PBVS 从四角恢复相对位姿。下方图像雅可比只用于检查光流，不参与本次控制求解。" : "IBVS 直接使用四角残差。位姿误差仅供对照，交互矩阵按深度倍率更新。"}${f.factor < 1 ? "当前触发教学轴速缩放。" : ""}</p>` +
      liveError +
      `<h4>角点 ${label} · 从光流到七轴</h4>` +
      formula(
        String.raw`(u,v)=(${fmt(u, 2)},${fmt(v, 2)})\,\mathrm{px},\quad (x,y)=(${fmt(x, 4)},${fmt(y, 4)})`,
      ) +
      formula(
        String.raw`Z=${fmt(Z, 2)}\,\mathrm{mm},\qquad Z_L=${fmt(Z * (mode ? 1 : ratio), 2)}\,\mathrm{mm}`,
      ) +
      formula(String.raw`L_{${label}}=${mat(rows)}`) +
      formula(String.raw`J_{${label},\rm px}=${mat(imageRows)}`) +
      formula(String.raw`(\dot u,\dot v)_{\rm pred}=(${vector(pixelRate)})\,\mathrm{px/s}`) +
      `<p>第一张矩阵按相机的三个平移、三个转动排列，第二张的七列依次对应 J1 至 J7。预测光流使用本拍求得的关节速度与估计外参。</p>` +
      formula(String.raw`{}^Cv_{\rm cmd}=(${vector(f.command.slice(0, 3))})^\top\,\mathrm{mm/s}`) +
      formula(String.raw`{}^C\omega_{\rm cmd}=(${vector(f.command.slice(3))})^\top\,\mathrm{rad/s}`) +
      formula(String.raw`{}^Bp_E=(${vector(f.tcp)})^\top\,\mathrm{mm}`) +
      `<div class="contact-key">当前关节角与本拍角速度（°/s）</div><div class="motion-joints">${f.q.map((v, j) => `<span>J${j + 1}<b>${fmt(v / deg, 1)}°</b><b>${fmt(f.dq[j] / deg, 2)}</b></span>`).join("")}</div>` +
      preview;
    return { q: f.q, marks, plots, html, calInfo };
  }
  return {
    fields,
    observe,
    interaction,
    planarPose,
    cameraColumns,
    mount,
    calibrate,
    run,
    compare,
    panel,
    result,
  };
})();
