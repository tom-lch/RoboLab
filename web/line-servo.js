// Synthetic one-dimensional line replay. Coordinates are mm, times are s.
// Ground truth is only used for sensor generation and grading, never for permission.
const lineLabs = {
  belt: {
    title: "Rizon 4 · 追上一只移动的盒子",
    hint: "看青色盒位与橙色 TCP 如何会合。把时间拖到 1.40 s，再切换重复补偿或滑移，对比控制器看到的误差和仿真真值。",
    fields: [
      ["编码器工况", ["匀速随动", "减速、停带、再启动", "重复补偿（反例）", "计数中断", "盒相对皮带滑移"], 0],
      ["回放时间（s）", 0, 1.9, 1.4, 0.01],
      ["运行带速（mm/s）", 40, 120, 80, 5],
      ["采样到生效（ms）", 20, 120, 40, 10],
      ["带向偏角（°）", -15, 15, 0, 1],
      ["距出口（起始 mm）", 140, 320, 260, 5],
    ],
  },
  vision: {
    title: "Rizon 4 · 轮廓消失之后",
    hint: "先看停带时的 1.30 s，再拖到 1.65 s 和 1.75 s，比较第一帧重现和估速重新就绪。试着缩短遮挡预算或切断带速数据。",
    fields: [
      [
        "视觉工况",
        [
          "连续可见",
          "遮挡与停带重启",
          "遮挡中带速断流",
          "原盒关联歧义",
          "视觉与带速冲突",
          "释放结果未知",
          "主计划未交权",
        ],
        1,
      ],
      ["回放时间（s）", 0, 1.9, 1.3, 0.01],
      ["运行带速（mm/s）", 40, 120, 80, 5],
      ["曝光到当前（ms）", 10, 100, 50, 10],
      ["遮挡预算（s）", 0.3, 1.6, 1.3, 0.05],
      ["距出口（起始 mm）", 140, 320, 260, 5],
    ],
  },
};

function countDelta(now, previous, modulus) {
  const d = (((now - previous) % modulus) + modulus) % modulus;
  if (2 * d === modulus) return null;
  return 2 * d > modulus ? d - modulus : d;
}

