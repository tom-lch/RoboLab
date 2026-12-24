const $ = (q) => document.querySelector(q),
  $$ = (q) => [...document.querySelectorAll(q)];
const icon = (name, size = 18) =>
  `<svg class="ico" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8">${paths[name]}</svg>`;
const esc = (t) =>
  String(t)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const num = (i) => ("0" + (i + 1)).slice(-2),
  key = "robolab-v1";
let day = 0,
  state = { checks: {}, answers: {}, notes: {} },
  memoryOnly = false;
try {
  Object.assign(state, JSON.parse(localStorage.getItem(key) || "{}"));
} catch {
  memoryOnly = true;
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    memoryOnly = true;
    notify("浏览器未开放存储，请导出笔记留存");
  }
}
function notify(s) {
  $("#toast").textContent = s;
  $("#toast").className = "on";
  clearTimeout(notify.t);
  notify.t = setTimeout(() => ($("#toast").className = ""), 2300);
}
function download(name, data) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type: "text/plain;charset=utf-8" }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const link = ([text, path]) =>
  `<a href="${encodeURI(path)}" target="_blank" rel="noopener">${icon("book-open", 16)}${text}${icon("arrow-up-right", 15)}</a>`;

const githubRepo = "tom-lch/RoboLab";
let repoStats = null;
let statsStale = false;
let statsRefreshPending = false;

function showGitHubStats() {
  const link = $("#bar .github-link");
  const stars = repoStats?.stars.toLocaleString("zh-CN");
  const forks = repoStats?.forks.toLocaleString("zh-CN");
  const status = repoStats
    ? `${statsStale ? "上次获取 " : ""}${stars} Star · ${forks} Fork`
    : (statsStale ? "暂时无法获取 Star 和 Fork 数" : "正在获取 Star 和 Fork 数");
  link.querySelector(".star-count").textContent = stars ?? "–";
  link.querySelector(".fork-count").textContent = forks ?? "–";
  link.title = `RoboLab · GitHub 仓库 · ${status}`;
  link.setAttribute("aria-label", `在新标签页打开 RoboLab 的 GitHub 仓库，${status}`);
}

async function refreshGitHubStats() {
  if (document.hidden || statsRefreshPending) return;
  statsRefreshPending = true;
  let delay = 120_000;
  try {
    const response = await fetch(`https://api.github.com/repos/${githubRepo}`, {
      signal: AbortSignal.timeout(8000),
      referrerPolicy: "no-referrer",
    });
    if (response.headers.get("x-ratelimit-remaining") === "0") {
      const reset = Number(response.headers.get("x-ratelimit-reset")) * 1000;
      if (reset > Date.now()) delay = Math.max(delay, reset - Date.now());
    }
    if (!response.ok) throw new Error("GitHub API " + response.status);
    const { stargazers_count: stars, forks_count: forks } = await response.json();
    if (![stars, forks].every((n) => Number.isSafeInteger(n) && n >= 0)) {
      throw new Error("Invalid GitHub repository counts");
    }
    repoStats = { stars, forks };
    statsStale = false;
  } catch {
    statsStale = true;
  }
  showGitHubStats();
  setTimeout(() => {
    statsRefreshPending = false;
    refreshGitHubStats();
  }, delay);
}

