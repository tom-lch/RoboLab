// Deterministic planar tracking exercise, millimetres and seconds. No robot I/O.
const beltPick = (() => {
  const fields = [
    ["带线工况", ["匀速", "持续加速", "工件滑移", "计数断流", "夹具无反馈"], 0],
    ["回放时间（s）", 0, 2, 1.7, 0.01],
    ["延迟补偿", ["不补偿", "补偿一次", "重复补偿"], 1],
    ["初始带速（mm/s）", 40, 100, 80, 5],
    ["采样到生效（ms）", 20, 120, 40, 10],
    ["测速窗口（ms）", 20, 160, 80, 20],
    ["实际带向（°）", -12, 12, 0, 1],
    ["标定偏差（°）", -3, 3, 0, 0.5],
    ["速度前馈（%）", 0, 100, 100, 5],
    ["夹紧等待（ms）", 50, 200, 100, 10],
    ["起始距出口（mm）", 160, 330, 285, 5],
  ];
  const examples = [
    ["编码器跨零", { 1: 0.13 }],
    ["漏补 40 ms", { 1: 1.5, 2: 0 }],
    ["偏转 2°", { 1: 1.5, 7: 2 }],
    ["关闭前馈", { 1: 0.85, 8: 0 }],
    ["加速与长窗口", { 0: 1, 4: 120, 5: 160 }],
    ["夹紧超出窗口", { 1: 0.85, 9: 200, 10: 230 }],
  ];
  const pitch = 0.05,
    dt = 0.01,
    modulus = 4096,
    gain = 12;
  const blend = (u) => smoothProgress(Math.min(1, Math.max(0, u)));
  function approach(i, v) {
    const u = Math.min(1, i / 75);
    return -45 * (1 - blend(u)) - 0.75 * v * (u - 6 * u ** 3 + 8 * u ** 4 - 3 * u ** 5);
  }

  function simulate([mode, , mult, speed, delay, windowMs, , bias, ff, wait, exit]) {
    const lag = delay / 10,
      width = windowMs / 10,
      close = 140 + wait / 10;
    const a = mode === 1 ? 20 : 0;
    const H = delay / 1000,
      W = windowMs / 1000;
    const position = (t) => speed * t + (a * t * t) / 2;
    const raw = (i) => (3960 + Math.round(position(i * dt) / pitch) + modulus) % modulus;
    const history = new Map([[0, 0]]);
    // Pre-roll for a speed window that already exists at the exposure anchor.
    for (let i = -1; i >= -lag - width; --i)
      history.set(i, history.get(i + 1) - countDelta(raw(i + 1), raw(i), modulus));
    for (let i = 1; i <= 200; ++i)
      history.set(i, history.get(i - 1) + countDelta(raw(i), raw(i - 1), modulus));

    const frames = [];
    let s = -45,
      h = 85,
      stable = 0,
      issued = false,
      held = null,
      stop = "",
      worst = 0;
    const c = Math.cos(bias * deg),
      b = Math.sin(bias * deg);
    for (let i = 0; i <= 200; ++i) {
      const t = i * dt,
        k = i - lag;
      const belt = position(t);
      const truth = belt + (mode === 2 ? 8 * blend((i - 90) / 30) : 0);
      // Only the encoder history and simulated TCP feedback reach the controller.
      if (!stop && mode === 3 && i === 103) stop = "计数断流，撤销跟随许可";
      const active = !stop;
      const count = history.get(k),
        diff = count - history.get(k - width);
      const v = (pitch * diff) / W;
      const ref = pitch * count + mult * v * H;
      const r = approach(i, speed);
      const e = s - ref - r;
      const dr = (approach(i + 1, speed) - r) / dt;
      const u = (ff / 100) * v + dr - gain * e;
      const dv = u - v;
      const margin = exit - ref - 140 * Math.max(0, (close + 40 - i) * dt) - 10;
      if (active) {
        stable = i >= 75 && Math.abs(s - ref) <= 1 && Math.abs(dv) <= 5 ? stable + 1 : 0;
        if (i >= 85 && i <= close + 40 && margin < -1e-8) stop = "退出距离不足，无法覆盖夹紧与抬升";
        else if (i >= 85 && i <= close && stable < 11) stop = "位置或速度未持续同步，禁止抓取";
        if (!stop) {
          h = 85 * (1 - blend((i - 85) / 50) + blend((i - close) / 40));
          if (i === 140) issued = true;
        }
      }
      // The hidden object position drives synthetic gripper feedback, never the decision to close.
      const along = s * c - truth,
        across = s * b;
      const distance = Math.hypot(along, across);
      if (issued && !stop && i <= close) {
        worst = Math.max(worst, distance);
        if (i === close) {
          if (mode === 4) stop = "夹具反馈超时，持料未知，禁止重发";
          else if (worst > 2) stop = "抓空，夹紧期间超出 2 mm 捕获半径";
          else held = { along, across };
        }
      }
      const object = held ? [s * c - held.along, s * b - held.across, h] : [truth, 0, 0];
      const stage = stop
        ? "中止"
        : i < 75
          ? "追赶"
          : i < 85
            ? "同步复核"
            : i < 135
              ? "随带下降"
              : i < 140
                ? "接触等待"
                : i < close
                  ? "夹紧中"
                  : i < close + 40
                    ? "带件抬升"
                    : "已到脱离高度";
      frames.push({
        t,
        k,
        belt,
        truth,
        object,
        s,
        h,
        r,
        dr,
        e,
        along,
        across,
        distance,
        held,
        stop,
        stage,
        issued,
        stable,
        worst,
        close,
        active,
        count,
        diff,
        v,
        ref,
        dv,
        u,
        margin,
        raw: raw(k),
        prev: raw(k - 1),
      });
      if (!stop) s += u * dt;
    }
    return frames;
  }

  function pose(f, angle, bias) {
    const point = lineFrame(angle);
    const tcp = lineFrame(angle + bias)(f.s, 0, 45 + f.h);
    const seed = mix(poses.above, poses.end, Math.min(1, Math.max(0, (f.s + 30) / 240)));
    const q = solveDownward(seed, tcp);
    const [s, d, h] = f.object;
    // The non-rotating part stays aligned with the jaws in base XY, even on an angled line.
    const center = point(s, d, 45 + h);
    const face = (z) =>
      [
        [-22, -22],
        [22, -22],
        [22, 22],
        [-22, 22],
      ].map(([x, y]) => [center[0] + x, center[1] + y, z + h]);
    const marks = beltSurface(point, f.belt);
    return {
      q,
      tcp,
      marks: {
        ...marks,
        jawGap: f.issued ? 56 - 12 * blend((f.t * 100 - 140) / (f.close - 140)) : 56,
        tray: face(57),
        bottom: face(20),
        point: center,
        direction: [point(-60, -61, 22), point(40, -61, 22)],
        aim: f.active ? lineFrame(angle + bias)(f.ref) : null,
        shadow: point(f.truth, 0, 20),
      },
    };
  }

  function panel(labels) {
    return `<div class="deep-fields control-play">${labels.slice(0, 2).join("")}<button type="button" data-replay>从头播放</button></div>
      <div class="line-state"></div>
      <div class="pick-views"><button type="button" data-zoom aria-pressed="false">抓取近景</button><button type="button" data-axes aria-pressed="false">关节坐标系</button></div>
      <div class="control-stage pick-stage">
        <div class="path-view" tabindex="0" role="group" aria-label="Rizon 4 皮带抓取，拖动或方向键旋转，Home 复位"><canvas></canvas><canvas></canvas><canvas></canvas></div>
        <div class="control-plots"></div>
      </div>
      <div class="contact-key">拖动模型可旋转视角　·　青色工件　橙色 TCP　紫圈预测点　蓝箭头带向</div>
      <div class="eye-cases">${examples.map(([label], i) => `<button type="button" data-pick-case="${i}">${label}</button>`).join("")}</div>
      <div class="deep-fields contact-settings">${labels.slice(2).join("")}</div>`;
  }

  function plots(frames, f, bias) {
    const scale = 54 / Math.max(4, f.distance, f.active ? Math.abs(f.ref - f.truth) : 0);
    const x = (d) => 96 + d * scale,
      y = (d) => 80 - d * scale;
    const plot = `<div><b>俯视误差 · ${fmt(f.distance, 2)} mm</b>
    <svg viewBox="0 0 390 156" role="img" aria-label="相对自由带移工件的纵横偏差，绿色圆为两毫米捕获范围">
      <path d="M23 80H174 M96 14V146" stroke="#b4c9d6" stroke-dasharray="4 3"/>
      <circle cx="96" cy="80" r="${2 * scale}" fill="#d5f5eb" stroke="#14927e"/>
      <circle cx="96" cy="80" r="3" fill="#008474"/>
      <path d="M96 80L${x(f.along)} ${y(f.across)}" stroke="#d45417" stroke-width="2"/>
      <circle cx="${x(f.along)}" cy="${y(f.across)}" r="5" fill="#e96218"/>
      ${f.active ? `<circle cx="${x(f.ref * Math.cos(bias * deg) - f.truth)}" cy="${y(f.ref * Math.sin(bias * deg))}" r="8" fill="none" stroke="#7942aa" stroke-width="2"/>` : ""}
      <g font-size="16" fill="#345069"><text x="194" y="40">向右 · 沿带 ${fmt(f.along, 2)} mm</text>
      <text x="194" y="76">向上 · 横带 ${fmt(f.across, 2)} mm</text>
      <text x="194" y="112" fill="#00725f">绿圈 · 半径 2 mm</text></g>
    </svg></div>`;
    const valid = frames.filter((p) => p.active);
    const high = Math.ceil(Math.max(...valid.map((p) => Math.max(p.u, p.v))) / 50) * 50;
    const low = Math.min(0, ...valid.map((p) => p.u));
    const px = (t) => 36 + 169 * t,
      py = (v) => 127 - (102 * (v - low)) / (high - low);
    const curve = (key, color) =>
      `<polyline fill="none" stroke="${color}" stroke-width="3" points="${valid.map((p) => px(p.t).toFixed(1) + "," + py(p[key]).toFixed(1)).join(" ")}"/>`;
    return (
      plot +
      `<div><b>沿估计带向速度 · mm/s</b>
    <svg viewBox="0 0 390 165" role="img" aria-label="橙线为 TCP 速度，青线为编码器估速，浅黄为夹紧等待">
      <rect x="${px(1.4)}" y="20" width="${px(f.close * dt) - px(1.4)}" height="107" fill="#ffecc5"/>
      <path d="M36 25H374 M36 ${py(0)}H374" stroke="#bbcdd9"/>
      ${curve("u", "#d45417")}${curve("v", "#008474")}
      <path d="M${px(f.t)} 18V130" stroke="#334e64" stroke-dasharray="4 3"/>
      <g fill="#445d71" font-size="15"><text x="2" y="29">${high}</text><text x="25" y="148">0</text><text x="152" y="148">0.75</text>
      <text x="261" y="148">1.4</text><text x="350" y="148">2 s</text>
      <text x="172" y="15" fill="#bb4e19">TCP ${f.active ? fmt(f.u, 1) : "—"}</text><text x="285" y="15" fill="#00725f">估速 ${f.active ? fmt(f.v, 1) : "—"}</text></g>
    </svg></div>`
    );
  }

  function result(args, metrics, formula, preview) {
    const [, time, mult, , delay, windowMs, angle, bias, ff] = args;
    const frames = simulate(args),
      f = frames[Math.round(time * 100)];
    const { q, tcp, marks } = pose(f, angle, bias);
    const grip = f.held ? "持料已确认" : f.issued ? (f.stop ? "未确认持料" : "等待夹具反馈") : "未请求夹紧";
    const stopped = frames.find((p) => p.stop);
    const status =
      `<b>${f.stage}</b><span>${grip} · 高度 ${fmt(f.h, 1)} mm</span>` +
      (f.stop ? `<strong>${stopped.t.toFixed(2)} s · ${f.stop}。冻结工具，工件继续随带。</strong>` : "");
    const p = f.active ? f : stopped.active ? stopped : frames[frames.indexOf(stopped) - 1];
    const data = metrics(
      ["原码变化", `${p.prev} → ${p.raw}`],
      ["累计计数", p.count],
      ["同步连续时长", Math.max(0, p.stable - 1) * 10 + " ms"],
      ["退出余量", fmt(p.margin, 1) + " mm"],
    );
    const math =
      formula(
        String.raw`\hat v=\frac{0.05\times ${p.diff}}{${windowMs / 1000}}\approx ${fmt(p.v, 3)}\ \mathrm{mm/s}`,
      ) +
      formula(
        String.raw`\hat s=0.05(${p.count})+${mult}\times ${fmt(p.v, 3)}\times ${delay / 1000}\approx ${fmt(p.ref, 3)}\ \mathrm{mm}`,
      ) +
      formula(
        String.raw`u=${ff / 100}\hat v+(${fmt(p.dr, 2)})-12(${fmt(p.e, 3)})\approx ${fmt(p.u, 2)}\ \mathrm{mm/s}`,
      ) +
      formula(
        String.raw`{}^Bp_{\rm TCP}=\begin{bmatrix}395\\90\\45\end{bmatrix}+${fmt(f.s, 2)}\begin{bmatrix}\sin ${angle + bias}^\circ\\-\cos ${angle + bias}^\circ\\0\end{bmatrix}+\begin{bmatrix}0\\0\\${fmt(f.h, 1)}\end{bmatrix}\approx\begin{bmatrix}${tcp.map((n) => fmt(n, 2)).join("\\\\")}\end{bmatrix}\ \mathrm{mm}`,
      );
    return {
      q,
      marks,
      status,
      frame: f,
      plots: plots(frames, f, bias),
      html:
        metrics(
          ["TCP 减预测点", f.active ? fmt(f.s - f.ref, 2) + " mm" : "已中止"],
          ["速度差", f.active ? fmt(f.dv, 2) + " mm/s" : "已中止"],
          ["夹紧期最大偏差", f.issued ? fmt(f.worst, 2) + " mm" : "尚未夹紧"],
          ["工件抬高", fmt(f.object[2], 1) + " mm"],
        ) +
        `<p>俯视图以工件若继续随带的位置为原点，夹起后仍保留这个对照。黄区是计划夹紧时间。捕获范围只用于模拟工具反馈。${f.stop ? "中止后只显示最后可用的估计，冻结姿态不代表真机制动。" : ""}</p>
        <h4>${p.t.toFixed(2)} s · 计数、预测与控制</h4>` +
        data +
        math +
        `<div class="motion-joints">${q.map((v, j) => `<span>J${j + 1}<b>${fmt(v / deg, 1)}°</b></span>`).join("")}</div>` +
        preview,
    };
  }
  return { fields, examples, panel, simulate, pose, result };
})();
