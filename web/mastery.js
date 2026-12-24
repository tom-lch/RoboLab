// Each branch is [concept, [leaf label, observable outcome], ...].
// A weekly branch maps to one lecture. Other chapters map each leaf to its own section.
const masteryBranches = {
  day1: [
    [
      "从画面到空间",
      ["像素射线", "用焦距、主点和轴向深度反投影，说明斜距不能直接代替深度。"],
      ["外参方向", "把相机中的点变换到基座系，再沿反方向算回去。"],
      ["手眼与工具", "分别画出固定相机和腕部相机的变换链，标明 TCP。"],
    ],
    [
      "检验精度",
      ["误差传播", "把同样的像素偏差换算成两个深度下的毫米误差。"],
      ["独立验标", "用未参与标定的点，区分固定偏差和逐帧抖动。"],
    ],
  ],
  day2: [
    [
      "求位姿",
      ["正解", "改变一个关节，同时核对末端的平移和旋转。"],
      ["多组逆解", "比较两个到达相同目标的姿态，按余量与连续性选解。"],
    ],
    [
      "判断能否运动",
      ["奇异方向", "解释手臂伸直后，为什么有些末端速度难以实现。"],
      ["阻尼与退出", "比较阻尼对关节步长和残差的影响，给出迭代退出条件。"],
    ],
  ],
  day3: [
    [
      "描述碰撞",
      ["构型空间", "举例说明末端轨迹相同，肘部仍可能经过不同区域。"],
      ["碰撞包络", "求线段到障碍的最近点，扣除双方半径得到净距。"],
    ],
    [
      "构造路径",
      ["中间路点", "移动一个路点并重新检查前后两段的最小净距。"],
      ["搜索验收", "逐边验证搜索结果的连通性、限位和碰撞状态。"],
    ],
  ],
  day4: [
    [
      "生成与跟踪",
      ["时间律", "预测把运动时长翻倍后，速度和加速度峰值如何缩放。"],
      ["动态滞后", "从惯量和有限驱动力解释实际关节为何落后于参考。"],
      ["PD 反馈", "分别改变比例与微分增益，辨认超调和阻尼的变化。"],
    ],
    [
      "任务空间",
      ["工具误差", "在相同时间戳比较参考与实测 TCP，找出闭合时刻偏差。"],
      ["力与力矩", "用虚功解释关节力矩与末端受力的映射及其局限。"],
    ],
  ],
  day5: [
    [
      "取放过程",
      ["状态转移", "为接近、闭合和抬升分别指定进入条件与成功证据。"],
      ["抓取偏移", "保留物体相对夹爪的实际偏移，判断它最终会落在哪里。"],
    ],
    [
      "异常与追踪",
      ["恢复分支", "对连续过期的观测设定重试上限和退出状态。"],
      ["任务日志", "用请求号、状态和时间戳还原一次取放，查出重复触发。"],
    ],
  ],
  day6: [
    [
      "估计状态",
      ["噪声与偏差", "预测增加帧数后，随机误差与标定偏差各剩多少。"],
      ["观测滞后", "根据运动速度与采样周期估算滑动均值的位置滞后。"],
    ],
    [
      "学习动作",
      ["行为克隆", "从一段示范配出观测与下一步动作，排除未来信息。"],
      ["策略评价", "比较相同观测下的不同可行动作，说明单步损失的局限。"],
    ],
  ],
  day7: [
    [
      "设计比较",
      ["配对条件", "固定初始姿态和噪声，确保每对试验只改变一个因素。"],
      ["成功判据", "写清抓取、搬运、放置的验收条件和计时边界。"],
    ],
    [
      "解释差异",
      ["结果翻转", "从导出记录找出由败转胜和由胜转败的样本。"],
      ["替换实验", "分别替换感知与跟踪结果，判断下一步优先排查哪一层。"],
    ],
  ],
  week1: [
    [
      "向量投影",
      ["单位化", "把任意非零方向向量归一化，说明长度为什么会影响点积。"],
      ["有符号分量", "用点积求位移在工具轴上的分量，解释负号对应的方向。"],
    ],
    [
      "旋转矩阵",
      ["旋转基向量", "用旋转后的基向量构造矩阵，手算一个平面点转过 90° 的位置。"],
      ["合法旋转", "检查正交性与行列式，识别看似正交的镜像变换。"],
    ],
  ],
  week2: [
    [
      "齐次坐标",
      ["点与方向", "对同一变换分别输入点和方向，说明哪一个受平移影响。"],
      ["旋转与平移", "用一个数值例子验证先旋转再平移与交换次序的差别。"],
    ],
    [
      "坐标链",
      ["连乘顺序", "按相邻坐标系下标消去中间系，把物体坐标换到基座。"],
      ["逆变换", "推导逆变换的平移项，并用往返变换检查结果。"],
    ],
  ],
  week3: [
    [
      "七轴正解",
      ["局部变换", "区分固定安装变换和关节转动，指出角度改变了哪一项。"],
      ["工具中心", "沿七个关节累乘并加入工具偏置，算出基座系 TCP。"],
    ],
    [
      "位姿验证",
      ["位置残差", "用两套正解逐连杆对照，找到首次出现位置差异的关节。"],
      ["朝向残差", "转动 J7，说明为什么工具中心几乎不动而朝向已改变。"],
    ],
  ],
  week4: [
    [
      "能否到达",
      ["工作空间", "根据两段杆长求出目标距离的上下界，识别内外不可达区。"],
      ["肘角分支", "用余弦定理反求肘角，解释伸直处两组逆解为何合并。"],
    ],
    [
      "怎样选解",
      ["肩角反解", "分解目标方位和三角形内的偏角，用双参数反正切保留象限。"],
      ["连续解", "将两支逆解代回正解，比较与上一帧的关节距离。"],
    ],
  ],
  week5: [
    [
      "速度映射",
      ["雅可比列", "用关节轴与力臂的叉积求线速度列，并指出角速度列。"],
      ["差分验证", "微调一个关节，对照 TCP 有限差分与解析预测，统一弧度和毫米。"],
    ],
    [
      "退化与正则化",
      ["奇异值", "从速度椭圆指出最难运动的方向，并解释小奇异值的影响。"],
      ["阻尼逆解", "比较两种阻尼下的跟踪残差和关节速度，说明取舍。"],
    ],
  ],
  week6: [
    [
      "单轴动力学",
      ["净力矩", "从驱动力矩减去阻力与负载项，判断加速度方向。"],
      ["等效惯量", "保持净力矩不变，预测惯量翻倍后的加速度。"],
    ],
    [
      "多体耦合",
      ["动力学分项", "分别指出惯量、速度耦合与重力项在何时起作用。"],
      ["重力补偿", "比较两种持杯姿态的力臂，解释静止关节为何仍需力矩。"],
    ],
  ],
  week7: [
    [
      "闭环纠偏",
      ["误差符号", "画出目标、测量、控制器与执行器的闭环，判断反馈方向。"],
      ["PID 分工", "分别解释比例、积分、微分项对负载偏差与振荡的影响。"],
    ],
    [
      "响应质量",
      ["动态指标", "从响应曲线读出超调量和进入指定误差带的时间。"],
      ["稳态判断", "区分末帧误差与稳态误差，举出一个末帧恰好过零的反例。"],
    ],
  ],
  week8: [
    [
      "轨迹构造",
      ["路径与进度", "把同一条几何路径配上两种时间律，解释末端速度差异。"],
      ["五次插值", "列出起终点的位置、速度和加速度六个边界条件。"],
    ],
    [
      "时间标定",
      ["峰值缩放", "用链式法则推导运动时长对峰值速度和加速度的影响。"],
      ["约束时长", "分别计算速度与加速度要求的最短时长，选择更严格者。"],
    ],
  ],
  week9: [
    [
      "几何定位",
      ["相机内参", "从去畸变像素和轴向深度恢复三维点，核对长度单位。"],
      ["外参应用", "把相机点变换至基座系，解释深度误差会沿哪个方向传递。"],
    ],
    [
      "标定评估",
      ["一阶传播", "用局部雅可比估算像素扰动造成的抓取点偏差。"],
      ["留点验证", "用独立验证点对照线性估计与实际残差，辨别系统偏差。"],
    ],
  ],
  week10: [
    [
      "状态预测",
      ["运动模型", "由位置、速度与时间间隔推算下一时刻状态。"],
      ["协方差", "解释过程噪声如何扩大预测不确定性，并处理丢帧。"],
    ],
    [
      "观测校正",
      ["新息与增益", "算出观测与预测的差值，解释测量噪声增大时权重的变化。"],
      ["滤波结果", "手算一次均值与方差更新，比较它和多帧平均对运动的响应。"],
    ],
  ],
  week11: [
    [
      "工具变换",
      ["TCP 偏置", "沿工具局部轴改变长度，预测 TCP 在基座系中的位移方向。"],
      ["法兰目标", "由期望抓取位姿消去工具变换，反求安装点并用正解核对。"],
    ],
    [
      "抓取坐标系",
      ["接近方向", "从表面法线确定接近轴，检查正负号是否指向物体。"],
      ["夹持方向", "将工件边投影到切平面，构造右手坐标系并识别退化情形。"],
    ],
  ],
  week12: [
    [
      "可行性筛选",
      ["关节限位", "逐轴检查两个候选逆解，排除越过关节范围的构型。"],
      ["最小余量", "比较每轴到上下限的距离，找出阻碍后续运动的关节。"],
    ],
    [
      "冗余运动",
      ["零空间", "说明七轴雅可比满行秩时还有多少局部自由度。"],
      ["肘部调整", "改变肘部位置，分别量化 TCP 的平移与朝向漂移。"],
    ],
  ],
  week13: [
    [
      "携物包络",
      ["物体随动", "从夹持偏移恢复工件轨迹，解释空爪可过而携物会碰的原因。"],
      ["最小净距", "从中心距扣除包络半径，预测物体增大后还剩多少间隙。"],
    ],
    [
      "整段检查",
      ["边内碰撞", "构造端点都安全、路径中段却碰撞的例子。"],
      ["离散漏检", "比较采样步长对最小净距的影响，说明何时需要加密检查。"],
    ],
  ],
  week14: [
    [
      "参考轨迹",
      ["时间尺度", "用同一条路径计算两种节拍下的关节速度和加速度。"],
      ["轴约束", "逐轴找出限制总时长的峰值，判断提速是否可行。"],
    ],
    [
      "跟踪验证",
      ["同刻对齐", "对齐参考和反馈时间戳，用正解计算工具位置误差。"],
      ["闭合时刻", "对比全程峰值与闭合瞬间误差，判断哪一项能解释抓空。"],
    ],
  ],
  week15: [
    [
      "接触模型",
      ["等效刚度", "从相同接触力和两段变形之和推导串联刚度。"],
      ["变形分配", "保持压入量相同，预测软垫换成硬台面后的受力与变形。"],
    ],
    [
      "柔顺控制",
      ["阻抗与导纳", "分别写出两种控制的输入输出，指出哪一层生成位移参考。"],
      ["刚度与阻尼", "从稳态位移和瞬态振荡分辨刚度变化与阻尼变化。"],
    ],
  ],
  week16: [
    [
      "取放验收",
      ["事件还原", "按时间戳复原接近、闭合、抬升和放置，找出首个失败事件。"],
      ["成功口径", "对同一批记录同时汇报完整成功率与成功样本落点误差。"],
    ],
    [
      "冻结基线",
      ["重复条件", "列出重跑所需的场景、模型版本、参数与随机种子。"],
      ["回归比较", "对照同编号样本，区分日志格式变化和实际行为变化。"],
    ],
  ],
  "week11-nav": [
    [
      "底盘状态",
      ["参考点", "标出后轴中心、航向和轴距，说明位置记录采用哪个参考点。"],
      ["位姿积分", "用车速、转角和时间步推进一帧，核对航向变化的正负。"],
    ],
    [
      "转弯约束",
      ["转弯半径", "从自行车模型求转弯半径，并解释转角趋零时的运动。"],
      ["可跟踪性", "根据最大转角检查路径曲率，指出底盘无法横移的限制。"],
    ],
  ],
  "week12-nav": [
    [
      "射线投影",
      ["坐标离散化", "用地图原点与分辨率在米制坐标和栅格索引间转换。"],
      ["射线语义", "区分光束穿过、击中以及未观测的栅格。"],
    ],
    [
      "证据融合",
      ["占据概率", "根据多次击中与穿过证据，判断对数几率如何累计。"],
      ["未知区域", "区分从未观测与已观测空闲，说明对规划结果的影响。"],
    ],
  ],
  "week13-nav": [
    [
      "前端配准",
      ["点对匹配", "给定对应点，估计平面旋转和平移并核对变换方向。"],
      ["配准残差", "比较对齐前后的残差，解释错误对应与初值的影响。"],
    ],
    [
      "后端优化",
      ["位姿图", "指出相邻帧和回环分别为哪些位姿提供约束。"],
      ["漂移与回环", "解释局部配准准确仍会累积漂移，检查回环是否可信。"],
    ],
  ],
  "week14-nav": [
    [
      "可通行区域",
      ["车体膨胀", "把车体半径和余量换算成膨胀格数，重新检查窄通道。"],
      ["无路诊断", "依次排查起终点占据、膨胀与地图连通性。"],
    ],
    [
      "路径搜索",
      ["启发式", "比较 Dijkstra 与 A* 的扩展顺序和同代价路径。"],
      ["曲率约束", "用最小转弯半径检查网格折线，指出需要平滑或重规划的位置。"],
    ],
  ],
  "week15-nav": [
    [
      "纯追踪",
      ["前视点", "把路径上的前视点换算到底盘坐标系并确定转向。"],
      ["跟踪曲率", "固定横向偏差，预测前视距离翻倍时目标曲率如何变化。"],
    ],
    [
      "Stanley 控制",
      ["误差分解", "分别识别航向偏差与横向偏差对转向的贡献。"],
      ["跟踪对比", "在同一路径下比较两种控制的误差和转向饱和情况。"],
    ],
  ],
  "week16-nav": [
    [
      "时序与余量",
      ["定位时延", "用车速和消息年龄估计过期定位带来的位置偏差。"],
      ["净距预算", "扣除误差与运动余量，区分预算不足与已发生碰撞。"],
    ],
    [
      "闭环验收",
      ["异常场景", "为到达、封路和定位失效分别给出通过或停止条件。"],
      ["导航回放", "用地图版本、定位轨迹和控制记录重建首次偏离。"],
    ],
  ],
  week17: [
    [
      "通信语义",
      ["Topic 与 Service", "为连续状态和短时查询分别选择通信方式并说明原因。"],
      ["Action 生命周期", "区分目标接收、反馈、取消和最终结果，按请求号匹配。"],
    ],
    [
      "时空一致性",
      ["TF 与时间戳", "按采集时间查询变换，识别坐标系缺失与过期观测。"],
      ["QoS 配置", "比较可靠性和队列深度对丢帧、积压与消息年龄的影响。"],
    ],
  ],
  week18: [
    [
      "组织任务",
      ["状态机", "为一次抓取画出状态、转移条件与允许的失败出口。"],
      ["行为树", "追踪顺序与回退节点，区分运行中、成功和失败。"],
    ],
    [
      "恢复边界",
      ["超时处理", "把超时、取消和设备故障分开，给出重试上限和停止条件。"],
      ["幂等性", "回放重复回执，验证同一请求不会触发第二次闭合。"],
    ],
  ],
  week19: [
    [
      "决策建模",
      ["MDP 要素", "用取放任务定义状态、动作、转移和奖励，指出缺失观测。"],
      ["回合边界", "区分任务自然终止和时间截断，说明对后续估值的影响。"],
    ],
    [
      "策略评价",
      ["折扣回报", "手算两条奖励序列的回报，比较改变折扣后的偏好。"],
      ["价值更新", "计算一次时序差分误差，判断当前估计应上调还是下调。"],
    ],
  ],
  week20: [
    [
      "配对示范",
      ["因果对齐", "用观测可用时间与命令时刻构造标签，排除未来信息。"],
      ["行为克隆", "分别写出策略输入和专家动作，解释训练损失度量的偏差。"],
    ],
    [
      "闭环分布",
      ["误差累积", "说明小的单步误差怎样把策略带到示范之外。"],
      ["纠偏示范", "设计偏离后的恢复样本，并在同一批起点比较闭环表现。"],
    ],
  ],
  week21: [
    [
      "动作分布",
      ["多峰示范", "用左右绕障两条示范解释平均动作为什么可能撞上障碍。"],
      ["候选多样性", "区分单点预测与分布采样，检验候选是否覆盖两条路径。"],
    ],
    [
      "去噪与执行",
      ["条件去噪", "区分训练时添加噪声与推理时迭代去噪，指出观测的作用。"],
      ["动作分段", "分别确定预测长度和执行长度，比较时延与纠偏机会。"],
    ],
  ],
  week22: [
    [
      "语言与视觉",
      ["指代消歧", "交换物体位置与指令，区分颜色、相对位置和参照坐标系。"],
      ["目标绑定", "把语言中的对象对应到场景中的唯一实例，处理遮挡和歧义。"],
    ],
    [
      "动作接口",
      ["动作解码", "解释单位、坐标系、动作增量和夹爪通道如何影响执行。"],
      ["失败分层", "分别替换目标、动作与执行结果，定位语义、策略或控制错误。"],
    ],
  ],
  week23: [
    [
      "仿真闭环",
      ["统一时钟", "排列传感、决策与执行事件，确定每一步可见的观测。"],
      ["真值隔离", "逐项检查策略输入，防止评测用真值泄漏给决策器。"],
    ],
    [
      "故障注入",
      ["异常阻断", "注入过期或阻塞，验证禁止执行后不会继续下发动作。"],
      ["可复现回放", "固定配置与随机种子，用事件序列找到首个分歧。"],
    ],
  ],
  week24: [
    [
      "配对评估",
      ["配对编号", "按相同起点关联两组结果，列出两类成功状态翻转。"],
      ["成功率差", "从净翻转数复算成功率变化，并报告样本规模。"],
    ],
    [
      "工程复盘",
      ["尾部时延", "按约定统计 P95，检查取消、超时与失败是否被遗漏。"],
      ["故障归因", "从首个异常事件提出可证伪的解释，并设计下一轮回归用例。"],
    ],
  ],
  "research-llm": [
    [
      "模型分工",
      ["语言到动作", "比较 SayCan、PaLM-E 与 OpenVLA 的模型输入、输出及执行接口。"],
      ["技能排序", "区分语言相关性与当前状态下的技能可行性。"],
    ],
    [
      "决策验证",
      ["过早闭合", "改变 TCP 高度，找出语义合理但执行时机错误的候选。"],
      ["对照实验", "固定图像改写指令，再交换目标位置，分开统计选错与抓空。"],
    ],
  ],
  "research-jepa": [
    [
      "表征学习",
      ["预测任务", "说明 I-JEPA、视频掩码预测和动作条件预测的监督信号有何不同。"],
      ["目标编码器", "指出停止梯度的分支，解释特征距离小的局限。"],
    ],
    [
      "特征验证",
      ["朝向盲区", "只改变腕部转角，比较工具中心和偏心指尖的位移。"],
      ["不变性检验", "用背景改变与杯柄改变两组样本，检验特征能否保留操作细节。"],
    ],
  ],
  "research-world": [
    [
      "预测与规划",
      ["世界模型", "区分状态编码、候选动作生成、后果预测与动作选择。"],
      ["多步误差", "解释一步误差为何会在滚动预测中积累。"],
    ],
    [
      "候选验证",
      ["预测时域", "比较短视和多步预测对同一组动作的排序。"],
      ["反事实检查", "置零或反转动作，检查模型是否还预测同样的成功结果。"],
    ],
  ],
  "deep-servo": [
    [
      "机电转换",
      ["电流与力矩", "从减速比、效率和转矩常数估算关节力矩，核对折算侧。"],
      ["级联环路", "画出电流、速度、位置三环，标明测量和参考信号。"],
    ],
    [
      "闭环与诊断",
      ["PID 推导", "由单轴动力学推出误差方程，解释自然频率、阻尼比与积分稳定条件。"],
      ["饱和与延迟", "对比条件积分与普通积分，观察饱和时间和延迟引起的振荡。"],
      ["负载诊断", "从参考、反馈及负载记录区分时延、重力补偿误差与饱和。"],
    ],
  ],
  "deep-moves": [
    [
      "选择路径",
      ["三层职责", "区分几何路径、时间律和参考指令的产生位置。"],
      ["MoveJ", "从关节同步插值解释 TCP 偏离直线的原因。"],
      ["MovePTP", "从工具目标与参考构型解释为何同一终点可以对应不同肘姿。"],
    ],
    [
      "约束工具运动",
      ["MoveL", "逐点检查工具位置、朝向和逆解连续性，辨别奇异与不可达。"],
      ["MoveC", "由三点构造圆弧，利用弦长与弧高计算半径和法向加速度。"],
      ["路点与节拍", "由五次时间律推算轴速，区分路点过渡与到达确认。"],
    ],
  ],
  "deep-timing": [
    [
      "控制职责",
      ["模式选择", "分别判断需要的几何约束、交互方式和跟踪控制器。"],
      ["NRT 插值", "说明离散目标如何在机器人内部生成平滑参考。"],
      ["Plan 与 Primitive", "在固定流程、单项技能和离散更新之间选择，指出对应的完成证据。"],
    ],
    [
      "实时预算",
      ["RT 指令流", "区分实时位置、阻抗、力矩和笛卡尔模式的输入及责任。"],
      ["延迟与抖动", "根据唤醒、计算、阻塞和传输耗时手算截止余量。"],
    ],
    [
      "系统集成",
      ["跨频率协作", "估算低频观测的运动偏移，解释为何不能重复累加动作。"],
      ["模式交接", "区分误拍、超时和失联，列出恢复前需要核对的状态。"],
    ],
  ],
  "deep-ibvs": [
    [
      "相机与图像",
      ["坐标约定", "区分光心、TCP、基座和标定板的坐标方向和速度表达。"],
      ["投影微分", "从针孔相机模型推导带深度的像素速度。"],
      ["图像雅可比矩阵", "从相机相对运动逐项推导点特征的六列交互矩阵。"],
    ],
    [
      "两种闭环",
      ["IBVS", "堆叠四角构造阻尼方程，解释深度偏差与秩不足。"],
      ["平面位姿", "从四对角点恢复单应矩阵与有物理尺度的相对位姿。"],
      ["PBVS", "明确相对变换方向，用旋转向量和位移求相机速度。"],
    ],
    [
      "手眼与机械臂",
      ["手眼标定", "消去固定板位姿推导手眼方程，找出共轴采样的零空间。"],
      ["独立验证", "核对变换方向和曝光配对，用留出姿态检验板中心误差。"],
      ["七轴速度", "补偿相机偏置产生的线速度，组合两个雅可比并分配轴速。"],
    ],
    [
      "应用",
      ["对照实验", "区分像素误差和三维定位误差，用相同起点比较两种闭环。"],
      ["随线纠偏", "区分相机自运动和目标光流，确定跟随与下降的控制边界。"],
    ],
  ],
  "deep-belt": [
    [
      "建立盒位",
      ["锁定格口", "区分盒中心和带工艺偏移的格口，说明原计划的交权边界。"],
      ["计数展开", "从原码跨零计算有符号位移，判断哪些跳变无法恢复。"],
      ["两点标定", "由示教位置求带向与比例，用独立点区分横向和纵向误差。"],
      ["时间补偿", "区分计数覆盖的历史和未覆盖的预测时间，算出重复补偿量。"],
    ],
    [
      "追带与退出",
      ["同速会合", "用五次基函数检查静止起步和相对速度为零的终点。"],
      ["可达窗口", "把释放反馈和抬升时间纳入距离预算，判断是否可下降。"],
      ["停带重规划", "区别有效零速与数据失效，写出保持二阶连续的接续条件。"],
    ],
    [
      "评估效果",
      ["真实落点", "从相对速度推导飞行误差，解释脱料延迟的影响。"],
      ["节拍与模式", "拆分预测误差和固定误差，比较整轮周期与供料布局。"],
    ],
  ],
  "deep-pick": [
    [
      "重建移动抓点",
      ["抓取事件", "分开跟踪误差和估计误差，说明抓稳后为何换参考系。"],
      ["正交计数", "从 A、B 相推导每计数距离，识别跨零和不可恢复的采样。"],
      ["曝光配对", "在统一时钟上插值已展开计数，配对初始工件位置。"],
      ["抓点变换", "连接相机、工件与工具外参，把带移和高度变换到基座。"],
    ],
    [
      "跟随与抓取",
      ["预测偏差", "推导加速度、测速窗口和执行延迟共同造成的误差。"],
      ["速度同步", "解五次边界条件，推导关闭前馈后的稳态位置差。"],
      ["动态抓取", "核算夹紧与抬升预算，区分请求、确认和抓空。"],
    ],
    [
      "现场验证",
      ["误差诊断", "根据纵横偏差随带速和行程的关系区分滑移与标定偏转。"],
      ["七轴验收", "检查关节余量、世界系单位、实测速度和夹具反馈。"],
    ],
  ],
  "deep-vision": [
    [
      "交接和观测",
      ["执行权交接", "列出主计划结束、运动服务接管和收尾重入所需证据。"],
      ["曝光位姿", "将眼在手上的相机点还原到曝光时刻的世界坐标。"],
      ["原盒关联", "按相同坐标、时刻和格口筛选候选，拒绝歧义目标。"],
    ],
    [
      "视觉闭环",
      ["估速与前馈", "从多帧观测拟合速度，分析延迟和反馈增益的影响。"],
      ["遮挡续跟", "由可靠锚点积分带速，解释视觉重新接管所需的条件。"],
      ["分段放置", "同时检查作业区、误差、工具状态和脱离窗口。"],
    ],
    [
      "验证与恢复",
      ["异常回放", "区分参考失效与释放结果未知，判断能否重放动作。"],
      ["整轮对照", "用相同起止事件分析交接开销和并行等待，保留失败样本。"],
    ],
  ],
  "deep-motion": [
    [
      "生成运动",
      ["路径选择", "比较 MoveJ 和 MoveL 的插值空间，说明路径与节拍的区别。"],
      ["计算力矩", "将控制律代入动力学，指出模型失配时不能抵消的项。"],
    ],
    [
      "求解控制量",
      ["阻尼最小二乘", "从代价函数推导关节速度，并用正解检验未受约束方向的漂移。"],
      ["LQR 与 MPC", "推导线性二次问题的最优输入，解释硬约束怎样改变首步。"],
    ],
  ],
  "deep-contact": [
    [
      "受力建模",
      ["力的坐标变换", "计算移动力矩参考点引入的附加力矩，统一单位和符号。"],
      ["交互动力学", "比较阻抗与导纳如何实现目标质量、阻尼和刚度。"],
    ],
    [
      "闭环接触",
      ["力反馈稳定性", "由弹簧模型推导误差递推，比较有无一拍延迟时的收敛范围。"],
      ["力位混合", "把目标投影到法向和切向，定义接触建立与脱离时的交接条件。"],
    ],
  ],
  "deep-interaction": [
    [
      "反馈与受力",
      ["接触模型", "写出单边弹簧的受力方向，将反力换算到七个关节。"],
      ["位置控制", "推导闭环误差方程与接触静力平衡，估算台面抬高造成的反力。"],
      ["力控制", "由前馈和力反馈推导接触段的二阶系统，计算稳态退让量。"],
    ],
    [
      "柔顺与方向",
      ["阻抗控制", "从储能函数解释刚度、阻尼的作用，说明稳态力由谁决定。"],
      ["导纳控制", "手算一拍虚拟速度和位置修正，解释内环滞后。"],
      ["力位混合控制", "推导正交投影，求斜面的世界坐标反力与切向位移。"],
    ],
    [
      "实验与验收",
      ["扰动实验", "对比五种控制的稳态值和峰值，解释两条力曲线重合的前提。"],
      ["Rizon 4 接口", "区分目标位姿和力的参考系，按接触阶段检查执行证据。"],
    ],
  ],
  "deep-data": [
    [
      "定义数据",
      ["三种监督", "为同一帧分别写出技能选择、动作模仿和后果预测的标签。"],
      ["字段契约", "定义关节、工具、相机、请求与回执字段的单位和版本。"],
    ],
    [
      "构造样本",
      ["因果时间轴", "区分曝光与可用时刻，在下发时间之前选出可用帧。"],
      ["动作窗口", "从连续位姿求局部增量，计算有效窗口数并排除跨回合样本。"],
    ],
    [
      "验证数据",
      ["防止泄漏", "按完整轨迹划分数据，确保归一化统计量只来自训练集。"],
      ["数据回放", "检查导出的两条相邻转移，说明真实视频训练还缺哪些原始流。"],
    ],
  ],
  "deep-llm": [
    [
      "输入与监督",
      ["模型接口", "区分 LLM、VLM 和 VLA，说明注意力能关联哪些信息。"],
      ["技能字典", "为单杯、双杯与过期场景分别制作下一技能监督样本。"],
    ],
    [
      "模型训练",
      ["损失与 LoRA", "说明答案掩码的作用并计算低秩适配器的可训练参数量。"],
      ["微调验证", "规划冻结基线与 LoRA 对照，计算应拒绝请求的误放行率。"],
    ],
    [
      "选择技能",
      ["候选筛选", "先排除违反硬约束的技能，再比较语言分与可行性分。"],
      ["分类头实验", "解释交叉熵如何更新权重，并复现夹爪持物时的错误建议。"],
    ],
    [
      "驱动执行",
      ["请求校验", "从对象 ID 算到法兰目标，说明哪些证据允许提交与确认完成。"],
      ["动作块解码", "按训练约定反归一化动作，区分工具系增量与七轴关节角。"],
    ],
  ],
  "deep-jepa": [
    [
      "表征与条件",
      ["掩码预测", "画出上下文、预测器和目标分支，解释停止梯度与参数滑动平均。"],
      ["动作条件", "比较同一起点的相反动作，说明被动视频缺少的因果信息。"],
    ],
    [
      "训练与数据",
      ["滚动损失", "对照真实历史与预测历史，区分一步拟合和多步漂移。"],
      ["视频批次", "用九帧构造八步动作窗口，检查当前特征是否看到了未来。"],
    ],
    [
      "规划与回放",
      ["动作排序", "拟合预测斜率，比较正确与错位标签下的验证误差和首步动作。"],
      ["执行首步", "按七轴正解重新观测，解释 Y 对齐后为何仍不能直接闭爪。"],
    ],
  ],
};

