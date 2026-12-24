// All motion here is offline. Use the same seven-joint FK as the main reader.
function servoTrace([mode, kp, kd, ki, inertia, delay, limit]) {
  if (mode === 0) kd = 0;
  if (mode < 2) ki = 0;
  const q = [0],
    v = [0],
    dt = 0.001;
  let integral = 0,
    saturated = 0;
  for (let i = 0; i < 2000; i++) {
    const j = Math.max(0, i - delay);
    const e = 0.2 - q[j];
    const request = kp * e - kd * v[j] + ki * integral;
    const torque = Math.max(-limit, Math.min(limit, request));
    if (torque !== request) saturated++;
    if (mode !== 3 || (request - torque) * e <= 0) integral += dt * e;
    v.push(v[i] + (dt * (torque - 0.8 - 0.6 * v[i])) / inertia);
    q.push(q[i] + dt * v[i + 1]);
  }
  return { q, saturated, kd, ki };
}

function motionStep([pose, speed, damping, duration]) {
  const q = [poses.above, poses.pick, poses.alt][pose];
  const s = armState(q, 0);
  const row = s.columns.map((c) => c[1]);
  const scale = speed / (s.dot(row, row) + damping ** 2);
  const u = row.map((x) => x * scale);
  const next = q.map((x, i) => x + (u[i] * duration) / 1000);
  return { next, u, change: sub(forward(next).tcp, s.p), vy: s.dot(row, u) };
}

function contactTrace([k, g, lag]) {
  const f = [0];
  let x = 0;
  for (let i = 0; i < 25; i++) {
    x += g * (5 - f[Math.max(0, i - lag)]);
    f.push(Math.max(0, k * x));
  }
  return f;
}

function sweepState(angle) {
  const q = poses.above.map((a, j) => (j ? a : a + angle * deg));
  const tcp = forward(q).tcp;
  return { q_rad: q, tcp_mm: tcp, z_mm: tcp[1] - 120 };
}

// Independent short sweeps, with a train/validation/test split by episode.
function sweepRows() {
  const rows = [];
  const commands = [2, -1, 1, 0, -2, 1, -2, 2, -1, 0, 1, -1];
  for (let e = 0; e < 10; e++) {
    let a = ((e % 5) - 2) * 3;
    const sign = e < 5 ? 1 : -1;
    for (let k = 0; k < commands.length; k++) {
      const action = sign * commands[(e + k) % commands.length];
      rows.push({
        episode_id: e,
        split: e < 7 ? "train" : e < 9 ? "val" : "test",
        t_ms: 100 * k,
        dt_ms: 100,
        frame: "base",
        source: "RoboLab synthetic FK",
        state: sweepState(a),
        delta_j1_deg: action,
        next: sweepState(a + action),
      });
      a += action;
    }
  }
  return rows;
}

function trainSweep(rows, epochs, shift) {
  let w = 0;
  const train = rows.filter((r) => r.split === "train");
  const pairs = train.flatMap((r, i) => {
    const a = train[i + shift];
    return a?.episode_id === r.episode_id ? [[a.delta_j1_deg, r.next.z_mm - r.state.z_mm]] : [];
  });
  const loss = [];
  for (let i = 0; i <= epochs; i++) {
    let sum = 0,
      grad = 0;
    for (const [u, dz] of pairs) {
      const error = w * u - dz;
      sum += error ** 2;
      grad += 2 * error * u;
    }
    loss.push(sum / pairs.length);
    if (i < epochs) w -= (0.1 * grad) / pairs.length;
  }
  const validation = rows.filter((r) => r.split === "val");
  const mae =
    validation.reduce((s, r) => s + Math.abs(r.state.z_mm + w * r.delta_j1_deg - r.next.z_mm), 0) /
    validation.length;
  return { w, loss, mae, count: pairs.length };
}

