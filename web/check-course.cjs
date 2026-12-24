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
];
const code = scripts.map((name) => fs.readFileSync(__dirname + "/" + name + ".js", "utf8")).join("\n");
const {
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
    "\nlet day=0; ({researchTopics,researchPose,researchDemo,researchArticle,chain,poses,armState,armQuaternion,armLesson,forward,lessons,units,quizzes,tasks,inlineMath,chapters,casesByWeek,coursePath,render(i){day=i;units[i].forEach(readUnit)},solveProbe,observations,trial,add,mean,evaluate})",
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
