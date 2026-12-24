// Workshop data is keyed by stable lesson hashes, independent of sidebar order.
const chapters = new Map();
const raw = String.raw;
function explain(hash, ...entries) {
  chapters.set(hash, entries);
}
function topic(source, controls) {
  const parts = source
    .trim()
    .split("\n")
    .map((line) => line.trim());
  if (parts.length !== 8) throw new Error("Invalid lesson structure: " + parts[0]);
  const [why, first, eq1, second, eq2, meaning, worked, apply] = parts;
  const [x, ux, min, max, step, initial, challenge, y, uy, calculate, substitution, hint] = controls;
  return {
    why,
    first,
    eq1,
    second,
    eq2,
    meaning,
    worked,
    apply,
    experiment: { x, ux, min, max, step, initial, challenge, y, uy, calculate, substitution, hint },
    search: [...parts, x, y, hint].join(" "),
  };
}
function readingMenu() {
  const weekly = chapters.has(lessons[day].hash);
  if (!weekly) return "";
  return `<div class="reading-menu">${units[day].map(([title], i) => `<button data-go="unit${i}"><span>${num(i)}</span>${title}${icon("arrow-right", 15)}</button>`).join("")}</div>
 <p class="reading-tip">先推导，再调节滑块或点击曲线核对算例。每节末尾有一道换数练习。Rizon 4 案例采用本地七轴模型或标明假设的工作站场景，参数仅供离线推演。</p>`;
}
function readUnit([title, intro, f, detail, mis, test, answer], i) {
  const t = chapters.get(lessons[day].hash)?.[i];
  const quick = `<p>${inlineMath(intro)}</p>${equation(f)}<p>${inlineMath(detail)}</p>`;
  const end = `<p class="watch"><strong>容易出错</strong>　${inlineMath(mis)}</p><details><summary>${icon("lightbulb", 17)}<span>${inlineMath(test)}</span>${icon("chevron-down", 16)}</summary><p>${inlineMath(answer)}</p></details>`;
  const heading = `<h3><em>${num(i)}</em>${title}</h3>`;
  if (!t) return `<article id="unit${i}">${heading}${quick}${end}${dailyReading(i)}</article>`;
  const step = (n, p, eq) =>
    `<div class="proof-line"><span>${n}</span><div><p>${inlineMath(p)}</p>${equation("$$" + eq.replaceAll(" | ", "\n") + "$$")}</div></div>`;
  const e = t.experiment;
  return `<article class="chapter" id="unit${i}">${heading}
 <p>${inlineMath(intro)}</p><p>${inlineMath(t.why)}</p>
 <h4>从原理推到公式</h4>${step(1, t.first, t.eq1)}${step(2, t.second, t.eq2)}
 <h4>${lessons[day].n >= 17 ? "怎样解释这个结果" : "物理意义"}</h4>
 <p>${inlineMath(t.meaning)}</p><p>${inlineMath(detail)}</p>
 <div class="worked"><h4>${icon("code-xml", 18)}算例</h4><p>${inlineMath(t.worked)}</p></div>
 <div class="experiment" id="probe${i}" data-probe="${i}">
 <div class="probe-head"><strong>${icon("activity", 18)}交互推演</strong><button type="button" class="restore">${icon("rotate-ccw", 14)}恢复算例</button></div>
 <div class="probe-grid"><div class="plot"></div>
 <div class="probe-params"><label>${e.x} <output></output><input type="range" min="${e.min}" max="${e.max}" step="${e.step}" value="${e.initial}" aria-label="${e.x}"></label>
 <div class="probe-value"><span>${e.y}</span><strong></strong></div><div class="replace-math"></div></div></div>
 <p>${inlineMath(e.hint)}</p></div>
 <div class="on-arm"><h4>${icon("box", 18)}Flexiv Rizon 4 · ${lessons[day].track === "nav" ? "移动工作站应用" : "工作站应用"}</h4><p>${inlineMath(t.apply)}</p><button class="arm-link" data-go="armLab" data-show-arm="${i}">${icon("box",16)}在三维模型中验证本节公式 ↑</button></div>
 <form class="practice" data-problem="${i}"><h4>换个数，自己算</h4>
 <p>保持图中其他条件，令${e.x}为 ${e.challenge} ${e.ux}。${e.y}是多少？</p>
 <div><input type="number" inputmode="decimal" step="any" required placeholder="保留两位小数" aria-label="${e.y}的计算值"><span>${e.uy}</span><button class="action">核对答案</button></div>
 <div role="status" class="verdict"></div></form>
 ${end}
 <details class="review"><summary>${icon("book-open", 17)}速查本节公式与要点${icon("chevron-down", 16)}</summary>${equation(f)}</details>
 <div class="chapter-links"><button data-go="learn">${icon("arrow-up", 15)}回到精讲目录</button><button data-go="${i === 0 ? "unit1" : "work"}">${i === 0 ? "下一个知识点" : "进入实战任务"}${icon("arrow-right", 16)}</button></div></article>`;
}
function solveProbe(e, x) {
  const value = e.calculate(x);
  const replacement = e.substitution.replaceAll("@", x < 0 ? "(" + x + ")" : String(x));
  return typeset(replacement + String.raw`\approx ${fmt(value, 3)}`);
}
function mountProbes() {
  const list = chapters.get(lessons[day].hash);
  if (!list) return;
  $("#reflection").oninput = (ev) => {
    state.reflections ??= {};
    state.reflections[day] = ev.target.value;
    save();
  };
  mountStation();
  $$(".experiment").forEach((node, i) => {
    const e = list[i].experiment;
    const slider = node.querySelector("input"),
      plot = node.querySelector(".plot");
    const count = Math.round((e.max - e.min) / e.step);
    const values = series(count + 1, (j) => e.calculate(Number((e.min + e.step * j).toFixed(8))));
    const min = Math.min(...values),
      max = Math.max(...values);
    const px = (x) => 55 + (308 * (x - e.min)) / (e.max - e.min),
      py = (y) => 157 - (116 * (y - min)) / (max - min || 1);
    const tick = (n) => fmt(n, Math.abs(n) < 1 ? 3 : 2);
    const grid = series(3, (k) => {
      const y = min + ((max - min) * k) / 2,
        x = e.min + ((e.max - e.min) * k) / 2;
      return (
        segment(55, py(y), 363, py(y)) +
        label(48, py(y) + 4, tick(y), ink, "end", 12) +
        label(px(x), 178, tick(x), ink, "middle", 12)
      );
    }).join("");
    const line = values.map((v, j) => [px(e.min + e.step * j), py(v)]);
    const marks = count <= 30 ? line.map((p) => point(...p, blue, 3)).join("") : "";
    plot.innerHTML = `<svg viewBox="0 0 398 212" role="img" aria-label="${e.y}随${e.x}的变化">${grid}${label(55, 19, e.y + (e.uy ? " (" + e.uy + ")" : ""), ink, "start", 13)}${label(209, 204, e.x + (e.ux ? " (" + e.ux + ")" : ""), ink, "middle", 13)}${min < 0 && max > 0 ? segment(55, py(0), 363, py(0), "#a2b1bf", 1.5) : ""}${trace(line, blue, 2.4)}${marks}<g></g></svg>`;
    const update = () => {
      const x = Number(slider.value),
        y = e.calculate(x);
      slider.style.setProperty("--pct", (100 * (x - e.min)) / (e.max - e.min) + "%");
      node.querySelector("output").textContent = x + " " + e.ux;
      node.querySelector(".probe-value strong").textContent = fmt(y, 3) + " " + e.uy;
      node.querySelector(".replace-math").innerHTML = solveProbe(e, x);
      plot.querySelector("g").innerHTML =
        segment(px(x), py(y), px(x), 157, orange, 1.6, "4 3") + point(px(x), py(y), orange, 5.5);
    };
    slider.oninput = update;
    node.querySelector(".restore").onclick = () => {
      slider.value = e.initial;
      update();
    };
    plot.onclick = (event) => {
      const rect = plot.querySelector("svg").getBoundingClientRect();
      const v = ((398 * (event.clientX - rect.left)) / rect.width - 55) / 308;
      slider.value = e.min + Math.round(v * count) * e.step;
      update();
    };
    update();
    const form = $('[data-problem="' + i + '"]'),
      answer = form.querySelector("input"),
      verdict = form.querySelector(".verdict");
    const key = lessons[day].hash + "-" + i;
    function check() {
      const expected = e.calculate(e.challenge);
      const good = Math.abs(answer.valueAsNumber - expected) <= 0.005000001;
      verdict.dataset.pass = String(good);
      verdict.innerHTML = good
        ? `计算正确。${solveProbe(e, e.challenge)} ${e.uy}`
        : `还差一步。检查单位和代入顺序，再试一次。<details><summary>查看代入过程 ${icon("chevron-down", 14)}</summary>${solveProbe(e, e.challenge)} ${e.uy}</details>`;
    }
    answer.oninput = () => {
      verdict.textContent = "";
    };
    form.onsubmit = (ev) => {
      ev.preventDefault();
      check();
      state.practice ??= {};
      state.practice[key] = answer.value;
      save();
      $(".work-links").innerHTML = progressLinks();
      rail();
    };
    if (state.practice?.[key] !== undefined) {
      answer.value = state.practice[key];
      check();
    }
  });
}