function planSweep(angle, w, horizon, penalty) {
  const initial = sweepState(angle);
  const candidates = [];
  function visit(a, z, seq, energy) {
    if (seq.length === horizon) {
      candidates.push({ seq, z, cost: z * z + penalty * energy });
      return;
    }
    for (const u of [0, -1, 1, -2, 2]) {
      if (Math.abs(a + u) <= 8) visit(a + u, z + w * u, [...seq, u], energy + u * u);
    }
  }
  visit(angle, initial.z_mm, [], 0);
  candidates.sort((a, b) => a.cost - b.cost || Math.abs(b.seq[0]) - Math.abs(a.seq[0]));
  const best = candidates[0],
    first = best.seq[0];
  return { candidates, initial, best, first, next: sweepState(angle + first) };
}

// Three alternative observations of the same scene, held together per episode.
function skillDataset() {
  const instructions = ["把蓝杯放进托盘", "将蓝色杯子放到托盘上", "请把蓝杯移到托盘里"];
  return Array.from({ length: 6 }, (_, episode_id) => {
    const scenario = episode_id % 3;
    const observation = {
      scene: 17,
      completed: ["observe"],
      gripper: "open",
      fresh: scenario !== 2,
      blue_cups: scenario === 1 ? ["cup_blue", "cup_blue_2"] : ["cup_blue"],
    };
    const answer = {
      skill: ["align", "clarify", "observe"][scenario],
      object_id: scenario ? null : "cup_blue",
      scene: 17,
    };
    return instructions.map((instruction) => ({
      episode_id,
      scenario,
      source: "synthetic",
      messages: [
        {
          role: "system",
          content:
            "只输出 JSON 字段 skill、object_id、scene。观测过期选 observe，目标不唯一选 clarify，否则选 align。非对齐时 object_id 为 null。",
        },
        {
          role: "user",
          content: JSON.stringify({ instruction, ...observation, tray: episode_id < 3 ? "left" : "right" }),
        },
        { role: "assistant", content: JSON.stringify(answer) },
      ],
    }));
  }).flat();
}

// A small trainable output head, not a language model. No labels or IDs as features.
function trainSkills(scenario, epochs) {
  const skills = ["align", "clarify", "observe"];
  const features = (obs) => [1, Number(obs.blue_cups.length > 1), Number(!obs.fresh)];
  const samples = skillDataset().map(({ messages }) => [
    features(JSON.parse(messages[1].content)),
    skills.indexOf(JSON.parse(messages[2].content).skill),
  ]);
  const weights = skills.map(() => [0, 0, 0]);
  function predict(x) {
    const scores = weights.map((row) => Math.exp(row.reduce((s, w, j) => s + w * x[j], 0)));
    const sum = scores.reduce((s, n) => s + n, 0);
    return scores.map((s) => s / sum);
  }
  let loss;
  for (let i = 0; i <= epochs; i++) {
    loss = 0;
    const grad = skills.map(() => [0, 0, 0]);
    for (const [x, label] of samples) {
      const p = predict(x);
      loss -= Math.log(p[label]) / samples.length;
      grad.forEach((row, k) =>
        x.forEach((v, j) => (row[j] += ((p[k] - Number(k === label)) * v) / samples.length)),
      );
    }
    if (i < epochs) weights.forEach((row, k) => row.forEach((_, j) => (row[j] -= grad[k][j])));
  }
  const p = predict([1, Number(scenario === 1), Number(scenario === 2)]);
  const skill = skills[p.indexOf(Math.max(...p))];
  return { loss, p, request: { skill, object_id: skill === "align" ? "cup_blue" : null, scene: 17 } };
}

function skillGate(json, scene) {
  let request;
  try {
    request = JSON.parse(json);
  } catch {
    return "无法解析 JSON，请检查括号与双引号。";
  }
  if (
    !request ||
    typeof request !== "object" ||
    Object.keys(request).sort().join(",") !== "object_id,scene,skill"
  )
    return "字段不符合协议，只接收 skill、object_id 和 scene。";
  if (request.scene !== 17) return "场景已改变，请重新观察。";
  if (request.skill === "clarify") return "请求澄清，保持当前姿态。";
  if (request.skill === "observe") return "请求新观测，暂不运动。";
  if (request.skill !== "align") return "此阶段仅允许对齐、观察或澄清。";
  if (scene === 1) return "两只蓝杯都符合指令，先向用户澄清。";
  if (scene === 2) return "观测已过期，重新采集并生成新请求。";
  if (scene === 3) return "夹爪仍持有物体，对齐技能前置条件不满足。";
  if (request.object_id !== "cup_blue") return "目标 ID 与当前唯一可见的蓝杯不符。";
  return null;
}

