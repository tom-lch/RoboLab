// Run with node web/check-course.cjs. No package installation or network needed.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const katex = require("./katex/katex.min.js");
const scripts = [
  "math",
  "course",
  "model",
  "results",
  "arm-data",
  "kinematics",
  "arm-lessons",
  "arm-lab",
  "advanced",
  "foundation",
  "reader",
  "cases",
  "chapters",
  "research",
  "deep-lessons",
  "motion-control",
  "interaction-control",
  "line-servo",
  "belt-pick",
  "visual-servo",
  "deep-labs",
  "mastery",
];
const code = scripts.map((name) => fs.readFileSync(__dirname + "/" + name + ".js", "utf8")).join("\n");
const {
  knowledge,
  masteryBranches,
  knowledgeInputs,
  mindTree,
  conceptGraph,
  chapterPicker,
  guideRoute,
  masteryExport,
  beltPick,
  cameraLab,
  lineLabs,
  lineReplay,
  linePose,
  countDelta,
  contactRun,
  contactPose,
  interactionFields,
  pathSeries,
  timingTrace,
  deepTopics,
  deepLabs,
  deepArticle,
  deepResult,
  sweepRows,
  trainSweep,
  planSweep,
  skillGate,
  skillDataset,
  trainSkills,
  servoTrace,
  motionStep,
  contactTrace,
  researchTopics,
  researchPose,
  researchDemo,
  researchArticle,
  chain,
  poses,
  armState,
  armQuaternion,
  armLesson,
  forward,
  lessons,
  units,
  quizzes,
  tasks,
  inlineMath,
  chapters,
  casesByWeek,
  coursePath,
  render,
  solveProbe,
  observations,
  trial,
  add,
  mean,
  evaluate,
} = vm.runInNewContext(
  code +
    "\nlet day=0; ({beltPick,cameraLab,lineLabs,lineReplay,linePose,countDelta,contactRun,contactPose,interactionFields,pathSeries,timingTrace,knowledge, masteryBranches, knowledgeInputs, mindTree, conceptGraph, chapterPicker, guideRoute, masteryExport,deepTopics, deepLabs, deepArticle, deepResult, sweepRows, trainSweep, planSweep, skillGate, skillDataset, trainSkills, servoTrace, motionStep, contactTrace,researchTopics,researchPose,researchDemo,researchArticle,chain,poses,armState,armQuaternion,armLesson,forward,lessons,units,quizzes,tasks,inlineMath,chapters,casesByWeek,coursePath,render(i){day=i;units[i].forEach(readUnit)},solveProbe,observations,trial,add,mean,evaluate})",
  { katex, link: String, esc: String, icon: () => "", num: String },
);
for (const track of ["arm", "nav"]) {
  const weeks = coursePath(track).filter((i) => lessons[i].n);
  assert.deepEqual(
    Array.from(weeks, (i) => lessons[i].n),
    Array.from({ length: 24 }, (_, i) => i + 1),
  );
}
let count = 0;
for (const [i, lesson] of lessons.entries()) {
  render(i);
  for (const [question, options, , feedback] of quizzes[i]) {
    [question, ...options, feedback].forEach(inlineMath);
  }
  tasks[i].forEach(([, , description]) => inlineMath(description));
  if (!lesson.n) continue;
  casesByWeek[lesson.hash].forEach(inlineMath);
  const key = lesson.hash,
    list = chapters.get(key);
  assert.equal(list?.length, units[i].length, key);
  assert.equal(casesByWeek[key]?.length, 2, key);
  for (const t of list) {
    const e = t.experiment,
      steps = (e.max - e.min) / e.step;
    assert.ok(steps > 0 && Math.abs(steps - Math.round(steps)) < 1e-7, key);
    for (const x of [e.initial, e.challenge]) {
      const position = (x - e.min) / e.step;
      assert.ok(x >= e.min && x <= e.max && Math.abs(position - Math.round(position)) < 1e-7, key);
      solveProbe(e, x);
    }
    const values = Array.from({ length: Math.round(steps) + 1 }, (_, j) =>
      e.calculate(Number((e.min + j * e.step).toFixed(8))),
    );
    assert.ok(values.every(Number.isFinite) && Math.min(...values) < Math.max(...values), key);
    count++;
  }
}
const truth = [360, 140],
  obs = observations(3, 3, 0);