// The edge label names the concept transferred from the source to the destination.
const knowledgeInputs = {
  day1: {},
  day2: { day1: "坐标表达" },
  day3: { day2: "关节构型" },
  day4: { day2: "工具位姿", day3: "几何路径" },
  day5: { day1: "抓取点", day3: "无碰路径", day4: "闭合误差" },
  day6: { day1: "测量噪声", day5: "取放示范" },
  day7: { day5: "验收记录", day6: "估计对照" },
  week1: {},
  week2: { week1: "旋转与投影" },
  week3: { week2: "齐次变换链" },
  week4: { week3: "正解验证" },
  week5: { week3: "局部运动", week4: "数值逆解" },
  week6: { week3: "连杆姿态", week5: "虚功映射" },
  week7: { week6: "受控动力学" },
  week8: { week4: "关节路径", week5: "速度映射" },
  week9: { week2: "相机外参", day1: "反投影实例" },
  week10: { week1: "矩阵运算", week9: "观测误差" },
  week11: { week2: "坐标系连乘", week3: "工具正解", week9: "目标定位" },
  week12: { week4: "候选逆解", week5: "零空间", week11: "抓取约束" },
  week13: { week11: "物体偏置", week12: "肘部构型", day3: "碰撞包络" },
  week14: { week7: "跟踪误差", week8: "时间律", week13: "携物路径" },
  week15: { week6: "力矩平衡", week7: "力反馈", week11: "接触坐标系" },
  week16: { week13: "最小净距", week14: "闭合偏差", week15: "接触证据" },
  "week11-nav": { week1: "平面旋转", week2: "底盘参考系" },
  "week12-nav": { week9: "传感器坐标", "week11-nav": "底盘位姿" },
  "week13-nav": { week10: "状态估计", "week12-nav": "地图观测" },
  "week14-nav": { "week11-nav": "转弯半径", "week13-nav": "地图与定位" },
  "week15-nav": { week7: "负反馈", "week14-nav": "参考路径" },
  "week16-nav": { "week13-nav": "定位漂移", "week15-nav": "跟踪误差" },
  week17: { week16: "取放事件", "week16-nav": "导航记录", week2: "坐标树" },
  week18: { week17: "动作回执", day5: "异常分支" },
  week19: { week7: "反馈决策", week10: "状态表示" },
  week20: { day6: "示范配对", week17: "消息时间戳", week19: "策略评价" },
  week21: { week20: "动作示范", week8: "轨迹分段" },
  week22: { week9: "视觉目标", week18: "技能接口", week21: "动作表示" },
  week23: { week18: "恢复机制", week22: "决策接口", "deep-jepa": "闭环预测", "deep-llm": "请求校验" },
  week24: { day7: "配对设计", week23: "故障回放" },
  "deep-servo": { week6: "电机负载", week7: "误差反馈", day4: "响应曲线" },
  "deep-moves": { week3: "七轴正解", week4: "逆解分支", week8: "轨迹进度" },
  "deep-timing": {
    "deep-interaction": "运动与力目标",
    "deep-vision": "参考有效期",
    "deep-moves": "路径约束",
    "deep-servo": "参考跟踪",
    week17: "指令时序",
    week18: "异常恢复",
  },
  "deep-pick": { "deep-belt": "随带位移", "deep-ibvs": "手眼外参", week12: "七轴余量", week11: "抓取位姿" },
  "deep-belt": { week8: "五次时间律", week10: "速度估计", "deep-moves": "同速接入" },
  "deep-ibvs": { week9: "相机标定", week5: "几何雅可比", week2: "变换方向", week4: "阻尼逆解" },
  "deep-vision": {
    "deep-ibvs": "图像与位姿闭环",
    "deep-belt": "遮挡期间带移",
    week9: "手眼标定",
    week11: "格口与工具",
    week18: "阶段重入",
  },
  "deep-motion": {
    "deep-moves": "插值空间",
    week5: "速度逆解",
    week14: "跟踪指标",
    "deep-servo": "关节内环",
  },
  "deep-interaction": {
    "deep-servo": "位置伺服",
    "deep-contact": "接触反馈",
    "deep-motion": "雅可比映射",
    week16: "验收指标",
  },
  "deep-contact": { week15: "接触刚度", "deep-servo": "离散反馈" },
  "research-world": { week19: "状态转移", "deep-motion": "滚动优化" },
  "research-jepa": { week20: "视频与动作", "research-world": "后果预测" },
  "research-llm": { week22: "视觉语言动作", week18: "可用技能" },
  "deep-data": { week17: "时序与坐标", day6: "样本标签", "deep-contact": "接触记录" },
  "deep-llm": {
    "deep-timing": "决策与控制频率",
    "research-llm": "语义排序",
    "deep-data": "监督样本",
    week11: "工具目标",
  },
  "deep-jepa": { "research-jepa": "动作条件表征", "deep-data": "时序窗口", "deep-llm": "目标绑定" },
};