function pct(d) {
  const a = tasks[d].filter((_, i) => state.checks[d + "-" + i]).length;
  const b = quizzes[d].filter((q, i) => state.answers[d + "-" + i] === q[2]).length;
  return (Math.max(a, readingScore(d)) + b) / (tasks[d].length + quizzes[d].length);
}
function routeList() {
  return coursePath(state.track === "nav" ? "nav" : "arm");
}
function adjacentLesson(dir) {
  const route = routeList();
  if (day === 6 && dir === 1) return route.find((i) => lessons[i].n === 11);
  return route[route.indexOf(day) + dir];
}
function step(dir) {
  const target = adjacentLesson(dir);
  if (target !== undefined) location.hash = lessons[target].hash;
}
function rail() {
  const advanced = day >= 7,
    list = advanced ? routeList().slice(7) : routeList().slice(0, 7);
  const done = list.filter((i) => pct(i) === 1).length,
    progress = Math.round((list.reduce((sum, i) => sum + pct(i), 0) * 100) / list.length);
  const selected = state.track === "nav",
    weekNumber = lessons[day].track ? lessons[day].n : 11;
  const start = "#week1";
  const tabs = `<div class="courseTabs"><a href="#day1" data-selected="${!advanced}">七天实战</a><a href="${start}" data-selected="${advanced}">24 周系统课</a></div>`;
  const branches = `<div class="branches"><a href="#week${weekNumber}" data-selected="${!selected}">机械臂抓取</a><a href="#week${weekNumber}-nav" data-selected="${selected}">移动导航</a></div>`;
  const scroll = !!$(".weekNav") === advanced ? $("nav")?.scrollTop || 0 : 0;
  $("#rail").innerHTML =
    `<div class="logo"><img src="web/mark.svg" alt="">RoboLab<button class="mobile" data-act="close">${icon("x")}</button></div>
 <div class="railbody">${tabs}${advanced ? branches : '<div class="courseName">Flexiv Rizon 4 实战</div>'}<div class="progress"><span>学习进度</span><b>${progress}%</b></div><div class="track"><i style="width:${progress}%"></i></div>
 <div class="cap">${advanced ? `<button data-act="syllabus">六阶段总览 ${icon("arrow-up-right", 14)}</button>` : "课程目录"} <span>${done} / ${advanced ? "24 周" : "7 天"}</span></div>
 ${
   advanced
     ? `<nav class="weekNav">${stageNav(list, day)}</nav>`
     : `<nav>${days
         .slice(0, 7)
         .map(
           ([t, , , sym], i) =>
             `<a href="#day${i + 1}" aria-current="${i === day ? "page" : "false"}">${icon(sym, 21)}<span><small>DAY ${num(i)}</small>${t}</span>${pct(i) === 1 ? icon("circle-check", 17) : i === day ? icon("chevron-right", 16) : ""}</a>`,
         )
         .join("")}</nav>`
 }</div>
 <div class="bottom"><button data-act="guide">${icon("clipboard-list", 20)}实验手册</button><button data-act="library">${icon("library-big", 20)}资料库</button><button data-act="settings">${icon("settings-2", 20)}学习设置</button></div>`;
  const panel = $("nav");
  panel.scrollTop = scroll;
  revealLesson();
}
function revealLesson() {
  const panel = $("nav"),
    active = $("nav [aria-current=page]");
  if (active) {
    const rect = active.getBoundingClientRect(),
      box = panel.getBoundingClientRect();
    if (rect.top < box.top) panel.scrollTop += rect.top - box.top - 38;
    if (rect.bottom > box.bottom) panel.scrollTop += rect.bottom - box.bottom + 10;
  }
}
const sections = [
  ["lab", "box", "交互演示"],
  ["learn", "book-open", "知识精讲"],
  ["work", "code-xml", "实战任务"],
  ["quiz", "circle-help", "随堂测验"],
];
function render() {
  disposeArm();
  stopLab();
  document.body.classList.remove("menu", "expanded");
  const guide = guideRoute(location.hash);
  const chapterHash = guide ? "#" + guide.id : location.hash;
  const reading = researchTopics.find((t) => chapterHash === "#research-" + t.id);
  const labRoutes = {
    "#deep-pick-lab": "#deep-pick",
    "#deep-belt-lab": "#deep-belt",
    "#deep-ibvs-lab": "#deep-ibvs",
    "#deep-vision-lab": "#deep-vision",
    "#deep-jepa-plan": "#deep-jepa",
    "#deep-interaction-lab": "#deep-interaction",
  };
  const topicHash = labRoutes[chapterHash] || chapterHash;
  const workshop = deepTopics.find((t) => topicHash === "#deep-" + t.id);
  const host = workshop || reading;
  day = lessons.findIndex((l) => l.hash === (host ? "week" + host.week : chapterHash.slice(1)));
  if (day < 0) day = lessons.findIndex((l) => l.n === 1);
  const lesson = lessons[day],
    advanced = day >= 7;
  if (lesson.track && lesson.track !== state.track) {
    state.track = lesson.track;
    save();
  }
  const next = adjacentLesson(1);
  const cta = !next ? "学习总结" : day === 6 ? "进入进阶" : advanced ? "下一周" : "下一天";
  const hours = advanced ? 6 : 5;
  const deep = deepTopics.find((t) => lesson.hash === "week" + t.week);
  const relatedId = {
    day4: "servo", day6: "data", week6: "servo", week9: "motion",
    week12: "motion", week19: "jepa", week21: "jepa", week23: "data",
  }[lesson.hash];
  const related = deep || deepTopics.find((t) => t.id === relatedId);
  const controlLinks = {
    day2: ["moves"], day4: ["moves", "interaction", "timing"], day5: ["timing"],
    week7: ["interaction", "timing"], week8: ["motion", "timing", "belt"], week9: ["motion", "belt", "vision"],
    week10: ["vision", "ibvs", "pick"], week11: ["moves", "belt", "ibvs", "pick"], week12: ["belt", "motion"], day1: ["ibvs"], week5: ["ibvs"],
    week14: ["moves", "interaction", "timing", "belt", "vision"], week15: ["interaction"], week16: ["contact", "timing", "vision"],
    week17: ["timing", "belt"], week18: ["moves", "interaction", "llm", "vision", "belt"],
    week22: ["timing"],
  }[lesson.hash] || [];
  const shortcuts = deepTopics.filter((t) => lesson.hash === "week1" || t === related || controlLinks.includes(t.id));
  const back = advanced ? "上一周" : "上一天";
  document.title = (host?.name || days[day][1]) + " · RoboLab";
  rail();
  $("#bar").innerHTML =
    `<button class="mobile" data-act="menu" aria-label="课程目录">${icon("menu", 22)}</button>
    <div class="crumb">${icon("graduation-cap", 20)} ${lesson.stage || "课程学习"} ${icon("chevron-right", 15)}<span>${days[day][0]}</span></div>
    <button class="search" data-act="search" aria-label="搜索课程">${icon("search", 16)}<span>搜索课程</span><kbd>⌘ K</kbd></button>
    <i></i>
    <button data-act="note" aria-label="学习笔记">${icon("notebook-pen")}<span>学习笔记</span></button>
    <a class="github-link" href="https://github.com/${githubRepo}" target="_blank" rel="noopener noreferrer">
      <img src="web/github.svg" width="22" height="22" alt="">
      <span class="github-stats">
        <span class="github-stat">
          <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="#ffbd46" stroke="#c47b08" stroke-width="1.5" stroke-linejoin="round">
            <path d="M12 2 15 8.6 22 9.4 16.8 14.4 18.2 21.5 12 18 5.8 21.5 7.2 14.4 2 9.4 9 8.6Z"/>
          </svg>
          <span class="star-count"></span>
        </span>
        <span class="github-stat">
          <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <circle cx="5" cy="5" r="3"/><circle cx="19" cy="5" r="3"/><circle cx="12" cy="19" r="3"/>
            <path d="M5 8v2a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8M12 12v4"/>
          </svg>
          <span class="fork-count"></span>
        </span>
      </span>
    </a>`;
  showGitHubStats();
  const [topic, title, desc] = days[day];
  const direction = { arm: "机械臂抓取", nav: "移动导航" }[lesson.track] || lesson.stage;
  const badge = advanced ? `${direction} · ${topic}` : lessonName(day);
  const relatedDay = { week13: 3, week14: 4, week18: 5, week20: 6 }[lesson.hash];
  $("#page").innerHTML = `<div class="intro ${advanced ? "advanced" : ""}">
 <div class="meta"><b>${badge}</b><span class="lesson-stats"><i></i>${icon("clock-3", 16)} ${state.short ? 2 : hours} 小时 <i></i>${icon("layers", 16)} ${units[day].length} 个知识点</span></div>
 <h1>${title}</h1><p>${desc}</p>
 ${shortcuts.length ? `<div class="research-shortcuts">原理与实践
    ${shortcuts.map((t) =>
      `<a href="#deep-${t.id}">${t.name}${icon("arrow-up-right", 13)}</a>`).join("")}</div>` : ""}
 ${lesson.n >= 17 || day === 5 ? `<div class="research-shortcuts">研究专题 ${researchTopics.map((t) => `<a href="#research-${t.id}">${t.name}${icon("arrow-up-right", 13)}</a>`).join("")}</div>` : ""}
 <div class="arrows"><button title="${back}" aria-label="${back}" data-act="prev" ${day && lesson.n !== 1 ? "" : "disabled"}>${icon("chevron-left")}</button><button data-act="${next ? "next" : "summary"}">${cta}${icon("arrow-right", 17)}</button></div></div>
 ${guideSlot(lesson.hash)}
 <div class="tabs">${sections.map(([id, ic, lab]) => `<button data-go="${id}">${icon(ic)}${lab}</button>`).join("")}</div>
 <section id="lab"><div id="armLab"></div><div class="sim" id="sim"></div><div id="insight"></div></section>
 <section id="learn"><h2>知识精讲</h2>
 ${readingMenu()}${units[day].map(readUnit).join("")}
 ${researchArticle(researchFor(lesson))}
 ${deepArticle(deep)}
 <h3 class="sub">对照阅读</h3><div class="refs">${refs[day].map(link).join("")}${relatedDay ? `<a href="#day${relatedDay}">${icon("code-xml", 16)}${lesson.n === 20 ? "行为克隆示例" : lesson.n === 14 ? "七轴跟踪示例" : days[relatedDay - 1][0]} · 七天实战${icon("arrow-right", 15)}</a>` : ""}</div></section>
 <section id="work"><h2>实战任务 <small>${state.short ? "2 小时精简版" : hours + " 小时完整版"}</small></h2>
 ${advanced ? readingWork() : ""}
 <p>${state.short ? "先完成标有「核心」的任务。其余任务留作扩展，进度仍按完整课程统计。" : "按顺序完成下列实验，确认达到验收要求后勾选。"} 实验环境与场景参数见<button class="text" data-act="guide">实验手册</button>。</p>
 ${tasks[day].map(([n, t, d], i) => `<label class="task"><input type="checkbox" data-check="${day}-${i}" ${state.checks[day + "-" + i] ? "checked" : ""}><span><b>${t}</b> <small>${n}</small><span>${inlineMath(d)}</span></span></label>`).join("")}
 <div class="code"><div>${icon("code-xml")} Python · ${[6, 12].includes(day) ? "需先导出 CSV" : "可独立运行的示例"}<button data-act="copy">${icon("copy", 15)}复制</button></div><pre><code>${esc(samples[day])}</code></pre></div>
 </section>
 <section id="quiz"><h2>随堂测验</h2><div id="questions"></div></section>
 ${
   day === 6
     ? `<section class="roadmap"><h2>24 周系统课 <small>每周 6 小时</small></h2><p>按阶段补足基础，也可以直接进入第 11 周。专项任选其一，第 17 周起合流。</p><div>${[
         ["1", "数学与运动学"],
         ["6", "控制与感知"],
         ["11", "机械臂抓取与避障"],
         ["11-nav", "移动导航与 SLAM"],
         ["17", "系统工程"],
         ["19", "具身智能"],
         ["23", "综合实战"],
       ]
         .map(
           ([id, name], i) =>
             `<a href="#week${id}"><small>第 ${["1–5", "6–10", "11–16", "11–16", "17–18", "19–22", "23–24"][i]} 周</small>${name}${icon("arrow-right", 16)}</a>`,
         )
         .join("")}</div></section>`
     : ""
 }
 <footer><button data-act="top">${icon("arrow-up")}回到顶部</button><button class="action" data-act="${next ? "next" : "summary"}">${cta + (next ? " · " + days[next][0] : "")}${icon("arrow-right")}</button></footer>`;
  mountGuides(guide);
  setupLab();
  const previewPose = mountArm(lesson);
  mountDeepLab(previewPose);
  mountProbes();
  questions();
  if (guide) $("#guide-" + guide.id).scrollIntoView({ behavior: "instant" });
  else if (labRoutes[location.hash]) $("#deepLab").scrollIntoView({ behavior: "instant" });
  else if (workshop) $("#deep").scrollIntoView({ behavior: "instant" });
  else if (reading) $("#research").scrollIntoView({ behavior: "instant" });
  else window.scrollTo(0, 0);
  activeTab();
}
function questions() {
  $("#questions").innerHTML = quizzes[day]
    .map(([q, opt, k, ex], i) => {
      const ans = state.answers[day + "-" + i];
      return `<article><h3>${num(i)}　${inlineMath(q)}</h3>${opt.map((o, j) => `<button class="option ${ans === j ? (j === k ? "good" : "bad") : ""}" data-choice="${i}-${j}"><b>${"ABC"[j]}</b>${inlineMath(o)}${ans === j ? icon(j === k ? "check" : "x") : ""}</button>`).join("")}${ans === undefined ? "" : `<p class="feedback">${ans === k ? "回答正确。" : "再想一想。"}${inlineMath(ex)}</p>`}</article>`;
    })
    .join("");
}
function activeTab() {
  let n = 0;
  sections.forEach(([id], i) => {
    if ($("#" + id)?.getBoundingClientRect().top < 132) n = i;
  });
  $$(".tabs button").forEach((b, i) => b.classList.toggle("active", i === n));
}
function go(id) {
  $("#" + id)?.scrollIntoView({
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
  });
}
function popup(title, html) {
  document.body.classList.remove("menu");
  const m = $("#modal");
  m.innerHTML = `<div class="pophead"><h2>${title}</h2><button aria-label="关闭" data-act="close">${icon("x", 22)}</button></div><div class="popbody">${html}</div>`;
  if (!m.open) m.showModal();
}
function search() {
  popup(
    "搜索课程",
    '<input id="find" placeholder="输入关键词，如雅可比、碰撞、外参…" aria-label="搜索课程内容"><div id="results"></div>',
  );
  const field = $("#find");
  field.focus();
  field.oninput = () => {
    const word = field.value.trim().toLowerCase();
    let html = "";
    if (word) {
      for (const node of knowledge.values()) {
        const goal = node.goals.find((g) => (g.label + " " + g.outcome).toLowerCase().includes(word));
        if (goal) html += `<button data-guide-hit="${node.id}"><small>${node.tag} · 掌握清单</small>${goal.label}${icon("arrow-up-right",15)}</button>`;
      }
    }
    for (const t of deepTopics) {
      if (word && (t.name + t.title + t.text).toLowerCase().includes(word))
        html += `<button data-deep="${t.id}"><small>原理与实践</small>${t.name}${icon("arrow-up-right", 15)}</button>`;
    }
    if (word)
      for (const t of researchTopics) {
        if (JSON.stringify(t).toLowerCase().includes(word)) {
          html += `<button data-reading="${t.id}"><small>研究专题</small>${t.name}${icon("arrow-up-right", 15)}</button>`;
        }
      }
    orderedLessons().forEach((d) => {
      const group = units[d];
      const add = (t, id) =>
        (html += `<button data-target="${d}:${id}"><small>${lessonName(d)}</small>${t}${icon("arrow-up-right", 15)}</button>`);
      if (!word || (lessonName(d) + (lessons[d].stage || "") + days[d].join("")).toLowerCase().includes(word))
        add(days[d][1], "lab");
      if (word) {
        group.forEach((u, i) => {
          if (
            (u.join(" ") + " " + (chapters.get(lessons[d].hash)?.[i].search || ""))
              .toLowerCase()
              .includes(word)
          )
            add(u[0], "unit" + i);
        });
        if (
          (tasks[d].flat().join("") + (casesByWeek[lessons[d].hash]?.join(" ") || ""))
            .toLowerCase()
            .includes(word)
        )
          add(days[d][0] + " · 实战任务", "work");
      }
    });
    $("#results").innerHTML = html || "<p>没有匹配内容，试试其他关键词。</p>";
  };
  field.oninput();
}
const actions = {
  prev: () => step(-1),
  next: () => step(1),
  menu: () => {
    document.body.classList.add("menu");
    revealLesson();
  },
  close: () => {
    document.body.classList.remove("menu");
    $("#modal").close();
  },
  top: () => window.scrollTo(0, 0),
  search,
  syllabus,
  guide: () => popup("实验手册", advGuide + guide),
  note: () => {
    popup(
      lessonName(day) + " · 学习笔记",
      `<p>${days[day][1]}</p><textarea placeholder="记录预测、实测结果和还没解决的问题…" aria-label="本课笔记">${esc(state.notes[day] || "")}</textarea><div class="popfoot"><small>${memoryOnly ? "存储受限，请导出保存" : "自动保存在当前浏览器"}</small><button class="action" data-act="export">${icon("download", 16)}导出全部笔记</button></div>`,
    );
    $("#modal textarea").oninput = (e) => {
      state.notes[day] = e.target.value;
      save();
    };
  },
  export: () =>
    download(
      "RoboLab-notes.md",
      orderedLessons()
        .map(
          (i) => "# " + lessonName(i) + " " + days[i][1] + "\n\n" + (state.notes[i] || "") + reviewExport(i),
        )
        .join("\n\n") + masteryExport(state.mastery),
    ),
  library: () =>
    popup(
      "课程资料库",
      `<h3>原理与实践</h3>${deepIndex()}<h3>具身智能研究专题</h3>${researchIndex()}<p>专题讲义和三维实验可离线学习。以下资料在新标签页打开，在线原文需要联网。</p>${orderedLessons()
        .map(
          (i) =>
            `<h3>${lessonName(i)} · ${days[i][0]}</h3><div class="refs">${refs[i].map(link).join("")}</div>`,
        )
        .join("")}<h3>扩展资料</h3><div class="refs">${extras.map(link).join("")}</div>`,
    ),
  settings: () =>
    popup(
      "学习设置",
      `<h3>学习时长</h3><p>七天实战每天 5 小时，系统课每周 6 小时。精简模式优先标出核心任务，所有讲解和实验仍可查看。</p><div class="pick"><button class="${!state.short ? "selected" : ""}" data-mode="0">完整版</button><button class="${state.short ? "selected" : ""}" data-mode="1">精简版 · 2 小时</button></div><h3>学习记录</h3><p>周课有两道换数题和一项复盘，也可以做三项扩展复现。两组取较高分，再加随堂测验。七天实战按任务和测验计分。笔记、答案和进度保存在当前浏览器的本地存储中。清理浏览器数据前请导出笔记。</p><button class="text" data-act="summary">查看学习总结 →</button>`,
    ),
  summary: () =>
    popup(
      "学习总结",
      `<p>周课取页内练习和扩展复现的较高分，再加随堂测验。专项分开记录，周进度只计当前路线。</p><div id="results">${orderedLessons()
        .map(
          (i) =>
            `<button data-target="${i}:work">${lessonName(i)} · ${days[i][0]} <b>${Math.round(pct(i) * 100)}%</b></button>`,
        )
        .join("")}</div><button class="action" data-act="export">导出全部笔记</button>`,
    ),
  copy: async () => {
    try {
      await navigator.clipboard.writeText(samples[day]);
      notify("代码已复制");
    } catch {
      const r = document.createRange();
      r.selectNodeContents($("pre code"));
      getSelection().removeAllRanges();
      getSelection().addRange(r);
      notify("代码已选中，请使用复制快捷键");
    }
  },
};
document.addEventListener("click", (e) => {
  const hit = e.target.closest("[data-guide-hit]");
  if (hit) {
    actions.close();
    const id = hit.dataset.guideHit;
    history.pushState(null, "", "#list-" + id);
    render();
    return;
  }
  const workshop = e.target.closest('a[href^="#deep-"], [data-deep]');
  if (workshop) {
    e.preventDefault();
    if ($("#modal").open) actions.close();
    const hash = workshop.hash || "#deep-" + workshop.dataset.deep;
    if (location.hash === hash) go("deep");
    else location.hash = hash;
    return;
  }
  const reading = e.target.closest('a[href^="#research-"], [data-reading]');
  if (reading) {
    e.preventDefault();
    if ($("#modal").open) actions.close();
    const hash = reading.hash || "#research-" + reading.dataset.reading;
    if (location.hash === hash) go("research");
    else location.hash = hash;
    return;
  }
  if (e.target === $("#shade") || e.target.closest("#rail a")) document.body.classList.remove("menu");
  const b = e.target.closest("button");
  if (!b) return;
  const { act, go: id, mode, target, choice } = b.dataset;
  if (act) actions[act]?.(b);
  if (id) go(id);
  if (mode) {
    state.short = mode === "1";
    save();
    actions.close();
    render();
    notify("已更新学习时长");
  }
  if (target) {
    const [d, id] = target.split(":");
    actions.close();
    history.pushState(null, "", "#" + lessons[+d].hash);
    render();
    if (id !== "start") go(id);
  }
  if (choice) {
    let [i, j] = choice.split("-");
    state.answers[day + "-" + i] = +j;
    save();
    questions();
    rail();
  }
});
document.addEventListener("change", (e) => {
  if (e.target.dataset.check) {
    state.checks[e.target.dataset.check] = e.target.checked;
    save();
    rail();
  }
});
window.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    search();
  }
  if (e.key === "Escape" && !$("#modal").open) {
    document.body.classList.remove("expanded", "menu");
    $("[data-act=expand]").innerHTML = icon("maximize-2");
  }
});
window.addEventListener("scroll", activeTab, { passive: true });
window.addEventListener("hashchange", render);

actions.reset = () => setupLab();
actions.expand = (b) => {
  const full = document.body.classList.toggle("expanded");
  b.innerHTML = icon(full ? "minimize-2" : "maximize-2");
};
render();
refreshGitHubStats();
document.addEventListener("visibilitychange", refreshGitHubStats);
