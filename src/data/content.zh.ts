import { experience, projects, type Experience, type Project } from "./content";

const jobs: Record<string, Omit<Experience, "slug" | "logo">> = {
  "database-mart": {
    organization: "Database Mart",
    role: "运维工程实习生",
    location: "密苏里州堪萨斯城",
    period: "2026 年 5 月 – 7 月",
    description: "负责客户裸金属服务器的装机与硬件排障，并编写了一套刷写 BIOS 前自动校验主板型号的工具。",
    bullets: [
      "按客户配置完成约 60–70 台裸金属服务器的装机与交付，涵盖存储、网络及 IPMI/BMC 带外管理，上架前逐台确认健康状态。",
      "累计处理 300+ 运维工单，涉及无法启动、存储/RAID 异常、断网、过热告警及配件更换升级，完成从定位、维修到复检的闭环。",
      "针对约 30 款 Supermicro 主板搭建基于 FreeDOS 的 BIOS 更新流程，借助 DOS 批处理与 PowerShell 读取 DMI/SMBIOS 信息，自动识别型号与当前版本并匹配已验证的固件包。",
      "硬件信息存疑或映射不明确时立即中止，杜绝盲刷；版本已是最新则跳过，确认需要升级后才调用厂商刷写工具。",
      "结合压力测试、BMC 健康检查与修后诊断排查隐性故障，确保机器稳定后再交回生产环境。",
    ],
    tags: ["基础设施运维", "自动化", "裸金属服务器", "IPMI/BMC", "固件"],
  },
  "uf-geoplan-center": {
    organization: "佛罗里达大学 GeoPlan 中心",
    role: "研究助理",
    location: "佛罗里达州盖恩斯维尔",
    period: "2026 年 4 月至今",
    description: "评估中心 AI 模型提取的路口边界质量，并为审核佛州交通事故报告的同事开发辅助工具。",
    bullets: [
      "将 6,893 个路口的模型检测结果与人工标注边界逐一配对，用 Python 在投影坐标系下计算交并比（IoU）、多圈/漏圈面积占比及多边形几何特征。",
      "在 6,823 个单多边形样本上完成五次留出验证：在相同的 10% 人工复核预算下，按几何特征排序平均可找出约 118 个低 IoU 案例，远高于原有分类顺序的约 37 个（该指标反映配对样本的筛查效率，而非模型整体检出准确率）。",
      "基于多尺度转角与周长变化量化锯齿、毛刺等异常形态，结合人工扰动与真实轮廓测试，将边界粗糙度与覆盖完整度拆开评估。",
      "在 ArcGIS Pro 中整理佛州 154,368 个路口的质量分级（明确区分实测与估算来源），筛出 60 个优先复核样本供研究人员进一步确认。",
      "面向事故报告审核流程，开发 Chrome 扩展与 Node.js 后端以提取 PDF 文本及图示并生成结构化 AI 建议（最终决定仍由人工把关），平均耗时降低约 75%；同时补齐了图示质检工具，解决 PDF 预处理与视觉模型接口的联调故障。",
    ],
    tags: ["Python", "AI 模型评估", "空间数据质检", "ArcGIS Pro", "Node.js"],
  },
};

export const chineseExperience = experience.map(item => ({ ...item, ...jobs[item.slug] }));

