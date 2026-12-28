export type Experience = {
  slug: string;
  role: string;
  organization: string;
  period: string;
  location: string;
  description: string;
  bullets: string[];
  tags: string[];
  logo?: string;
};

export type ProjectLinks = { code?: string; demo?: string };

type SmallProject = {
  name: string;
  summary: string;
  stack: string[];
  links: ProjectLinks;
};

export type Project = {
  slug: string;
  name: string;
  subtitle: string;
  summary: string;
  highlights: string[];
  stack: string[];
  screenshots?: string[];
  links: ProjectLinks;
  smallProjects?: SmallProject[];
};

export const site = {
  email: "haozhouliu17@gmail.com",
  github: "https://github.com/heimweh17",
  linkedin: "https://www.linkedin.com/in/alex-liu7/",
  resume: "/resume.pdf",
};

export const experience: Experience[] = [
  {
    role: "Operational Engineering Intern",
    slug: "database-mart",
    organization: "Database Mart",
    period: "May 2026 - Jul 2026",
    location: "Kansas City, Missouri",
    description:
      "I set up bare-metal servers for hosting customers, handled hardware repairs, and built a tool that checks the motherboard before updating its BIOS.",
    bullets: [
      "Provisioned and deployed approximately 60-70 bare-metal servers to customer specifications. Configured storage devices, network connectivity, and IPMI/BMC out-of-band management, then checked system health and readiness before handoff.",
      "Completed more than 300 service and maintenance requests involving server boot issues, storage/RAID problems, connectivity failures, thermal alerts, component replacements, and hardware upgrades. Worked from reported symptoms through diagnosis, repair, and post-maintenance verification.",
      "Developed a FreeDOS-based BIOS update workflow for roughly 30 Supermicro motherboard models. Used DOS Batch, PowerShell, and DMI/SMBIOS information to detect the motherboard, identify installed firmware, and match it with a validated update package and target version.",
      "Designed the automation to stop rather than guess when hardware identification or firmware mapping was uncertain, and to skip unnecessary updates when the installed version was already current. The workflow calls the vendor’s flashing utilities.",
      "Performed hardware stress tests, BMC-based health checks, and post-repair diagnostics to detect instability and confirm that systems were ready to return to service.",
    ],
    tags: [
      "Infrastructure Operations",
      "Automation",
      "Bare-Metal Servers",
      "IPMI/BMC",
      "Firmware",
    ],
    logo: "/logos/database-mart.png",
  },
  {
    role: "Research Assistant",
    slug: "uf-geoplan-center",
    organization: "UF GeoPlan Center",
    period: "Apr 2026 - Present",
    location: "Gainesville, Florida",
    description:
      "I evaluate GeoPlan’s AI-generated intersection boundaries and build tools for reviewing Florida crash reports.",
    bullets: [
      "Evaluated boundaries from GeoPlan’s AI intersection detector against hand-drawn references at 6,893 matched intersections. Wrote Python tools to measure overlap (IoU), excess coverage, missing coverage, and geometric shape features in a projected coordinate system.",
      "Compared ways to prioritize poor boundaries for human review. Across five holdout tests on 6,823 single-polygon cases, geometry-based screening found about 118 low-IoU cases on average versus 37 with the existing classification order at the same 10% review budget. This measures screening performance on the matched sample, not detector accuracy.",
      "Developed multiscale measures for jagged or spiky boundaries using turning angles and perimeter changes, then tested them with synthetic distortions and real outlines. Kept boundary roughness separate from whether a polygon covers the right area.",
      "Prepared measured and estimated quality grades for 154,368 Florida intersections in ArcGIS Pro, marking their sources separately. Generated a 60-case shortlist for further review; the estimated grades and shortlisted cases still require researcher verification.",
      "In a separate crash-report workflow, built a Chrome extension and Node.js backend to extract PDF text and diagrams for structured AI-assisted recommendations. Average processing time fell by about 75% with final decisions left to human reviewers; I also built a diagram QA tool and fixed PDF and vision API integration failures.",
    ],
    tags: [
      "Python",
      "AI Model Evaluation",
      "Spatial Data QA",
      "ArcGIS Pro",
      "Node.js",
    ],
    logo: "/logos/uf-geoplan-center.png",
  },
  {
    role: "Event Committee Member",
    slug: "uf-sase",
    organization: "UF Society of Asian Scientists & Engineers",
    period: "Aug 2025 - Present",
    location: "Gainesville, Florida",
    description:
      "I help organize professional and social events for UF SASE.",
    bullets: [
      "Coordinated event logistics and member communications for professional and community programs, including events attended by more than 100 participants.",
      "Collaborated with fellow student organizers to prepare activities, support on-site execution, and make events welcoming and useful for attendees.",
    ],
    tags: [
      "Student Leadership",
      "Teamwork",
      "Event Operations",
    ],
    logo: "/logos/sase_logo.jpg",
  },
];

