import { experience, projects, type Experience, type Project } from "./content";

const jobs: Record<string, Omit<Experience, "slug" | "logo">> = {
  "database-mart": {
    organization: "Database Mart",
    role: "运维工程实习生",
    location: "密苏里州堪萨斯城",
    period: "2026 年 5 月至 7 月",
    description: "我为客户配置裸金属服务器、检修硬件，还做了一个能在更新 BIOS 前自动核对主板型号的工具。",
    bullets: [
      "按客户需求配置并部署了约 60 至 70 台裸金属服务器，设置存储、网络和 IPMI/BMC 带外管理，交付前逐台检查系统状态。",
      "处理了 300 多个服务和维护请求，涉及启动故障、存储与 RAID、网络中断、温度告警、零件更换和硬件升级。每次维修后都重新验证设备状态。",
      "为约 30 款 Supermicro 主板开发基于 FreeDOS 的 BIOS 更新流程。用 DOS 批处理和 PowerShell 读取 DMI/SMBIOS 信息，识别主板与固件版本，匹配已验证的更新包。",
      "硬件型号或固件对应关系不明确时，程序会停止操作。当前版本已是最新时自动跳过，需要更新时调用厂商的刷写工具。",
      "通过硬件压力测试、BMC 健康检查和维修后诊断，排查不稳定因素，确认服务器可以重新投入使用。",
    ],
    tags: ["基础设施运维", "自动化", "裸金属服务器", "IPMI/BMC", "固件"],
  },
  "uf-geoplan-center": {
    organization: "佛罗里达大学 GeoPlan 中心",
    role: "研究助理",
    location: "佛罗里达州盖恩斯维尔",
    period: "2026 年 4 月至今",
    description: "我评估 GeoPlan 的 AI 模型划出的路口边界，也为审核佛罗里达州交通事故报告的同事开发工具。",
    bullets: [
      "将 6,893 个路口的模型检测结果与手绘边界配对。用 Python 在投影坐标系下计算交并比（IoU）、多圈和漏圈的面积比例，以及多边形的形状特征。",
      "在 6,823 个单多边形样本上做了五次留出测试。每次只复核 10% 的路口，按几何特征排序平均能找出约 118 个低 IoU 案例，原有分类顺序约为 37 个。这个结果衡量的是配对样本上的筛查效果，不能据此推算模型的检测准确率。",
      "用不同尺度下的转角和周长变化识别锯齿与毛刺，再用人工扰动和真实轮廓测试。将边界粗糙度与路口覆盖范围分开评价。",
      "在 ArcGIS Pro 中为佛州 154,368 个路口整理质量分级，分别标注实测和估计结果，并筛出 60 个优先复核的路口。估计等级和候选案例仍需研究人员核实。",
      "在事故报告审核中，用 Chrome 扩展和 Node.js 后端提取 PDF 文字与图示，生成结构化的 AI 建议，由审核员做最终判断。平均处理时间缩短约 75%。我还开发了图示质检工具，解决了 PDF 预处理和视觉模型接口的集成问题。",
    ],
    tags: ["Python", "AI 模型评估", "空间数据质检", "ArcGIS Pro", "Node.js"],
  },
};

export const chineseExperience = experience.map(item => ({ ...item, ...jobs[item.slug] }));