for (const [j, offset] of [obs[0], mean(obs)].entries()) {
  const result = trial(truth, add(truth, offset));
  const recorded = evaluate()[23 + 10 * j].slice(3);
  assert.deepEqual(result, recorded);
}
console.log(`Verified ${chapters.size} weekly lessons, ${count} experiments and the paired Rizon 4 example.`);

// Cover all formula tabs at preset poses and at both ends of each slider.
let armChecks = 0;
const zero = Array(7).fill(0);
const testQ = [zero, ...Object.values(poses)];
for (const [i, link] of chain.entries()) {
  for (const limit of link[3]) testQ.push(poses.pick.map((q, j) => (j === i ? limit : q)));
}
for (const q of testQ) {
  const { p, columns, info } = armState(q, 0);
  const [w, x, y, z] = armQuaternion(info.R);
  const matrix = [
    1 - 2 * (y * y + z * z),
    2 * (x * y - z * w),
    2 * (x * z + y * w),
    2 * (x * y + z * w),
    1 - 2 * (x * x + z * z),
    2 * (y * z - x * w),
    2 * (x * z - y * w),
    2 * (y * z + x * w),
    1 - 2 * (x * x + y * y),
  ];
  assert.ok(matrix.every((v, k) => Math.abs(v - info.R[k]) < 1e-10));
  for (let i = 0; i < 7; i++) {
    const d = 1e-5;
    const probe = (delta) => forward(q.map((a, k) => (i === k ? a + delta : a)));
    const lo = probe(-d),
      hi = probe(d);
    // dR/dq * R^T is the skew matrix of the base-frame angular velocity.
    const skew = (a, b) =>
      [0, 1, 2].reduce((s, k) => s + ((hi.R[3 * a + k] - lo.R[3 * a + k]) * info.R[3 * b + k]) / (2 * d), 0);
    const derivative = [
      ...p.map((_, k) => (hi.tcp[k] - lo.tcp[k]) / (2 * d)),
      skew(2, 1),
      skew(0, 2),
      skew(1, 0),
    ];
    assert.ok(
      derivative.every((v, k) => Math.abs(v - columns[i][k]) < 1e-6),
      "Jacobian J" + (i + 1),
    );
  }
  for (let joint = 0; joint < 7; joint++)
    for (const { hash } of lessons)
      for (const second of [false, true]) {
        const result = armLesson(hash, armState(q, joint), second);
        inlineMath(result.why);
        for (const eq of [result.eq, result.substitution]) {
          assert.doesNotMatch(eq, /NaN|Infinity|undefined/, hash);
          katex.renderToString(eq, { throwOnError: true, strict: "ignore" });
        }
        armChecks++;
      }
}
console.log("Verified Rizon 4 Jacobians, orientations and " + armChecks + " live formula cases.");