const knowledge = new Map();
function addChapter(id, name, group, tag, anchor) {
  const goals = [];
  const branches = masteryBranches[id].map(([title, ...items], branch) => ({
    title,
    leaves: items.map(([label, outcome]) => {
      const index = goals.length;
      goals.push({ label, outcome, target: anchor(branch, index) });
      return index;
    }),
  }));
  knowledge.set(id, { id, name, group, tag, goals, branches, inputs: knowledgeInputs[id], uses: {} });
}
for (const i of orderedLessons()) {
  const l = lessons[i];
  addChapter(
    l.hash,
    days[i][0],
    l.stage || "七天实战",
    lessonName(i),
    (branch, index) => "unit" + (l.n ? branch : index),
  );
}
for (const t of researchTopics)
  addChapter("research-" + t.id, t.name, "研究专题", "研究专题", (_, i) => "researchPart" + i);
for (const t of deepTopics)
  addChapter("deep-" + t.id, t.name, "原理与实践", "原理与实践", (_, i) => "deepPart" + i);
for (const node of knowledge.values())
  for (const [from, concept] of Object.entries(node.inputs)) knowledge.get(from).uses[node.id] = concept;

function guideSlot(id) {
  return `<div class="mastery" data-guide="${id}" id="guide-${id}"></div>`;
}