function practicePassed(i, k) {
  const hash = lessons[i].hash,
    value = state.practice?.[hash + "-" + k];
  if (!value) return false;
  const e = chapters.get(hash)[k].experiment;
  return Math.abs(Number(value) - e.calculate(e.challenge)) <= 0.005000001;
}
function readingScore(i) {
  if (!chapters.has(lessons[i].hash)) return 0;
  return (
    Number(practicePassed(i, 0)) + Number(practicePassed(i, 1)) + Number(!!state.checks["reflect-" + i])
  );
}
function progressLinks() {
  return units[day]
    .map(
      ([title], i) =>
        `<button data-go="probe${i}">${icon(practicePassed(day, i) ? "circle-check" : "arrow-up", 16)}${num(i)}　${title} · ${practicePassed(day, i) ? "已答对" : "去试算"}</button>`,
    )
    .join("");
}
function readingWork() {
  const [prompt, solution] = casesByWeek[lessons[day].hash];
  return `<div class="reading-work">
 <p>完成两道换数题、下方复盘和随堂测验，即可在本页完成本周学习。实战进度按页内练习与扩展复现两组中完成较多的一组计算。</p>
 <div class="work-links">${progressLinks()}</div>
 ${lessons[day].n >= 23 ? stationExercise() : ""}
 <h3>${icon("notebook-pen", 18)} 本周复盘</h3><p>${inlineMath(prompt)}</p>
 <textarea id="reflection" aria-label="本周复盘" placeholder="写下你观察到的数据、原因，以及怎样在工作站里验证。">${esc(state.reflections?.[day] || "")}</textarea>
 <div class="record-caption">${memoryOnly ? "浏览器存储受限，请导出保存" : "在本机自动保存，随学习笔记一起导出"}<button data-act="export">${icon("download", 15)}导出笔记</button></div>
 <details><summary>${icon("lightbulb", 16)}核对参考分析 ${icon("chevron-down", 16)}</summary><p>${inlineMath(solution)}</p></details>
 <label class="review-check"><input type="checkbox" data-check="reflect-${day}" ${state.checks["reflect-" + day] ? "checked" : ""}>我能用实验结果解释这一现象</label>
 </div><h3 class="extra-title">扩展复现 · 选做</h3>`;
}
function reviewExport(i) {
  const hash = lessons[i].hash;
  if (!casesByWeek[hash]) return "";
  const rows = units[i]
    .map(([t], k) => {
      const answer = state.practice?.[hash + "-" + k];
      if (!answer) return "";
      const e = chapters.get(hash)[k].experiment;
      return `- ${t}　${e.x} ${e.challenge} ${e.ux}，${e.y} ${answer} ${e.uy}（${practicePassed(i, k) ? "正确" : "待复习"}）`;
    })
    .filter(Boolean);
  if (state.reflections?.[i])
    rows.push("## 本周复盘\n\n" + casesByWeek[hash][0] + "\n\n" + state.reflections[i]);
  return rows.length ? "\n\n" + rows.join("\n\n") : "";
}
function dailyReading(i) {
  const ids = [
    [
      [9, 0],
      [2, 0],
      [2, 1],
      [9, 1],
      [13, 0, "-nav"],
    ],
    [
      [3, 0],
      [4, 1],
      [5, 0],
      [5, 1],
    ],
    [
      [4, 0],
      [13, 0],
      [13, 1],
      [14, 1, "-nav"],
    ],
    [
      [8, 0],
      [6, 0],
      [7, 0],
      [14, 1],
      [6, 1],
    ],
    [
      [18, 0],
      [16, 0],
      [18, 1],
      [23, 1],
    ],
    [
      [9, 1],
      [10, 1],
      [20, 0],
      [21, 0],
    ],
    [
      [16, 1],
      [23, 0],
      [24, 0],
      [24, 1],
    ],
  ];
  const [w, k, suffix = ""] = ids[day][i];
  const target = lessons.findIndex((l) => l.hash === "week" + w + suffix);
  return `<button class="study-more" data-target="${target}:unit${k}">${icon("book-open", 16)}${lessonName(target)} · ${units[target][k][0]} ${icon("arrow-right", 15)}</button>`;
}

