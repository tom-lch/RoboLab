# RoboLab · 机器人学习路线 · 24 周系统课与七天实战

**[进入 RoboLab 在线学习](https://tom-lch.github.io/RoboLab/)**　无需安装。学习进度与笔记保存在当前浏览器中，本地版和线上版分别记录。

**[打开 24 周系统课](https://tom-lch.github.io/RoboLab/#week1)**　从第 1 周开始，或在侧栏点「六阶段总览」直达任意一周。默认专项为 Flexiv Rizon 4 机械臂。网页支持直接打开、离线公式排版、交互实验、随堂测验和本地笔记。

**[打开七天实战](https://tom-lch.github.io/RoboLab/#day1)**　适合有计算机视觉基础、想先跑通一次取放仿真的学习者。七天实战与系统课分开计分，可以先做实战，再按实验中的薄弱项回到对应周次。第 7 天可导出 60 条配对实验记录。

**[操作 Rizon 4 三维模型](https://tom-lch.github.io/RoboLab/#week3)**　每课页首都能横拖 J1–J7 关节点或使用滑块。拖动空白处旋转视角。切换模型下方的知识点，观察同一姿态下公式的不同含义。展开「查看实时矩阵」可对照关节变换、末端位姿和雅可比。模型使用本地 MJCF 和 OBJ 网格，示例工具沿 J7 的局部 Z 轴伸出 160 mm。演示不连接真机。

## 掌握清单、思维导图与知识图谱

七天实战、两条专项、系统课和专题共 53 个学习单元。每章标题下方列出本章要点，点击任意要点即可展开对应分支。

- [掌握清单 · 抓取位姿](index.html#list-week11)　先独立尝试，再对照标准勾选。点「讲解」可以回到具体小节。自查独立于课程得分，勾选记录保存在当前浏览器，已开始的清单随学习笔记导出。
- [思维导图 · LLM 到技能执行](index.html#mind-deep-llm)　从主题到分支，再到具体知识点。选择末端节点可查看掌握标准。
- [知识图谱 · JEPA 与动作规划](index.html#graph-deep-jepa)　沿箭头检查知识来源和后续应用。选择相邻章节或从目录切换中心，点「进入章节」开始阅读。

## 本地运行

**完整克隆**会同时下载 `books/` 下的 10 个参考资料库，适合离线学习。

```bash
git clone --recurse-submodules https://github.com/tom-lch/RoboLab.git
```

**仅下载课程**可使用 `git clone https://github.com/tom-lch/RoboLab.git`。课程、公式排版和三维模型都随主仓库提供。后续需要补齐参考资料时，在仓库根目录执行 `git submodule update --init --recursive`。

任选一种方式克隆后，直接打开本地的 `index.html`，也可以启动本地服务后访问 [本机课程](http://127.0.0.1:8734/)。

```bash
cd RoboLab
python3 -m http.server 8734 --bind 127.0.0.1
```

推送到 `main` 后，GitHub Actions 自动将 `index.html` 和 `web/` 部署至 GitHub Pages。线上课程的参考资料链接指向各子模块锁定的 GitHub 版本。

## 24 周系统课

每周建议 6 小时，共约 144 小时，包含选做的代码复现。第 11–16 周任选一条专项，另一条可以随时选学。两条专项合计有 30 个不同的周课页面、60 个知识点，单条路线学习其中 48 个。

**只用浏览器也可以完成每周学习。** 在「知识精讲」中按步骤推导，读完算例后拖动滑块或点击曲线，观察公式代入和结果。每个知识点都有工作站案例、换数练习和答案反馈。到「实战任务」写下复盘，对照参考分析后勾选自评，再完成随堂测验。Python、MuJoCo 和 ROS 2 环境用于扩展复现。

例如，先在[第 3 周](https://tom-lch.github.io/RoboLab/#week3)比较 J1 与 J7 转动时工具中心和指尖的位移，再到[第 5 周](https://tom-lch.github.io/RoboLab/#week5)用雅可比解释这一差别。最后在[第 23 周](https://tom-lch.github.io/RoboLab/#week23)或[第 24 周](https://tom-lch.github.io/RoboLab/#week24)的「实战任务」改变外参偏差，重算七轴取放，将单帧与五帧的结果记入复盘。

| 阶段 | 时间 | 学习内容 |
| --- | --- | --- |
| [数学与运动学](https://tom-lch.github.io/RoboLab/#week1) | 第 1–5 周 | 线性代数、坐标变换、正逆运动学、雅可比矩阵 |
| [控制与感知](https://tom-lch.github.io/RoboLab/#week6) | 第 6–10 周 | 动力学、控制算法、轨迹规划、机器人视觉、卡尔曼滤波 |
| [专项深入](https://tom-lch.github.io/RoboLab/#week11) | 第 11–16 周 | 机械臂抓取与避障，或[移动导航与 SLAM](https://tom-lch.github.io/RoboLab/#week11-nav) |
| [系统工程](https://tom-lch.github.io/RoboLab/#week17) | 第 17–18 周 | ROS 2、状态机、行为树、异常恢复 |
| [具身智能](https://tom-lch.github.io/RoboLab/#week19) | 第 19–22 周 | 强化学习、模仿学习、扩散策略、VLA，选读 LLM、JEPA 和世界模型 |
| [综合实战](https://tom-lch.github.io/RoboLab/#week23) | 第 23–24 周 | 完整仿真系统、性能评估、故障复盘 |

### 第 1–5 周 · 数学与运动学

| 周次 | 主题 | 可验证的学习结果 |
| --- | --- | --- |
| 1 | [线性代数与旋转](https://tom-lch.github.io/RoboLab/#week1) | 用正交性和行列式区分旋转与镜像，解释基底、投影和方向。 |
| 2 | [坐标系与齐次变换](https://tom-lch.github.io/RoboLab/#week2) | 求逆并组合坐标变换，对点和方向分别验证平移的影响。 |
| 3 | [七轴正运动学](https://tom-lch.github.io/RoboLab/#week3) | 在 Rizon 4 上比较 J1、J7 的影响，用 MuJoCo 核对工具点和朝向。 |
| 4 | [逆运动学](https://tom-lch.github.io/RoboLab/#week4) | 求两杆的双分支解、判断不可达目标，回代七轴的候选姿态。 |
| 5 | [雅可比矩阵](https://tom-lch.github.io/RoboLab/#week5) | 用中心差分验证速度映射，解释速度椭圆退化、奇异值与阻尼。 |

### 第 6–10 周 · 控制与感知

| 周次 | 主题 | 可验证的学习结果 |
| --- | --- | --- |
| 6 | [动力学](https://tom-lch.github.io/RoboLab/#week6) | 比较解析解与数值积分，解释七轴姿态改变带来的偏置力矩变化。 |
| 7 | [反馈控制与 PID](https://tom-lch.github.io/RoboLab/#week7) | 对照 P、PD、PID 的超调、终点误差和绝对误差积分。 |
| 8 | [轨迹规划](https://tom-lch.github.io/RoboLab/#week8) | 推导五次时间曲线，按速度和加速度约束反推时长。 |
| 9 | [机器人视觉与标定](https://tom-lch.github.io/RoboLab/#week9) | 从像素和深度复原空间点，分离检测、深度和外参误差。 |
| 10 | [卡尔曼滤波](https://tom-lch.github.io/RoboLab/#week10) | 完成预测和更新，量化测量噪声、目标跳变和丢帧的影响。 |

### 第 11–16 周 · 专项深入

建议从 Rizon 4 抓取开始，第 16 周可直接导出与七天实战相同的配对数据。移动导航是独立的底盘仿真练习。两个方向分别保存任务、测验和笔记。

| 周次 | 机械臂抓取与避障 | 移动导航与 SLAM |
| --- | --- | --- |
| 11 | [工具与抓取位姿](https://tom-lch.github.io/RoboLab/#week11) · 改变工具长度，核对 TCP 高度 | [底盘运动学](https://tom-lch.github.io/RoboLab/#week11-nav) · 用转角和轴距推算轨迹 |
| 12 | [七轴冗余](https://tom-lch.github.io/RoboLab/#week12) · 比较关节余量和肘部位置 | [栅格建图](https://tom-lch.github.io/RoboLab/#week12-nav) · 标注空闲、占据与未知区域 |
| 13 | [携物避障](https://tom-lch.github.io/RoboLab/#week13) · 比较直接与抬升路径的最小净距 | [配准与 SLAM](https://tom-lch.github.io/RoboLab/#week13-nav) · 计算点对残差，分析回环与漂移 |
| 14 | [轨迹跟踪](https://tom-lch.github.io/RoboLab/#week14) · 测量节拍与误差峰值 | [全局规划](https://tom-lch.github.io/RoboLab/#week14-nav) · 比较 A*、Dijkstra 与障碍膨胀 |
| 15 | [接触与柔顺](https://tom-lch.github.io/RoboLab/#week15) · 推导等效刚度，检查变形分配 | [路径跟踪](https://tom-lch.github.io/RoboLab/#week15-nav) · 比较纯追踪与 Stanley |
| 16 | [取放验收](https://tom-lch.github.io/RoboLab/#week16) · 提交 60 条配对记录与失败清单 | [导航验收](https://tom-lch.github.io/RoboLab/#week16-nav) · 提交成功、封路和定位失效日志 |

### 第 17–24 周 · 两条路线共用

| 阶段 | 每周实验 | 交付与验收 |
| --- | --- | --- |
| 系统工程 | [17 · ROS 2 与通信](https://tom-lch.github.io/RoboLab/#week17)、[18 · 状态机与行为树](https://tom-lch.github.io/RoboLab/#week18) | 交付节点接口、事件时序、异常恢复表。验证观测过期、重试耗尽、取消和重复反馈。 |
| 具身智能 | [19 · 强化学习](https://tom-lch.github.io/RoboLab/#week19)、[20 · 模仿学习](https://tom-lch.github.io/RoboLab/#week20)、[21 · 扩散策略](https://tom-lch.github.io/RoboLab/#week21)、[22 · VLA](https://tom-lch.github.io/RoboLab/#week22) | 比较折扣回报与闭环偏差，复现多峰示范取均值碰撞，构造歧义、缺失和遮挡指令测试集。 |
| 综合实战 | [23 · 仿真系统集成](https://tom-lch.github.io/RoboLab/#week23)、[24 · 性能评估与复盘](https://tom-lch.github.io/RoboLab/#week24) | 用自己的专项仿真替换事件示例，保留固定输入和故障日志。报告配对成功数、P95 耗时、最小净距与修复前后证据。 |

网页可以离线运行。时序、策略和故障注入采用教学模型，ROS 2 接入、策略训练和完整仿真集成是动手任务。仿真参数不用于真机控制。

### 原理与实践 · 从电机电流到蓝杯对位

十三节专题嵌入对应周的「知识精讲」，也能从网页「资料库」或搜索打开。建议先沿前十节弄清楚闭环控制，再制作样本、检查模型输出，最后做一次滚动规划。

| 入口 | 要解决的问题 | 动手验证 |
|---|---|---|
| [第 7 周 · 电机与关节伺服](index.html#deep-servo) | 电流、转矩和位置误差怎样相互影响？ | 比较 P、PD、PID 和条件积分，注入饱和与延迟 |
| [第 8 周 · MoveJ、MoveL 与圆弧](index.html#deep-moves) | 相同起终点，关节、直线、点到点和圆弧路径为什么不同？ | 切换 MoveJ、MoveL、MovePTP、MoveC，在七轴模型上检查工具偏离、姿态和轴速 |
| [第 9 周 · IBVS、PBVS 与手眼标定](index.html#deep-ibvs) | 四个角点的误差如何驱动七个关节？ | [在同一块标定板上对比](index.html#deep-ibvs-lab)图像与位姿闭环，改变深度、外参和采样转轴 |
| [第 10 周 · 皮带线伺服](index.html#deep-belt) | 只有一次定位，如何与同一格口同速会合？ | [回放追带](index.html#deep-belt-lab)，对比计数跨零、延迟、重复补偿与盒带滑移 |
| [第 11 周 · 视觉伺服与遮挡续跟](index.html#deep-vision) | 腕部相机看不清时，如何判断还能否放置？ | [切换视觉工况](index.html#deep-vision-lab)，复核原盒、停带、遮挡预算与释放反馈 |
| [第 12 周 · 皮带线伺服与动态抓取](index.html#deep-pick) | 跟上了编码器参考，为什么还会抓空？ | [随带抓取实验](index.html#deep-pick-lab)，对比时间补偿、带向标定、速度前馈与夹紧窗口 |
| [第 14 周 · 轨迹与最优控制](index.html#deep-motion) | 末端速度如何分配给七轴？ | 改变阻尼和逆解，将预测位移与正解比较 |
| [第 15 周 · 接触与力控制](index.html#deep-contact) | 为什么同一个力控增益在硬桌面上会振荡？ | 改变刚度和反馈延迟，观察接触与脱离 |
| [第 16 周 · 位置、力与柔顺控制](index.html#deep-interaction) | 台面抬高半毫米，如何兼顾姿态、压力和退让？ | 在 [Rizon 4 台面实验](index.html#deep-interaction-lab)中切换位置、力、阻抗、导纳和力位混合控制，对照法向反力与切向运动 |
| [第 18 周 · NRT 与 RT 控制](index.html#deep-timing) | 谁生成中间参考？Plan、Primitive、离散目标与实时流怎样分工？ | 给一次计算注入阻塞，对比调度、消息年龄与连续超期 |
| [第 17 周 · 制作训练数据](index.html#deep-data) | 怎样分割轨迹、同步相机和动作并避免泄漏？ | 导出 120 条合成转移，核对窗口、单位与关节角 |
| [第 22 周 · LLM 到技能执行](index.html#deep-llm) | 如何微调、解码并拒绝不合适的动作？ | 下载 18 条合成样本，训练分类头，验证结构化请求 |
| [第 20 周 · JEPA 与动作规划](index.html#deep-jepa) | 预测下一帧特征后怎样选动作？ | 训练一维预测头，枚举短序列，执行首步并以七轴正解复核 |

页面内的训练实验不加载大模型权重。它们用简化的状态特征隔离分类、预测与决策机制。Rizon 4 三维演示仅用于离线运动学验证，不向设备发送指令。

### 具身智能研究专题 · 从视觉表征到闭环决策

三个专题共选读 17 篇论文，按预印本首次公开时间梳理研究发展。建议有计算机视觉背景的读者先读 JEPA，再看世界模型如何利用动作信息，最后把语言指令接入取放任务。可从网页「资料库」或第 17–24 周页首进入。专题沿用所在周的笔记，不增加周数或计分项。

| 专题 | 研究线索 | 在 Rizon 4 教学模型上检验 |
| --- | --- | --- |
| [第 20 周 · JEPA 与视觉表征](https://tom-lch.github.io/RoboLab/#research-jepa) | 从 [I-JEPA](https://arxiv.org/abs/2301.08243) 的遮挡预测读到 [V-JEPA 2 / 2-AC](https://arxiv.org/abs/2506.09985) 的动作条件预测，再核对 [V-JEPA 2.1 表 6](https://arxiv.org/html/2603.14482v1#S3.T6) 的规划预算。 | 让 J7 转动 $90^\circ$，保持 TCP 位置不变。向特征加入方向项，观察距离何时能区分两种抓取姿态。 |
| [第 19 周 · 世界模型与规划](https://tom-lch.github.io/RoboLab/#research-world) | 对照 [PlaNet](https://arxiv.org/abs/1811.04551) 的在线搜索、[Dreamer](https://arxiv.org/abs/1912.01603) 的想象轨迹和 [DreamZero](books/embodied-intelligence/raw/ch10/L6B_world_action_models.pdf) 的联合视频动作预测。 | 让 J1 偏离目标 $10^\circ$，用相同的三种恒定动作推演 5 步与 12 步。解释预测准确时仍可能选错第一步的原因。 |
| [第 22 周 · LLM 与机器人决策](https://tom-lch.github.io/RoboLab/#research-llm) | 从 [SayCan](https://say-can.github.io/) 的技能排序到 [RT-2](https://arxiv.org/abs/2307.15818) 和 [π₀.₅](books/embodied-intelligence/raw/ch17/L12_pi05_vla.pdf)，比较语言规划与直接预测动作。 | 保持语言权重不变，切换预抓取与抓取 A，比较继续接近和闭合的得分。再去掉唯一指代，判断何时需要澄清。 |

**综合研究题**　对同一批取杯任务，分别替换目标选择、视觉特征和动作排序模块。先检查正确目标和可行候选是否存在，再比较条件成功率、完整取放成功率与 P95 耗时。页面用解析运动学与手工评分演示原理，论文中的机器人、数据集和评测结果独立列出。

## 七天视觉机械臂实战

网页版按 Rizon 4 七轴模型设计。下方保留原有的平面两连杆练习，便于手推解析解。两个版本的关节角、障碍、路径与碰撞数值各有定义，做七轴实验时以网页为准。[模型来源、实验假设与复现说明](web/README.md)

**本周研究问题**　固定相机看到的目标只偏了几个像素，为什么机械臂有时抓偏，有时选错姿态，甚至整条手臂撞上障碍？用一个桌面取放仿真，把误差从像素一路追到关节、轨迹和任务结果。

按有计算机视觉研究经验、熟悉 Python 和数值计算的起点安排。跳过线性代数、针孔成像和监督学习通识。时间主要花在视觉结果进入机器人系统之后的四件事上——坐标约定、运动可行性、反馈控制和闭环评估。

**每天 5 小时，共 35 小时。** 每天只改进同一个实验，沿用前一天的代码和数据。下表是必做部分，扩展阅读不计入预算。若每天只有 2 小时，按文末的[精简安排](#精简安排)执行。

| 日期 | 今天要回答的问题 | 时间分配 | 当天交付 |
| --- | --- | --- | --- |
| [第 1 天](#第-1-天) | 从像素到基座，误差有多少毫米？ | 环境与自测 1 h，建模 2 h，扰动实验 2 h | 坐标系图和误差表 |
| [第 2 天](#第-2-天) | 同一个点有几种姿态，哪一种对误差敏感？ | 推导 1.5 h，实现 2 h，验证 1.5 h | 双分支逆解、雅可比测试 |
| [第 3 天](#第-3-天) | 末端能到，整条手臂能过去吗？ | 读源码 1 h，规划 2.5 h，反例 1.5 h | 两条候选路径与碰撞图 |
| [第 4 天](#第-4-天) | 计划轨迹与实际执行差多少？ | 建模 1 h，控制仿真 2.5 h，对比 1.5 h | 跟踪误差和力矩曲线 |
| [第 5 天](#第-5-天) | 怎样判断抓取成功，怎样处理失败？ | 接口 1 h，集成 2.5 h，故障测试 1.5 h | 可回放的取放流程 |
| [第 6 天](#第-6-天) | 多帧估计和模仿学习各能解决什么？ | 估计 1.5 h，行为克隆 2 h，论文对照 1.5 h | 两组可复现的对照实验 |
| [第 7 天](#第-7-天) | 如何用证据定位瓶颈？ | 批量评估 2 h，失败分析 1.5 h，报告 1.5 h | 结果表、一页报告和演示 |

## 一周共用的实验

用固定俯视相机、平面两转动关节机械臂和一个圆障碍。相机给出已检测目标的像素与光轴深度，夹爪用开合状态表示。先在 NumPy 中完成，保留可替换的感知、规划和控制接口。无需 GPU、ROS 2 或真机。

| 参数 | 建议初值 |
| --- | --- |
| 坐标系 | 基座系桌面为 $z=0$，相机系 $x$ 向右、$y$ 向下、$z$ 沿光轴。${}^AT_B$ 把 $B$ 系中的齐次列向量变换到 $A$ 系。下文用 $B$ 表示基座，$C$ 表示相机。 |
| 相机 | $f_x=f_y=600\,\mathrm{px}$，主点 $(320, 240)$，${}^{B}R_C=\operatorname{diag}(1,-1,-1)$，${}^{B}t_C=(0.30,0,0.80)^\mathsf{T}\,\mathrm{m}$ |
| 机械臂 | 连杆长 $0.30\,\mathrm{m}$ 和 $0.25\,\mathrm{m}$，初始角 $(90^\circ, -90^\circ)$。第一关节从基座 x 轴起算，第二关节相对第一杆，逆时针为正。内部统一用米、弧度、秒。 |
| 开发场景 | 抓取像素 $(380, 150)$，光轴深度 $0.80\,\mathrm{m}$，放置点 $(0.44, -0.12)\,\mathrm{m}$。圆障碍中心 $(0.28, -0.11)\,\mathrm{m}$，半径 $0.04\,\mathrm{m}$。 |
| 判定规则 | 工具中心点（TCP）取第二杆末端。两杆按线段检查碰撞。末端距物体真值 $\le 5\,\mathrm{mm}$ 才能夹起。搬运时保持夹取偏移，释放后物体距放置点 $\le 5\,\mathrm{mm}$、全程无碰撞且仿真用时 $\le 8\,\mathrm{s}$ 算成功。 |

这些数值是练习设定。仿真器负责生成观测、判定接触并评分，规划器只能使用估计目标和关节反馈。把个人实现放在根目录 `labs/`，结果放在 `results/`。下文列出的实验和文件是学习任务，`books/` 里提供独立示例与参考材料。

## 第 1 天

### 让视觉结果落到机器人基座上

**先自测。** 不看书写出相机到基座的变换，解释为什么相机图像中 y 增大、桌面坐标 y 反而减小。能解释就直接做扰动实验。卡住时查 [Modern Robotics（下文简称 MR）](books/robotic-books/《Modern%20Robotics,%20Mechanics,%20Planning,%20And%20Control》-%20Kevin%20M.%20Lynch%20-%20第二版.pdf) §3.3.1 和 [Corke](books/robotic-books/《Robotics,%20Vision%20and%20Control.%20Fundamental%20Algorithms%20In%20MATLAB》-%20Peter%20Corke%20-%20第二版.pdf) §11.1。

在项目根目录用 Python 3.13 和 `uv` 建环境。先运行三个上游测试，再核对本周的参考点。

```bash
uv venv --python 3.13 .venv
source .venv/bin/activate
uv pip install numpy scipy matplotlib pytest
MPLBACKEND=Agg python -m pytest -q \
  books/PythonRobotics/tests/test_two_joint_arm_to_point_control.py \
  books/PythonRobotics/tests/test_quintic_polynomials_planner.py \
  books/PythonRobotics/tests/test_extended_kalman_filter.py
```

```bash
python - <<'PY'
import numpy as np

K = np.array([[600., 0., 320.], [0., 600., 240.], [0., 0., 1.]])
R = np.diag([1., -1., -1.])
t = np.array([0.30, 0., 0.80])
def to_base(u, v, z):
    return R @ (z * np.linalg.solve(K, [u, v, 1.])) + t

p = to_base(380, 150, 0.80)
np.testing.assert_allclose(p, [0.38, 0.12, 0.], atol=1e-12)
print("base (m)", p)
for obs in [(383, 150, 0.80), (380, 150, 0.81)]:
    print("delta (mm)", np.round(1000 * (to_base(*obs) - p), 2))
PY
```

- [ ] **基准值**　预期 `3 passed`。参考点为 $(0.38, 0.12, 0)\,\mathrm{m}$。横向偏 3 px 对应 $(4, 0, 0)\,\mathrm{mm}$，深度偏 10 mm 对应 $(1, 1.5, -10)\,\mathrm{mm}$。平面臂只用 x、y，仍要记录 z 残差。
- [ ] **实验**　固定生成图像的真实外参，只给估计外参的 x 平移增加 8 mm。比较相机内重投影误差和基座定位误差。画出固定相机与腕部相机的变换链，标出哪一项要用曝光时刻的关节角。
- [ ] **交付**　保存像素、深度、外参三类扰动的误差表。明天直接用这三组误差测试逆解。

## 第 2 天

### 从点的位置转到关节空间

精读 MR 第 4 章的正运动学、第 5 章的奇异性和 §6.2 数值逆解。用[两连杆几何推导](books/PythonRobotics/docs/modules/7_arm_navigation/planar_two_link_ik_main.rst)和[多关节迭代代码](books/PythonRobotics/ArmNavigation/n_joint_arm_to_point_control/n_joint_arm_to_point_control.py)交叉检查。

- [ ] 写 `fk(q)`、`ik(xy)`、`jacobian(q)`。逆解保留正负两支，先检查半径是否在 $[0.05, 0.55]\,\mathrm{m}$ 内。用中心差分验证雅可比，步长可取 $10^{-6}\,\mathrm{rad}$。
- [ ] 对开发场景和近伸直点 $(0.549, 0)\,\mathrm{m}$，分别施加沿 x 方向的 0.5 mm 扰动。比较最小奇异值、伪逆与阻尼最小二乘给出的关节增量，以及一次更新后的笛卡尔残差。
- [ ] **验收**　开发场景的两组解约为 $(-21.29^\circ, 87.59^\circ)$ 和 $(56.34^\circ, -87.59^\circ)$。用未舍入的解回代，末端误差应小于 $10^{-6}\,\mathrm{m}$。对 $(0.56, 0)$ 明确返回不可达。能解释为什么同样的定位误差在不同姿态下需要不同的关节修正。

[上游两关节控制示例](books/PythonRobotics/ArmNavigation/two_joint_arm_to_point_control/two_joint_arm_to_point_control.py)默认两根杆都长 1，内部会选择一支解。做本周实验时使用上表的杆长，自行保留两支解并限制数值迭代次数。

## 第 3 天

### 用碰撞约束选择逆解和路径

读 MR §10.2、§10.4，重点看[机械臂避障代码](books/PythonRobotics/ArmNavigation/arm_obstacle_navigation/arm_obstacle_navigation.py)中的 `detect_collision` 和 `get_occupancy_grid`。

- [ ] 定义净间距为圆心到两根线段的最小距离减障碍半径。先画两组逆解，检查末端、肘部及整根连杆。净间距 $\le 0$ 即碰撞。
- [ ] 先评估起始到抓取、抓取到放置两段关节直线，每段采样 1,001 点。另取 $(-60^\circ, 90^\circ)$ 为测试终点，从初始角直接插值会出现两端均可行、中途碰撞的情况。用关节栅格搜索绕行，允许关节周期环绕，检查角度跨界时的插值方向。栅格路径接回精确起终点后重新检查。
- [ ] **验收**　正肘角解 $q_2>0$ 的肘部靠近障碍中心，应被拒绝。选 $q_2<0$ 的抓取和放置解，参考直线路径的最小净间距约 81.6 mm。保存两种姿态叠图和净间距曲线。离散采样只验证采样点。

**源码辨析**　示例 `astar_torus` 会改写传入的栅格，并按启发值选择待扩展节点。先检查端点，传入栅格副本。若要研究标准 A*，对照[栅格 A*](books/PythonRobotics/PathPlanning/AStar/a_star.py)中的 $g+h$，单独验证搜索失败和路径方向。

## 第 4 天

### 给路径分配时间，再用反馈控制跟踪

读 MR §8.1、§9.2、§11.2–11.4，复用[五次多项式](books/PythonRobotics/PathPlanning/QuinticPolynomialsPlanner/quintic_polynomials_planner.py)中的 `QuinticPolynomial`。今天要能区分几何路径、参考轨迹和实际轨迹。

- [ ] 同一段关节运动分别用 1 s、2 s 完成，两端速度和加速度取零。检查时长翻倍后参考峰值速度降至 $\frac{1}{2}$、峰值加速度降至 $\frac{1}{4}$。
- [ ] 每个关节先用独立模型 $I\ddot q+b\dot q=\tau$。可从 $I=0.1\,\mathrm{kg\,m^2}$、$b=0.2\,\mathrm{N\,m\,s/rad}$、步长 1 ms、$K_p=40$、$K_d=3.8$ 起步。比较纯 P 与 $\tau=K_p(q_{\mathrm{ref}}-q)+K_d(\dot q_{\mathrm{ref}}-\dot q)$。每段结束后再保持目标 0.5 s。可用半隐式欧拉法，每步先更新速度，再用新速度更新关节角。
- [ ] **验收**　对比四组实验的最大 TCP 跟踪误差、动作结束时误差、峰值力矩及实际最小净间距。选定一组参数交给第 5 天。说明独立关节模型忽略了哪些耦合项，以及为什么只查参考路径会漏掉执行碰撞。

## 第 5 天

### 接通抓取、放置和失败恢复

读[任务状态机](books/PythonRobotics/MissionPlanning/StateMachine/robot_behavior_case.py)和[转换测试](books/PythonRobotics/tests/test_state_machine.py)。参考 MR §12.2 理解接触条件。本周用几何规则近似夹取。

- [ ] 实现 `观测 → 求解与规划 → 接近 → 闭合与确认 → 搬运 → 释放与验证`。用实际关节反馈计算 TCP。抓空时物体留在原处。夹取成功时保存 `物体位置 − TCP位置`，搬运中保持这一偏移，防止把定位误差抹掉。
- [ ] 注入四类失败。观测过期时重新采样一次，目标不可达时拒绝执行，抓空时禁止搬运，用户取消后不再进入下一动作。逐个写状态断言，记录任务编号、时间戳、观测、估计、关节状态、状态转换和失败原因。
- [ ] **验收**　回放开发场景和第 1 天的 8 mm 外参偏差场景。前者应完成取放，后者应能从日志中区分定位偏差与控制误差。固定当天的控制参数、阈值和超时，后续对照保持一致。

## 第 6 天

### 把状态估计和策略学习分开评估

**实验 A · 多帧估计能否消除抓偏？** 对静止目标，比较 A1 单帧和 A2 连续 5 帧基座坐标均值。A1 取同一组观测的第一帧。看[扩展卡尔曼滤波示例](books/PythonRobotics/Localization/extended_kalman_filter/extended_kalman_filter.py)中的预测、更新和观测协方差，说明它与静态平均的适用条件。用开发点分别测试零均值噪声与固定外参偏移，写下你对第 7 天结果的预测。

**实验 B · 单步预测准，闭环就会好吗？** 只研究无障碍区域的末端微调，保持主流程的规划器与控制器不变。

- [ ] 用第 2 天的阻尼逆解作为专家。在开发点附近采样 50 个小幅偏移起点，按整条轨迹划分 40 条训练、10 条留出。输入为关节角和末端位置误差，标签为专家给出的关节增量。用 `np.linalg.lstsq` 拟合带截距的线性行为克隆模型。
- [ ] 在留出集记录单步动作均方误差，再让专家和模型分别从相同起点迭代，下一步使用各自执行后的状态。比较 20 步内进入 1 mm 范围的次数和最终残差。这个实验直接更新关节角，只评价运动学层面的微调。
- [ ] 读[行为克隆](books/embodied-intelligence/docs/ch12_行为克隆.md)和 [Diffusion Policy 原文](books/embodied-intelligence/raw/ch12/L8A_diffusion_policy.pdf)的方法图与实验表。用一段话回答如果同一目标有两条绕障路径，回归平均动作会遇到什么问题。结合[视觉模仿学习](books/embodied-intelligence/docs/ch13_视觉模仿学习.md)列出迁移到真实相机前需要同步的数据。

**验收**　分别提交 A 的估计误差表和 B 的单步、闭环对比表。不要把微调实验的到达率当作取放成功率。强化学习、扩散策略和视觉语言动作模型（VLA）本周只做方法辨析，不安排大模型训练。

## 第 7 天

### 用配对实验定位系统瓶颈

沿用第 5 天的控制器和第 6 天的 A1、A2。先保存测试配置和原始观测，再跑两种方法。保留第 1 天的参考点用于调试，今天只在以下新场景评分。

**测试集**　取 $x\in \{0.34, 0.36, 0.38, 0.40, 0.42\}\,\mathrm{m}$ 和 $y\in \{0.10, 0.14\}\,\mathrm{m}$ 的笛卡尔积，得到 10 个桌面真值点。用真实外参反变换并投影，深度固定 0.80 m。每点生成以下三组，每组 5 帧。用 `np.random.default_rng(42)` 固定随机序列。两种方法共享同一份数据，共运行 60 次取放。

| 组别 | 每个目标的观测条件 | 要验证的判断 |
| --- | --- | --- |
| 基准 | 精确像素和外参 | 若仍失败，先查逆解、规划和执行 |
| 随机噪声 | 两个像素轴各加独立零均值高斯噪声，标准差 3 px，帧间独立 | 多帧平均能否降低定位误差并提高成功数 |
| 系统偏差 | 像素准确，估计外参 x 平移固定增加 8 mm | 重复观测是否仍保留同方向误差 |

- [ ] 保存 `case_id, condition, method, target_error_mm, tracking_error_mm, min_clearance_mm, placed_error_mm, elapsed_s, success, reason`。目标估计误差对真值计算，跟踪误差对参考轨迹计算。抓空时落点误差记为缺失，保留失败记录。
- [ ] 每组分别报告 A1、A2 的成功数（每组 10 次）、定位误差中位数和失败原因。逐对检查成功变失败、失败变成功的样本。每组只有 10 个目标，结论限定在本次仿真。
- [ ] 选一条失败轨迹，依次换入目标真值、理想跟踪，找出哪个改动使结果翻转。诊断重跑单独记录，不覆盖原始结果。
- [ ] **一页报告**给出研究问题、假设、控制变量、三组结果、一条失败轨迹和下一步实验。录制一次成功与一次失败回放，并附可复现命令。最后回答下一小时应该投入标定、规划、控制还是策略学习，依据是哪一组数据。

本周完成标准是能复现、解释并定位一次取放失败。仿真没有覆盖真实夹持力、滑移、硬件时延和真机安全验证。

## 精简安排

每天只有 2 小时时，保留相同案例和七天顺序，共 14 小时。每天优先留下一个能检查的结果。

| 第几天 | 两小时内完成 | 本次省略 |
| --- | --- | --- |
| 1 | 跑参考点，加入 8 mm 外参偏移 | 腕部相机推导 |
| 2 | 解析双解与正解回代 | 数值逆解对比 |
| 3 | 过滤碰撞解，检查两段关节直线 | 栅格绕行 |
| 4 | 只跑 2 s 五次轨迹和 PD 跟踪 | 四组参数比较 |
| 5 | 接通取放，复现抓空并停止搬运 | 其余故障注入 |
| 6 | 单帧与 5 帧均值对照 | 行为克隆及论文 |
| 7 | 选两个新目标，每个跑三种条件，比较两种方法 | 完整批量评估和视频 |

## 按需查阅

原路线的教材和其他方向集中在这里。遇到具体问题再查，以下内容不占用本周 35 小时。

| 想继续研究的问题 | 本地入口 |
| --- | --- |
| 怎样从平面臂扩展到空间机械臂？ | [Craig《机器人学导论》](books/robotic-books/《机器人学导论》-%20John%20J.Craig%20-%20第3版.pdf)第 2–5 章、[机器人机构学](books/embodied-intelligence/docs/ch03_机器人机构学.md)、[三维连杆模型](books/PythonRobotics/ArmNavigation/n_joint_arm_3d/NLinkArm3d.py) |
| 如何从 PD 走向最优控制和接触控制？ | [Spong](books/robotic-books/《Robot%20Modeling%20and%20Control》-%20Mark%20W.%20Spong%20-%20第一版.pdf)第 6–9 章、[LQR 与 MPC](books/embodied-intelligence/docs/ch08_机器人动力学与控制.md)、[倒立摆](books/PythonRobotics/InvertedPendulum/)、[灵巧操作](books/embodied-intelligence/docs/ch16_灵巧操作案例研究.md) |
| 如何把闭环实验迁移到移动机器人？ | MR 第 13 章、[激光栅格](books/PythonRobotics/Mapping/lidar_to_grid_map/)、[ICP](books/PythonRobotics/SLAM/ICPMatching/icp_matching.py)、[EKF-SLAM](books/PythonRobotics/SLAM/EKFSLAM/ekf_slam.py)、[Hybrid A*](books/PythonRobotics/PathPlanning/HybridAStar/hybrid_a_star.py)、[纯追踪](books/PythonRobotics/PathTracking/pure_pursuit/pure_pursuit.py) |
| 如何接入 ROS 2 并定位时序问题？ | [标定与坐标变换](books/awesome-robotic-tooling/README.md#calibration-and-transformation)、[调试与追踪](books/awesome-robotic-tooling/README.md#debugging-and-tracing)、[行为树测试](books/PythonRobotics/tests/test_behavior_tree.py) |
| 如何为学习策略设计观测、奖励与长程任务？ | [强化学习](books/embodied-intelligence/docs/ch11_强化学习.md)、[扩散模型](books/embodied-intelligence/docs/ch04_扩散模型入门.md)、[UMI 原文](books/embodied-intelligence/raw/ch13/L8B_umi.pdf)、[长程规划与语言](books/embodied-intelligence/docs/ch17_长程规划与语言.md) |

## 十个仓库的用法

前三个仓库提供可直接阅读或执行的主体材料。其余七个主要用来查课程、论文和工具，链接指向的外部内容需要另行访问。路线中的组合实验需要自己实现，各个示例有独立的模型和参数。

| 本地入口 | 内容和使用时机 |
| --- | --- |
| [robotic-books](books/robotic-books/) | 21 份 PDF、2 个 RAR。以教材和工具箱手册为主，按当天的章节索引定位。 |
| [PythonRobotics](books/PythonRobotics/README.md) | 算法源码、[分模块讲义](books/PythonRobotics/docs/modules/)和[测试](books/PythonRobotics/tests/)。先读测试看调用方式，再读算法和假设。 |
| [embodied-intelligence](books/embodied-intelligence/README.md) | 17 章中文讲义、[术语表](books/embodied-intelligence/docs/glossary.md)和 [23 篇论文 PDF](books/embodied-intelligence/raw/)。第 3、8 章可配合第 2、4 天阅读。 |
| [robotics-coursework](books/robotics-coursework/README.MD) | 按课程系列或单课补数学、运动学、操作和 SLAM。[硬件原型清单](books/robotics-coursework/PROTOTYPING.md)覆盖电子、电机和机构入门。 |
| [kiloreux/awesome-robotics](books/kiloreux-awesome-robotics/README.md) | 机器人领域总览。用 Courses 找移动机器人与控制课，用 Conferences、Journals 和 Competitions 找研究及赛题方向。 |
| [ahundt/awesome-robotics](books/ahundt-awesome-robotics/README.md) | 仿真器、视觉与学习资源。[论文索引](books/ahundt-awesome-robotics/papers.md)可从 Grasp2Vec、Dense Object Nets 追踪视觉抓取思路。 |
| [awesome-robotics-libraries](books/awesome-robotics-libraries/README.md) | 按功能查 Pinocchio、OMPL、MoveIt 等库。需要接触或动力学仿真时看[引擎与动力学库对比](books/awesome-robotics-libraries/COMPARISONS.md)。 |
| [awesome-robotic-tooling](books/awesome-robotic-tooling/README.md) | 查标定、传感器处理、测试、追踪、数据录制和可视化。第 5 天可用来查找日志回放工具。 |
| [awesome-human-robot-interaction](books/awesome-human-robot-interaction/README.md) | 人机协作、偏好学习、意图推断与运动规划论文。适合给取放任务增加人类指令与纠错场景。 |
| [awesome-artificial-intelligence](books/awesome-artificial-intelligence/README.md) | 包含机器学习基础读物，主体偏生成式 AI、智能体和评测。做语言任务时再查评估与可靠性部分。 |

## 开源许可

除另有注明外，RoboLab 的原创代码和原创课程内容采用 [Apache License 2.0](LICENSE)（`Apache-2.0`）。

第三方资源保留各自的许可和版权声明。

- [Flexiv Rizon 4 模型](web/rizon4/)及其[浏览器转换数据](web/arm-data.js)源自 MuJoCo Menagerie。[模型许可文件](web/rizon4/LICENSE)包含 Apache 2.0 和 BSD 条款。
- [KaTeX](web/katex/LICENSE) 采用 MIT 许可。[Lucide 图标](web/lucide.LICENSE)采用 ISC 许可，其中列出的部分图标适用 MIT 许可。
- [books/](books/) 下的子模块及其收录的教材、论文和代码按各自的许可或版权声明使用。