const papers = new Set();
for (const t of researchTopics) {
  assert.ok(lessons.some((l) => l.hash === "week" + t.week));
  assert.ok(researchArticle(t).includes(t.name));
  for (const [id] of t.papers) {
    assert.match(id, /^\d{4}\.\d{5}$/);
    assert.ok(!papers.has(id));
    papers.add(id);
  }
  for (const [, file] of t.books) assert.ok(fs.existsSync(__dirname + "/../" + file), file);
  const pose = researchPose(t);
  const state = armState(pose.q, pose.selected - 1);
  const [, min, max, initial] = t.control;
  for (let v = min; v <= max; v++) {
    const demo = researchDemo(t, state, v);
    for (const eq of [demo.eq, demo.substitution]) {
      assert.doesNotMatch(eq, /NaN|undefined|Infinity/);
      katex.renderToString(eq, { throwOnError: true });
    }
    assert.ok(demo.bars.every(([, n]) => n === null || Number.isFinite(n)));
  }
  const scores = (value) => researchDemo(t, state, value).bars.map(([, n]) => n);
  if (t.id === "llm") {
    assert.ok(scores(initial)[0] < scores(initial)[1]);
    assert.ok(scores(max)[0] > scores(max)[1]);
  } else if (t.id === "jepa") {
    assert.ok(scores(min)[0] < 1e-9 && scores(min)[1] === 0);
    assert.ok(Math.abs(scores(max)[1] - 2) < 1e-8);
  } else if (t.id === "world") {
    assert.ok(scores(5)[0] < 1e-4 && scores(12)[0] > scores(12)[1]);
    const limit = pose.q.slice();
    limit[0] = chain[0][3][1];
    assert.equal(researchDemo(t, armState(limit, 0), 12).bars[2][1], null);
  }
}
console.log(
  "Verified " + researchTopics.length + " research modules and " + papers.size + " distinct paper IDs.",
);

const sweeps = sweepRows();
assert.equal(sweeps.length, 120);
assert.equal(new Set(sweeps.map((r) => r.episode_id)).size, 10);
for (const [i, r] of sweeps.entries()) {
  assert.ok(Math.abs(r.delta_j1_deg - ((r.next.q_rad[0] - r.state.q_rad[0]) * 180) / Math.PI) < 1e-8);
  if (i % 12) assert.deepEqual(r.state, sweeps[i - 1].next);
}
const trained = trainSweep(sweeps, 20, 0);
assert.ok(Math.abs(trained.w - 6.63) < 0.15);
assert.ok(trained.mae < 0.5);
assert.ok(trainSweep(sweeps, 20, 1).mae > trained.mae + 1);
for (let angle = -8; angle <= 8; angle++) {
  let a = angle;
  for (let i = 0; i < 8; i++) {
    const plan = planSweep(a, trained.w, 3, 1);
    a += plan.first;
    assert.ok(Math.abs(a) <= 8);
  }
  assert.equal(a, 0);
}
const valid = { skill: "align", object_id: "cup_blue", scene: 17 };
assert.equal(skillGate(JSON.stringify(valid), 0), null);
for (const bad of [
  "{",
  "null",
  "{}",
  JSON.stringify({ ...valid, scene: 16 }),
  JSON.stringify({ ...valid, q: [] }),
  JSON.stringify({ ...valid, skill: "close" }),
])
  assert.ok(skillGate(bad, 0));
for (const scene of [1, 2, 3]) assert.ok(skillGate(JSON.stringify(valid), scene));
assert.equal(skillDataset().length, 18);
for (let scene = 0; scene <= 3; scene++) {
  const { loss, request } = trainSkills(scene, 30);
  assert.ok(loss < trainSkills(scene, 0).loss);
  assert.equal(request.skill, ["align", "clarify", "observe", "align"][scene]);
  assert.equal(skillGate(JSON.stringify(request), scene) === null, scene === 0);
}
for (const row of skillDataset()) {
  const action = row.messages.at(-1).content;
  assert.equal(skillGate(action, row.scenario) === null, row.scenario === 0);
}
assert.ok(Math.abs(contactTrace([10, 0.05, 0]).at(-1) - 5) < 1e-5);
assert.equal(contactTrace([10, 0.05, 1])[2], 5);
assert.ok(Math.abs(servoTrace([1, 40, 5, 0, 0.3, 0, 6]).q.at(-1) - 0.18) < 0.001);
assert.ok(Math.abs(motionStep([0, 60, 0, 200]).vy - 60) < 1e-8);
for (const t of deepTopics) {
  assert.ok(lessons.some((l) => l.hash === "week" + t.week));
  assert.ok(deepArticle(t).includes('id="deepLab"'));
  const params = deepLabs[t.id].fields;
  for (const pick of ["min", "default", "max"]) {
    const values = params.map(([, lo, hi, init]) =>
      Array.isArray(lo)
        ? pick === "min"
          ? 0
          : pick === "max"
            ? lo.length - 1
            : hi
        : pick === "min"
          ? lo
          : pick === "max"
            ? hi
            : init,
    );
    const { html, q } = deepResult(t.id, values, sweeps, JSON.stringify(valid));
    assert.doesNotMatch(html, /NaN|Infinity|undefined|katex-error/);
    if (q) assert.ok(q.every((v, j) => v >= chain[j][3][0] && v <= chain[j][3][1]));
  }
}
console.log(
  "Verified " +
    deepTopics.length +
    " workshops, command checks, 120 FK transitions, model fit and 17 closed-loop starts.",
);