const deepLabs = {
  ...lineLabs,
  pick: {
    title: "Rizon 4 · 随带抓取实验",
    hint: "从头播放，观察机械臂追赶、同速下降和带件抬升。试试下方的「偏转 2°」，找出工具明明跟上了却抓空的原因。所有数据均为离线仿真。",
    fields: beltPick.fields,
    panel: beltPick.panel,
  },
  ibvs: {
    title: "Rizon 4 · 四角对准实验",
    hint: "从同一姿态播放两种控制。切换角点可查看相应的雅可比。深度倍率只作用于 IBVS，手眼偏差同时作用于两种控制。回放每 40 ms 更新一拍。",
    fields: cameraLab.fields,
  },
  interaction: {
    title: "Rizon 4 · 让工具沿台面滑动",
    hint: "先播放力位混合控制，在 1.2 s 暂停。切换控制方式，比较台面抬高后的力和位移。灰色参数只影响表中其他方式。模型从刚好接触开始，不向真机发送指令。",
    fields: interactionFields,
  },
  moves: {
    title: "Rizon 4 · 同一个终点，四种走法",
    hint: "先把时间停在 50%，来回切换 MoveJ 和 MoveL。再改成竖直下降，比较 MovePTP 的另一组逆解。拖动进度看紫色路径上的 TCP，对照下方曲线上的圆点读出偏离量。将运动时长翻倍，核对峰值轴速。",
    fields: [
      ["场景", ["水平搬运", "竖直下降"], 0],
      ["运动方式", pathNames, 0],
      ["时间进度（%）", 0, 100, 50, 1],
      ["运动时长（s）", 0.5, 6, 2, 0.1],
    ],
  },
  timing: {
    title: "一次阻塞会耽误几拍？",
    hint: "第 20 次任务额外阻塞一次。切换 RT 与 NRT，对比最坏消息年龄和超期次数。NRT 更新间隔由实验指定，RT 固定为 1 ms。所有时间均为模拟值。",
    fields: [
      ["指令方式", ["RT · 周期流", "NRT · 离散目标"], 0],
      ["NRT 更新间隔（ms）", 5, 100, 20, 5],
      ["单次计算（ms）", 0.05, 1.5, 0.35, 0.05],
      ["单向传输（ms）", 0, 1, 0.15, 0.05],
      ["调度抖动上界（ms）", 0, 1, 0.2, 0.05],
      ["单次额外阻塞（ms）", 0, 30, 2, 0.5],
      ["目标速度（mm/s）", 0, 400, 100, 10],
    ],
  },
  servo: {
    title: "比较同一阶跃下的四种反馈",
    hint: "先切换 P 与 PD，再把力矩上限降到 2，对照两种积分方式。最后增加测量延迟，观察相同增益下的振荡。",
    fields: [
      ["控制律", ["P", "PD", "PID", "PID · 条件积分"], 3],
      ["比例增益", 10, 150, 40, 5],
      ["微分增益", 0, 18, 5, 0.5],
      ["积分增益", 0, 120, 32, 4],
      ["惯量（kg·m²）", 0.1, 1, 0.3, 0.1],
      ["延迟（ms）", 0, 80, 0, 5],
      ["力矩上限（N·m）", 2, 20, 6, 1],
    ],
  },
  motion: {
    title: "七轴如何分摊一个方向的速度",
    hint: "保持目标速度不变，切换两个抓取逆解。对比关节速度和侧向漂移，再增加阻尼。载入三维模型可检查更新后的工具位姿。",
    fields: [
      ["起始姿态", ["预抓取", "抓取 A", "抓取 B"], 0],
      ["目标 Y 速度（mm/s）", -100, 100, 60, 5],
      ["阻尼（mm/rad）", 0, 800, 50, 10],
      ["预测时长（ms）", 10, 500, 200, 10],
    ],
  },
  contact: {
    title: "目标接触力 5 N，反馈晚一拍会怎样",
    hint: "固定环境刚度为 10，先把外环增益从 0.05 调到 0.15，再加入一拍延迟。注意脱离接触后非负力约束会改变波形。",
    fields: [
      ["环境刚度（N/mm）", 2, 20, 10, 1],
      ["外环增益（mm/N）", 0.01, 0.22, 0.05, 0.01],
      ["测量", ["当前拍", "上一拍"], 0],
    ],
  },
  data: {
    title: "制作一份可回放的转移数据集",
    hint: "10 段独立仿真，每段 12 个动作，间隔 100 ms。每行都有执行前后的七个关节角、TCP、Y 偏差和单轴指令。切换行号核对时间和数据划分。",
    fields: [
      ["记录序号", 1, 120, 1, 1],
      ["窗口长度（动作数）", 1, 12, 3, 1],
    ],
  },
  llm: {
    title: "模型返回了 JSON，下一步可以动吗",
    hint: "先看训练轮数如何改变概率，再将预测写入下方 JSON。改变现场证据时保留旧请求，以便检验执行层能否拦截不合适的动作。试试夹爪已有物体的情况。",
    fields: [
      ["现场证据", ["唯一蓝杯 · 夹爪空闲", "两只蓝杯", "观测已过期", "夹爪已有物体"], 0],
      ["分类头训练轮数", 0, 100, 30, 1],
    ],
  },
  jepa: {
    title: "训练、预测、执行首步、重新观察",
    hint: "训练轮数设为 0 查看未训练基线，再恢复 20 轮。保持相同起点，比较正确与错位动作。单步只改变网页姿态，直到 Y 偏差消失。",
    fields: [
      ["相对预抓取 J1（°）", -8, 8, -6, 1],
      ["训练轮数", 0, 40, 20, 1],
      ["训练标签", ["正确对齐", "误用下一拍动作"], 0],
      ["规划步数", 1, 4, 3, 1],
      ["动作惩罚", 0.1, 10, 1, 0.1],
    ],
  },
};