const copy: Record<string, Pick<Project, "subtitle" | "summary" | "highlights"> & { name?: string }> = {
  "saturday-lab": {
    subtitle: "大学橄榄球排名与预测",
    summary: "用来追踪整个赛季、横向对比 FBS 球队的网站，实时比分与每周排名分开更新。",
    highlights: [
      "基于 Next.js 与 TypeScript 构建 FBS 排名检索、赛程中心、球队赛季报告、历史快照、对阵分析与模型文档；静态构建产出 9,000+ 页面，方便回溯往期比赛与榜单。",
      "用 Python 对 9 个赛季、7,500+ 场比赛、138 支球队做建模分析，按对手强度修正评分并输出胜率预测；回测严格按时间顺序推进，每场仅使用赛前已知数据。",
      "完整保留赛前预测、校准曲线与模型审计记录。2023–2025 赛季回测胜负命中率约 72%（注：这三个赛季参与了模型开发）。",
      "通过 GitHub Actions 串联数据抓取、完整性校验、Python 测试、TS/Python 计算一致性比对与代码检查，全部通过后构建并发布至 GitHub Pages。",
      "由 QStash 独立定时触发轻量刷新（GitHub 定时任务兜底），正式模型与每周排名快照另走按周发布流程。",
      "内置瞬时故障重试与并发锁，避免重复写入或同时发布；上游数据不完整时自动顺延。",
      "比分与比赛状态走独立的轻量数据源，无需重建整个静态站点；若远端临时不可用，前端自动回退到上次发布时打包的本地快照。",
    ],
  },
  "geography-dashboard": {
    subtitle: "交互地图与空间分析",
    summary: "上传 CSV 或 GeoJSON 就能看点位分布和聚类，也支持基于 OpenStreetMap 探索城市；另外搭了一套本地 Kubernetes 部署环境。",
    highlights: [
      "用 React、TypeScript 与 FastAPI 接入 OpenStreetMap，涵盖文件上传、PostgreSQL 入库、DBSCAN 聚类、密度分析与 Leaflet 交互地图。",
      "将前端、GIS 后端和数据库分别部署在 Vercel、Render 和 Neon。早期在 AWS 上独立部署 AI 推理微服务，后续将 UF NaviGator 集成至主后端，同时保持空间分析独立于 AI 运行。",
      "在本地 kind 集群部署容器化的 React、FastAPI 与 PostgreSQL，配齐 Deployment、StatefulSet、持久化存储、健康探针、资源限额与滚动更新。",
      "接入 Prometheus 与 Grafana 追踪接口可用性、吞吐量、p95 延迟与错误率，配置告警规则、结构化 JSON 日志及跨服务请求链路关联。",
      "通过 GitHub Actions 自动执行代码检查、测试、Docker 镜像构建及基础设施校验（含 Kustomize 清单与后端健康检查）。",
      "编写并校验了 AWS ECR 的 Terraform 配置（不可变标签、镜像扫描、生命周期策略及标签规范），停留在校验阶段，未实际创建云资源。",
      "补齐数据库就绪探针、Alembic 迁移任务、JWT 鉴权及可选 AI 模块开关，关闭 AI 后核心 GIS 功能照常可用。",
    ],
  },
  "home-lab-infrastructure": {
    subtitle: "自托管服务、自动化与监控",
    summary: "Windows + Linux 混合家庭实验环境：配置管理自动化、自托管 CI/CD 与集中监控，并通过故障注入验证恢复链路。",
    highlights: [
      "将 Windows 与 Debian 两台主机的 Docker Compose 和 Ansible 配置纳入 Git 管理，重复执行实现零变更；监控剧本通过 Ansible Lint 生产级校验（0 错误 0 警告）。",
      "代码校验放在 GitHub 托管环境，部署交给 Debian 上的专用受限自托管 Runner；一次推送触发的演示部署全流程约 24 秒。",
      "为演示应用配置健康检查与自动回滚：故意发布故障版本后，约 37 秒内自动切回上一个稳定版本。",
      "用 Prometheus 与 Grafana 监控双机状态，包含 3 个采集目标、7 个受版本控制的仪表盘面板与 4 条告警规则，并实际启停采集器验证告警触发与恢复。",
      "通过 Tailscale 组建内网互联，管理内部服务、文件共享及防火墙策略，定位并修复了 Debian 防火墙拦截容器访问宿主服务的问题。",
    ],
  },
  "geo-info-desk": {
    subtitle: "美国公开数据交互地图集",
    summary: "15 张交互地图，带你逛美国人口、自然灾害、相邻县选情差异和大学橄榄球队的客场里程，每张图都写清了指标口径。",
    highlights: [
      "借助 Leaflet 与 OpenStreetMap 呈现点位、航线、网格与县域视图，支持按地区、年份、球队或指标筛选，结果同步显示在地图旁。",
      "用 Python 清洗 Census、USGS、NOAA、FEMA、选举及橄榄球公开数据并导出 JSON/GeoJSON，按 FIPS 编码关联各县并计算距离与相邻县得票差。",
      "保持纯静态架构：原生 JavaScript 按需加载数据、缓存县界、支持 URL 锚点直达各图；地震图层直接拉取 USGS 实时数据。",
      "透明写明每项指标的计算方式与局限——例如球队出行里程按球场间直线往返估算，不等同于实际行程。",
    ],
  },
  "scamshield-hub": {
    subtitle: "网络安全实训平台",
    summary: "通过真实感强的邮件、短信与网站案例练习识别钓鱼诈骗，即答即反馈，自动记录学习进度。",
    highlights: [
      "带队四人完成全栈开发，统筹前后端分工、数据建模与上线节奏。",
      "涵盖案例检索筛选、可疑信息分类、作答解析、错题复盘、进度追踪、徽章与排行榜。",
      "后端基于 Express REST API + MongoDB/Mongoose，按路由、模型与鉴权中间件分层管理用户、案例、投票、评论、消息、群组及动态。",
      "安全层面采用 JWT 会话、bcrypt 密码哈希、角色权限与 Resend 邮箱验证——注册先入临时记录，验证通过后再建正式账号。",
      "前端部署在 Vercel，接口部署在 Render，数据托管在 MongoDB Atlas，邮件经 Resend 发送，完成跨域、环境变量及端到端联调。",
      "排查出原初始化脚本可能误删手动录入的案例并破坏关联投票，为其加上显式开关，避免日常开发踩坑。",
    ],
  },
  swampguard: {
    subtitle: "AI 辅助保险理赔原型",
    summary: "上传受损照片和保单资料，自动生成分项维修估价草稿，供定损人员复核参考。",
    highlights: [
      "提交受损照片与证明文件后，输出结构化案情摘要与分项初步估价，用于正式定损前的快速参考。",
      "结合 FastAPI 图像处理接口、文档解析、Pydantic 校验与结构化 JSON 输出，在前端清晰汇总待审材料。",
      "尝试引入保单条款调整估价，并接入 Gemini 解答保险疑问（AI 生成的解释与数字仍须人工核实）。",
    ],
  },
  "smart-scribe": {
    subtitle: "实时临床记录原型",
    summary: "黑客松原型：实时转写医患对话，自动起草可编辑的 SOAP 病历。",
    highlights: [
      "在浏览器端采集音频，结合流式转写与说话人分离，区分医生和患者的发言轮次。",
      "通过 Deepgram 转写语音，再由 Gemini 提炼关键信息生成结构化 SOAP 草稿，供临床人员审阅修改。",
      "接入 Supabase 鉴权与持久化存储，演示按就诊记录归档与检索草稿。",
    ],
  },
  "ability-bridge": {
    subtitle: "计算机视觉无障碍交互",
    summary: "只需一枚普通摄像头，追踪面部与头部动作就能控光标或用摩尔斯电码打字。",
    highlights: [
      "基于 Python、OpenCV 与 MediaPipe 面部关键点，将头部姿态与表情映射为输入信号，无需额外硬件。",
      "叠加姿态估计、平滑滤波、滞回阈值与防抖处理，显著减轻光标抖动与误触发。",
      "通过 PyAutoGUI 驱动桌面操作，支持指针移动、手势点击与摩尔斯电码输入。",
    ],
  },
  "grade-track": {
    subtitle: "学生成绩分析看板",
    summary: "导入课程成绩 CSV，直观查看分数分布、均值中位数与走势变化。",
    highlights: [
      "支持课程、作业与学生成绩数据的导入清洗，由 Flask REST API 输出统计结果。",
      "用 React 图表呈现分布、均值、中位数与趋势，把原始表格里不容易察觉的规律直接画出来。",
      "SQLAlchemy 对接 PostgreSQL（测试环境用 SQLite），通过 Docker Compose 一键拉起前后端本地环境。",
    ],
  },
  "other-projects": {
    name: "其他项目",
    subtitle: "算法、系统编程与小作品",
    summary: "几份课程作业与练手小项目：AVL 树、装箱算法对比、扫雷与数独。",
    highlights: [],
  },
};

