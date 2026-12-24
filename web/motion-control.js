// Offline kinematics exercise only. Units here are millimetres, radians and seconds.
const pathNames = ["MoveJ", "MoveL", "MovePTP", "MoveC"];
const motionPaths = new Map();

function smoothProgress(t) {
  return t ** 3 * (10 - 15 * t + 6 * t ** 2);
}

// Solve the positive-definite damped normal equations using Cholesky.
function solveDamped(A, b) {
  const L = A.map((row) => row.map(() => 0));
  const x = b.slice();
  for (let i = 0; i < A.length; i++) {
    for (let j = 0; j <= i; j++) {
      let entry = A[i][j];
      for (let k = 0; k < j; k++) entry -= L[i][k] * L[j][k];
      L[i][j] = i === j ? Math.sqrt(entry) : entry / L[j][j];
    }
    for (let j = 0; j < i; j++) x[i] -= L[i][j] * x[j];
    x[i] /= L[i][i];
  }
  for (let i = A.length - 1; i >= 0; i--) {
    for (let j = i + 1; j < A.length; j++) x[i] -= L[j][i] * x[j];
    x[i] /= L[i][i];
  }
  return x;
}

// All example endpoints point down. Correct small pose residuals near a reference posture.
function solveDownward(seed, point) {
  const q = seed.slice();
  const scale = 160; // mm/rad for weighting the orientation error
  for (let iter = 0; iter < 24; iter++) {
    const { columns, info, dot } = armState(q, 0);
    const gap = sub(point, info.tcp);
    const r = info.R;
    // vee((R_goal R^T - R R_goal^T)/2), R_goal = diag(1,-1,-1).
    const rot = [(r[7] - r[5]) / 2, (r[6] + r[2]) / 2, (-r[1] - r[3]) / 2];
    if (norm(gap) < 1e-5 && norm(rot) < 1e-7 && r[0] - r[4] - r[8] > 2.99) {
      if (q.every((v, j) => v >= chain[j][3][0] && v <= chain[j][3][1])) return q;
      throw new Error("关节超限");
    }
    const c = columns.map((v) => v.map((x, k) => (k < 3 ? x : scale * x)));
    const normal = c.map((v, i) => c.map((w, j) => dot(v, w) + (i === j ? 4 : 0)));
    const residual = gap.concat(rot.map((x) => scale * x));
    const step = solveDamped(
      normal,
      c.map((v) => dot(v, residual)),
    );
    const weight = Math.min(1, 0.2 / norm(step));
    for (let j = 0; j < q.length; j++) q[j] += weight * step[j];
  }
  throw new Error("示例位姿未收敛");
}

function pathSeries(scene, mode) {
  const key = scene + "/" + mode;
  if (motionPaths.has(key)) return motionPaths.get(key);
  const from = poses.above,
    to = scene ? poses.pick : poses.end;
  const start = forward(from).tcp,
    goal = forward(to).tcp;
  const chord = sub(goal, start),
    length = norm(chord),
    direction = chord.map((v) => v / length);
  const normal = scene ? [-1, 0, 0] : [0, 0, 1];
  const h = scene ? 25 : 45;
  const radius = length ** 2 / (8 * h) + h / 2,
    half = 2 * Math.atan((2 * h) / length);
  // PTP solves only the endpoint; a different redundancy seed can select another solution.
  const endpoint = mode === 2 ? solveDownward(scene ? poses.alt : from, goal) : to;
  const samples = Array.from({ length: 101 }, (_, k) => {
    const s = smoothProgress(k / 100);
    let q = mix(from, endpoint, s);
    if (mode === 1 || mode === 3) {
      let target = mix(start, goal, s);
      if (mode === 3) {
        const angle = (2 * s - 1) * half;
        target = start.map(
          (x, i) =>
            x +
            direction[i] * (length / 2 + radius * Math.sin(angle)) +
            normal[i] * (h + radius * (Math.cos(angle) - 1)),
        );
      }
      q = solveDownward(q, target);
    }
    const { tcp, R } = forward(q);
    const offset = sub(tcp, start);
    const along = offset.reduce((a, x, i) => a + x * direction[i], 0);
    const deviation = norm(sub(tcp, mix(start, goal, Math.max(0, Math.min(1, along / length)))));
    const turn = Math.acos(Math.max(-1, Math.min(1, (R[0] - R[4] - R[8] - 1) / 2))) / deg;
    return { s, q, tcp, deviation, turn };
  });
  let distance = 0,
    peak = 0,
    joint = 0;
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1],
      b = samples[i];
    distance += norm(sub(b.tcp, a.tcp));
    b.q.forEach((v, j) => {
      const speed = (Math.abs(v - a.q[j]) * 100) / deg;
      if (speed > peak) {
        peak = speed;
        joint = j + 1;
      }
    });
  }
  const series = {
    samples,
    length,
    distance,
    peak,
    joint,
    radius,
    h,
    deviation: Math.max(...samples.map((v) => v.deviation)),
    turn: Math.max(...samples.map((v) => v.turn)),
  };
  motionPaths.set(key, series);
  return series;
}

