// Optional readings share their host week's notes and leave course progress unchanged.
// Dates are first public preprints. Each row links directly to the primary source.
const researchTopics = [
  {
    id: "llm",
    week: 22,
    name: "LLM 与机器人决策",
    alias: "大语言模型 VLM VLA 具身推理 语言规划 可供性 affordance grounding",
    title: "一句“把蓝杯放到托盘上”，怎样变成机器人技能？",
    lead: "语言给出目标和先后关系，相机确定杯子的位置，机器人状态决定下一步能做什么。试想杯子还在夹爪下方 140 mm，直接闭合听起来符合指令，却只会抓到空气。把“选错杯子”和“在正确杯子上方过早闭合”分开记录，才能判断该改提示词、感知还是动作策略。",
    stages: ["语言指令与历史", "候选技能", "结合当前状态打分", "执行后重观测"],
    papers: [
      [
        "2204.01691",
        "SayCan",
        "让语言选择已有技能",
        "大语言模型（LLM）评估下一步是否符合指令，技能价值函数评估当前条件下能否完成。论文在移动操作机器人上检验长任务。先读技能候选列表，找出模型提不出的动作。",
      ],
      [
        "2303.03378",
        "PaLM-E",
        "把观测送进语言模型",
        "视觉、连续状态和文字编码交错输入，模型可据此回答问题或规划后续步骤。阅读时区分模型生成的文字计划和真正落实计划的技能控制器。",
      ],
      [
        "2307.15818",
        "RT-2",
        "从选技能走向预测动作",
        "将机器人动作编码成词元，联合训练机器人轨迹和网络视觉语言任务。检查语义迁移测试，分别问模型是否认识新概念、是否掌握训练中缺失的运动。",
      ],
      [
        "2406.09246",
        "OpenVLA",
        "检验跨平台迁移",
        "7B 模型使用约 97 万条真实机器人示范。若要迁移，先核对末端增量的参考系、单位、控制周期和夹爪方向。七维动作向量可能表示位置、旋转和夹爪，不能按 Rizon 4 的七个关节角解释。",
      ],
      [
        "2504.16054",
        "π₀.₅",
        "在未见家庭里做长任务",
        "研究异构数据联合训练带来的泛化。读消融实验时，分开看指令分解、场景识别和精细操作，追问成功来自哪类数据。",
      ],
      [
        "2607.27599",
        "World Action Planner",
        "先提出方案，再预测后果",
        "研究把候选计划交给动作条件世界模型推演。先修正全局步骤，再在相邻动作中搜索。比较时应把生成、推演和筛选的全部时间计入预算。",
      ],
    ],
    evidence: [
      "PaLM-SayCan · 101 个任务",
      "项目页分别报告计划成功率 84%、执行成功率 74%。两者相差 10 个百分点。不能据此断言这部分差距全是抓取故障，还需要逐次核对执行记录。",
      "https://say-can.github.io/",
      "查看作者实验",
    ],
    concept: "从技能排序到动作策略",
    explanation:
      "令 $g$ 为语言目标，$h_t$ 为已执行步骤，$s_t$ 为机器人状态，$k$ 为候选技能。先给每个技能一个语义分，再乘以当前条件下的技能成功估计。若任一项接近零，该技能得分就很低。乘积用于排序，未经校准时不能解释成端到端成功率。",
    theory: tex`S(k)=P_{\rm LM}(k\mid g,h_t)\,V_k(s_t)
k^*=\arg\max_{k\in\mathcal K}S(k)`,
    reasoning:
      "视觉语言模型（VLM）可以根据图像和文字消除指代歧义。视觉语言动作模型（VLA）进一步预测动作或动作段。把两条路线放在同一任务上，前者可以把“抓蓝杯”交给固定技能，后者可以直接给出下一段末端增量。两者都需要核查坐标约定、动作是否可行以及执行反馈。",
    lab: "语言分与可行性",
    control: ["闭合的语言权重", 5, 95, 80, "%"],
    example:
      "设闭合的语言权重为 $p$，继续接近的权重为 $1-p$。用 TCP 到抓取点的距离 $d$ 构造可行性分数，衰减长度取 60 mm。继续接近的可行性暂定为 0.9。切换「预抓取」和「抓取 A」，再改变 $p$，观察同一句话为何会选出不同动作。",
    model: tex`S_{\rm close}=p\,e^{-d/60},\quad S_{\rm approach}=0.9(1-p)`,
    task: "冻结 RGB-D 帧和技能库。准备“拿蓝杯”“拿左边的蓝杯”两组指令，分别交换杯子、遮挡目标、移除目标。记录对象 ID、是否澄清、选择的技能、是否到位、是否夹住。把仅语言排序和加入可行性排序做逐样本比较。",
    question: "换成相同颜色的两个杯子后，技能得分很高，能直接选最近的杯子吗？",
    answer:
      "需要先判断指令能否唯一确定目标。场景清楚但有歧义时请求澄清，遮挡时重新观测。技能分只在目标已经明确、可选技能已经过约束检查的前提下比较。",
    books: [
      ["长程规划与语言 · `2.3", EI + "ch17_长程规划与语言.md"],
      ["π₀.₅ · 论文 PDF", "books/embodied-intelligence/raw/ch17/L12_pi05_vla.pdf"],
    ],
  },
  {
    id: "jepa",
    week: 20,
    name: "JEPA 与视觉表征",
    alias: "jpea Joint Embedding Predictive Architecture 联合嵌入预测架构 自监督 视频 特征预测 V-JEPA 2-AC",
    title: "看过大量视频，为什么还要让机械臂试着动？",
    lead: "联合嵌入预测架构（JEPA）让模型从看得见的上下文推断被遮住区域的特征。想象夹爪遮住了杯柄，模型可以利用先前帧推断它朝哪边。要回答“如果手腕向右转，杯柄会不会碰到夹爪”，还需要把候选动作作为条件，并用交互轨迹检验预测。",
    stages: ["可见图像或视频块", "上下文编码器", "按位置预测隐特征", "与目标编码比较"],
    papers: [
      [
        "2301.08243",
        "I-JEPA",
        "从局部上下文预测图像特征",
        "给预测器可见区域的表示和目标区域的位置，监督信号来自目标编码器。对照像素重建，思考哪些纹理可以忽略，哪些边缘决定夹爪能否插入。",
      ],
      [
        "2404.08471",
        "V-JEPA",
        "将遮挡扩展到时间轴",
        "在视频中学习时空特征，用冻结骨干的下游评测考查外观与运动信息。视频动作分类准确不能直接回答改变机器人动作后会发生什么。",
      ],
      [
        "2506.09985",
        "V-JEPA 2 / 2-AC",
        "补上动作条件",
        "先在超过 100 万小时的互联网视频等数据上进行无动作条件预训练，再用不足 62 小时的 DROID 机器人视频及对应动作训练预测器。作者在两个实验室的 Franka 机械臂上按目标图像做规划。“零样本”针对部署环境，训练中仍用过机器人交互数据。",
      ],
      [
        "2603.14482",
        "V-JEPA 2.1",
        "把细节保留到局部特征里",
        "训练信号覆盖可见和遮挡的词元，并在多个中间层施加监督。抓杯实验值得和深度预测一起看，沿相机光轴的误差可能在平面投影上很不明显。",
      ],
    ],
    evidence: [
      "V-JEPA 2.1 · 逐行读表 6",
      "在 Franka Panda 抓杯实验中，每种技能各评估 10 个任务。同为单步、约 3 秒规划，抓取成功率从 60% 到 70%。2.1 的八步规划达到 80%，耗时约 14 秒，采样数和迭代数也改变了。三组完整取放均为 80%。比较视觉编码器时应先固定规划预算。",
      "https://arxiv.org/html/2603.14482v1#S3.T6",
      "核对表 6 与图 8",
    ],
    concept: "预测目标、梯度和表征盲区",
    explanation:
      "以 I-JEPA 为例，$x_C$ 是可见块，$m_j$ 告诉预测器要补哪个位置。目标编码器读完整图像，取出第 $j$ 个目标向量。固定这一侧的梯度，在目标块集合 $M$ 上计算特征差。下式将单个目标区域内的误差按块数归一化，便于手算。",
    theory: tex`\hat z_j=g_\phi(f_\theta(x_C),m_j)
z_j=\operatorname{sg}(f_{\bar\theta}(x)_j)
L=\frac{1}{|M|}\sum_{j\in M}\|\hat z_j-z_j\|_2^2
\bar\theta\gets \mu\bar\theta+(1-\mu)\theta`,
    reasoning:
      "sg 表示停止反向传播。预测器和上下文编码器沿损失梯度更新，目标编码器用指数移动平均跟随。例如目标为 $(1,0)$，预测为 $(0.8,0.1)$，单块平方误差为 0.05。若全部图像都编码成同一常数，损失也可很低。必须独立检查特征方差、局部对应、深度和接触状态能否被读出。视频版本的训练目标与具体实现各有差异。",
    lab: "被特征忽略的转角",
    control: ["方向特征权重", 0, 100, 0, "%"],
    example:
      "用一个可以手算的特征代替编码器。第一部分是 TCP 位置 $p$，按 100 mm 归一化。第二部分是工具红轴方向 $u$。载入后，J7 已在抓取 A 的基础上增加 $90^\\circ$。把方向权重从 0 调到 100%。位置项仍为零，方向项从 0 变为 2。检查一个只关心位置的模型会漏掉什么。",
    model: tex`D=\left\|\frac{p-p_*}{100}\right\|^2+\lambda\|u-u_*\|^2`,
    task: "用两组配对帧检验特征。第一组保持抓取位姿，替换桌面纹理和光照。第二组固定物体中心，改变杯柄或腕部朝向。冻结骨干，比较全局池化与局部特征的距离和朝向读出误差。按物体与场景划分训练集和测试集，避免相邻帧泄漏。",
    question: "两个抓取姿态的特征距离接近零，是否说明它们同样适合抓取？",
    answer:
      "先检查任务对称性。圆柱体可能允许绕轴旋转，带杯柄的杯子可能只允许某些角度。做一个只改朝向的对照，分别检查几何间隙和抓取结果。只有表征能区分任务相关变化时，特征距离才有理由参与规划。",
    books: [
      ["视觉模仿学习", EI + "ch13_视觉模仿学习.md"],
      ["视频世界模型 · `5.3", EI + "ch10_视频世界模型.md"],
    ],
  },
  {
    id: "world",
    week: 19,
    name: "世界模型与规划",
    alias: "world model 潜空间 MPC 基于模型的强化学习 RSSM WAM V-JEPA 2-AC 反事实 动作条件",
    title: "抓之前，能否先比较几种动作的后果？",
    lead: "看到夹爪停在杯子上方，策略可以直接给出一个动作。世界模型则接收当前状态和候选动作，预测接下来的状态。规划器利用这些预测比较方案。三者可以组合使用，也能分别评测。关键实验是让同一个起点配上不同动作，检查模型能不能预见抓空、滑落和碰撞。",
    stages: ["编码当前观测", "提出候选动作", "预测多步后果", "选第一步再观测"],
    papers: [
      [
        "1803.10122",
        "World Models",
        "将视觉压缩、时序预测和决策分开",
        "在强化学习环境里，模型学习紧凑的时空表征，小型控制器读取这些特征。作者还尝试在生成的环境中训练策略再迁移回原环境。这里的迁移发生在仿真任务中，结论不能直接推广到真机接触。",
      ],
      [
        "1811.04551",
        "PlaNet",
        "在隐空间规划",
        "从图像学习包含确定性和随机成分的状态转移。在线搜索能带来较高回报的动作序列。读图时分清哪些状态用到了真实观测，哪些只能从上一步递推。",
      ],
      [
        "1912.01603",
        "Dreamer",
        "用想象轨迹学习行为",
        "在学到的隐空间里展开轨迹，通过预测价值训练行为。对比 PlaNet，明确哪些计算留在训练阶段，哪些仍需在决策时运行。",
      ],
      [
        "2411.04983",
        "DINO-WM",
        "利用预训练局部视觉特征",
        "用离线轨迹学习预测 DINOv2 的空间块特征，在测试时优化动作，让预测特征接近目标图像。检查它在六个环境中的测试条件，特别留意新目标和新动力学的区别。",
      ],
      [
        "2602.15922",
        "DreamZero",
        "联合生成视频与动作",
        "世界动作模型（WAM）联合预测未来视频和动作，视频为环境变化提供稠密监督。观察演示时分别检查视频是否连贯、动作是否可执行、实物是否真的被搬走。",
      ],
      [
        "2609.39235",
        "The Planning Limits of Latent World Models",
        "目标离预测终点有多远？",
        "该预印本比较多种冻结骨干，在 Meta-World 和真实交互数据上研究动作排序。预测短期轨迹即使很准，也可能无法为远处目标选对第一步。比较长时域与分解子目标的收益。",
      ],
      [
        "2612.11851",
        "WorldTruth",
        "世界模型能否复现失败？",
        "该预印本构造 506 个失败情境模板，考查接近、接触、搬运和放置等环节。若真实夹爪错过物体，生成视频却让物体跟着移动，必须单列这类错误。",
      ],
    ],
    evidence: [
      "规划时域 · 同一策略的候选重排",
      "在该研究的 16 个任务中，从 VLA 提出的 8 个动作里用世界模型挑选，报告成功率从 65% 到 77%。提升为 12 个百分点。候选集必须包含好动作，模型还必须排得对。迁移前要分别测这两件事及推理延迟。",
      "https://arxiv.org/abs/2609.39235",
      "查看实验范围",
    ],
    concept: "从单步预测到滚动规划",
    explanation:
      "用历史观测编码当前隐状态 $z_t$。给定动作序列 $A$，把每一步预测出的状态作为下一步输入。用目标特征距离和动作代价评估候选方案。这里采用确定性简化，实际可用分布描述遮挡、滑动等不确定性。",
    theory: tex`z_t=f(o_{\le t}),\quad \hat z_{k+1}=F(\hat z_k,a_k)
J(A)=\|\hat z_{t+H}-z_g\|^2+\lambda\sum_{k=t}^{t+H-1}\|a_k\|^2
A^*=\arg\min_{A\in\mathcal A} J(A)`,
    reasoning:
      "$H$ 是预测步数。模型预测控制（MPC）只执行最优序列的第一步，然后用新观测重算。若每步固定偏差 2 mm，且误差原样传递，五步就会积累 10 mm。重观测有机会纠偏，但仍需检查传感器偏差。JEPA 可用于学习表征，动作条件预测器进一步建模后果。像素视频模型、隐状态模型和解析模拟器也可承担不同的预测任务。",
    lab: "短视预测与动作排序",
    control: ["预测步数", 1, 12, 5, " 步"],
    example:
      "载入后，J1 已在抓取 A 的基础上增加 $10^\\circ$。比较每步 $-2^\\circ$、保持、$+2^\\circ$ 三种恒定动作。目标是回到抓取点，代价只取末端距离的平方。把时域从 5 步拉到 12 步，原本正确的方向也会走过头。这个反例来自候选集限制，即使用精确正运动学也会出现。",
    model: tex`q_H=q_0+H\delta e_j,\quad d_H=\|p_T(q_H)-p_G\|`,
    task: "在第 23 周的取放回放中固定初始状态、候选动作和噪声。分别比较单步误差、多步终点漂移和动作排序。按相同起点配对比较开环、逐步重观测和分段子目标，记录成功率、P95 延迟及真实失败却被判成功的比例。纯运动学无法判断夹持和滑落，可单列为待收集的接触标签。",
    question: "预测视频看起来很自然，为什么仍可能选错动作？",
    answer:
      "检查同一起点下，把动作反向或置零后预测是否相应改变。若杯子仍自动跟随，模型可能在复现常见的成功画面。再用带失败标签的独立轨迹算误报率，分母只取真实失败样本。即便预测器无误，也要检查候选集与时域。",
    books: [
      ["视频世界模型 · `2 与 `4", EI + "ch10_视频世界模型.md"],
      ["DreamZero · 论文 PDF", "books/embodied-intelligence/raw/ch10/L6B_world_action_models.pdf"],
    ],
  },
];