// Measurements come from the rendered labels, so connectors also follow font and viewport changes.
function drawConnections(map) {
  const box = map.getBoundingClientRect();
  if (!box.width) return;
  const narrow = getComputedStyle(map).getPropertyValue("--stack").trim() === "1";
  const coords = (el) => {
    const r = el.getBoundingClientRect();
    return { left: r.left - box.left, right: r.right - box.left, y: r.top - box.top + r.height / 2 };
  };
  const path = (from, to, directed, color) => {
    const a = coords(from),
      b = coords(to);
    const x = narrow ? a.left : a.right;
    const dx = (b.left - x) * 0.52;
    const c1 = narrow ? Math.min(x, b.left) - 21 : x + dx;
    const c2 = narrow ? c1 : b.left - dx;
    return `<path d="M${x} ${a.y} C${c1} ${a.y},${c2} ${b.y},${b.left} ${b.y}" stroke="${color}"/>
      ${directed ? `<path d="M${b.left - 7} ${b.y - 4} l7 4 -7 4Z" fill="${color}" stroke="none"/>` : ""}`;
  };
  const hub = map.querySelector(".map-hub");
  let paths = "";
  for (const branch of map.querySelectorAll(".map-branch")) {
    const parent = branch.querySelector("strong");
    const stroke = getComputedStyle(parent).borderLeftColor;
    paths += path(hub, parent, false, stroke);
    for (const leaf of branch.querySelectorAll("button")) paths += path(parent, leaf, false, stroke);
  }
  for (const src of map.querySelectorAll(".map-inputs button")) paths += path(src, hub, true, "#7398b9");
  for (const dst of map.querySelectorAll(".map-uses button")) paths += path(hub, dst, true, "#5e9b8d");
  map.querySelector("svg.map-lines").innerHTML = paths;
}