const small: Record<string, [string, string]> = {
  "Minesweeper (SFML)": ["扫雷（SFML）", "C++ 实现递归展开、插旗、暂停、调试、计时及本地排行榜存档，专注事件处理、状态机与文件读写。"],
  "Bin Packing: Best-Fit vs First-Fit": ["装箱算法比较", "用 C++ 在大规模矩形数据集上对比最佳适应与首次适应，权衡不同输入下的耗时与空间利用率。"],
  "AVL Tree Data Structure": ["AVL 树", "C++ 手写插入、删除、查找与旋转平衡逻辑，并覆盖树结构及边界用例测试。"],
  "Sudoku Game": ["数独", "Python 开发的多难度数独，带输入校验、重置、进度保存与错误提示。"],
};

export const chineseProjects = projects.map(project => ({
  ...project,
  ...copy[project.slug],
  smallProjects: project.smallProjects?.map(item => {
    const [name, summary] = small[item.name] ?? [item.name, item.summary];
    return { ...item, name, summary };
  }),
}));

const terms: Record<string, string> = {
  "Operating Systems": "操作系统",
  "Data Structures & Algorithms": "数据结构与算法",
  "Software Engineering": "软件工程",
  "Information & Database Systems": "信息与数据库系统",
  "Engineering Statistics": "工程统计学",
  "Computational Linear Algebra": "计算线性代数",
  "Calculus III": "微积分 III",
  "Foundations of GIS": "地理信息系统基础",
  "Digital Image Processing & Remote Sensing": "数字图像处理与遥感",
  "Physical Geography": "自然地理学",
  "Languages & Scripting": "编程语言与脚本",
  "Software & Backend": "软件与后端",
  "Data, AI & GIS": "数据、AI 与 GIS",
  Databases: "数据库",
  "Cloud & Delivery": "云计算与交付",
  "Automation & Observability": "自动化与可观测性",
  "Systems & Infrastructure": "系统与基础设施",
  "Bare-Metal Provisioning": "裸金属服务器部署",
  Algorithms: "算法",
  "File I/O": "文件读写",
  Analysis: "分析",
  "Data Structures": "数据结构",
  Testing: "测试",
  "Game Logic": "游戏逻辑",
  "UI State": "界面状态",
};

export function translateTerm(term: string) {
  return terms[term] ?? term;
}