function researchFor(lesson) {
  return researchTopics.find((t) => t.week === lesson.n);
}
function researchIndex(active) {
  return `<div class="research-index" aria-label="具身智能研究专题">
  ${researchTopics.map((t) => `<a href="#research-${t.id}" ${active === t ? 'aria-current="location"' : ""}><span>${t.name}</span><small>第 ${t.week} 周 · ${t.papers.length} 篇</small></a>`).join("")}</div>`;
}
function researchArticle(t) {
  if (!t) return "";
  const [label, comment, url, cite] = t.evidence;
  return `<article id="research">
    <div class="research-caption">具身智能研究专题　/　第 ${t.week} 周选读</div>
    ${researchIndex(t)}
    <h2>${t.title}</h2><p>${t.lead}</p>
    ${guideSlot("research-" + t.id)}
    <div class="research-flow">${t.stages.map((step, i) => `<span>${i ? icon("arrow-right", 16) : ""}${step}</span>`).join("")}</div>
    <div class="research-shortcuts">动手实践
      <a href="#deep-data">制作训练数据 →</a>
      <a href="#deep-${t.id === "llm" ? "llm" : "jepa"}">${t.id === "llm" ? "微调与技能执行" : "训练预测器与动作规划"} →</a>
    </div>
    <div class="research-title" id="researchPart0"><h3>研究脉络</h3><small>按预印本首次公开时间排列 · 点击论文名读原文</small></div>
    <ol class="paper-list">${t.papers
      .map(
        ([id, name, change, body]) => `<li>
      <time>20${id.slice(0, 2)}.${id.slice(2, 4)}</time>
      <div><a href="https://arxiv.org/abs/${id}" rel="noopener" target="_blank">${name} ${icon("arrow-up-right", 15)}</a>
      <b>${change}</b><p>${body}</p></div></li>`,
      )
      .join("")}</ol>
    <div class="paper-result"><strong>${label}</strong><p>${comment}</p>
      <a target="_blank" rel="noopener" href="${url}">${cite} ${icon("arrow-up-right", 15)}</a></div>
    <h3 id="researchPart1">${t.concept}</h3><p>${inlineMath(t.explanation)}</p>${equation(t.theory)}<p>${inlineMath(t.reasoning)}</p>
    <h3 id="researchPart2">Rizon 4 实验 · ${t.lab}</h3><p>${inlineMath(t.example)}</p>${equation(t.model)}
    <button class="action" data-show-arm="2" data-go="armLab" data-example>${icon("box", 17)}载入三维对照实验</button>
    <p class="watch">实验使用七轴几何和手工构造的评分，载入时会设置示例姿态。无需模型权重，读数仅供验证上述原理。</p>
    <h3 id="researchPart3">怎样验证研究假设</h3><p>${t.task}</p>
    <details><summary>${icon("lightbulb", 17)}${t.question}${icon("chevron-down", 16)}</summary><p>${t.answer}</p></details>
    <details class="research-combine"><summary>${icon("layers", 17)}综合研究题 · 怎样知道哪一部分真的有用？${icon("chevron-down", 16)}</summary>
      <p>把三个专题放进同一个“取蓝杯”实验。语言模块选目标或技能，视觉编码器把当前帧和目标图变成特征，动作条件预测器比较候选序列的后果。这里给出一种可检验的组合，三个模块也可独立使用。</p>
      <ol>
        <li><b>固定图像，改写指令。</b>用人工指定的正确对象替换语言选择。若成功率恢复，优先检查指代错误。单列歧义与遮挡样本的澄清率。</li>
        <li><b>固定指令和动作，换视觉特征。</b>对照全局向量、局部特征和真值位姿，保持相同的数据划分与预测器训练预算。记录杯柄朝向误差和闭合时刻误差。</li>
        <li><b>固定同一批候选，让不同方法排序。</b>先计算候选中至少存在一个成功解的比例，再计算有解时选中成功解的比例。没有好候选时，继续改排序器无法提高这批样本的成功率。</li>
      </ol>
      <p>用第 24 周的配对评估检验。假设 100 次里有 80 次含成功候选，其中 60 次选对。候选覆盖率为 80%，有解时的选择成功率为 75%，总体为 60%。预算相同时再比较规划时延和真实失败被预测为成功的次数。</p>
      <div class="refs"><a href="#week21">第 21 周 · 多峰候选</a><a href="#week23">第 23 周 · 故障注入</a><a href="#week24">第 24 周 · 配对评估</a></div>
    </details>
    <h3>延伸阅读</h3><div class="refs">${t.books.map(link).join("")}</div>
    <div class="research-tail"><button data-act="note">${icon("notebook-pen", 16)}写入本周笔记</button><button data-go="research">切换专题 ↑</button></div>
    </article>`;
}
function researchControl(t) {
  if (!t) return "";
  const [label, min, max, initial] = t.control;
  return `<div class="research-control" hidden>
    <label>${label}<output></output><input type="range" min="${min}" max="${max}" value="${initial}" aria-label="${label}"></label>
    <div class="research-bars"></div>
    <div><button data-sample>恢复实验条件</button><button data-go="research">回到研究专题 ↓</button></div></div>`;
}
function researchPose(t) {
  if (t.id === "llm") return { q: [...poses.above], selected: 1, preset: "above" };
  const q = [...poses.pick];
  const index = t.id === "jepa" ? 6 : 0;
  q[index] += (index === 6 ? 90 : 10) * deg;
  return { q, selected: index + 1, preset: "manual" };
}
// Analytic teaching proxies, not trained perception or dynamics models.
function researchDemo(t, s, value) {
  const { p, info, ref, error, q, index: i } = s;
  const d = norm(error),
    f = (x) => fmt(x, 3);
  const marks = { point: ref };
  if (t.id === "llm") {
    const weight = value / 100,
      close = weight * Math.exp(-d / 60),
      approach = 0.9 * (1 - weight);
    const choice = close > approach ? "闭合" : close < approach ? "继续接近" : "平分";
    return {
      eq: raw`S_c=p\,e^{-d/60},\quad S_a=0.9(1-p)`,
      substitution: raw`d=${fmt(d)}\,\mathrm{mm},\quad (S_c,S_a)\approx(${f(close)},${f(approach)})`,
      bars: [
        ["闭合", close],
        ["继续接近", approach],
      ],
      why: `排序结果为「${choice}」。先切换预抓取和抓取 A，再改变语言权重。这里仅用距离代表可行性，未检查朝向、物体或接触。`,
      marks,
    };
  }
  if (t.id === "jepa") {
    const v = s.col(info.R, 0),
      u = s.col(forward(poses.pick).R, 0);
    const position = (d / 100) ** 2,
      direction = norm(sub(v, u)) ** 2,
      penalty = (direction * value) / 100;
    const point = (a) =>
      add(
        p,
        a.map((x) => 80 * x),
      );
    return {
      eq: raw`D=\|e/100\|^2+\lambda\|u-u_*\|^2`,
      substitution: raw`D\approx ${f(position)}+${value / 100}\cdot${f(direction)}\approx ${f(position + penalty)}`,
      bars: [
        ["位置项", position],
        ["方向项", penalty],
      ],
      why: "紫色两段从 TCP 指向目标与当前工具 X 方向，长度均为 80 mm。拖 J7，比较方向权重为 0 和 100% 时的距离。特征由几何量构造。",
      marks: { path: [point(u), p, point(v)] },
    };
  }
  const [lo, hi] = chain[i][3];
  const choices = [-2, 0, 2].map((step) => {
    const at = (k) => q[i] + step * k * deg;
    if (at(value) < lo || at(value) > hi) return { step, dist: null };
    const path = Array.from(
      { length: value + 1 },
      (_, k) => forward(q.map((a, j) => (j === i ? at(k) : a))).tcp,
    );
    return { step, path, dist: norm(sub(path[value], ref)) };
  });
  // Prefer holding still if endpoint distances are numerically indistinguishable.
  const best = choices.reduce((a, b) => (b.dist !== null && b.dist < a.dist - 1e-7 ? b : a), choices[1]);
  return {
    eq: raw`d_H=\|p_T(q+H\delta e_{${i + 1}})-p_G\|`,
    substitution: raw`H=${value},\quad \delta^*=${best.step}^\circ,\quad d_H=${fmt(best.dist)}\,\mathrm{mm}`,
    bars: choices.map((c) => [c.step === 0 ? "保持" : c.step + "° / 步", c.dist]),
    why: `比较 J${i + 1} 的三种恒定增量。条越短，预测终点越近。紫线为最优候选，平局优先保持。候选只检查关节限位，未判断碰撞。`,
    marks: { ...marks, path: best.path },
  };
}
function researchReadout(el, t, demo) {
  const slider = el.querySelector("input");
  el.querySelector("output").textContent = slider.value + t.control[4];
  slider.style.setProperty("--pct", (100 * (slider.value - slider.min)) / (slider.max - slider.min) + "%");
  const scale = Math.max(1, ...demo.bars.map(([, v]) => v ?? 0));
  el.querySelector(".research-bars").innerHTML = demo.bars
    .map(
      ([label, v]) =>
        `<div><span>${label}</span><i><b style="width:${((v ?? 0) / scale) * 100}%"></b></i><strong>${v === null ? "越界" : fmt(v, 3) + (t.id === "world" ? " mm" : "")}</strong></div>`,
    )
    .join("");
}