function mindTree(node, selected) {
  return `<div class="map-layout mind-tree">
    <svg class="map-lines" aria-hidden="true"></svg>
    <div class="map-hub">${esc(node.name)}</div>
    <div class="map-branches">${node.branches
      .map(
        ({ title, leaves }) =>
          `<div class="map-branch"><strong>${title}</strong><div>${leaves
            .map(
              (i) =>
                `<button data-leaf="${i}" aria-pressed="${i === selected}">${node.goals[i].label}<span>${icon("check", 14)}</span></button>`,
            )
            .join("")}</div></div>`,
      )
      .join("")}</div>
  </div>`;
}

function conceptGraph(node) {
  const neighbors = (edges, empty) =>
    Object.entries(edges)
      .map(([id, concept]) => {
        const neighbor = knowledge.get(id);
        return `<button data-node="${id}"><small>${neighbor.tag} · ${concept}</small>${esc(neighbor.name)}</button>`;
      })
      .join("") || `<span>${empty}</span>`;
  return `<div class="map-layout concept-graph">
    <svg class="map-lines" aria-hidden="true"></svg>
    <div class="map-inputs"><b>知识来源</b>${neighbors(node.inputs, "学习起点，可从本节开始")}</div>
    <div class="map-hub"><small>${node.tag}</small>${esc(node.name)}</div>
    <div class="map-uses"><b>应用去向</b>${neighbors(node.uses, "完成评估后回到失效环节复习")}</div>
  </div>`;
}

