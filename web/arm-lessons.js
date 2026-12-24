// Base-frame geometric Jacobian, mm/rad above and rad/rad below.
function armState(q, index) {
  const info = forward(q),
    p = info.tcp;
  const col = (r, k) => [r[k], r[k + 3], r[k + 6]];
  const dot = (a, b) => a.reduce((s, x, j) => s + x * b[j], 0);
  const columns = chain.map(([, , axis], i) => {
    const link = info.links[i + 1],
      a = col(link.R, axis),
      b = sub(p, link.p);
    return [...a.map((v, j) => a[(j + 1) % 3] * b[(j + 2) % 3] - a[(j + 2) % 3] * b[(j + 1) % 3]), ...a];
  });
  const J = columns[index],
    v = J.slice(0, 3),
    axis = J.slice(3);
  const ref = [380, 120, 0],
    error = sub(ref, p);
  const delta = poses.pick[index] - q[index],
    radius = norm(v);
  const margins = chain.map((c, j) => Math.min(q[j] - c[3][0], c[3][1] - q[j]));
  return { q, index, info, p, columns, v, axis, col, dot, ref, error, delta, radius, margins };
}

// Each pair is a 3D transfer of the week's two concepts. Dynamic terms use
// full precision internally. Constant assumptions belong to the example only.
function armLesson(hash, s, second) {
  const { q, index: i, info, p, columns, v, axis, col, dot, ref, error, delta, radius, margins } = s;
  const [x, y, z] = p,
    R = info.R,
    length = norm(error),
    a = q[i],
    j = i + 1;
  const f = (x, d = 2) => fmt(x, d),
    vec = (v, d = 1) => "(" + v.map((x) => f(x, d)).join(",\\,") + ")";
  const target = { point: ref };
  const show = (why, eq, substitution, marks) => ({ why, eq, substitution, marks });
  const t = String.raw;
  const w =
    { day1: "9", day2: "3", day3: "13", day4: "7", day5: "18", day6: "20", day7: "24" }[hash] ||
    hash.slice(4);
  const tip = add(p, dot3(R, [40, 0, 0])),
    up = col(R, 2),
    right = col(R, 0);
  const speed = 0.2 * radius,
    dt = 0.05;
  const reach = Math.hypot(x, y);
  const near = length <= 5;
  switch (w) {
    case "1":
      return !second
        ? show(
            "把基座向上的单位向量投影到工具蓝轴。拖 J6 使工具倾斜，观察同向、垂直和反向对应的符号。",
            t`\hat z_B^\top\hat z_T=\cos\theta`,
            t`(0,0,1)\cdot ${vec(up, 3)}=${f(up[2], 3)}`,
          )
        : show(
            "转动 J7，观察工具红轴的三个分量。它们会变化，但列向量长度始终为 1。",
            t`R_T e_x=\hat x_T,\quad \|\hat x_T\|=1`,
            t`\|${vec(right, 3)}\|\approx ${f(norm(right), 4)}`,
          );
    case "2":
      return !second
        ? show(
            "橙点在工具红轴正向 40 mm。拖动 J7，比较点的位置和方向。平移只加在点上。",
            t`p_F=p_T+40R_Te_x`,
            t`p_F\approx ${vec(tip)}\ \mathrm{mm}`,
            { point: tip },
          )
        : show(
            "橙点固定在抓取目标 $(380,120,0)$ mm。转动腕部，看同一个点在工具坐标系中的读数。",
            t`{}^Tp_G=R_T^\top(p_G-p_T)`,
            t`{}^Tp_G\approx ${vec([0, 1, 2].map((k) => dot(error, col(R, k))))}\ \mathrm{mm}`,
            target,
          );
    case "3": {
      const rest = [...q];
      rest[i] = poses.pick[i];
      const start = forward(rest),
        old = second ? add(start.tcp, dot3(start.R, [40, 0, 0])) : start.tcp;
      const now = second ? tip : p,
        dr = sub(now, info.links[j].p);
      const r = norm(
        sub(
          dr,
          axis.map((v) => v * dot(axis, dr)),
        ),
      );
      return show(
        second
          ? "在工具红轴上取距 TCP 40 mm 的指尖点。切换抓取 A，点选 J7，再按 $+10^\\circ$，指尖走过的弦长约 6.97 mm。紫线连接两个指尖位置。"
          : "以抓取 A 的所选关节角为起点，其他轴保持当前值。拖 J1 再试 J7，比较 TCP 到转轴的垂距与弦长。橙点标出起点。",
        t`d=2r_{${second ? "F" : "T"}}|\sin(\Delta q_{${j}}/2)|`,
        t`2\cdot ${f(r)}|\sin(${f(-delta, 4)}/2)|\approx ${f(norm(sub(now, old)))}\ \mathrm{mm}`,
        { point: old, path: [old, now] },
      );
    }
    case "4": {
      const step = dot(v, error) / (radius ** 2 + 30 ** 2);
      return !second
        ? show(
            "选抓取 A 或 B 都能到达橙点。拖动关节，比较目标和 TCP 的距离。残差大只说明这个姿态没有命中。",
            t`e=p_G-p_T,\quad d=\|e\|`,
            t`\|${vec(error)}\|\approx ${f(length)}\ \mathrm{mm}`,
            target,
          )
        : show(
            "把平面逆解换成七轴局部试探。固定其余轴，只用当前这一列将误差投影到可动方向，阻尼为 30 mm/rad。结果仅为线性化建议。",
            t`\Delta q_j=\frac{J_{v,j}^\top e}{\|J_{v,j}\|^2+30^2}`,
            t`\frac{${f(dot(v, error), 1)}}{${f(radius)}^2+900}\approx ${f(step, 4)}\ \mathrm{rad}`,
            target,
          );
    }
    case "5":
      return !second
        ? show(
            "假设只让所选关节以 0.2 rad/s 转动。紫线从 TCP 指向按当前速度外推 1 秒的位置。比较 J1 和 J7 的线速度。",
            t`v_T=J_{v,${j}}\dot q_{${j}}`,
            t`0.2\cdot ${vec(v)}\approx ${vec(v.map((u) => u * 0.2))}\ \mathrm{mm/s}`,
            {
              path: [
                p,
                add(
                  p,
                  v.map((u) => u * 0.2),
                ),
              ],
            },
          )
        : show(
            "冻结其余关节，此时唯一的奇异值是这列的长度。尝试沿可动方向修正 5 mm，阻尼取 20 mm/rad。J7 对轴上 TCP 的位置贡献为零。",
            t`\Delta q_j=\frac{5\sigma}{\sigma^2+20^2}`,
            t`\frac{5\cdot ${f(radius)}}{${f(radius)}^2+400}\approx ${f((5 * radius) / (radius ** 2 + 400), 5)}\ \mathrm{rad}`,
          );
    case "6":
      return !second
        ? show(
            "在 TCP 挂 1 kg 点载荷。由竖直位移对关节角的导数算静态补偿力矩。试试 J1 和 J2，忽略臂自重和摩擦。",
            t`\tau_{g,j}=mg\,J_{z,j}/1000`,
            t`9.81\cdot(${f(v[2])})/1000\approx ${f(0.00981 * v[2], 3)}\ \mathrm{N\,m}`,
          )
        : show(
            "同一载荷到所选转轴的垂距就是线速度雅可比列长。伸展和折叠机械臂，比较额外惯量。",
            t`\Delta M_{jj}=m(r/1000)^2`,
            t`1\cdot(${f(radius)}/1000)^2\approx ${f((radius / 1000) ** 2, 5)}\ \mathrm{kg\,m^2}`,
          );
    case "7":
      return !second
        ? show(
            "用抓取 A 作关节参考，静止时只算比例项。拖动所选轴跨过目标角，观察恢复力矩换向。增益取 40 N·m/rad。",
            t`\tau_P=K_p(q^*_j-q_j)`,
            t`40(${f(poses.pick[i], 4)}-(${f(a, 4)}))\approx ${f(40 * delta)}\ \mathrm{N\,m}`,
          )
        : show(
            "把当前角度看作响应样本，以抓取 A 为终点。2% 误差带以零角到目标角的阶跃为基准。单次入带不能证明已经稳定。",
            t`|e_j|\le 0.02|q_j^*|`,
            t`${f(Math.abs(delta), 5)}${Math.abs(delta) <= 0.02 * Math.abs(poses.pick[i]) ? "\\le" : ">"}${f(0.02 * Math.abs(poses.pick[i]), 5)}\ \mathrm{rad}`,
          );
    case "8":
    case "14": {
      const path = Array.from({ length: 31 }, (_, k) => forward(mix(q, poses.pick, k / 30)).tcp);
      const d = Math.abs(delta);
      if (w === "14" && second)
        return show(
          "把当前读数当作跟踪样本，橙点是抓取目标。位置预算为 5 mm，比较 A、B 两个解与偏转后的余量。",
          t`m=5-\|p_T-p_G\|`,
          t`5-${f(length)}\approx ${f(5 - length)}\ \mathrm{mm}`,
          target,
        );
      return show(
        "紫线是当前姿态到抓取 A 的七轴同步插值轨迹。采用 2 秒五次时间律，观察所选关节的峰值。未进行碰撞检测。",
        w === "14"
          ? t`j_{\max}=60|\Delta q_j|/T^3`
          : second
            ? t`\alpha_{\max}=\frac{10|\Delta q_j|}{\sqrt{3}T^2}`
            : t`\omega_{\max}=1.875|\Delta q_j|/T`,
        w === "14"
          ? t`60\cdot ${f(d, 4)}/8\approx ${f((60 * d) / 8, 3)}\ \mathrm{rad/s^3}`
          : second
            ? t`10\cdot ${f(d, 4)}/(4\sqrt3)\approx ${f((10 * d) / (4 * Math.sqrt(3)), 3)}\ \mathrm{rad/s^2}`
            : t`1.875\cdot ${f(d, 4)}/2\approx ${f((1.875 * d) / 2, 3)}\ \mathrm{rad/s}`,
        { point: ref, path },
      );
    }
    case "9": {
      const depth = 800 - z;
      if (depth <= 0)
        return show(
          "TCP 已在相机平面上或后方，没有有效的前向投影。切换到抓取 A 再观察。",
          t`Z_C=800-z_T`,
          t`Z_C=${f(depth)}\ \mathrm{mm}`,
        );
      return !second
        ? show(
            "固定俯视相机在 $(300,0,800)$ mm，焦距 600 px，主点 $(320,240)$。选抓取 A 再拖 J1，观察像素位置。图像范围外的值是投影外推。",
            t`(u,v)=(320,240)+\frac{600}{Z_C}(x-300,-y)`,
            t`Z_C=${f(depth)},\quad (u,v)\approx ${vec([320 + (600 * (x - 300)) / depth, 240 - (600 * y) / depth])}\ \mathrm{px}`,
          )
        : show(
            "假定像素标准差 3 px，忽略深度和外参误差。拖关节改变深度，比较同一像素噪声对应的毫米误差。",
            t`\sigma_X=Z_C\sigma_u/f_x`,
            t`${f(depth)}\cdot3/600\approx ${f(depth * 0.005)}\ \mathrm{mm}`,
          );
    }
    case "10":
      return !second
        ? show(
            "从当前 TCP 的 X 坐标开始，只让选中轴以 0.2 rad/s 运动，用一阶模型预测 50 ms 后的位置。",
            t`\hat x^-=x+J_{x,j}\dot q_j\Delta t`,
            t`${f(x)}+(${f(v[0])})\cdot0.01\approx ${f(x + v[0] * 0.01)}\ \mathrm{mm}`,
          )
        : show(
            "当前 X 是预测值，观测固定为 380 mm。预测与测量方差分别为 9 和 4 mm²，比较新息和校正量。",
            t`\hat x^+=\hat x^-+\frac{9}{9+4}(380-\hat x^-)`,
            t`${f(x)}+\frac9{13}(${f(380 - x)})\approx ${f(x + (9 / 13) * (380 - x))}\ \mathrm{mm}`,
          );

    case "11":
      return !second
        ? show(
            "工具沿 J7 的局部 Z 轴伸出 160 mm。看蓝轴倾斜后，实际竖直投影为何变短。",
            t`z_T=z_7+160R_{33}`,
            t`${f(info.links[7].p[2])}+160(${f(R[8], 4)})\approx ${f(z)}\ \mathrm{mm}`,
          )
        : show(
            "让夹爪红轴与物体长边（基座 X）对齐。拖 J7，比较对称抓取的有效投影长度，夹爪跨度取 80 mm。",
            t`L_x=80|\hat x_T^\top\hat x_B|`,
            t`80|${f(R[0], 4)}|\approx ${f(80 * Math.abs(R[0]))}\ \mathrm{mm}`,
          );
    case "12": {
      const m = Math.min(...margins);
      return !second
        ? show(
            "每轴分别计算到上下限的距离，取七轴最小值。把任一滑块推近边界，检查最紧张的关节。",
            t`m=\min_j\{q_j-l_j,u_j-q_j\}`,
            t`j_{\min}=${margins.indexOf(m) + 1},\quad m\approx ${f(m / deg)}^\circ`,
          )
        : show(
            "切换抓取 A、B，比较肘部 J4 的位移和末端残差。两个解说明存在冗余，两解之间线性插值未必保持末端不动。",
            t`d_4=\|p_4-p_4^A\|,\quad e=\|p_T-p_G\|`,
            t`(d_4,e)\approx ${vec([norm(sub(info.links[4].p, forward(poses.pick).links[4].p)), length], 3)}\ \mathrm{mm}`,
            target,
          );
    }
    case "13": {
      const g = (u) => Math.min(gap(u), norm(sub(u.tcp, obstacle)) - 45 - 40);
      const samples = Array.from({ length: 21 }, (_, k) => forward(mix(q, poses.pick, k / 20)));
      return !second
        ? show(
            "橙球是半径 45 mm 的障碍，TCP 携带半径 40 mm 的工件。再与全臂胶囊代理取更小间隙，负数表示相交。",
            t`g=\min(g_{\rm arm},\|p_T-c\|-85)`,
            t`\min(${f(gap(info))},${f(norm(sub(p, obstacle)) - 85)})\approx ${f(g(info))}\ \mathrm{mm}`,
            { point: obstacle, radius: 45 },
          )
        : show(
            "到抓取 A 的关节直线取 21 个样本。紫线是 TCP 路径，对比沿途最小净距和起点净距。离散采样可能漏掉中间碰撞。",
            t`g_*=\min_{k=0}^{20}g(q(k/20))`,
            t`g_0=${f(g(info))},\quad g_*=${f(Math.min(...samples.map(g)))}\ \mathrm{mm}`,
            { point: obstacle, radius: 45, path: samples.map((u) => u.tcp) },
          );
    }
    case "15": {
      const d = Math.max(0, -z);
      return !second
        ? show(
            "选抓取 A，轻调 J2 让 TCP 刚低于零平面。工具和环境刚度分别为 2、6 N/mm，串联后为 1.5 N/mm。仅在小变形时有意义。",
            t`F_z=1.5\max(0,-z_T)`,
            t`1.5\cdot ${f(d, 3)}\approx ${f(1.5 * d)}\ \mathrm{N}`,
          )
        : show(
            "假设工具受到基座向上的 4 N 力，按静态虚功计算对应关节外力矩，观察力臂变化。",
            t`\tau_{\rm ext}=J_v^\top F/1000`,
            t`\tau_{${j}}=4(${f(v[2])})/1000\approx ${f(v[2] * 0.004, 4)}\ \mathrm{N\,m}`,
          );
    }
    case "16":
      return !second
        ? show(
            "将当前姿态作为闭合日志。即使后续搬运没有误差，闭合偏差也会传到落点。先比较 XY，再检查高度。",
            t`e_{xy}=\sqrt{(x-380)^2+(y-120)^2}`,
            t`e_{xy}\approx ${f(Math.hypot(x - 380, y - 120))},\quad z=${f(z)}\ \mathrm{mm}`,
            target,
          )
        : show(
            "冻结目标及 5 mm 位置阈值。把预抓取、抓取 A 和调整后的位置依次作为回放终点，检查达标标记。",
            t`S=\mathbf 1[\|p_T-p_G\|\le5]`,
            t`\mathbf 1[${f(length, 3)}\le 5]=${+near}`,
            target,
          );
    case "17":
      return !second
        ? show(
            "模拟 Action 反馈。用当前位置到目标的距离作为 remaining_distance。即便为 0，也要核对目标 ID、终态和工件状态。",
            t`d_{\rm feedback}=\|p_G-p_T\|`,
            t`\|${vec(error)}\|\approx ${f(length)}\ \mathrm{mm}`,
            target,
          )
        : show(
            "假设 TF 中的所选关节样本过期 50 ms，关节匀速 0.2 rad/s。估算使用旧坐标变换带来的位置误差。",
            t`e_{\rm age}\approx \|J_{v,j}\|\dot q_j\Delta t`,
            t`${f(radius)}\cdot0.2\cdot0.05\approx ${f(speed * dt)}\ \mathrm{mm}`,
          );
    case "18":
      return !second
        ? show(
            "模拟行为树到位检查。位置误差不超过 5 mm 才进入下一项夹具检查，否则保持等待。切换预抓取和抓取 A 对比。",
            t`C=\mathbf 1[d\le5]`,
            t`d=${f(length, 3)}\ \mathrm{mm},\quad C=${+near}`,
            target,
          )
        : show(
            "假定首次尝试已失败，允许再试一次，剩余 2 秒。按 100 mm/s 估算末端直线路程的时间下界，加 0.3 秒检查。超时则放弃重试。",
            t`T_{\min}=0.3+d/100`,
            t`0.3+${f(length)}/100\approx ${f(0.3 + length / 100)}\ \mathrm{s}`,
            target,
          );
    case "19": {
      const reward = +near - length / 100;
      return !second
        ? show(
            "把七轴角度看作状态的一部分。示例奖励每离目标 100 mm 扣 1 分，进入 5 mm 位置球加 1 分。试着发现这个奖励忽略了什么。",
            t`r=\mathbf 1[d\le5]-d/100`,
            t`${+near}-${f(length)}/100\approx ${f(reward, 4)}`,
            target,
          )
        : show(
            "用当前位置奖励做一次非终止 TD 更新，旧值 0.2，下一状态估值 0.5，学习率 0.1，折扣 0.9。这里没有运行训练。",
            t`Q'=Q+\alpha(r+\gamma V'-Q)`,
            t`0.2+0.1(${f(reward, 3)}+0.45-0.2)\approx ${f(0.2 + 0.1 * (reward + 0.25), 4)}`,
            target,
          );
    }
    case "20":
      return !second
        ? show(
            "示范标签错后 50 ms，所选关节以 0.2 rad/s 匀速转动。对比不同关节给克隆样本造成的错位。",
            t`d\simeq\|J_{v,j}\|\,|\dot q_j|\Delta t`,
            t`${f(radius)}\cdot0.2\cdot0.05\approx ${f(speed * dt)}\ \mathrm{mm}`,
          )
        : show(
            "假设模型每步在所选关节多转 $0.1^\\circ$，连续十步不纠正。紫线表示按当前雅可比估算的累计偏移。",
            t`e_{10}\approx 10 J_{v,j}\cdot0.1^\circ\frac{\pi}{180^\circ}`,
            t`\|e_{10}\|\approx ${f(radius)}\cdot0.01745\approx ${f(radius * deg)}\ \mathrm{mm}`,
            {
              path: [
                p,
                add(
                  p,
                  v.map((u) => u * deg),
                ),
              ],
            },
          );
    case "21": {
      const mid = forward(mix(poses.pick, poses.alt, 0.5)).tcp;
      return !second
        ? show(
            "抓取 A 和 B 都命中目标。橙点标记两个关节解求均值后得到的 TCP。比较它和当前姿态到目标的误差。",
            t`\bar q=(q_A+q_B)/2,\quad d(q)=\|p(q)-p_G\|`,
            t`(d(\bar q),d(q))\approx ${vec([norm(sub(mid, ref)), length])}\ \mathrm{mm}`,
            { point: mid },
          )
        : show(
            "把当前关节角作为带噪动作，设信号系数 0.8，噪声系数 0.6，预测噪声 0.1。反推所选关节，留意结果可能越界。",
            t`\hat a_0=(a_t-0.6\hat\epsilon)/0.8`,
            t`(${f(a, 4)}-0.06)/0.8\approx ${f((a - 0.06) / 0.8, 4)}\ \mathrm{rad}`,
          );
    }
    case "22":
      return !second
        ? show(
            "指令为“选离工具 150 mm 内的物体”。两件物体在抓取点和放置点，检查符合条件的候选数。这里只演示指代规则。",
            t`C=\{k:\|p_k-p_T\|\le150\}`,
            t`(d_1,d_2)\approx ${vec([length, norm(sub(p, [440, -120, 0]))])},\quad |C|=${Number(length <= 150) + Number(norm(sub(p, [440, -120, 0])) <= 150)}`,
            { point: ref, path: [p, [440, -120, 0]] },
          )
        : show(
            "语言已确定抓取目标。比较工具坐标系与基座系中的动作增量。转动 J7 时，空间目标没变，局部分量可能改变。",
            t`a_T=R_T^\top(p_G-p_T)`,
            t`a_T\approx ${vec([0, 1, 2].map((k) => dot(error, col(R, k))))}\ \mathrm{mm}`,
            target,
          );
    case "23": {
      const old = forward(q.map((u, k) => u - (k === i ? 0.01 : 0))).tcp;
      return !second
        ? show(
            "模拟传感器延迟 5 个 10 ms 步长。假设选中关节过去以 0.2 rad/s 转动，橙点是回推的旧位置，未裁剪到限位。",
            t`p_{\rm old}=f(q-0.01e_j)`,
            t`\|p_T-p_{\rm old}\|\approx ${f(norm(sub(p, old)), 3)}\ \mathrm{mm}`,
            { point: old },
          )
        : show(
            "注入 X 方向 +8 mm 外参偏差。比较当前姿态对隐藏真值和错误观测的距离。橙点标出受污染的目标。",
            t`z_G=p_G+(8,0,0)^\top`,
            t`(e_{\rm true},e_{\rm obs})\approx ${vec([length, norm(sub(p, [388, 120, 0]))])}\ \mathrm{mm}`,
            { point: [388, 120, 0] },
          );
    }
    case "24": {
      const hits = noise.map((row) =>
        [row[0], mean(row)].map((m) => +(norm(sub(error, [4 * m[0], 4 * m[1], 0])) <= 5)),
      );
      const gain = hits.filter(([a, b]) => b > a).length,
        loss = hits.filter(([a, b]) => b < a).length;
      const errors = noise
        .map((row) => norm(sub(error, [4 * row[0][0], 4 * row[0][1], 0])))
        .sort((a, b) => a - b);
      return !second
        ? show(
            "给当前 TCP 叠加课程十组固定 XY 噪声（标准差 4 mm），比较单帧与五帧均值在 5 mm 位置阈值下的配对净提升。这里只重放误差。",
            t`\Delta\hat p=(n_{01}-n_{10})/10`,
            t`(${gain}-${loss})/10=${f((gain - loss) / 10)}`,
            target,
          )
        : show(
            "用相同十组单帧扰动检查位置误差尾部。最近秩 P95 落在第 10 项。比较中位数附近和最坏样本。",
            t`k=\lceil 0.95N\rceil,\quad P_{95}=e_{(k)}`,
            t`(e_{(5)},e_{(10)})\approx ${vec([errors[4], errors[9]], 2)}\ \mathrm{mm}`,
            target,
          );
    }
  }

  // Hypothetical mobile installation. The arm base and planar chassis
  // reference share an origin; moving J1 never changes chassis heading.
  const r = Math.max(reach, 350),
    arc = reach * deg;
  switch (w) {
    case "11-nav":
      return !second
        ? show(
            "假设臂基座与车体原点重合，底盘原地以 0.3 rad/s 偏航。伸展机械臂，观察 TCP 被带动的平面速度。",
            t`v_T=|\omega|\sqrt{x^2+y^2}`,
            t`0.3\cdot ${f(reach)}\approx ${f(0.3 * reach)}\ \mathrm{mm/s}`,
          )
        : show(
            "车体绕左侧 600 mm 处的瞬时中心转弯，比较 TCP 和底盘中心的转弯半径。",
            t`r_T=\sqrt{x^2+(y-600)^2}`,
            t`r_T\approx ${f(Math.hypot(x, y - 600))}\ \mathrm{mm}`,
            { point: [0, 600, z] },
          );
    case "12-nav": {
      const integral = x - 50 * Math.round(x / 50);
      return !second
        ? show(
            "将 TCP 当作模拟射线端点。栅格中心为 50 mm 的整数倍。拖 J1，观察最近中心的 X 误差在半格内跳变。",
            t`e_x=x-50\,\mathrm{round}(x/50)`,
            t`e_x\approx ${f(integral)}\ \mathrm{mm}`,
          )
        : show(
            "以抓取目标所在的最近格中心 $(400,100)$ 为例。当前端点落入该格记一次命中，否则没有新证据。先验 0.5，命中似然比 3。",
            t`P=\frac{3^h}{1+3^h}`,
            t`h=${+(Math.round(x / 50) === 8 && Math.round(y / 50) === 2)},\quad P=${Math.round(x / 50) === 8 && Math.round(y / 50) === 2 ? 0.75 : 0.5}`,
            target,
          );
    }
    case "13-nav":
      return !second
        ? show(
            "用 TCP 模拟车载点云中的一对匹配点。固定基座系目标 $(380,120)$，计算当前点到它的二维配准残差。",
            t`e=\|(x,y)-(380,120)\|`,
            t`e\approx ${f(Math.hypot(x - 380, y - 120))}\ \mathrm{mm}`,
            target,
          )
        : show(
            "假设 SLAM 闭环把基座航向修正 $1^\\circ$。同一修正对距基座更远的点影响更大，观察水平位移。",
            t`d=2r\sin(0.5^\circ)`,
            t`2\cdot ${f(reach)}\sin(0.5^\circ)\approx ${f(2 * reach * Math.sin(deg / 2))}\ \mathrm{mm}`,
          );
    case "14-nav":
      return !second
        ? show(
            "用半径 350 mm 的底盘和 TCP 点构成简化外包圆。在 1 m 宽的居中通道里计算单侧余量，忽略中间连杆。",
            t`m=500-\max(350,r_T)`,
            t`500-${f(r)}\approx ${f(500 - r)}\ \mathrm{mm}`,
          )
        : show(
            "用 TCP 平面投影演示 A* 的一个节点，目标为橙点。假设已走 800 mm，以直线距离为启发值。",
            t`f=g+\|p_{xy}-G_{xy}\|`,
            t`800+${f(Math.hypot(x - 380, y - 120))}\approx ${f(800 + Math.hypot(x - 380, y - 120))}\ \mathrm{mm}`,
            target,
          );
    case "15-nav":
      if (!second && reach < 0.01)
        return show("前视点重合，曲率无定义。移开工具。", t`L_d>0`, t`L_d\approx 0`);
      return !second
        ? show(
            "用 TCP 的水平投影代替前视点，车头沿基座 X 正向。只在前方选点。改变 Y 的正负，观察曲率符号。",
            t`\kappa=2y/(x^2+y^2)`,
            x <= 0 ? t`x\le0` : t`\kappa\approx ${f((2000 * y) / reach ** 2, 4)}\ \mathrm{m^{-1}}`,
          )
        : show(
            "用 TCP 的 Y 坐标模拟有符号横向误差，车速 500 mm/s，增益 1/s，忽略航向差。",
            t`\delta=\arctan(ke_y/v)`,
            t`\arctan(${f(y)}/500)\approx ${f(Math.atan(y / 500) / deg)}^\circ`,
          );
    case "16-nav":
      return !second
        ? show(
            "模拟底盘偏航速度 0.3 rad/s，时间戳错位 50 ms。观察臂伸出后，末端因时差产生的弦长。",
            t`e=2r_T\sin(|\omega|\Delta t/2)`,
            t`2\cdot ${f(reach)}\sin(0.0075)\approx ${f(2 * reach * Math.sin(0.0075))}\ \mathrm{mm}`,
          )
        : show(
            "回环后仍有 $1^\\circ$ 航向误差和 2 mm 平移误差。以 TCP 为验收点，按弧长给出位置误差上界。",
            t`e\le 2+r_T|\Delta\theta|`,
            t`2+${f(reach)}\pi/180\approx ${f(2 + arc)}\ \mathrm{mm}`,
          );
  }
  throw Error("Missing arm lesson " + hash);
}