// Rerun a seven-joint trial with the same observation stream for both estimators.
function stationExercise() {
  return `<div class="station"><h3>七轴仿真 · 单帧与五帧对照</h3>
 <p>用同一批观测，在浏览器中实际计算两次取放。目标为随机噪声组 04 号，真值 ${typeset("(360,140,0)")} mm，每轴像素噪声标准差为 3 px。试着改变 X 方向的固定外参偏差，观察五帧均值何时也会抓空。</p>
 <label class="slide">外参偏差 <output></output><input aria-label="对照实验外参偏差" type="range" min="-10" max="10" step="1" value="0"></label>
 <div class="run-pair" aria-live="polite"></div>
 <p>每段运动和保持合计 1.5 s。几何闭合容差为 5 mm。抓空后不再搬运，落点误差显示为未执行。这里的秒数只计仿真运动，和时序课的合成通信耗时分开统计。</p>
 <button type="button" class="text" id="keep-pair">${icon("notebook-pen", 16)}把这组结果记到复盘</button></div>`;
}
function mountStation() {
  const panel = $(".station");
  if (!panel) return;
  const slider = panel.querySelector("input");
  let report = "";
  const run = () => {
    const bias = +slider.value,
      truth = [360, 140],
      obs = observations(3, 3, bias);
    slider.style.setProperty("--pct", 5 * (bias + 10) + "%");
    panel.querySelector("output").textContent = bias + " mm";
    const result = [obs[0], mean(obs)].map((offset) => trial(truth, add(truth, offset)));
    const mmText = (v) => (v == null ? "未执行" : fmt(v, 2) + " mm");
    const lines = [
      ["终态", (r) => r[6]],
      ["定位误差", (r) => mmText(r[0])],
      ["跟踪峰值", (r) => mmText(r[1])],
      ["最小净距", (r) => mmText(r[2])],
      ["落点误差", (r) => mmText(r[3])],
      ["运动时间", (r) => fmt(r[4]) + " s"],
    ];
    panel.querySelector(".run-pair").innerHTML =
      `<table><thead><tr><th>指标</th><th>A1 · 单帧</th><th>A2 · 五帧</th></tr></thead><tbody>${lines.map(([name, fn]) => `<tr><th>${name}</th>${result.map((r) => `<td>${fn(r)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
    report =
      `04 号 · X 外参偏差 ${bias} mm\n` +
      result
        .map((r, i) => `A${i + 1}　` + lines.map(([name, fn]) => name + " " + fn(r)).join("，"))
        .join("\n");
  };
  slider.oninput = run;
  run();
  $("#keep-pair").onclick = () => {
    const field = $("#reflection");
    field.value = [field.value.trim(), report].filter(Boolean).join("\n\n");
    field.oninput({ target: field });
    notify("已写入本周复盘");
  };
}