// Deterministic timing traces. No real device or operating-system scheduler is measured.
function timingTrace([mode, period, compute, network, jitter, stall, speed]) {
  const rt = mode === 0;
  const interval = rt ? 1 : period;
  const trace = [];
  let free = 0;
  for (let i = 0; i < 40; i++) {
    const release = i * interval;
    const disturbance = i === 19 ? stall : 0;
    const wait = (jitter * (1 + Math.sin(i * 2.4))) / 2;
    const start = Math.max(free, release + wait);
    free = start + compute + disturbance;
    const arrived = free + network;
    const age = arrived - release;
    trace.push({ release, start, arrived, age, late: age - interval > 1e-9, disturbance });
  }
  const worst = Math.max(...trace.map((r) => r.age));
  return { interval, trace, worst, late: trace.filter((r) => r.late).length, drift: (speed * worst) / 1000 };
}

function movementResult([scene, mode, percent, duration], metrics, formula, preview) {
  const path = pathSeries(scene, mode),
    sample = path.samples[percent];
  const data = pathNames
    .map((name, i) => {
      const route = pathSeries(scene, i);
      return `<tr ${mode === i ? 'aria-current="true"' : ""}><th scope="row">${name}</th>
      <td>${route.distance.toFixed(1)}</td><td>${route.deviation.toFixed(2)}</td>
      <td>${route.turn.toFixed(2)}°</td><td>J${route.joint} · ${(route.peak / duration).toFixed(1)}</td></tr>`;
    })
    .join("");
  const eq = [
    String.raw`q=q_0+s(q_f-q_0)`,
    String.raw`p=p_0+s(p_f-p_0)`,
    String.raw`q_f=\operatorname{IK}(T_f,q_{\rm seed})`,
    String.raw`\begin{gathered} p=c+r(e_1\cos\theta+e_2\sin\theta)\\r=${fmt(path.radius, 2)}\,\mathrm{mm}\end{gathered}`,
  ][mode];
  return {
    q: sample.q,
    path,
    html:
      metrics(
        ["当前时刻", fmt((duration * percent) / 100, 3) + " s"],
        ["TCP 到弦段距离", sample.deviation.toFixed(2) + " mm"],
        ["相对起点转角", sample.turn.toFixed(2) + "°"],
      ) +
      deviationPlot(scene, mode, percent) +
      formula(eq) +
      formula(
        String.raw`\begin{gathered}s(${fmt(percent / 100, 2)})=${fmt(sample.s, 5)}\\p_T=(${sample.tcp.map((v) => fmt(v, 2)).join(",")})\,\mathrm{mm}\end{gathered}`,
      ) +
      `<div class="motion-joints">${sample.q.map((v, j) => `<span>J${j + 1}<b>${fmt(v / deg, 1)}°</b></span>`).join("")}</div>
    <div class="motion-table"><table><caption>同一 TCP 起终点 · 全程 101 个示例姿态</caption>
    <thead><tr><th>运动方式</th><th>路程 mm</th><th>最大偏离 mm</th><th>最大转角</th><th>最快轴 °/s</th></tr></thead><tbody>${data}</tbody></table></div>
    <p>偏离量按 TCP 到起终点连线段的最短距离计算。转角相对起始朝向。路程按采样点累加，轴速用相邻帧差分估算。MoveC 的弧高为 ${path.h} mm，表中的偏离正是设计的一部分。</p>` +
      preview,
  };
}

