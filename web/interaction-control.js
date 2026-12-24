// Educational contact models. Integrate in SI, report displacement in mm.
// The sign convention is positive INTO the surface, reaction magnitude F >= 0.
const interactionModes = ["位置控制", "力控制", "阻抗控制", "导纳控制", "力位混合控制"];
const interactionFields = [
  ["控制方式", interactionModes, 4],
  ["回放时间（s）", 0, 2.4, 1.2, 0.01],
  ["台面刚度（N/mm）", 2, 12, 5, 0.5],
  ["台面抬高（mm）", 0, 1, 0.5, 0.1],
  ["位置参考（mm）", 0.5, 3, 2, 0.1],
  ["目标力（N）", 2, 10, 5, 0.5],
  ["虚拟刚度（N/mm）", 1, 6, 2, 0.5],
  ["虚拟阻尼比", 0.6, 1.6, 0.9, 0.1],
  ["力反馈增益", 0, 3, 1, 0.1],
  ["台面倾角（°）", -25, 25, 15, 5],
];

function contactRun(mode, [surface, bump, depth, force, stiffness, damping, gain]) {
  const forceLoop = mode === 1 || mode === 4;
  const K = mode === 0 ? 20000 : stiffness * 1000;
  const B = mode === 0 ? 240 : 2 * damping * Math.sqrt(K); // M = 1 kg
  const dt = 0.0005,
    tau = 0.002;
  const ramp = (u) => smoothProgress(Math.max(0, Math.min(1, u)));
  const frames = [];
  let x = 0,
    v = 0,
    offset = 0,
    speed = 0,
    peak = 0;
  for (let i = 0; i <= 4800; i++) {
    const time = i * dt;
    const h = bump * (ramp((time - 0.9) / 0.05) - ramp((time - 1.45) / 0.05));
    const r = (depth * ramp(time / 0.4)) / 1000;
    const fd = force * ramp(time / 0.4);
    const F = surface * Math.max(0, x * 1000 + h);
    const command = mode === 3 ? r + offset : r;
    peak = Math.max(peak, F);
    if (i % 20 === 0) {
      const travel = mode === 4 ? 60 * ramp((time - 0.6) / 1.2) : 0;
      frames.push({ time, h, x: x * 1000, F, travel, fd, r: r * 1000, command: command * 1000, v: v * 1000 });
    }
    if (mode === 3) {
      // Admittance: integrate the virtual displacement, then track the resulting command.
      const a = -F - B * speed - K * offset;
      speed += dt * a;
      offset += dt * speed;
      v = (command - x) / tau;
      x += dt * v;
    } else {
      // Unit task inertia. For hybrid control the tangential servo is treated as ideal.
      const drive = forceLoop ? fd + gain * (fd - F) - 160 * v : K * (r - x) - B * v;
      v += dt * (drive - F);
      x += dt * v;
    }
  }
  return { frames, peak, forceLoop, final: frames.at(-1), K, B };
}

// The same normal dynamics are reused when scrubbing or changing the surface orientation.
let lastComparison;
function contactComparison(params) {
  const key = params.join("/");
  if (lastComparison?.key !== key)
    lastComparison = { key, runs: interactionModes.map((_, i) => contactRun(i, params)) };
  return lastComparison.runs;
}

function contactPose(frame, angle) {
  const a = angle * deg,
    c = Math.cos(a),
    s = Math.sin(a);
  // Table tangent and inward normal in the world XZ plane. Tool orientation stays fixed.
  const point = (along, depth, lateral = 0) => [
    380 + c * along + s * depth,
    120 + lateral,
    80 + s * along - c * depth,
  ];
  const tcp = point(frame.travel, frame.x);
  const q = solveDownward(poses.above, tcp);
  const marks = {
    plane: [
      [-72, -85],
      [128, -85],
      [128, 85],
      [-72, 85],
    ].map(([u, w]) => point(u, -frame.h, w)),
    tangent: [c, 0, s],
    reaction: [-s, 0, c],
    force: frame.F,
  };
  const { columns, dot } = armState(q, 0);
  const wrench = marks.reaction.map((v) => v * frame.F);
  const torques = columns.map((col) => dot(wrench, col) / 1000);
  return { tcp, q, marks, torques, wrench };
}