function chapterPicker(current) {
  const groups = new Map();
  for (const t of knowledge.values()) {
    if (!groups.has(t.group)) groups.set(t.group, []);
    groups.get(t.group).push(t);
  }
  return `<select aria-label="知识图谱中心章节">${[...groups]
    .map(
      ([group, nodes]) =>
        `<optgroup label="${group}">${nodes
          .map(
            (n) =>
              `<option value="${n.id}" ${n === current ? "selected" : ""}>${n.tag} · ${esc(n.name)}</option>`,
          )
          .join("")}</optgroup>`,
    )
    .join("")}</select>`;
}

function guideRoute(hash) {
  const match = /^#(list|mind|graph)-(.+)$/.exec(hash);
  return match && knowledge.has(match[2]) ? { mode: match[1], id: match[2] } : null;
}

function masteryExport(checked = {}) {
  const sections = [];
  for (const { id, tag, name, goals } of knowledge.values()) {
    if (!checked[id]?.length) continue;
    const lines = goals.map(
      (g) => `- [${checked[id].includes(g.label) ? "x" : " "}] **${g.label}**　${g.outcome}`,
    );
    sections.push(`## ${tag} · ${name}\n\n${lines.join("\n")}`);
  }
  return sections.length ? "\n\n# 掌握清单\n\n" + sections.join("\n\n") : "";
}