const copy: Record<string, Pick<Project, "subtitle" | "summary" | "highlights"> & { name?: string }> = {
  "saturday-lab": {
    subtitle: "大学橄榄球排名与预测",
    summary: "我做了一个网站，方便对比大学橄榄球队、追踪整个赛季。实时比分和每周排名各自独立更新。",
    highlights: [
      "用 Next.js 和 TypeScript 实现 FBS 排名搜索、比赛中心、球队赛季报告、历史快照、对阵分析和模型文档。静态构建生成 9,000 多个页面，可以回看历次比赛和排名。",
      "用 Python 分析 9 个赛季、7,500 多场比赛和 138 支 FBS 球队的数据。模型根据对手强度调整评分，预测胜率并生成排名。回测按时间顺序进行，每场比赛只使用赛前可获得的信息。",
      "保留赛前预测、模型审计、校准结果和研究记录。在 2023 至 2025 赛季的回测中，约 72% 的胜负预测正确。这些赛季也参与了模型开发。",
      "用 GitHub Actions 获取数据、检查完整性、运行 Python 测试、核对 TypeScript 与 Python 计算结果并检查代码。验证通过后构建静态站点并发布到 GitHub Pages。",
      "由 QStash 独立触发刷新，GitHub 的低频定时任务作为备用。正式模型和排名快照另按周发布。",
      "遇到临时故障自动重试，通过并发控制避免同时写入和重复发布。上游比赛数据不完整时推迟发布。",
      "比分和比赛状态通过轻量数据源单独刷新，无需重建历史页面。远端数据暂时不可用时，浏览器会读取最近一次发布时的本地快照。",
    ],
  },
  "geography-dashboard": {
    subtitle: "交互地图与空间分析",
    summary: "上传 CSV 或 GeoJSON，查看点位在哪些地方聚集，也可以用 OpenStreetMap 数据探索城市。我还为它搭建了本地 Kubernetes 环境。",
    highlights: [
      "用 React、TypeScript 和 FastAPI 接入 OpenStreetMap，支持 CSV 和 GeoJSON 上传、PostgreSQL 存储、DBSCAN 聚类、密度分析和 Leaflet 交互地图。",
      "前端、GIS 后端和数据库分别部署在 Vercel、Render 和 Neon。空间计算可独立运行，可选的 Gemini 推理服务曾部署在 AWS，目前已暂停。",
      "在本地 kind 集群运行容器化的 React、FastAPI 和 PostgreSQL，配置 Deployment、StatefulSet、持久化存储、健康探针、资源限制和滚动更新。",
      "通过 Prometheus 和 Grafana 监控 API 可用性、吞吐量、p95 延迟和错误率，配置告警规则、结构化 JSON 日志和跨服务请求关联。",
      "用 GitHub Actions 自动检查代码、运行测试、构建 Docker 镜像并验证基础设施配置，涵盖 Kubernetes Kustomize 清单和后端健康检查。",
      "编写并验证 AWS ECR 的 Terraform 配置，涵盖不可变镜像标签、镜像扫描、生命周期策略和资源标记，未实际创建云资源。",
      "实现数据库就绪检查、Alembic 迁移任务、JWT 身份认证和可选的 AI 服务配置。关闭 AI 服务时，核心 GIS 功能仍可使用。",
    ],
  },
  "home-lab-infrastructure": {
    subtitle: "自托管服务、自动化与监控",
    summary: "我搭建了 Windows 和 Linux 混合环境，实现配置管理自动化、自托管 CI/CD 和集中监控，并通过故障测试验证恢复机制。",
    highlights: [
      "用 Git 管理 Windows 和 Debian 两台主机的 Docker Compose 和 Ansible 配置。重复部署时没有产生变更，监控剧本通过 Ansible Lint 生产级检查，零错误、零警告。",
      "在 GitHub 托管环境中验证代码，再由 Debian 上的自托管运行器以专用账户执行受限命令。一次推送触发的演示部署全流程约耗时 24 秒。",
      "为演示应用配置健康检查和自动回滚。一次约 37 秒的测试中，故意发布异常版本后，系统自动恢复到上一个可用版本。",
      "用 Prometheus 和 Grafana 监控两台主机，配置 3 个采集目标、7 个纳入版本管理的仪表盘面板和 4 条告警规则。通过停用和恢复采集器验证告警触发与解除。",
      "通过 Tailscale 连接主机，管理内部服务、文件共享和防火墙规则，排查 Debian 防火墙阻断容器访问主机服务的问题。",
    ],
  },
  "geo-info-desk": {
    subtitle: "美国公开数据交互地图集",
    summary: "用 15 张地图探索美国人口、自然灾害、相邻县选举差异和大学橄榄球队的出行距离。每张图都说明了指标的含义。",
    highlights: [
      "用 Leaflet 和 OpenStreetMap 展示点位、路线、网格和县域数据。可按地点、年份、球队或指标筛选，在地图旁查看结果。",
      "用 Python 将美国人口普查局、USGS、NOAA、FEMA、选举和橄榄球数据整理成 JSON 和 GeoJSON。按 FIPS 代码关联各县记录，计算距离和相邻县的得票优势差。",
      "网站采用静态部署，原生 JavaScript 按需加载数据、缓存县界，通过网址锚点直达各张地图。地震图直接从 USGS 获取实时数据。",
      "记录指标算法和局限。例如，球队旅行距离按场馆间直线距离的两倍估算，实际行程可能不同。",
    ],
  },
  "scamshield-hub": {
    subtitle: "网络安全实训平台",
    summary: "通过邮件、短信和网站案例练习识别钓鱼诈骗。每次作答后都能看到反馈，平台会保存学习进度。",
    highlights: [
      "带领四人团队开发全栈学习平台，协调前端、后端、数据建模和版本发布。",
      "实现案例浏览和筛选、可疑信息分类、答题反馈、错题复盘、学习进度、徽章和排行榜。",
      "用 Express 构建 REST 接口，用 MongoDB 和 Mongoose 管理用户、案例、投票、评论、消息、群组与活动记录。路由、模型和认证中间件各自独立。",
      "采用 JWT 会话、bcrypt 密码哈希、角色权限和 Resend 邮箱验证。注册时先保存临时记录，验证通过后再创建正式账户。",
      "React 前端部署在 Vercel，Node.js 接口部署在 Render。用 MongoDB Atlas 存储数据，Resend 发送验证邮件，并检查跨域配置、环境变量、接口可用性和端到端流程。",
      "发现原来的数据初始化脚本可能删除手动创建的案例，导致关联投票失效。为重置操作增加显式开关，避免日常开发时误触。",
    ],
  },
  swampguard: {
    subtitle: "AI 辅助保险理赔原型",
    summary: "根据受损照片和保险文件生成维修估价草稿，供人工审核。",
    highlights: [
      "用户提交受损照片和证明文件后，系统生成结构化摘要和分项初步估价，供正式定损前参考。",
      "通过 FastAPI 图像处理接口、文档提取、Pydantic 请求模型和 JSON 格式的 AI 输出，在界面中整理待审核材料。",
      "尝试按保单条款调整估价，并接入 Gemini 回答保险问题。生成的解释和计算结果仍需核实，仅供参考。",
    ],
  },
  "smart-scribe": {
    subtitle: "实时临床记录原型",
    summary: "黑客松期间开发的原型，能转录医患对话，并生成可编辑的 SOAP 病历草稿。",
    highlights: [
      "在浏览器中采集音频，结合流式转录和说话人分离，区分医患双方的对话。",
      "用 Deepgram 转录语音，再由 Gemini 提取关键信息，生成结构化 SOAP 草稿，使用前由人工审核和编辑。",
      "通过 Supabase 身份验证和持久化存储，演示如何按就诊记录整理和检索草稿。",
    ],
  },
  "ability-bridge": {
    subtitle: "计算机视觉无障碍交互",
    summary: "用普通摄像头追踪面部动作，控制光标或用摩尔斯电码打字。",
    highlights: [
      "用 Python、OpenCV 和 MediaPipe 面部关键点将头部动作和表情转换成输入信号，无需专用硬件。",
      "结合头部姿态估计、平滑处理、滞回阈值和防抖机制，减少光标抖动与误触。",
      "用 PyAutoGUI 将识别结果转换为桌面操作，支持移动光标、手势点击和摩尔斯电码输入。",
    ],
  },
  "grade-track": {
    subtitle: "学生成绩分析看板",
    summary: "导入课程成绩 CSV 文件，查看分数分布、班级平均分和变化趋势。",
    highlights: [
      "导入并转换课程、作业和学生成绩数据，通过 Flask REST 接口提供分析结果。",
      "用 React 图表展示成绩分布、平均数、中位数和趋势，方便发现原始表格中不易察觉的规律。",
      "用 SQLAlchemy 连接 PostgreSQL，测试使用 SQLite。通过 Docker Compose 分别启动前后端，复现本地环境。",
    ],
  },
  "other-projects": {
    name: "其他项目",
    subtitle: "算法、系统编程与小作品",
    summary: "一些课程作业和小作品，包括 AVL 树、装箱算法比较、扫雷和数独。",
    highlights: [],
  },
};

const small: Record<string, [string, string]> = {
  "Minesweeper (SFML)": ["扫雷（SFML）", "用 C++ 实现递归展开、插旗、暂停、调试、计时和排行榜存档，练习事件处理、状态切换和文件读写。"],
  "Bin Packing: Best-Fit vs First-Fit": ["装箱算法比较", "用 C++ 在大规模矩形数据集上比较最佳适应与首次适应算法，分析不同输入下运行时间与空间利用率的取舍。"],
  "AVL Tree Data Structure": ["AVL 树", "用 C++ 实现插入、删除、查找和旋转平衡，并测试树结构与边界情况。"],
  "Sudoku Game": ["数独", "用 Python 开发多难度数独游戏，支持输入校验、重置、进度和错误提示。"],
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
  "Foundations of GIS": "地理信息系统基础",
  "Digital Image Processing & Remote Sensing": "数字图像处理与遥感",
  "Physical Geography": "自然地理学",
  "Languages & Scripting": "编程与脚本语言",
  "Software & Backend": "软件与后端",
  "Data, AI & GIS": "数据、人工智能与 GIS",
  Databases: "数据库",
  "Cloud & Automation": "云计算与自动化",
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