function timingResult(args, metrics, formula) {
  const { trace, interval, worst, late, drift } = timingTrace(args);
  const rt = args[0] === 0;
  const peak = Math.max(interval * 1.15, worst);
  const height = (x) => (144 * x) / peak;
  const bars = trace
    .map((r, i) => {
      let y = 172;
      return (
        [r.start - r.release, args[2] + r.disturbance, args[3]]
          .map((v, k) => {
            y -= height(v);
            return `<rect x="${46 + 14 * i}" y="${y}" width="10" height="${height(v)}" fill="${["#9fadc1", "#216a9e", "#28a288"][k]}"/>`;
          })
          .join("") + (r.late ? `<circle cx="${51 + 14 * i}" cy="${y - 5}" r="3" fill="#d55018"/>` : "")
      );
    })
    .join("");
  const y = 172 - height(interval);
  const event = trace[19];
  return {
    html:
      `<div class="timing-legend"><span>调度与排队</span><span>计算与阻塞</span><span>传输</span><span>超过本次预算</span></div>
    <svg viewBox="0 0 616 207" role="img" aria-label="四十次任务从计划释放到数据到达的耗时，第 20 次注入额外阻塞" class="timing-plot">
      <g fill="#425770" font-size="14"><text x="44" y="14">耗时（ms）</text><text x="38" y="177" text-anchor="end">0</text>
      <text x="38" y="${Math.min(y + 4, 157)}" text-anchor="end" fill="#b84a1c">${interval}</text>
      <text x="44" y="195">1</text><text x="317" y="195" text-anchor="middle">20 · 注入阻塞</text><text x="604" y="195" text-anchor="end">40</text></g>
      <path d="M42 20V172H606" stroke="#abb9c7" fill="none"/>${bars}
      <path d="M42 ${y}H606" stroke="#d55018" stroke-dasharray="4 3" stroke-width="1.6"/>
    </svg>` +
      metrics(
        [rt ? "超出 1 ms 预算" : "超过更新间隔", late + " / 40"],
        ["最大消息年龄", worst.toFixed(2) + " ms"],
        ["最坏匀速偏移估算", drift.toFixed(3) + " mm"],
      ) +
      formula(
        String.raw`A_{20}=${fmt(event.start - event.release, 3)}+${args[2]}+${args[5]}+${args[3]}\approx ${fmt(event.age, 3)}\,\mathrm{ms}`,
      ) +
      `<p>${rt ? "按 1 ms 的课堂端到端预算检查每一拍。超出时，主机生成的参考可能赶不上本拍。" : "按所选上位机更新间隔检查目标新鲜度。即使没有超期，内部平滑也不能消除外部目标的观测偏差。"}橙点代表预算超出，不能据此判定设备会触发哪种故障。两种模式都画出 40 次发布，横轴是序号，覆盖的实际时间不同。</p>`,
  };
}