let disposeGuides = () => {};
function mountGuides(guide) {
  disposeGuides();
  const observer = new ResizeObserver((entries) => {
    for (const entry of entries) if (entry.target.isConnected) drawConnections(entry.target);
  });
  disposeGuides = () => observer.disconnect();
  for (const root of $$(".mastery")) {
    const id = root.dataset.guide;
    bindGuide(root, knowledge.get(id), observer, guide?.id === id ? guide.mode : "");
  }
}

function bindGuide(root, node, observer, initial) {
  const { goals, id } = node;
  const has = (i) => state.mastery?.[id]?.includes(goals[i].label);
  let mode = "",
    selected = 0,
    focus = node;
  const tabs = [
    ["list", "list-checks", "掌握清单"],
    ["mind", "brain-circuit", "思维导图"],
    ["graph", "workflow", "知识图谱"],
  ];
  root.innerHTML = `<div class="guide-top">
    ${tabs.map(([key, symbol, title]) => `<button data-view="${key}" aria-expanded="false" aria-controls="guide-body-${id}">${icon(symbol, 17)}${title}${key === "list" ? '<span class="mastery-total"></span>' : ""}</button>`).join("")}
    <button class="guide-fold" title="展开或收起" aria-label="展开或收起本章要点" data-view="toggle" aria-expanded="false" aria-controls="guide-body-${id}">${icon("chevron-down", 17)}</button>
  </div>
  <div class="guide-summary"><b>本章要点</b>${goals.map((g, i) => `<button data-outline="${i}">${g.label}</button>`).join("")}</div>
  <div class="guide-body" id="guide-body-${id}" hidden></div>`;
  const body = root.querySelector(".guide-body");
  const row = (g, i) => `<div class="mastery-row">
    <label><input type="checkbox" data-goal="${i}" ${has(i) ? "checked" : ""}>
    <span><b>${g.label}</b>${inlineMath(g.outcome)}</span></label>
    <button data-go="${g.target}" aria-label="查看讲解 · ${g.label}">讲解${icon("arrow-right", 14)}</button>
    </div>`;
  function sync() {
    const n = goals.filter((_, i) => has(i)).length;
    const total = root.querySelector(".mastery-total");
    total.textContent = n + " / " + goals.length;
    total.classList.toggle("complete", n === goals.length);
    for (const b of root.querySelectorAll("[data-leaf], [data-outline]")) {
      const i = Number(b.dataset.leaf ?? b.dataset.outline);
      b.classList.toggle("mastered", !!has(i));
      b.setAttribute("aria-label", goals[i].label + (has(i) ? "，已掌握" : "，待掌握"));
    }
  }
  function show(next) {
    const old = body.querySelector(".map-layout");
    if (old) observer.unobserve(old);
    mode = next;
    root.querySelector(".guide-summary").hidden = !!mode;
    body.hidden = !mode;
    for (const b of root.querySelectorAll("[data-view]"))
      b.setAttribute("aria-expanded", String(b.dataset.view === "toggle" ? !!mode : b.dataset.view === mode));
    if (!mode) {
      body.replaceChildren();
      return;
    }
    if (mode === "list")
      body.innerHTML = `<div class="guide-help">能独立完成再勾选。自查仅保存在当前浏览器，不计入课程得分。</div>${goals.map(row).join("")}`;
    if (mode === "mind")
      body.innerHTML = `<div class="guide-help">从主题沿分支找到知识点。点选末端节点，查看掌握标准。</div>${mindTree(node, selected)}<div class="mind-detail">${row(goals[selected], selected)}</div>`;
    if (mode === "graph")
      body.innerHTML = `<div class="graph-tools">${chapterPicker(focus)}
      ${focus !== node ? '<button data-node="' + id + '">回到本章</button>' : ""}</div>
      <div class="guide-help">箭头指向使用这项知识的章节。点选相邻节点继续探索。</div>
      ${conceptGraph(focus)}
      <div class="graph-target"><span>${focus.goals.map((g) => g.label).join(" · ")}</span>
      ${focus === node ? "<button data-open-list>查看掌握清单 →</button>" : `<a href="#${focus.id}">进入章节 ${icon("arrow-right", 16)}</a>`}</div>`;
    const target = mode === "graph" ? focus : node;
    const label = tabs.find(([key]) => mode === key)[2];
    body.insertAdjacentHTML(
      "beforeend",
      `<a class="guide-direct" target="_blank" rel="noopener"
      href="#${mode}-${target.id}">${icon("external-link", 14)}在新标签页打开${label}</a>`,
    );
    const map = body.querySelector(".map-layout");
    if (map) observer.observe(map);
    sync();
  }
  root.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const d = b.dataset;
    if (d.view) {
      if (d.view === "graph" && mode !== "graph") focus = node;
      show(d.view === "toggle" ? (mode ? "" : "list") : mode === d.view ? "" : d.view);
    }
    if ("openList" in d) show("list");
    if ("outline" in d) {
      selected = Number(d.outline);
      show("mind");
      body.querySelector(`[data-leaf="${selected}"]`).focus({ preventScroll: true });
    }
    if ("leaf" in d) {
      selected = Number(d.leaf);
      body.querySelectorAll("[data-leaf]").forEach((el) => el.setAttribute("aria-pressed", String(el === b)));
      body.querySelector(".mind-detail").innerHTML = row(goals[selected], selected);
    }
    if (d.node) {
      focus = knowledge.get(d.node);
      show("graph");
      body.querySelector("select").focus({ preventScroll: true });
    }
  };
  root.onchange = (e) => {
    if (e.target.matches(".graph-tools select")) {
      focus = knowledge.get(e.target.value);
      show("graph");
      body.querySelector("select").focus({ preventScroll: true });
    }
    if (!e.target.hasAttribute("data-goal")) return;
    const checked = new Set(state.mastery?.[id] || []);
    const label = goals[Number(e.target.dataset.goal)].label;
    if (e.target.checked) checked.add(label);
    else checked.delete(label);
    state.mastery ??= {};
    state.mastery[id] = [...checked];
    save();
    sync();
  };
  if (initial) show(initial);
  else sync();
}