export const projects: Project[] = [
  {
    slug: "saturday-lab",
    name: "Saturday Lab",
    subtitle: "College football rankings & forecasts",
    summary:
      "I built a site for comparing college football teams and following the season. Live scores update separately from the weekly rankings.",
    highlights: [
      "Built a Next.js and TypeScript site with searchable FBS rankings, game centers, team-season reports, historical snapshots, matchup exploration, and model documentation. The static build generates more than 9,000 pages, preserving navigable game and ranking history.",
      "Developed Python analytics over nine seasons, more than 7,500 historical games, and 138 FBS teams. The opponent-adjusted model produces win probabilities and rankings, with time-ordered retrospective evaluation using only information available before each evaluated game.",
      "Preserved historical pregame predictions and made model audits, calibration results, and research outputs available for inspection. The model picked the winner about 72% of the time in retrospective tests on 2023–2025 games. Those seasons were part of model development.",
      "Built GitHub Actions workflows that acquire data, verify source completeness, run Python tests and TypeScript/Python consistency checks, lint, build the Next.js static export, and publish validated artifacts to GitHub Pages.",
      "Integrated an independent QStash refresh clock with GitHub Actions, with slower native GitHub schedules as a fallback. Formal model and ranking snapshots follow a separate weekly publication cycle.",
      "Added retries for transient refresh failures, shared concurrency controls to prevent conflicting data writes, protection against duplicate weekly releases, and readiness checks that defer a publication when upstream game data is incomplete.",
      "Kept frequently changing scores and game status in a lightweight feed that can update without rebuilding the complete static archive. Browser reads fall back to the data bundled with the last published site if the newer remote feed is unavailable.",
    ],
    stack: [
      "Next.js",
      "TypeScript",
      "Python",
      "GitHub Actions",
      "QStash",
      "GitHub Pages",
    ],
    screenshots: ["/screenshots/saturday-rankings-2026.webp", "/screenshots/saturday-team-detail-2026.webp", "/screenshots/saturday-matchup-detail-2026.webp", "/screenshots/saturday-trends-detail-2026.webp"],
    links: { demo: "https://heimweh17.github.io/saturday-lab/", code: "https://github.com/heimweh17/saturday-lab" },
  },
  {
    slug: "geography-dashboard",
    name: "Geography Dashboard",
    subtitle: "Interactive mapping & spatial analysis",
    summary:
      "Upload a CSV or GeoJSON file to see where points cluster, or explore a city using OpenStreetMap data. I also built a local Kubernetes setup for the app.",
    highlights: [
      "Built a React/TypeScript and FastAPI application integrating OpenStreetMap services, CSV/GeoJSON uploads, PostgreSQL, DBSCAN clustering, density analysis, and interactive Leaflet visualizations.",
      "Independently deployed the frontend, GIS backend, and database across Vercel, Render, and Neon. Originally deployed AI inference as a separate microservice on AWS, later integrating UF NaviGator into the main backend while keeping spatial analysis independent of AI.",
      "Deployed containerized React, FastAPI, and PostgreSQL services on a local Kubernetes (kind) cluster, configuring Deployments, StatefulSets, persistent storage, health probes, resource limits, and rolling updates.",
      "Integrated Prometheus and Grafana to track API availability, request throughput, p95 latency, and error rates. Defined alert rules and implemented structured JSON logging and cross-service request correlation.",
      "Built GitHub Actions pipelines for automated linting, tests, Docker builds, and infrastructure validation, including Kubernetes Kustomize manifests and backend health checks.",
      "Developed and validated Terraform configurations for AWS ECR with immutable image tags, image scanning, lifecycle policies, and resource tagging. I stopped at validation.",
      "Implemented database-aware readiness checks, Alembic migration Jobs, JWT authentication, and an optional AI service overlay, keeping core GIS functionality available independently of AI inference.",
    ],
    stack: [
      "React",
      "TypeScript",
      "Python",
      "FastAPI",
      "PostgreSQL",
      "Leaflet",
      "Docker",
      "Kubernetes",
      "AWS",
      "Terraform",
      "Prometheus",
      "Grafana",
      "GitHub Actions",
    ],
    screenshots: ["/screenshots/geodashboard-map-2026.webp", "/screenshots/geodashboard-compare-2026.webp", "/screenshots/geodashboard-compare-results-2026.webp"],
    links: { demo: "https://thegeodashboard.vercel.app/", code: "https://github.com/heimweh17/Geography-Dashboard" },
  },
  {
    slug: "home-lab-infrastructure",
    name: "Home Lab Infrastructure",
    subtitle: "Self-hosted systems, automation & monitoring",
    summary: "Built a hybrid Windows and Linux infrastructure environment with automated configuration management, self-hosted CI/CD, centralized observability, and failure-tested recovery mechanisms.",
    highlights: [
      "Managed a Windows host and a Debian host with Git-tracked Docker Compose and Ansible configuration. A repeat deployment made zero changes; the observability playbook passed Ansible Lint’s production profile without failures or warnings.",
      "Set up GitHub-hosted validation and a self-hosted Debian deployment runner with a dedicated account and restricted command. A Git push completed the demo deployment workflow in about 24 seconds end to end, not as measured downtime.",
      "Built health-checked demo deployments with automatic rollback. An intentionally unhealthy release confirmed restoration of the previous version in a roughly 37-second test workflow; rollback applies to the demo app, not the entire lab.",
      "Monitored both hosts with Prometheus and Grafana: three scrape targets, a version-controlled seven-panel dashboard, and four alert rules. Stopped an exporter to verify the alert fired, then restored it and confirmed recovery.",
      "Connected the hosts through Tailscale and managed internal services, file sharing, and firewall rules. Troubleshot container-to-host traffic when monitoring checks could not reach services behind the Debian firewall.",
    ],
    stack: ["Ansible", "Docker Compose", "GitHub Actions", "Linux", "Windows", "Tailscale", "Prometheus", "Grafana"],
    screenshots: ["/screenshots/home-lab-grafana.webp", "/screenshots/home-lab-architecture.webp", "/screenshots/home-lab-cicd-deploy.webp", "/screenshots/home-lab-rollback.webp", "/screenshots/home-lab-runner.webp", "/screenshots/home-lab-prometheus.webp", "/screenshots/home-lab-services.webp", "/screenshots/home-lab-uptime.webp"],
    links: {},
  },
  {
    slug: "geo-info-desk",
    name: "Geo Info Desk",
    subtitle: "Interactive atlas of US public data",
    summary: "Fifteen maps make public US data easier to explore, from population and hazards to election borders and college football travel. Each map explains what its numbers mean.",
    highlights: [
      "Published 15 interactive maps with Leaflet and OpenStreetMap, using point, route, grid, and county-level views. Visitors can filter by place, year, team, or metric and inspect results beside the map.",
      "Wrote Python scripts to prepare Census, USGS, NOAA, FEMA, election, and football data as JSON and GeoJSON. Joined county records by FIPS code and calculated distances and neighboring-county vote-margin differences.",
      "Kept the atlas static: native JavaScript loads prepared datasets on demand, caches shared county boundaries, and uses URL hashes for direct links. The earthquake view requests the live USGS feed in the browser.",
      "Documented how each measure is calculated and where it falls short. Football travel uses venue-to-venue straight-line round trips, for example, rather than claiming to know teams’ actual itineraries.",
    ],
    stack: ["Python", "JavaScript", "Leaflet", "GeoJSON", "OpenStreetMap", "GitHub Pages"],
    screenshots: ["/screenshots/geo-info-travel-2026.webp", "/screenshots/geo-info-election-2026.webp", "/screenshots/geo-info-football-2026.webp", "/screenshots/geo-info-overview-2026.webp"],
    links: { demo: "https://heimweh17.github.io/geo-info-desk/", code: "https://github.com/heimweh17/geo-info-desk" },
  },
  {
    slug: "scamshield-hub",
    name: "ScamShield Hub",
    subtitle: "Full-Stack Cybersecurity Learning Platform",
    summary:
      "Practice spotting phishing in sample emails, texts, and websites. Each answer comes with feedback, and the app saves your progress.",
    highlights: [
      "Led a four-person development team building an end-to-end learning platform, helping coordinate frontend, backend, data models, and release work.",
      "Implemented case browsing and filtering, classification of suspicious emails/messages/websites, feedback on decisions, completed-case review, learning progress, badges, and leaderboards.",
      "Built Express REST endpoints and MongoDB/Mongoose data models for users, cases, votes, comments, messages, groups, and user activity, with clear separation between route handlers, models, and authentication middleware.",
      "Added JWT-based sessions, bcrypt password hashing, role-based authorization, and Resend email verification. Temporary pending-signup records avoid permanently creating accounts before verification is completed.",
      "Deployed the React frontend on Vercel and the Node.js API on Render, with MongoDB Atlas for persistence and Resend for transactional verification email. Considered CORS, environment configuration, API availability, and end-to-end testing across services.",
      "Identified that an original database seed process could delete manually created cases and invalidate related votes. Guarded destructive seeding behind an explicit opt-in flag and disabled accidental invocation in normal development workflows.",
    ],
    stack: [
      "React",
      "Node.js",
      "Express",
      "MongoDB",
      "Mongoose",
      "JWT",
      "Resend",
    ],
    screenshots: ["/screenshots/scamshield-practice-2026.webp", "/screenshots/scamshield-cases-2026.webp", "/screenshots/scamshield-case-detail-2026.webp"],
    links: { demo: "https://scamshieldhub.vercel.app/", code: "https://github.com/heimweh17/ScamShield-Hub" },
  },
  {
    slug: "swampguard",
    name: "SwampGuard",
    subtitle: "AI-Assisted Insurance Claims Prototype",
    summary:
      "A prototype that drafts a repair estimate from damage photos and insurance documents for someone to review.",
    highlights: [
      "Built a prototype workflow for submitting damage images and supporting documents, producing structured summaries and preliminary itemized estimates rather than an official insurance adjustment.",
      "Used FastAPI image-processing endpoints, document extraction, Pydantic request models, and JSON-formatted AI responses to organize inputs and outputs for review in the UI.",
      "Explored policy-aware estimate logic and Gemini-based questions about insurance topics; treated model-generated explanations and calculations as reviewable guidance, not verified legal, financial, or insurance advice.",
    ],
    stack: [
      "React",
      "FastAPI",
      "Python",
      "Pydantic",
    ],
    screenshots: ["/screenshots/swampguard-2.jpg", "/screenshots/swampguard-3.jpg", "/screenshots/swampguard-1.jpg", "/screenshots/swampguard-4.jpg", "/screenshots/swampguard-5.jpg"],
    links: { code: "https://github.com/renwen-lu/SwampGuard-AI-Powered-Insurance-Claims-Assistant" },
  },
  {
    slug: "smart-scribe",
    name: "UF Health SmartScribe",
    subtitle: "Real-Time Clinical Documentation Prototype",
    summary:
      "A hackathon prototype that transcribes a clinician-patient conversation and drafts an editable SOAP note.",
    highlights: [
      "Built a browser audio workflow using streaming transcription and speaker diarization to distinguish conversational turns and prepare text for note generation.",
      "Integrated Deepgram for transcription and a Gemini-based processing stage to extract key information and draft structured SOAP-style notes, with human review and editing before use.",
      "Used Supabase authentication and persistent storage to demonstrate how generated notes could be organized and retrieved as part of a larger application workflow.",
    ],
    stack: [
      "Node.js",
      "Supabase",
      "Deepgram",
      "Gemini API",
    ],
    screenshots: ["/screenshots/smartscribe-1.png", "/screenshots/smartscribe-2.png"],
    links: { code: "https://github.com/heimweh17/SmartScribe" },
  },
  {
    slug: "ability-bridge",
    name: "Ability Bridge",
    subtitle: "Computer-Vision Accessibility Interface",
    summary: "Control a cursor and type in Morse code using facial movements tracked by a webcam.",
    highlights: [
      "Used Python, OpenCV, and MediaPipe face landmarks to interpret head movement and facial gestures as input signals without requiring specialized hardware.",
      "Combined head-pose estimation with smoothing, hysteresis, and debouncing to reduce cursor jitter and accidental gestures in a real-time interaction loop.",
      "Connected recognized signals to desktop actions through PyAutoGUI, including cursor control, gesture-based clicks, and Morse-code-style typing.",
    ],
    stack: [
      "Python",
      "OpenCV",
      "MediaPipe",
      "PyAutoGUI",
    ],
    links: { code: "https://github.com/heimweh17/Ability-Bridge" },
  },
  {
    slug: "grade-track",
    name: "Grade Track",
    subtitle: "Student Data Analytics Dashboard",
    summary: "A dashboard for exploring grade distributions, class averages, and trends from course CSV exports.",
    highlights: [
      "Implemented CSV ingestion and data transformation for course, assignment, and student-level grade records, exposing analysis results through Flask REST endpoints.",
      "Built a React-based interface with charts for grade distributions, class averages, medians, and trends, helping users explore patterns that are difficult to see in raw exports.",
      "Used SQLAlchemy with PostgreSQL for the application and SQLite for test fixtures, plus Docker Compose for a repeatable local environment with separate frontend and backend services.",
    ],
    stack: [
      "Flask",
      "React",
      "SQLAlchemy",
      "PostgreSQL",
      "Docker Compose",
    ],
    screenshots: ["/screenshots/gradetrack-1.png"],
    links: { code: "https://github.com/heimweh17/Grade-Track" },
  },
  {
    slug: "other-projects",
    name: "Other Projects",
    subtitle: "Algorithms, Systems Programming & Small Builds",
    summary: "Coursework and small builds, including an AVL tree, a bin-packing comparison, Minesweeper, and Sudoku.",
    highlights: [],
    stack: ["C++", "Python", "SFML", "Algorithms"],
    links: {},
    smallProjects: [
      {
        name: "Minesweeper (SFML)",
        summary: "A C++ desktop Minesweeper game with recursive tile clearing, flagging, pause/debug controls, a timer, and a persistent leaderboard. Focused on event handling, state transitions, and file I/O.",
        stack: ["C++", "SFML", "File I/O"],
        links: { code: "https://github.com/heimweh17/Minesweeper-game" },
      },
      {
        name: "Bin Packing: Best-Fit vs First-Fit",
        summary: "A C++ experiment comparing heuristic packing strategies on large rectangle datasets, examining runtime and packing-quality tradeoffs rather than assuming one heuristic wins on every input.",
        stack: ["C++", "Algorithms", "Analysis"],
        links: { code: "https://github.com/heimweh17/best-fit-fitst-fit" },
      },
      {
        name: "AVL Tree Data Structure",
        summary: "A C++ implementation of an AVL tree supporting insert, delete, search, and rebalancing rotations, with tests covering structural correctness and edge cases.",
        stack: ["C++", "Data Structures", "Testing"],
        links: { code: "https://github.com/heimweh17/AVL-TREE" },
      },
      {
        name: "Sudoku Game",
        summary: "A Python Sudoku application with multiple difficulty levels, input validation, reset behavior, and clear game-state/error feedback.",
        stack: ["Python", "Game Logic", "UI State"],
        links: { code: "https://github.com/heimweh17/suduku-project" },
      },
    ],
  },
];

export const skillGroups = [
  ["Languages & Scripting","Python","C/C++","Java","JavaScript / TypeScript","SQL","Bash","PowerShell","DOS Batch"],
  ["Software & Backend","React","Next.js","Node.js","Express","FastAPI","Flask","REST APIs","SQLAlchemy"],
  ["Data, AI & GIS","Pandas","NumPy","SciPy","scikit-learn","OpenCV","MediaPipe","Leaflet","ArcGIS Pro","Google Earth Engine","Streamlit"],
  ["Databases","PostgreSQL","MongoDB","MySQL / MariaDB","SQLite","Snowflake"],
  ["Cloud & Delivery","Docker","Docker Compose","Kubernetes","AWS","Vercel","Render","Git","GitHub Actions","QStash"],
  ["Automation & Observability","Ansible","Terraform","Prometheus","Grafana","Linux / Unix"],
  ["Systems & Infrastructure","Bare-Metal Provisioning","IPMI / BMC","BIOS / UEFI","RAID","TCP/IP","SSH","Tailscale","POSIX / IPC","Make","Valgrind"],
];