function interactionChart(run, index, force) {
  const data = run.frames;
  const ref = force ? (run.forceLoop ? "fd" : null) : run.forceLoop ? null : "command";
  const key = force ? "F" : "x",
    color = force ? "#bc481d" : "#12689b";
  const extent = data.flatMap((f) => [f[key], ref ? f[ref] : 0]);
  const lo = Math.min(0, Math.floor(Math.min(...extent) * 10) / 10);
  const hi = Math.max(0.1, Math.ceil(Math.max(...extent) * 10) / 10);
  const x = (i) => 42 + i * 1.5,
    y = (v) => 135 - (108 * (v - lo)) / (hi - lo);
  const stroke = (k, style) =>
    `<polyline fill="none" ${style} points="${data.map((f, i) => x(i) + "," + y(f[k]).toFixed(2)).join(" ")}"/>`;
  const label = force ? "接触力（N）" : "法向位移（mm）";
  return `<div><b style="color:${color}">${label} ${data[index][key].toFixed(2)}</b>${ref ? `<small>虚线 · ${force ? "目标力" : "位置指令"}</small>` : ""}
   <svg viewBox="0 0 420 170" role="img" aria-label="${label}随时间变化，当前值 ${data[index][key].toFixed(2)}">
   <rect x="${x(90)}" y="19" width="90" height="116" fill="#fae6bf" opacity=".62"/>
   <g font-size="14" fill="#516474">${[lo, hi].map((v) => `<path d="M42 ${y(v)}H402" stroke="#cdd9e2"/><text x="37" y="${y(v) + 4}" text-anchor="end">${fmt(v, 1)}</text>`).join("")}
   <text x="42" y="157">0</text><text x="222" y="157" text-anchor="middle">1.2</text><text x="402" y="157" text-anchor="end">2.4 s</text></g>
   ${stroke(key, `stroke="${color}" stroke-width="2.8"`)}
   ${ref ? stroke(ref, 'stroke="#555c71" stroke-width="1.6" stroke-dasharray="5 5"') : ""}
   <path d="M${x(index)} 15V135" stroke="#7b8696" stroke-dasharray="3 3"/>
   <circle cx="${x(index)}" cy="${y(data[index][key])}" r="5" fill="${color}" stroke="white"/>
   </svg></div>`;
}