// A trapezoidal velocity profile. Integrating the two linear ramps is exact on this time grid.
function lineVelocity(t, speed, stop) {
  if (!stop) return speed;
  return speed * Math.min(1, Math.max(0, (1.1 - t) / 0.2, (t - 1.4) / 0.2));
}
function lineReplay(id, [scenario, , speed, delay, setting, limit]) {
  const visual = id === "vision",
    stop = scenario === 1;
  const delayTicks = delay / 10,
    pitch = 0.05,
    period = 4096;
  const occluded = visual && (scenario === 1 || scenario === 2);
  const broken = visual ? scenario === 2 : scenario === 3;
  const samples = [],
    history = new Map(),
    observations = [];
  let position = 0,
    count = 0,
    raw = 3960,
    lastReal = null,
    rejected = "",
    issued = false,
    confirmed = false;
  // Both histories include a pre-roll. The visual estimator starts afresh at handover.
  for (let i = -24; i <= 190; i++) {
    const v = lineVelocity(i / 100, speed, stop);
    if (i === -24) position = (i * speed) / 100;
    else position += (history.get(i - 1).v + v) / 200;
    const next = (3960 + Math.round(position / pitch) + period) % period;
    count = i === -24 ? Math.round(position / pitch) : count + countDelta(next, raw, period);
    raw = next;
    const slip = !visual && scenario === 4 ? 8 * smoothProgress(Math.min(1, Math.max(0, (i - 90) / 30))) : 0;
    history.set(i, { position, v, raw, count, truth: position + slip });
  }

  let previousRef = -45,
    previousHeight = 85;
  for (let i = 0; i <= 190; i++) {
    const t = i / 100,
      actual = history.get(i);
    if (rejected) {
      // Keep the first failure snapshot. Only the synthetic scene continues moving.
      samples.push({
        ...samples.at(-1),
        t,
        truth: actual.truth,
        beltPosition: actual.position,
        error: previousRef - actual.truth,
      });
      continue;
    }
    const sensor = i - delayTicks,
      belt = history.get(sensor);
    const observedCount = belt.count;
    const beltSpeed = ((observedCount - history.get(sensor - 8).count) * pitch) / 0.08;
    const ahead = (beltSpeed * delay) / 1000;
    const predicted = observedCount * pitch + ahead;
    let reference = predicted,
      velocity = beltSpeed,
      source = "计数预测";
    let reason = "",
      anchorAge = 0;
    const lost = broken && i >= 103;
    if (!visual && scenario === 2) {
      reference += ahead;
      source = "错误叠加";
    }
    if (visual) {
      const ambiguous = scenario === 3;
      const missing = occluded && sensor >= 80 && sensor < 160;
      if (sensor >= 0 && sensor % 5 === 0 && !missing && !ambiguous && scenario !== 6) {
        // Every exposure contributes at most once. No inferred point is a camera frame.
        const obs = {
          tick: sensor,
          point: history.get(sensor).truth + (scenario === 4 ? (40 * sensor) / 100 : 0),
        };
        if (lastReal && sensor - lastReal.tick > 5) observations.length = 0;
        lastReal = obs;
        observations.push(obs);
        if (observations.length > 3) observations.shift();
      }
      const ready = !missing && observations.length === 3;
      if (scenario === 6) reason = "主计划未结束，未取得控制权";
      else if (ambiguous) reason = "候选盒有歧义，未锁定原盒";
      if (ready) {
        const [a, , b] = observations;
        velocity = (100 * (b.point - a.point)) / (b.tick - a.tick);
        reference = b.point + (velocity * (i - b.tick)) / 100;
        source = "真实视觉";
        const beltMean =
          (100 * (history.get(b.tick).position - history.get(a.tick).position)) / (b.tick - a.tick);
        if (Math.abs(velocity - beltMean) > 20) reason = "同窗速度冲突，停止采用视觉";
        const prior = samples.at(-1);
        if (prior?.anchorAge && Math.abs(reference - (prior.reference + prior.velocity / 100)) > 2)
          reason = "恢复位置不连续，复核原盒";
      } else if (occluded && sensor >= 80 && lastReal) {
        // During re-acquisition, keep the pre-occlusion anchor until a fresh window is complete.
        const anchor = observations.length === 3 ? lastReal : samples.at(-1).anchor;
        anchorAge = (i - anchor.tick) / 100;
        reference = anchor.point + actual.position - history.get(anchor.tick).position;
        velocity = actual.v;
        source = missing ? "皮带续跟" : "重新预热";
        if (anchorAge > setting || (i < 140 && (190 - anchor.tick) / 100 > setting))
          reason = "遮挡预算不足以覆盖释放与脱离";
      } else {
        reference = 0;
        velocity = 0;
        source = "视觉预热";
      }
    }
    if (lost) reason = visual ? "带速历史中断，禁止按零速处理" : "计数断流，位移基准失效";

    // A rest-to-moving quintic with matched endpoint velocity; pause at the observation pose during warm-up.
    const launch = visual ? 0.2 : 0,
      duration = 0.75 - launch;
    const u = Math.min(1, Math.max(0, (t - launch) / duration));
    const g = u - 6 * u ** 3 + 8 * u ** 4 - 3 * u ** 5;
    const relative = (-45 - speed * launch) * (1 - smoothProgress(u)) - speed * duration * g;
    const tcp = t < launch ? -45 : reference + relative;
    const height =
      85 *
      (1 -
        smoothProgress(Math.min(1, Math.max(0, (t - 0.85) / 0.5))) +
        smoothProgress(Math.min(1, Math.max(0, (t - 1.5) / 0.4))));
    const clearance = limit - reference - 120 * (1.9 - t) - 10;
    if (i >= 85 && clearance < -1e-8 && !reason) reason = "窗口不足，无法预留抬升与退出距离";
    if (i === 150 && visual && scenario === 5) reason = "释放反馈未知，保留轮次且不重放";
    rejected = reason;
    if (!rejected) {
      previousRef = tcp;
      previousHeight = height;
      if (i === 140) issued = true;
      if (i === 150 && issued) confirmed = true;
    }
    const stage =
      i < launch * 100
        ? "接管预热"
        : i < 75
          ? "追赶"
          : i < 85
            ? "同速复核"
            : i < 135
              ? "随线下降"
              : i < 140
                ? "对齐确认"
                : i < 150
                  ? "等待反馈"
                  : i < 190
                    ? "随线抬升"
                    : "脱离高度";
    const anchor = visual && source === "真实视觉" ? lastReal : samples.at(-1)?.anchor;
    samples.push({
      t,
      truth: actual.truth,
      count: observedCount,
      rawSample: belt.raw,
      beltPosition: actual.position,
      reference: rejected || source === "视觉预热" ? null : reference,
      velocity: rejected || source === "视觉预热" ? null : velocity,
      source: lost ? "数据中断" : rejected ? "禁止推进" : source,
      realFrames: anchorAge && observations.length === 3 ? 0 : observations.length,
      lastReal,
      anchor,
      anchorAge,
      ahead,
      clearance,
      tcp: previousRef,
      height: previousHeight,
      stage: rejected ? "中止回放" : stage,
      rejected,
      abortedAt: rejected ? t : null,
      issued,
      confirmed,
      error: previousRef - actual.truth,
    });
  }
  return samples;
}