// The lesson viewer has a separate, reusable surface from the regular seven-axis lab.
let pathViewer;
let releasePathViewer = () => {};
function attachPathViewer(root, readResult) {
  const el = root.querySelector(".path-view");
  if (!el) return () => {};
  pathViewer ??= createArmView();
  let frame = 0;
  function schedule() {
    if (!frame && el.isConnected) frame = requestAnimationFrame(renderPath);
  }
  const home = root.dataset.lab === "pick" ? { az: -0.82, elv: 0.55 } : { az: -0.25, elv: 0.38 };
  const cameraView = { ...home };
  const orbit = el.hasAttribute("tabindex");
  const closeUp = root.querySelector("[data-zoom]");
  const axes = root.querySelector("[data-axes]");
  const enabled = (button) => button?.getAttribute("aria-pressed") === "true";
  for (const button of [closeUp, axes]) {
    if (!button) continue;
    button.onclick = () => {
      button.setAttribute("aria-pressed", String(!enabled(button)));
      schedule();
    };
    root.querySelector("[data-reset]").addEventListener("click", () => button.setAttribute("aria-pressed", "false"));
  }
  if (orbit) {
    let drag;
    function rotate(az, elv) {
      cameraView.az = az;
      cameraView.elv = Math.max(-1.45, Math.min(1.45, elv));
      schedule();
    }
    el.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      drag = { x: e.clientX, y: e.clientY, ...cameraView };
      el.setPointerCapture(e.pointerId);
    };
    el.onpointermove = (e) => {
      if (drag && e.isPrimary)
        rotate(drag.az + (e.clientX - drag.x) * 0.009, drag.elv + (e.clientY - drag.y) * 0.009);
    };
    el.onlostpointercapture = () => {
      drag = null;
    };
    el.onkeydown = (e) => {
      const delta = {
        ArrowUp: [0, 0.12],
        ArrowDown: [0, -0.12],
        ArrowLeft: [-0.12, 0],
        ArrowRight: [0.12, 0],
      }[e.key];
      if (!delta && e.key !== "Home") return;
      e.preventDefault();
      if (delta) rotate(cameraView.az + delta[0], cameraView.elv + delta[1]);
      else rotate(home.az, home.elv);
    };
    root.querySelector("[data-reset]").addEventListener("click", () => rotate(home.az, home.elv));
  }
  function renderPath() {
    frame = 0;
    const { q, path, marks } = readResult();
    const trace = path?.samples.map((s) => s.tcp);
    pathViewer.draw(
      el,
      forward(q),
      {
        az: orbit ? cameraView.az : marks?.plane ? -0.34 : -0.82,
        elv: orbit ? cameraView.elv : marks?.conveyor ? 0.55 : marks?.plane ? 0.49 : 0.38,
        zoom: 1,
        focusTool: enabled(closeUp),
        frames: enabled(axes) ? "all" : "none",
        selected: 8,
      },
      marks ?? { path: trace, chord: [trace[0], trace.at(-1)] },
      schedule,
    );
  }
  const size = new ResizeObserver(schedule);
  size.observe(el);
  releasePathViewer = () => {
    size.disconnect();
    cancelAnimationFrame(frame);
    releasePathViewer = () => {};
  };
  return schedule;
}

// The 3D projection foreshortens the TCP path. Plot the full 3D distance on a common scale.
function deviationPlot(scene, mode, percent) {
  const colors = ["#12699b", "#208669", "#a14fc3", "#c55618"];
  const paths = pathNames.map((_, i) => pathSeries(scene, i));
  const top = Math.ceil(Math.max(...paths.map((p) => p.deviation)) / 10) * 10;
  const x = (i) => 36 + 4.8 * i;
  const y = (d) => 138 - (112 * d) / top;
  const lines = paths.map((p, i) => {
    const points = p.samples
      .map(({ deviation }, k) => x(k).toFixed(1) + "," + y(deviation).toFixed(2))
      .join(" ");
    return `<polyline points="${points}" stroke="${colors[i]}" fill="none" stroke-width="${i === mode ? 3.5 : 2}" opacity="${i === mode ? 1 : 0.56}"/>`;
  });
  const value = paths[mode].samples[percent].deviation;
  return `<div class="path-plot">
    <div>TCP 到起终点连线的距离（mm）</div>
    <svg viewBox="0 0 536 170" role="img" aria-label="四种运动的偏离量随时间进度变化，${pathNames[mode]} 当前偏离 ${value.toFixed(2)} 毫米">
      <g fill="#485c73" font-size="16">
      ${[0, top / 2, top].map((v) => `<path d="M36 ${y(v)}H516" stroke="#c8d6e3"/><text x="28" y="${y(v) + 5}" text-anchor="end">${v}</text>`).join("")}
      <text x="36" y="161">0%</text><text x="276" y="161" text-anchor="middle">时间进度 50%</text><text x="516" y="161" text-anchor="end">100%</text></g>
      ${lines.join("")}
      <path d="M${x(percent)} 16V138" stroke="#536372" stroke-dasharray="4 3"/>
      <circle cx="${x(percent)}" cy="${y(value)}" r="6" fill="${colors[mode]}" stroke="#fff" stroke-width="2"/>
    </svg>
    <div class="path-labels">${pathNames.map((name, i) => `<span style="color:${colors[i]}" ${mode === i ? 'aria-current="true"' : ""}>${name}</span>`).join("")}</div></div>`;
}