// Verify routes, goals, dependencies and both interactive diagrams for every branch.
const expectedNodes = [
  ...lessons.map((l) => l.hash),
  ...researchTopics.map((t) => "research-" + t.id),
  ...deepTopics.map((t) => "deep-" + t.id),
].sort();
assert.deepEqual([...knowledge.keys()].sort(), expectedNodes);
assert.deepEqual(Object.keys(masteryBranches).sort(), expectedNodes);
assert.deepEqual(Object.keys(knowledgeInputs).sort(), expectedNodes);
let totalGoals = 0,
  edgeCount = 0;
const visited = new Set();
function visitChapter(id, path = new Set()) {
  if (visited.has(id)) return;
  assert.ok(!path.has(id), "circular dependency at " + id);
  path.add(id);
  for (const source of Object.keys(knowledge.get(id).inputs)) visitChapter(source, path);
  path.delete(id);
  visited.add(id);
}
for (const [id, node] of knowledge) {
  visitChapter(id);
  for (const mode of ["mind", "graph", "list"]) {
    const route = guideRoute("#" + mode + "-" + id);
    assert.equal(route.mode, mode);
    assert.equal(route.id, id);
  }
  const exported = masteryExport({ [id]: [node.goals[0].label] });
  assert.equal(exported.match(/- \[x\]/g).length, 1);
  assert.equal(exported.match(/- \[ \]/g).length, node.goals.length - 1);
  assert.ok(node.branches.length >= 2 && node.goals.length >= 4, id);
  assert.equal(new Set(node.goals.map((g) => g.label)).size, node.goals.length, id);
  const i = lessons.findIndex((l) => l.hash === id);
  const targets = new Set(node.goals.map((g) => g.target));
  if (i >= 0) {
    assert.deepEqual(
      [...targets],
      Array.from(units[i], (_, k) => "unit" + k),
      id,
    );
  } else {
    const d = deepTopics.find((t) => "deep-" + t.id === id);
    const html = d ? deepArticle(d) : researchArticle(researchTopics.find((t) => "research-" + t.id === id));
    for (const anchor of targets) assert.ok(html.includes('id="' + anchor + '"'), id + " " + anchor);
    assert.equal(targets.size, d ? d.text.match(/^## /gm).length : 4, id);
  }
  for (const g of node.goals) {
    assert.ok(g.outcome.length >= 12, id);
    inlineMath(g.outcome);
  }
  const dependencies = Object.entries(node.inputs);
  const related = dependencies.length + Object.keys(node.uses).length;
  assert.ok(related > 0, id);
  for (const [source, via] of dependencies) {
    assert.ok(via.length > 0 && knowledge.get(source).uses[id] === via, id);
  }
  assert.equal(mindTree(node, 0).match(/data-leaf=/g)?.length, node.goals.length, id);
  assert.equal(conceptGraph(node).match(/data-node=/g)?.length, related, id);
  assert.equal(chapterPicker(node).match(/<option /g).length, knowledge.size);
  totalGoals += node.goals.length;
  edgeCount += dependencies.length;
}
console.log(
  `Verified ${knowledge.size} chapter maps, ${totalGoals} mastery goals and ${edgeCount} directed knowledge links.`,
);

for (let scene = 0; scene < 2; scene++) {
  const start = forward(poses.above).tcp,
    end = forward(scene ? poses.pick : poses.end).tcp;
  const dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
  for (let mode = 0; mode < 4; mode++) {
    const path = pathSeries(scene, mode);
    const frames = path.samples;
    assert.equal(frames.length, 101);
    assert.ok(dist(frames[0].tcp, start) < 1e-4 && dist(frames.at(-1).tcp, end) < 1e-4);
    for (const [i, { q, tcp, s }] of frames.entries()) {
      assert.ok(q.every((v, j) => v >= chain[j][3][0] && v <= chain[j][3][1]));
      if (i) assert.ok(dist(q, frames[i - 1].q) < 0.06);
      if (mode === 1)
        assert.ok(
          dist(
            tcp,
            start.map((v, j) => v + s * (end[j] - v)),
          ) < 1e-4,
        );
      if (mode === 3) {
        const center = start.map(
          (v, j) => (v + end[j]) / 2 + (path.h - path.radius) * (scene ? [-1, 0, 0] : [0, 0, 1])[j],
        );
        assert.ok(Math.abs(dist(tcp, center) - path.radius) < 1e-4);
      }
    }
    if (mode === 1 || mode === 3) assert.ok(path.turn < 1e-4);
    if (mode === 1) assert.ok(path.deviation < 1e-4);
    if (mode === 3) assert.ok(Math.abs(path.deviation - path.h) < 1e-4);
    if (mode === 0 || mode === 2) assert.ok(path.deviation > 5);
  }
  assert.ok(dist(pathSeries(scene, 0).samples.at(-1).q, pathSeries(scene, 2).samples.at(-1).q) > 0.1);
}
const clockExample = (mode, stall) => timingTrace([mode, 20, 0.35, 0.15, 0.2, stall, 100]);
assert.equal(clockExample(0, 0).late, 0);
const delayed = clockExample(0, 2);
assert.equal(delayed.trace.length, 40);
assert.equal(delayed.late, 3);
assert.equal(delayed.worst, delayed.trace[19].age);
assert.equal(delayed.trace[20].start, delayed.trace[19].arrived - 0.15);
assert.equal(delayed.trace[22].late, false);
assert.ok(Math.abs(delayed.drift - delayed.worst * 0.1) < 1e-10);
assert.equal(clockExample(1, 2).late, 0);
assert.equal(timingTrace([0, 20, 0.85, 0.15, 0, 0, 100]).late, 0);
console.log("Verified 808 movement samples, circular and linear constraints, RT backlog and NRT timing.");

// Contact model: compare the dynamical response to static balance before and during a surface lift.
const normalParams = interactionFields.slice(2, 9).map((field) => field[3]);
const closeContact = (a, b, eps = 1e-4) => assert.ok(Math.abs(a - b) < eps, `${a} vs ${b}`);
const trials = Array.from({ length: 5 }, (_, mode) => contactRun(mode, normalParams));
for (const [mode, run] of trials.entries()) {
  const expected = [8, 5, 20 / 7, 20 / 7, 5][mode];
  const lifted = [10, 5, 25 / 7, 25 / 7, 5][mode];
  closeContact(run.frames[75].F, expected, 0.001);
  closeContact(run.frames[120].F, lifted, 0.001);
  closeContact(run.final.F, expected);
  assert.ok(run.peak >= lifted);
  assert.equal(run.final.travel, mode === 4 ? 60 : 0);
  for (const f of run.frames) {
    assert.equal(f.F, 5 * Math.max(0, f.x + f.h));
    if (mode === 4) assert.equal(f.F, trials[1].frames[Math.round(f.time * 100)].F);
  }
  for (const angle of [-25, 0, 15, 25]) {
    const f = run.frames[120];
    const { q, tcp, marks, torques, wrench } = contactPose(f, angle);
    const actual = forward(q).tcp;
    closeContact(Math.hypot(...actual.map((v, i) => v - tcp[i])), 0);
    closeContact(
      marks.tangent.reduce((s, v, i) => s + v * wrench[i], 0),
      0,
    );
    closeContact(Math.hypot(...wrench), f.F);
    // Independently approximate generalized force by finite differences of virtual work.
    for (let j = 0; j < 7; j++) {
      const p = (d) => forward(q.map((v, k) => v + (j === k ? d : 0))).tcp;
      const a = p(1e-6),
        b = p(-1e-6);
      closeContact(
        torques[j],
        wrench.reduce((s, v, i) => s + (v * (a[i] - b[i])) / 0.002, 0),
        1e-6,
      );
    }
    const result = deepResult("interaction", [mode, 1.2, ...normalParams, angle]);
    assert.doesNotMatch(result.plots + result.html, /NaN|undefined|Infinity|katex-error/);
    assert.equal(result.plots.match(/<svg/g).length, 2);
  }
}
assert.ok(Math.abs(trials[2].peak - trials[3].peak) > 0.01);
for (const stiffness of [1, 6])
  for (const surface of [2, 12])
    for (const damping of [0.6, 1.6]) {
      const test = contactRun(3, [surface, 1, 3, 10, stiffness, damping, 3]);
      closeContact(test.final.F, (3 * surface * stiffness) / (surface + stiffness), 0.01);
    }
console.log(
  "Verified five control laws, normal force balance, force projections and seven-axis virtual work.",
);

// Conveyor and wrist-camera scenarios use the same ideal target, but different sources of feedback.
assert.equal(countDelta(24, 4080, 4096), 40);
assert.equal(countDelta(4080, 24, 4096), -40);
assert.equal(countDelta(2048, 0, 4096), null);
const replayCase = (id, n, options = {}) => {
  const params = lineLabs[id].fields.map((f) => (Array.isArray(f[1]) ? f[2] : f[3]));
  return lineReplay(id, Object.assign(params, { 0: n }, options));
};
const nearLine = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} vs ${b}`);
for (const id of ["belt", "vision"]) {
  const lab = lineLabs[id];
  for (const [scenario] of lab.fields[0][1].entries()) {
    const series = replayCase(id, scenario);
    assert.equal(series.length, 191);
    for (const [tick, f] of series.entries()) {
      assert.ok(!f.confirmed || f.issued);
      if (f.rejected) {
        assert.equal(f.reference, null);
        if (tick) {
          assert.equal(f.abortedAt, series[tick - 1].abortedAt ?? f.t);
          assert.equal(f.issued, series[tick - 1].issued);
          assert.equal(f.tcp, series[tick - 1].tcp);
          assert.equal(f.height, series[tick - 1].height);
        }
      }
    }
    for (const at of [0, 0.75, 1.3, 1.4, 1.65, 1.9]) {
      const defaults = lab.fields.map((f) => (Array.isArray(f[1]) ? f[2] : f[3]));
      const r = deepResult(id, [scenario, at, ...defaults.slice(2)]);
      assert.doesNotMatch(r.status + r.plots + r.html, /NaN|undefined|Infinity|katex-error/);
      assert.equal(r.plots.match(/<svg/g).length, 2);
    }
  }
  const normal = replayCase(id, 0);
  nearLine(normal[0].tcp, -45);
  nearLine(normal[75].tcp, 60);
  nearLine(normal[140].height, 0);
  nearLine(normal[190].height, 85);
  assert.ok(normal[140].issued && !normal[140].confirmed && normal[150].confirmed);
  const limited = replayCase(id, 0, { 5: 150 });
  nearLine(limited[85].clearance, -54);
  assert.ok(!limited[190].issued && limited[85].rejected);
}
nearLine(replayCase("belt", 2)[140].error, 3.2);
nearLine(replayCase("belt", 4)[140].error, -8);
assert.equal(replayCase("belt", 3)[103].velocity, null);
const blind = replayCase("vision", 1);
nearLine(blind[130].reference, 80);
nearLine(blind[130].anchor.point, 60);
assert.equal(blind[130].velocity, 0);
assert.equal(blind[130].realFrames, 0);
assert.equal(blind[165].anchor.tick, 75);
assert.equal(blind[165].realFrames, 1);
assert.equal(blind[175].realFrames, 3);
assert.equal(blind[175].source, "真实视觉");
assert.ok(blind.at(-1).confirmed);
assert.ok(!replayCase("vision", 1, { 4: 1 }).at(-1).issued);
for (const invalid of [2, 3, 4, 6]) assert.ok(!replayCase("vision", invalid).at(-1).issued);
const pending = replayCase("vision", 5).at(-1);
assert.ok(pending.issued && !pending.confirmed && pending.rejected);
for (const angle of [-15, 0, 15]) {
  const limits = replayCase("belt", 2, { 2: 120, 3: 120, 4: angle, 5: 320 });
  for (const f of limits.filter((_, i) => i % 10 === 0)) {
    const { q, tcp } = linePose(f, angle);
    assert.ok(q.every((v, j) => v >= chain[j][3][0] && v <= chain[j][3][1]));
    assert.ok(Math.hypot(...forward(q).tcp.map((x, i) => x - tcp[i])) < 1e-4);
  }
}
console.log("Verified 12 servo scenarios, counter wrap, occlusion, reacquisition, release and abort logic.");

// Encoder-only tracking and independent capture judgement must not share the hidden part position.
const pickArgs = beltPick.fields.map((f) => (Array.isArray(f[1]) ? f[2] : f[3]));
const pickRun = (options) => beltPick.simulate(Object.assign([...pickArgs], options));
const nominal = pickRun({});
assert.equal(nominal.length, 201);
assert.equal(nominal[13].prev, 4088);
assert.equal(nominal[13].raw, 8);
assert.equal(nominal[13].count, 144);
nearLine(nominal[13].ref, 10.4);
nearLine(nominal[75].s, 60);
nearLine(nominal[75].dv, 0);
assert.equal(nominal[85].stable, 11);
nearLine(nominal[140].s, 112);
assert.ok(nominal[140].issued && !nominal[149].held && nominal[150].held);
for (const [i, gap] of [[140, 56], [145, 50], [150, 44]]) {
  nearLine(beltPick.pose(nominal[i], 0, 0).marks.jawGap, gap);
}
nearLine(nominal[170].object[2], 42.5);
nearLine(nominal[190].object[2], 85);
for (const m of [0, 2]) {
  const miss = pickRun({ 2: m })[150];
  nearLine(miss.along, (m-1)*3.2);
  assert.ok(miss.issued && !miss.held && miss.stop);
}
const skew = pickRun({ 7: 2 })[150];
nearLine(skew.across, 120 * Math.sin(Math.PI / 90));
nearLine(skew.e, 0);
assert.ok(!skew.held && skew.stop);
const slow = pickRun({ 8: 0 })[85];
assert.ok(slow.stop && !slow.issued && Math.abs(slow.e + 80/12) < 0.001);
nearLine(pickRun({ 9: 200, 10: 230 })[85].margin, -9);
assert.ok(!pickRun({ 9: 200, 10: 230 }).at(-1).issued);
assert.ok(pickRun({ 9: 100, 10: 230 }).at(-1).held);
const accel = pickRun({ 0: 1, 4: 120, 5: 160 });
nearLine(accel[150].truth - accel[150].ref, 0.3375);
assert.ok(accel[150].held);
for (const p of accel.slice(150)) nearLine(p.s - p.object[0], accel[150].along);
const slipped = pickRun({ 0: 2 });
for (let i = 0; i <= 150; i++) nearLine(slipped[i].s, nominal[i].s);
nearLine(slipped[150].worst, 8);
assert.ok(slipped[150].stop && !slipped[150].held);
const lost = pickRun({ 0: 3 });
assert.ok(lost[103].stop && !lost.at(-1).issued);
assert.ok(pickRun({ 0: 4 })[150].stop.includes("未知"));
for (const [, preset] of beltPick.examples) {
  const view = deepResult("pick", Object.assign([...pickArgs], preset));
  assert.doesNotMatch(view.status + view.plots + view.html, /NaN|undefined|Infinity|katex-error/);
}
for (const angle of [-12, 0, 12]) {
  for (const f of angle ? accel : nominal) {
    const { q, tcp } = beltPick.pose(f, angle, 0);
    assert.ok(Math.hypot(...forward(q).tcp.map((x, j) => x - tcp[j])) < 1e-4);
    assert.ok(q.every((v, j) => v >= chain[j][3][0] && v <= chain[j][3][1]));
  }
}
console.log("Verified dynamic pick, encoder delay, speed sync, slip, capture and 603 seven-axis poses.");


// Differentiate a fixed 3D point with respect to camera motion, then compare
// all seven projected joint columns with a full FK + reprojection perturbation.
const visualArgs = cameraLab.fields.map((f) => (Array.isArray(f[1]) ? f[2] : f[3]));
const eyeRuns = cameraLab.compare(visualArgs);
const nearVision = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) < tol, `${a} vs ${b}`);
for (const series of eyeRuns) {
  assert.equal(series.length, 101);
  assert.ok(series.at(-1).rms < 0.25);
  for (const f of series) {
    assert.equal(f.stop, "");
    assert.ok(f.dq.every((v) => Math.abs(v) <= 1.000001));
    const measured = cameraLab.planarPose(f.xy);
    const center = [435, 120, 0].map((v, i) => v - f.C.p[i]);
    for (let j = 0; j < 3; j++) {
      nearVision(
        measured.p[j],
        center.reduce((s, v, k) => s + v * f.C.R[k * 3 + j], 0),
      );
      for (let k = 0; k < 3; k++) nearVision(measured.R[3 * j + k], f.C.R[k * 3 + j] * (k === 0 ? 1 : -1));
    }
  }
  for (const index of [0, 15, 60, 100]) {
    const f = series[index];
    const eps = 1e-6;
    for (let j = 0; j < 7; j++) {
      const shifted = (d) => cameraLab.observe(f.q.map((v, k) => (j === k ? v + d : v))).xy.flat();
      const minus = shifted(-eps),
        plus = shifted(eps);
      f.L.forEach((row, i) =>
        nearVision(
          row.reduce((s, v, k) => s + v * f.J[j][k], 0),
          (plus[i] - minus[i]) / (2 * eps),
        ),
      );
    }
  }
}
const shiftedEye = (i, value) => cameraLab.compare(visualArgs.map((v, k) => (i === k ? value : v)));
const shallow = shiftedEye(4, 0.5);
assert.ok(shallow[0].at(-1).rms > 4);
nearVision(shallow[1].at(-1).rms, eyeRuns[1].at(-1).rms);
const cleanMount = cameraLab.calibrate(false);
assert.ok(cleanMount.valid && cleanMount.distances.every((d) => d < 1e-7));
assert.ok(!cameraLab.calibrate(true).valid);
assert.ok(cameraLab.calibrate(false, 5).distances.every((d) => d > 18 && d < 21));
assert.ok(shiftedEye(5, 5)[0].at(-1).calibration > 19);
const zeroArgs = visualArgs.map((v, i) => (i >= 6 ? 0 : v));
for (const r of cameraLab.compare(zeroArgs)) assert.ok(r.every((f) => f.rms < 0.0001));
const outside = cameraLab.compare(visualArgs.map((v, i) => (i >= 6 && i < 13 ? cameraLab.fields[i][2] : v)));
assert.ok(outside.every((r) => r[0].stop));
for (const mode of [0, 1])
  for (let corner = 0; corner < 4; corner++) {
    const args = visualArgs.slice();
    args[0] = mode;
    args[1] = 1.2;
    args[2] = corner;
    const view = deepResult("ibvs", args);
    assert.doesNotMatch(view.plots + view.html, /NaN|Infinity|undefined|katex-error/);
    assert.equal(view.marks.focus, corner);
  }
console.log(
  "Verified IBVS/PBVS projection derivatives, planar poses, calibration degeneracy, bias and field of view.",
);