function lineFrame(angle) {
  const s = Math.sin(angle * deg),
    c = Math.cos(angle * deg);
  return (d, lateral = 0, z = 45) => [395 + s * d + c * lateral, 90 - c * d + s * lateral, z];
}

function beltSurface(point, distance) {
  const rectangle = (a, b, w, z) => [point(a, -w, z), point(b, -w, z), point(b, w, z), point(a, w, z)];
  return {
    conveyor: rectangle(-75, 285, 74, 20),
    slats: Array.from({ length: 12 }, (_, i) => -75 + (distance % 30) + 30 * i).map((d) => [
      point(d, -74, 20),
      point(d, 74, 20),
    ]),
  };
}

function linePose(f, angle) {
  const point = lineFrame(angle);
  const tcp = point(f.tcp, 0, 45 + f.height);
  const seed = mix(poses.above, poses.end, Math.min(1, Math.max(0, (f.tcp + 30) / 240)));
  return {
    q: solveDownward(seed, tcp),
    tcp,
    marks: {
      ...beltSurface(point, f.beltPosition),
      tray: [
        point(f.truth - 32, -43),
        point(f.truth + 32, -43),
        point(f.truth + 32, 43),
        point(f.truth - 32, 43),
      ],
      point: point(f.truth),
    },
  };
}

function linePanel(fields) {
  return `<div class="deep-fields control-play">${fields.slice(0, 2).join("")}<button type="button" data-replay>从头播放</button></div>
    <div class="line-state" aria-live="off"></div>
    <div class="control-stage">
      <div class="path-view" role="img" aria-label="七轴机械臂与移动料盒，青色为盒，橙点为工具，虚线表示两者偏差"><canvas></canvas><canvas></canvas><canvas></canvas></div>
      <div class="control-plots"></div>
    </div>
    <div class="contact-key">青色 · 仿真盒位　橙色 · TCP　紫色虚线 · 控制参考</div>
    <div class="deep-fields contact-settings">${fields.slice(2).join("")}</div>`;
}

function lineChart(series, idx, vertical) {
  const keys = vertical ? ["height"] : ["truth", "tcp", "reference"];
  const lo = vertical ? 0 : -50,
    hi = vertical
      ? 90
      : Math.ceil(Math.max(...series.flatMap((f) => [f.truth, f.tcp, f.reference ?? 0])) / 20) * 20;
  const x = (i) => 44 + 1.88 * i,
    y = (n) => 138 - (108 * (n - lo)) / (hi - lo);
  const colors = { truth: "#008474", tcp: "#d45417", reference: "#7942aa", height: "#d45417" };
  const label = vertical ? "工具相对高度" : "沿带位置";
  const points = keys
    .map((k) => {
      const seq = series.filter((f) => f[k] !== null);
      return `<polyline fill="none" stroke="${colors[k]}" stroke-width="${k === "truth" ? 5 : 2.5}" ${k === "reference" ? 'stroke-dasharray="5 5"' : ""} points="${seq.map((f) => x(f.t * 100).toFixed(1) + "," + y(f[k]).toFixed(1)).join(" ")}"/>`;
    })
    .join("");
  const f = series[idx],
    value = vertical ? f.height : f.tcp;
  return `<div><b>${label} · ${value.toFixed(1)} mm</b>
  <svg viewBox="0 0 420 170" role="img" aria-label="${label}随时间变化">
  <rect x="${x(85)}" y="22" width="${x(150) - x(85)}" height="116" fill="#fff1d6"/>
  <g fill="#546b81" font-size="14">
  ${[hi, lo].map((n) => `<path d="M44 ${y(n)}H402" stroke="#cedde5"/><text x="39" y="${y(n) + 5}" text-anchor="end">${n}</text>`).join("")}
  <text x="44" y="157">0</text><text x="${x(85)}" y="157" text-anchor="middle">0.85</text><text x="${x(150)}" y="157" text-anchor="middle">1.50</text><text x="402" y="157" text-anchor="end">1.90 s</text></g>
  ${points}<path d="M${x(idx)} 16V138" stroke="#203952" stroke-dasharray="3 3"/>
  <circle cx="${x(idx)}" cy="${y(value)}" r="5" fill="#d45417" stroke="white"/>
  </svg></div>`;
}