function deepIndex(active) {
  return `<div class="deep-index">${deepTopics
    .map(
      (t, i) =>
        `<a href="#deep-${t.id}" ${t === active ? 'aria-current="location"' : ""}><small>${num(i)}</small>${t.name}</a>`,
    )
    .join("")}</div>`;
}

function deepArticle(t) {
  if (!t) return "";
  const lab = deepLabs[t.id];
  const fields = lab.fields.map(([name, a, b, start, step]) =>
    Array.isArray(a)
      ? `<label>${name}<select aria-label="${name}">${a.map((v, k) => `<option value="${k}" ${k === b ? "selected" : ""}>${v}</option>`).join("")}</select></label>`
      : `<label>${name}<output></output><input type="range" aria-label="${name}" min="${a}" max="${b}" value="${start}" step="${step}"></label>`,
  );
  const lines = t.text.trim().split("\n");
  const sections = lines.filter((s) => s.startsWith("## "));
  let index = 0;
  const blocks = lines.map((s, i) => {
    if (s.startsWith("## ")) return `<h3 id="deepPart${index}"><em>${num(index++)}</em>${s.slice(3)}</h3>`;
    if (s.startsWith("=")) return equation("$$" + s.slice(1) + "$$");
    if (s.startsWith(">"))
      return (
        (lines[i - 1]?.startsWith(">") ? "" : "<pre><code>") +
        esc(s.slice(1)) +
        (lines[i + 1]?.startsWith(">") ? "\n" : "</code></pre>")
      );
    if (s.startsWith("!") && t.id === "interaction") {
      const mode = Number(s.slice(1));
      return `<button type="button" class="try-control" data-control-demo="${mode}">${icon("activity", 16)} 在台面实验中试用${interactionModes[mode]}</button>`;
    }
    if (s.startsWith("?")) {
      const [q, a] = s.slice(1).split("|");
      return `<details><summary>${icon("lightbulb", 17)}${q}</summary><p>${inlineMath(a)}</p></details>`;
    }
    if (s === "@")
      return `<section id="deepLab" data-lab="${t.id}">
      <div class="deep-head"><strong>${icon("activity")}${lab.title}</strong><button type="button" data-reset>重置</button></div>
      <p>${lab.hint}</p>
      ${t.id === "belt" ? '<a class="try-control" href="#deep-pick-lab">切换到三维动态抓取实验 →</a>' : ""}${lab.panel ? lab.panel(fields) : t.id === "ibvs" ? cameraLab.panel(fields) : lineLabs[t.id] ? linePanel(fields) : t.id === "interaction" ? interactionPanel(fields) : `<div class="deep-fields">${fields.join("")}</div>`}
      ${t.id === "llm" ? '<div class="skill-scores"></div><button data-predict class="action">将预测写入请求</button><label>待校验的模型请求<textarea aria-label="模拟模型输出" spellcheck="false">{"skill":"align","object_id":"cup_blue","scene":17}</textarea></label>' : ""}
      ${t.id === "moves" ? '<div class="path-view" role="img" aria-label="Rizon 4 三维姿态，紫色为 TCP 路径，蓝色虚线为起终点弦段"><canvas></canvas><canvas></canvas><canvas></canvas></div><div class="path-key">紫色实线 · TCP 路径　 蓝色虚线 · 起终点连线　 橙点 · 当前 TCP</div>' : ""}
      <div class="deep-result"></div>
      ${t.id === "llm" ? `<p>下载 6 组场景与 3 种指令改写，共 18 条合成样本。训练时只将 messages 送入聊天模板。样本用于核对格式与损失掩码，不能评估真实泛化能力。</p><button class="action" data-skills>下载技能微调样本 JSONL</button>` : ""}</section>`;
    return `<p>${inlineMath(s)}</p>`;
  });
  const next = deepTopics[deepTopics.indexOf(t) + 1];
  return `<article id="deep">
    <div class="research-caption">控制与具身智能　/　${t.name}　·　离线实验</div>
    ${deepIndex(t)}<h2>${t.title}</h2>${blocks.shift()}
    ${t.id === "belt" ? '<a class="try-control" href="#deep-pick">进阶 · 从移动皮带上抓起工件 →</a>' : ""}
    ${t.id === "pick" ? '<a class="try-control" href="#deep-belt">回顾 · 把物料放进移动格口 →</a>' : ""}
    ${t.id === "vision" ? '<a class="try-control" href="#deep-ibvs">先学 IBVS、PBVS 与手眼标定 →</a>' : ""}
    ${t.id === "ibvs" ? '<a class="try-control" href="#deep-vision">应用到移动餐盒与遮挡续跟 →</a>' : ""}
    ${guideSlot("deep-" + t.id)}
    <div class="deep-toc">${sections.map((s, k) => `<button data-go="deepPart${k}">${s.slice(3)}</button>`).join("")}
      <button data-go="deepLab">${icon("activity", 16)}直接做实验</button></div>
    ${blocks.join("")}
    <h3>原始资料</h3><div class="refs">${t.sources.map((key) => link(deepSources[key])).join("")}</div>
    <div class="research-tail"><button data-go="deep">回到本节目录 ↑</button>
      ${next ? `<a href="#deep-${next.id}">下一节 · ${next.name} →</a>` : '<a href="#week24">进入配对评估 →</a>'}</div></article>`;
}