function interactionResult([mode, time, ...params], metrics, formula, preview) {
  const [surface, , , , , , gain, angle] = params;
  const runs = contactComparison(params.slice(0, 7));
  const run = runs[mode],
    index = Math.round(time * 100),
    frame = run.frames[index];
  const { q, marks, tcp, torques, wrench } = contactPose(frame, angle);
  const explanations = [
    "位置误差产生恢复力。保持位置指令不动，观察台面抬高时的反力峰值。",
    "目标力前馈叠加力误差反馈。台面抬高时，工具后退以恢复目标力，切向位置保持不动。",
    "位移和速度决定恢复力。改变虚拟刚度看稳态力，改变阻尼比看过渡过程。",
    "反力驱动虚拟系统生成位置修正。对比虚线指令与实线位移，留意位置内环的滞后。",
    "法向复用恒力闭环，切向在 0.6 至 1.8 s 内行进 60 mm。改变倾角，观察世界坐标中的反力分量。",
  ];
  const eq = [
    String.raw`u=20000(r-x)-240\dot x`,
    String.raw`u=F_d+${gain}(F_d-F)-160\dot x`,
    String.raw`u=${run.K}(r-x)-${fmt(run.B, 2)}\dot x`,
    String.raw`\ddot z=-F-${fmt(run.B, 2)}\dot z-${run.K}z`,
    String.raw`p=p_0+${fmt(frame.travel, 2)}\,t_s+ (${fmt(frame.x, 2)})\,n`,
  ][mode];
  const rows = runs
    .map(
      (
        other,
        i,
      ) => `<tr ${i === mode ? 'aria-current="true"' : ""}><th scope="row">${interactionModes[i]}</th>
  <td>${other.final.x.toFixed(2)}</td><td>${other.final.F.toFixed(2)}</td><td>${other.peak.toFixed(2)}</td><td>${other.final.travel}</td></tr>`,
    )
    .join("");
  const live = run.forceLoop
    ? String.raw`F_d-F=${fmt(frame.fd - frame.F, 3)}\,\mathrm{N}`
    : String.raw`${mode === 3 ? "x_c" : "r"}-x=${fmt(frame.command - frame.x, 3)}\,\mathrm{mm}`;
  return {
    q,
    marks,
    frame,
    plots: interactionChart(run, index, true) + interactionChart(run, index, false),
    html:
      metrics(
        ["接触力", frame.F.toFixed(2) + " N"],
        ["法向位移", frame.x.toFixed(2) + " mm"],
        ["台面抬高", frame.h.toFixed(2) + " mm"],
        ["切向进度", frame.travel.toFixed(1) + " mm"],
      ) +
      `<p><strong>${interactionModes[mode]}</strong> · ${explanations[mode]}</p>` +
      formula(eq) +
      formula(
        String.raw`F=${surface}\,[${fmt(frame.x, 3)}+${fmt(frame.h, 3)}]_+\approx ${fmt(frame.F, 2)}\,\mathrm N`,
      ) +
      formula(live) +
      formula(
        String.raw`\begin{gathered}p_{\rm TCP}= (${tcp.map((v) => fmt(v, 2)).join(",")})\,\mathrm{mm}\\ F_{\rm ext}^{W}=(${wrench.map((v) => fmt(v, 2)).join(",")})\,\mathrm N\end{gathered}`,
      ) +
      `<div class="contact-key">每轴关节角与接触反力对应的外力矩（N·m）</div><div class="motion-joints">${q.map((v, j) => `<span>J${j + 1}<b>${fmt(v / deg, 1)}°</b><b>${torques[j].toFixed(3)}</b></span>`).join("")}</div>
    <div class="motion-table"><table><caption>同一台面 · 2.4 s 末值与全程峰值</caption>
    <thead><tr><th>方式</th><th>位移 mm</th><th>末值 N</th><th>峰值 N</th><th>切向 mm</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p>位置、阻抗、导纳共用位置参考。力控制和混合控制共用目标力。两组任务的目标不同，请按任务约束判断结果。位移从原台面量起，负值表示向外退让。三维箭头仅示方向，微小位移请读曲线。</p>` +
      preview,
  };
}

function interactionPanel(fields) {
  return `<div class="deep-fields control-play">${fields.slice(0, 2).join("")}<button type="button" data-replay>从头播放</button></div>
    <div class="control-stage">
      <div class="path-view" role="img" aria-label="Rizon 4 与倾斜台面，橙色表示台面反力，蓝色表示切向"><canvas></canvas><canvas></canvas><canvas></canvas></div>
      <div class="control-plots"></div>
    </div>
    <div class="contact-key">橙箭头 · 反力　蓝箭头 · 切向　浅黄区域 · 台面抬高与回落</div>
    <div class="deep-fields contact-settings">${fields.slice(2).join("")}</div>`;
}

function labPlayer(root, fields, update) {
  const button = root.querySelector("[data-replay]");
  if (!button) return () => {};
  const slider = fields[1];
  const end = Number(slider.max);
  let frame = 0,
    origin = 0;
  function pause() {
    cancelAnimationFrame(frame);
    frame = 0;
    button.textContent = Number(slider.value) >= end ? "重新播放" : "从头播放";
  }
  function step(now) {
    if (!root.isConnected) return;
    const elapsed = Math.min(end, (now - origin) / 1000);
    const t = (Math.round(elapsed / Number(slider.step)) * Number(slider.step)).toFixed(2);
    if (Number(t) !== Number(slider.value)) {
      slider.value = t;
      update();
    }
    if (elapsed < end) frame = requestAnimationFrame(step);
    else pause();
  }
  for (const b of root.closest("#deep").querySelectorAll("[data-control-demo]")) {
    b.onclick = () => {
      pause();
      fields[0].value = b.dataset.controlDemo;
      fields[1].value = "1.2";
      update();
      go("deepLab");
    };
  }
  button.onclick = () => {
    if (frame) return pause();
    origin = performance.now();
    button.textContent = "暂停";
    frame = requestAnimationFrame(step);
  };
  return pause;
}
