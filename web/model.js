const base = [380, 120];
const deg = Math.PI / 180,
  fmt = (n, d = 1) => Number(n.toFixed(d)).toString(),
  norm = (a) => Math.hypot(...a);
const sub = (a, b) => a.map((x, i) => x - b[i]),
  add = (a, b) => a.map((x, i) => x + b[i]),
  mix = (a, b, t) => a.map((x, i) => x + t * (b[i] - x));
// Standard normal samples from np.random.default_rng(42).normal(size=(10,5,2))
const noise = [
  [
    [0.30471707975443135, -1.0399841062404955],
    [0.7504511958064572, 0.9405647163912139],
    [-1.9510351886538364, -1.302179506862318],
    [0.12784040316728537, -0.3162425923435822],
    [-0.016801157504288795, -0.85304392757358],
  ],
  [
    [0.8793979748628286, 0.7777919354289483],
    [0.06603069756121605, 1.1272412069680329],
    [0.4675093422520456, -0.8592924628832382],
    [0.36875078408249884, -0.9588826008289989],
    [0.8784503013072725, -0.049925910986252896],
  ],
  [
    [-0.18486236354526056, -0.6809295444039414],
    [1.2225413386740303, -0.15452948206880215],
    [-0.4283278221631072, -0.3521335504882296],
    [0.5323091855533487, 0.36544406436407834],
    [0.4127326115959884, 0.43082100300788273],
  ],
  [
    [2.1416476008704612, -0.4064150163846156],
    [-0.5122427290715373, -0.8137727282478777],
    [0.6159794225754956, 1.1289722927208916],
    [-0.11394745765487507, -0.840156476962528],
    [-0.8244812156912396, 0.6505927878247011],
  ],
  [
    [0.7432541712034423, 0.543154268305195],
    [-0.6655097072886943, 0.23216132306671977],
    [0.11668580914072822, 0.21868859672901295],
    [0.8714287779481898, 0.22359554877468227],
    [0.6789135630718949, 0.06757906948889146],
  ],
  [
    [0.28911939868998415, 0.6312882258385404],
    [-1.4571558198556664, -0.31967121635730134],
    [-0.4703726542927955, -0.6388778482433419],
    [-0.27514225122668373, 1.4949413112343959],
    [-0.8658311156932432, 0.9682783545914808],
  ],
  [
    [-1.6828697716158048, -0.33488502998577485],
    [0.1627530651050056, 0.5862223313592781],
    [0.711226579792855, 0.7933472351999252],
    [-0.3487250722484376, -0.46235179266456716],
    [0.8579758812571538, -0.1913043248816149],
  ],
  [
    [-1.2756863233379219, -1.1332872140034806],
    [-0.9194522860016113, 0.49716074405376404],
    [0.14242573607056525, 0.6904853540677682],
    [-0.42725264633653426, 0.15853969107671423],
    [0.6255903939673367, -0.3093465397202384],
  ],
  [
    [0.45677523755741145, -0.6619259410666513],
    [-0.3630538465650718, -0.3817378939983291],
    [-1.1958396455890397, 0.4869724807855818],
    [-0.46940234020272387, 0.01249411872768743],
    [0.48074665890590895, 0.4465311760299441],
  ],
  [
    [0.6653851089727862, -0.09848548450942361],
    [-0.42329831204415375, -0.07971821090639905],
    [-1.6873344339580298, -1.4471124724230873],
    [-1.3226996123544024, -0.9972468276014818],
    [0.3997742267234366, -0.9054790553600608],
  ],
];
// Angles in radians, planar coordinates in mm, time in seconds.
function observations(i, sigma, bias) {
  return noise[i].map(([u, v]) => [(u * sigma * 4) / 3 + bias, (-v * sigma * 4) / 3]);
}
function mean(points) {
  return points.reduce(add, [0, 0]).map((x) => x / points.length);
}
function exportBatch() {
  const header =
    "case_id,condition,method,target_error_mm,tracking_error_mm,min_clearance_mm,placed_error_mm,elapsed_s,success,reason";
  download(
    "RoboLab-paired.csv",
    "\uFEFF" +
      header +
      "\n" +
      evaluate()
        .map((row) => row.join(","))
        .join("\n"),
  );
}