function deepChart(values, target, label, end) {
  const lo = Math.min(0, ...values),
    hi = Math.max(0.001, target, ...values);
  const y = (v) => 147 - (124 * (v - lo)) / (hi - lo);
  const points = values
    .map((v, i) => `${(60 + (472 * i) / Math.max(1, values.length - 1)).toFixed(1)},${y(v).toFixed(1)}`)
    .join(" ");
  return `<svg viewBox="0 0 545 186" class="deep-chart" role="img" aria-label="${label}随${end}变化">
    <path d="M60 14V147H532" fill="none" stroke="#b3beca"/>
    <path d="M60 ${y(target)}H532" stroke="#e86523" stroke-dasharray="5 5"/>
    <polyline points="${points}" stroke="#176b9e" fill="none" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="${values.length === 1 ? 60 : 532}" cy="${y(values.at(-1))}" r="3.5" fill="#176b9e"/>
    <g fill="#525f71" font-size="13"><text x="54" text-anchor="end" y="27">${fmt(hi, 3)}</text>
    <text x="54" text-anchor="end" y="151">${fmt(lo, 3)}</text><text x="60" y="174">0</text>
    <text x="530" y="174" text-anchor="end">${end}</text><text x="70" y="14">${label}</text></g></svg>`;
}

function deepResult(id, args, rows, json) {
  const metrics = (...pairs) =>
    `<div class="deep-metrics">${pairs.map(([name, v]) => `<div>${name}<b>${v}</b></div>`).join("")}</div>`;
  const formula = (s) => equation("$$" + s + "$$");
  const xyz = (p) => p.map((v) => fmt(v, 2)).join(", ");
  const preview = '<button class="action" data-preview>在页首三维模型查看此姿态 ↑</button>';
  if (id === "pick") return beltPick.result(args, metrics, formula, preview);
  if (id === "ibvs") return cameraLab.result(args, metrics, formula, preview);
  if (lineLabs[id]) return lineResult(id, args, metrics, formula, preview);
  if (id === "interaction") return interactionResult(args, metrics, formula, preview);
  if (id === "moves") return movementResult(args, metrics, formula, preview);
  if (id === "timing") return timingResult(args, metrics, formula);
  if (id === "servo") {
    const { q, saturated, kd, ki } = servoTrace(args);
    const peak = Math.max(0, Math.max(...q) - 0.2);
    return {
      html:
        deepChart(
          q.filter((_, i) => i % 5 === 0),
          0.2,
          "角度 / rad　·　虚线为目标",
          "2 s",
        ) +
        metrics(
          ["超出目标", fmt(peak, 4) + " rad"],
          ["末帧误差", fmt(0.2 - q.at(-1), 4) + " rad"],
          ["饱和时长", saturated + " ms"],
        ) +
        formula(String.raw`u^*=${args[1]}e-${kd}\dot q+${ki}I,\quad |u|\le ${args[6]}\,\mathrm{N\,m}`) +
        "<p>步长 1 ms。P 模式忽略微分、积分设置，PD 模式忽略积分设置。改变增益后看蓝线越过目标几次。</p>",
    };
  }
  if (id === "motion") {
    const { next, u, change, vy } = motionStep(args);
    const valid = next.every((v, i) => v >= chain[i][3][0] && v <= chain[i][3][1]);
    return {
      q: valid ? next : null,
      html:
        metrics(
          ["线性预测 Y 速度", fmt(vy, 2) + " mm/s"],
          ["预计 Y 位移", fmt((vy * args[3]) / 1000, 2) + " mm"],
          ["正解 Y 位移", fmt(change[1], 2) + " mm"],
        ) +
        formula(String.raw`\dot q= (${u.map((x) => fmt(x, 4)).join(",")})\,\mathrm{rad/s}`) +
        formula(String.raw`\Delta p_{B}=(${xyz(change)})\,\mathrm{mm}`) +
        (valid ? preview : "<p>关节超限，不加载此姿态。</p>"),
    };
  }
  if (id === "contact") {
    const f = contactTrace(args);
    return {
      html:
        deepChart(f, 5, "接触力 / N　·　虚线为目标", "25 拍") +
        metrics(
          ["峰值", fmt(Math.max(...f), 2) + " N"],
          ["最后一拍", fmt(f.at(-1), 2) + " N"],
          ["延迟", args[2] + " 拍"],
        ) +
        formula(String.raw`gK_e=${args[1]}\times ${args[0]}=${fmt(args[0] * args[1], 3)}`) +
        `<p>持续接触的线性近似下，${args[2] ? "延迟一拍时，乘积须小于 1" : "无延迟时，乘积须小于 2"}。曲线只展示模型结果。</p>`,
    };
  }
  if (id === "data") {
    const r = rows[args[0] - 1],
      n = 13 - args[1];
    return {
      q: r.next.q_rad,
      html:
        metrics(
          ["轨迹 / 子集", r.episode_id + " / " + r.split],
          ["训练窗口", 7 * n],
          ["验证 / 测试", 2 * n + " / " + n],
        ) +
        formula(
          String.raw`\Delta z=${fmt(r.next.z_mm, 3)}-(${fmt(r.state.z_mm, 3)})\approx ${fmt(r.next.z_mm - r.state.z_mm, 3)}\,\mathrm{mm}`,
        ) +
        `<details><summary>查看当前样本 · ${r.t_ms} ms 至 ${r.t_ms + r.dt_ms} ms</summary><pre>${esc(JSON.stringify(r, null, 2))}</pre></details>
      <div class="deep-buttons"><button data-export class="action">下载 120 条 JSONL</button>${preview}</div>`,
    };
  }
  if (id === "llm") {
    const { loss, p, request } = trainSkills(...args);
    const scores = metrics(
      ["交叉熵", fmt(loss, 3)],
      ...["对齐", "澄清", "重观测"].map((s, i) => [s, fmt(p[i] * 100, 1) + "%"]),
    );
    const stop = skillGate(json, args[0]);
    return {
      request,
      scores,
      html: stop
        ? `<p class="watch"><strong>不执行</strong>　${stop}</p>`
        : `<p><strong>对齐请求通过教学检查</strong>　场景 17 的 cup_blue 绑定到预抓取目标。基座系 TCP 目标为 (380, 120, 140) mm。下一节以这一姿态为零点，在仿真中寻找 J1 修正量。</p>
      <a href="#deep-jepa-plan" class="action">用此目标开始动作规划 →</a>`,
    };
  }
  const [a, epochs, shift, horizon, penalty] = args;
  const { w, loss, mae, count } = trainSweep(rows, epochs, shift);
  const { initial, candidates, first, next } = planSweep(a, w, horizon, penalty);
  return {
    q: initial.q_rad,
    first,
    html:
      deepChart(loss, 0, "训练均方误差 / mm²", epochs + " 轮") +
      metrics(
        ["训练样本", count],
        ["拟合斜率", fmt(w, 3) + " mm/°"],
        ["验证平均绝对误差", fmt(mae, 3) + " mm"],
      ) +
      `<p>在 J1 相对偏角 ±8° 内枚举 ${candidates.length} 条轨迹，每步可转 −2、−1、0、1、2 度。按代价从低到高，代价相同时优先选首步幅度较大的序列。</p>
    <table><thead><tr><th>前三条动作序列（°）</th><th>预测终点（mm）</th><th>代价</th></tr></thead><tbody>${candidates
      .slice(0, 3)
      .map((c) => `<tr><td>${c.seq.join(" → ")}</td><td>${fmt(c.z, 2)}</td><td>${fmt(c.cost, 2)}</td></tr>`)
      .join("")}</tbody></table>` +
      formula(
        String.raw`\hat z_{t+1}=${fmt(initial.z_mm, 2)}+${fmt(w, 3)}\times(${first})\approx ${fmt(initial.z_mm + w * first, 2)}\,\mathrm{mm}`,
      ) +
      metrics(
        ["首步 J1", first + "°"],
        ["首步正解偏差", fmt(next.z_mm, 2) + " mm"],
        ["预测残差", fmt(next.z_mm - initial.z_mm - w * first, 2) + " mm"],
      ) +
      `<p>当前 TCP（mm）　${xyz(initial.tcp_mm)}<br>首步后 TCP（mm）　${xyz(next.tcp_mm)}</p>
    <div class="deep-buttons"><button data-advance class="action" ${!first ? "disabled" : ""}>${first ? "仿真执行首步并重新规划" : "首步为保持"}</button>${preview}</div>`,
  };
}