function lineResult(id, args, metrics, formula, preview) {
  const [scenario, time, , , setting] = args;
  const vision = id === "vision";
  const series = lineReplay(id, args),
    idx = Math.round(time * 100),
    f = series[idx];
  const { q, tcp, marks } = linePose(f, vision ? 0 : setting);
  const phase = f.confirmed
    ? "释放已确认"
    : f.issued
      ? f.rejected
        ? "已请求释放，结果未知"
        : "已请求释放"
      : "未发释放";
  const available = f.reference !== null;
  const status =
    `<b>${f.source}</b><span>${f.stage} · ${phase}</span>` +
    (f.rejected
      ? `<strong>${f.abortedAt.toFixed(2)} s · ${f.rejected}。保留中止时的记录，仅回放盒位变化。</strong>`
      : "");
  const ratio = 0.05,
    delta = f.reference === null ? null : f.tcp - f.reference;
  const info = vision
    ? metrics(
        ["估速窗真帧", f.realFrames + " / 3"],
        ["最近真帧", f.lastReal ? fmt(f.lastReal.tick / 100, 2) + " s" : "暂无"],
        ["锚点年龄", f.anchorAge ? fmt(f.anchorAge, 2) + " s" : "未续跟"],
        ["当前参考速度", available ? fmt(f.velocity, 2) + " mm/s" : "无效"],
      )
    : metrics(
        ["采样原码", available ? f.rawSample : "无效"],
        ["相对累计计数", available ? f.count : "无效"],
        ["窗内估速", available ? fmt(f.velocity, 2) + " mm/s" : "无效"],
        ["一次预测增量", available ? fmt(f.ahead, 2) + " mm" : "无效"],
      );
  let math = "";
  if (available && !vision) {
    math = formula(
      String.raw`\hat s=${ratio}\times ${f.count}+${scenario === 2 ? "2\\times " : ""}${fmt(f.ahead, 3)}=${fmt(f.reference, 3)}\,\mathrm{mm}`,
    );
  } else if (available && f.anchorAge && f.anchor) {
    math = formula(
      String.raw`\hat s=${fmt(f.anchor.point, 2)}+${fmt(f.reference - f.anchor.point, 2)}=${fmt(f.reference, 2)}\,\mathrm{mm}`,
    );
  } else if (available && f.lastReal && f.realFrames === 3) {
    math = formula(
      String.raw`\hat s=${fmt(f.lastReal.point, 2)}+${fmt(f.velocity, 2)}\times ${fmt(time - f.lastReal.tick / 100, 2)}\approx ${fmt(f.reference, 2)}\,\mathrm{mm}`,
    );
  }
  const advice = f.rejected
    ? "回放在首次不满足条件处锁定。停稳、释放和重新交权要分别核对。曲线中冻结的姿态仅标记退出点，不模拟真机制动。"
    : !available
      ? "等待足够的真实观测，暂不生成运动参考。"
      : vision
        ? f.anchorAge
          ? "保持最后可靠视觉锚点，只累加带移。恢复时先积累三帧，首帧不能直接接管。"
          : "视觉估速用真实曝光时间，带速只做一致性检查。切换遮挡工况，观察零速与数据断流的区别。"
        : [
            "把预测跨度加倍。匀速时，带移补偿同时抵消了样本变旧的影响。",
            "看减速和启动时的估速滞后。稳定的零速样本仍然有效。",
            "紫线多加了一次预测增量，TCP 即使跟准紫线也会放偏。",
            "断流后没有新的计数，不能用最后一次速度无限外推。",
            "盒子在带面多走了 8 mm。编码器只看见带移，控制器无法单独识别偏差。",
          ][scenario];
  return {
    q,
    marks,
    status,
    frame: f,
    plots: lineChart(series, idx, false) + lineChart(series, idx, true),
    html:
      metrics(
        ["真实盒位", f.truth.toFixed(2) + " mm"],
        ["TCP 减参考", delta === null ? "无参考" : fmt(delta, 2) + " mm"],
        ["TCP 减真值", fmt(f.error, 2) + " mm"],
        ["退出距离余量", available || f.rejected.startsWith("窗口") ? fmt(f.clearance, 1) + " mm" : "未知"],
      ) +
      `<p>${advice}</p>` +
      info +
      math +
      formula(String.raw`p_{\rm TCP}=(${tcp.map((v) => fmt(v, 1)).join(",")})\,\mathrm{mm}`) +
      `<div class="motion-joints">${q.map((v, j) => `<span>J${j + 1}<b>${fmt(v / deg, 1)}°</b></span>`).join("")}</div>
    <p>浅黄色标出计划下降至释放确认的时间段。真值只供评分，轨迹使用理想参考。即使收到工具反馈，也需另查落点和整轮结果。此实验不下发指令。</p>` +
      preview,
  };
}