// The obstacle is a sphere, the moving proxies are line segments thickened into capsules.
const obstacle = [420, 0, 20];
function gap(info) {
  const pts = [...info.links.map((l) => l.p), info.tcp];
  let gap = Infinity;
  for (let j = 1; j < pts.length; j++) {
    const d = sub(pts[j], pts[j - 1]),
      v = sub(obstacle, pts[j - 1]);
    const u = Math.min(
      1,
      Math.max(0, v.reduce((s, x, i) => s + x * d[i], 0) / d.reduce((s, x) => s + x * x, 0)),
    );
    gap = Math.min(
      gap,
      norm(
        sub(
          v,
          d.map((x) => u * x),
        ),
      ) -
        45 -
        (j === 8 ? 20 : 50),
    );
  }
  return gap;
}
function pathQ(keys, s) {
  const f = Math.min(keys.length - 1, s * (keys.length - 1)),
    i = Math.min(keys.length - 2, Math.floor(f));
  return mix(poses[keys[i]], poses[keys[i + 1]], f - i);
}
const routes = [
  ["pick", "place"],
  ["pick", "above", "end", "place"],
];
function motion(q0, q1, T = 1, Kp = 40, Kd = 3.8, trace = false, initialVelocity = Array(7).fill(0)) {
  const dt = 0.001,
    q = [...q0],
    v = [...initialVelocity],
    samples = [];
  let peak = 0,
    minGap = Infinity,
    torque = 0;
  const n = Math.round(1000 * T) + 500;
  for (let i = 0; i <= n; i++) {
    const u = Math.min(1, (i * dt) / T),
      s = u ** 3 * (10 - 15 * u + 6 * u * u),
      ds = (30 * u * u * (1 - u) ** 2) / T;
    const ref = mix(q0, q1, s);
    const tau = ref.map((a, j) => Kp * (a - q[j]) + Kd * (ds * (q1[j] - q0[j]) - v[j]));
    const actual = forward(q),
      e = norm(sub(forward(ref).tcp, actual.tcp));
    peak = Math.max(peak, e);
    minGap = Math.min(minGap, gap(actual));
    torque = Math.max(torque, ...tau.map(Math.abs));
    if (trace && i % 5 === 0) samples.push([i * dt, e, ...tau, ...q]);
    if (i === n) break;
    for (let j = 0; j < 7; j++) {
      v[j] += (dt * (tau[j] - 0.2 * v[j])) / 0.1;
      q[j] += v[j] * dt;
    }
  }
  return { q, v, peak, minGap, torque, samples };
}
function approach(xy) {
  let q = [...poses.pick];
  for (let k = 0; k < 12; k++) {
    const unit = forward(q),
      c = unit.tcp;
    const measure = (a) => [...a.tcp, ...a.R.map((x) => x * 160)];
    const err = sub([...xy, 0, 160, 0, 0, 0, -160, 0, 0, 0, -160], measure(unit));
    if (norm(err) < 0.001) return q;
    const J = q.map((_, i) =>
      sub(measure(forward(q.map((x, j) => x + (i === j ? 1e-6 : 0)))), measure(unit)).map(
        (x) => x * 1e6,
      ),
    );
    const dot = (x, y) => x.reduce((a, b, i) => a + b * y[i], 0);
    const A = J.map((row, i) => [
      ...J.map((col, j) => dot(row, col) + (i === j ? 25 : 0)),
      dot(row, err),
    ]);
    for (let i = 0; i < 7; i++) {
      const pivot = A[i][i];
      A[i] = A[i].map((x) => x / pivot);
      for (let j = 0; j < 7; j++)
        if (j !== i) {
          const f = A[j][i];
          A[j] = A[j].map((x, k) => x - f * A[i][k]);
        }
    }
    q = q.map((x, i) => Math.max(chain[i][3][0], Math.min(chain[i][3][1], x + A[i][7])));
  }
  return null;
}
function trial(truth, est) {
  const pick = approach(est),
    error = norm(sub(truth, est));
  if (!pick) return [error, null, null, null, 0, 0, "逆解失败"];
  let prev = poses.above,
    v,
    clearance = Infinity,
    tracking = 0,
    elapsed = 0,
    reason = "成功",
    offset,
    placed = null;
  for (const next of [pick, poses.above, poses.end, poses.place]) {
    const m = motion(prev, next, 1, 40, 3.8, false, v);
    elapsed += 1.5;
    prev = m.q;
    v = m.v;
    clearance = Math.min(clearance, m.minGap);
    tracking = Math.max(tracking, m.peak);
    if (clearance <= 0) {
      reason = "碰撞";
      break;
    }
    const tcp = forward(prev).tcp;
    if (next === pick) {
      offset = sub([...truth, 0], tcp);
      if (norm(offset) > 5) {
        reason = "抓空";
        break;
      }
    }
    if (next === poses.place) {
      placed = norm(sub(add(tcp, offset), [440, -120, 0]));
      if (placed > 5) reason = "落点超差";
    }
  }
  return [error, tracking, clearance, placed, elapsed, +(reason === "成功"), reason];
}
let batch;
function evaluate() {
  if (batch) return batch;
  batch = [];
  for (let c = 0; c < 3; c++)
    for (let m = 0; m < 2; m++)
      for (let i = 0; i < 10; i++) {
        const truth = [340 + 20 * Math.floor(i / 2), 100 + 40 * (i % 2)];
        const obs = observations(i, c === 1 ? 3 : 0, c === 2 ? 8 : 0);
        const est = add(truth, m ? mean(obs) : obs[0]);
        batch.push([
          i + 1,
          ["精确观测", "随机噪声", "系统偏差"][c],
          "A" + (m + 1),
          ...trial(truth, est),
        ]);
      }
  return batch;
}