function mountDeepLab(previewPose) {
  releasePathViewer();
  const root = $("#deepLab");
  if (!root) return;
  const id = root.dataset.lab;
  const fields = [...root.querySelectorAll("input, select")];
  const rows = ["data", "jepa"].includes(id) ? sweepRows() : [];
  const text = root.querySelector("textarea");
  const output = root.querySelector(".deep-result");
  let result;
  const drawPath = attachPathViewer(root, () => result);
  function update() {
    fields.forEach((el) => {
      if (el.type === "range") el.previousElementSibling.textContent = el.value;
    });
    result = deepResult(
      id,
      fields.map((el) => Number(el.value)),
      rows,
      text?.value,
    );
    if (text) root.querySelector(".skill-scores").innerHTML = result.scores;
    output.innerHTML = result.html;
    if (id === "ibvs") root.querySelector(".eye-validation").innerHTML = result.calInfo;
    if (result.plots) root.querySelector(".control-plots").innerHTML = result.plots;
    if (result.status) root.querySelector(".line-state").innerHTML = result.status;
    if (id === "interaction") {
      const mode = Number(fields[0].value);
      const force = mode === 1 || mode === 4;
      fields[4].disabled = force;
      fields[5].disabled = fields[8].disabled = !force;
      fields[6].disabled = fields[7].disabled = mode !== 2 && mode !== 3;
    }
    if (id === "timing") fields[1].disabled = fields[0].value === "0";
    drawPath();
  }
  const pause = labPlayer(root, fields, update);
  root.oninput = () => {
    pause();
    update();
  };
  root.onclick = (e) => {
    const point = e.target.closest("[data-eye-point]");
    if (point) {
      pause();
      fields[2].value = point.dataset.eyePoint;
      update();
      return;
    }
    const b = e.target.closest("button");
    if (!b) return;
    if (b.hasAttribute("data-predict")) {
      text.value = JSON.stringify(result.request);
      update();
    }
    if (b.hasAttribute("data-eye-case")) {
      pause();
      const scenario = Number(b.dataset.eyeCase);
      fields.forEach((el, i) => {
        const f = cameraLab.fields[i];
        el.value = Array.isArray(f[1]) ? f[2] : f[3];
      });
      fields[1].value = scenario === 1 ? "4" : "1";
      if (scenario === 0) fields[4].value = "0.5";
      if (scenario === 1) fields[5].value = "5";
      if (scenario === 2) fields[12].value = "55";
      update();
    }
    if (b.hasAttribute("data-reset") || b.hasAttribute("data-pick-case")) {
      const preset = b.hasAttribute("data-pick-case") ? beltPick.examples[Number(b.dataset.pickCase)][1] : {};
      fields.forEach((el, i) => {
        const f = deepLabs[id].fields[i];
        el.value = preset[i] ?? (Array.isArray(f[1]) ? f[2] : f[3]);
      });
      pause();
      if (text) text.value = text.defaultValue;
      update();
    }
    if (b.hasAttribute("data-export"))
      download("robolab-sweep.jsonl", rows.map((r) => JSON.stringify(r)).join("\n") + "\n");
    if (b.hasAttribute("data-skills"))
      download(
        "robolab-skills.jsonl",
        skillDataset()
          .map((r) => JSON.stringify(r))
          .join("\n") + "\n",
      );
    if (b.hasAttribute("data-advance") && result.first) {
      fields[0].value = Number(fields[0].value) + result.first;
      update();
      previewPose(result.q);
      root.querySelector("[data-advance]").focus({ preventScroll: true });
    }
    if (b.hasAttribute("data-preview") && result.q) {
      previewPose(result.q);
      go("armLab");
    }
  };
  update();
}
