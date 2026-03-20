/* ═══════════════════════════════════════════════════
   Smart Resource Levelling Agent — Backend Design UI
   app.js  (pure vanilla JS, no dependencies)
═══════════════════════════════════════════════════ */

/* ── DATA ─────────────────────────────────────────── */

const STACK = [
  { layer:"Runtime",      tech:"Node.js 20 (TypeScript)", rationale:"Async-first, strong ecosystem for REST APIs", cat:"runtime" },
  { layer:"Database",     tech:"PostgreSQL 16",            rationale:"Relational integrity for allocation constraints", cat:"db" },
  { layer:"ORM / Query",  tech:"Prisma",                   rationale:"Type-safe DB access, migration management", cat:"db" },
  { layer:"Data pipeline",tech:"Python 3.12 + dbt",        rationale:"ETL from HRMS; transformation layer", cat:"ops" },
  { layer:"LLM",          tech:"Claude API (Sonnet 4)",    rationale:"Resume parsing + narrative generation", cat:"ai" },
  { layer:"Auth",         tech:"JWT RS256 + RBAC",         rationale:"Role-scoped access per persona", cat:"infra" },
  { layer:"Caching",      tech:"Redis 7",                  rationale:"AI response cache, utilization snapshot cache", cat:"infra" },
  { layer:"Job scheduler",tech:"node-cron",                rationale:"Nightly HRMS sync, weekly weight review", cat:"runtime" },
  { layer:"Container",    tech:"Docker + Compose",         rationale:"Consistent dev/staging/prod environments", cat:"ops" },
  { layer:"CI/CD",        tech:"GitHub Actions",           rationale:"Lint → test → build → deploy pipeline", cat:"ops" },
  { layer:"Monitoring",   tech:"Sentry + Datadog",         rationale:"Alerting and latency tracking", cat:"ai" },
];

const SCHEMA_TABS = [
  {
    label: "employees",
    code: `CREATE TABLE employees (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        VARCHAR(120) NOT NULL,
  email       VARCHAR(200) UNIQUE NOT NULL,
  role        VARCHAR(100),
  seniority   VARCHAR(20) CHECK (seniority IN
                ('junior','mid','senior','lead','principal')),
  cost_rate   NUMERIC(10,2),      -- hourly billing (finance-role only)
  is_active   BOOLEAN DEFAULT TRUE,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);`
  },
  {
    label: "skills",
    code: `CREATE TABLE skills (
  id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name      VARCHAR(100) UNIQUE NOT NULL,
  category  VARCHAR(60),   -- e.g. "frontend", "devops", "design"
  aliases   TEXT[]         -- synonyms for fuzzy matching
);`
  },
  {
    label: "employee_skills",
    code: `CREATE TABLE employee_skills (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id   UUID REFERENCES employees(id) ON DELETE CASCADE,
  skill_id      UUID REFERENCES skills(id)    ON DELETE CASCADE,
  confidence    NUMERIC(4,3) CHECK (confidence BETWEEN 0 AND 1),
  years_exp     SMALLINT,
  source        VARCHAR(20) CHECK (source IN
                  ('cv_parsed','manual','linkedin')),
  last_verified DATE,
  UNIQUE (employee_id, skill_id)
);`
  },
  {
    label: "projects",
    code: `CREATE TABLE projects (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        VARCHAR(160) NOT NULL,
  status      VARCHAR(20) CHECK (status IN
                ('active','completed','on_hold','proposed')),
  start_date  DATE,
  end_date    DATE,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);`
  },
  {
    label: "allocations",
    code: `CREATE TABLE allocations (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id     UUID REFERENCES employees(id) ON DELETE CASCADE,
  project_id      UUID REFERENCES projects(id)  ON DELETE CASCADE,
  allocation_pct  SMALLINT NOT NULL CHECK (allocation_pct BETWEEN 1 AND 100),
  start_date      DATE NOT NULL,
  end_date        DATE,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (employee_id, project_id, start_date)
);`
  },
  {
    label: "optimization_runs",
    code: `CREATE TABLE optimization_runs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requested_by  UUID REFERENCES employees(id),
  project_brief TEXT,
  required_skills UUID[],   -- array of skill IDs
  team_size     SMALLINT,
  max_util      SMALLINT,
  result_json   JSONB,      -- full scored team output
  ai_narrative  TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);`
  },
  {
    label: "employee_utilization (VIEW)",
    code: `CREATE OR REPLACE VIEW employee_utilization AS
SELECT
  e.id    AS employee_id,
  e.name,
  e.role,
  COALESCE(SUM(a.allocation_pct), 0) AS total_util_pct,
  CASE
    WHEN COALESCE(SUM(a.allocation_pct), 0) < 60  THEN 'under'
    WHEN COALESCE(SUM(a.allocation_pct), 0) <= 85 THEN 'optimal'
    WHEN COALESCE(SUM(a.allocation_pct), 0) <= 95 THEN 'high'
    ELSE 'over'
  END   AS util_zone,
  COUNT(a.id) AS active_project_count
FROM employees e
LEFT JOIN allocations a
  ON  a.employee_id = e.id
  AND a.start_date  <= CURRENT_DATE
  AND (a.end_date IS NULL OR a.end_date >= CURRENT_DATE)
WHERE e.is_active = TRUE
GROUP BY e.id, e.name, e.role;`
  },
];

const ERD_TABLES = [
  { name:"employees",              type:"primary",   fields:[
      {n:"id",             pk:true},  {n:"name"}, {n:"email"}, {n:"role"},
      {n:"seniority"},               {n:"cost_rate"}, {n:"is_active"}
  ]},
  { name:"skills",                 type:"primary",   fields:[
      {n:"id", pk:true},  {n:"name"}, {n:"category"}, {n:"aliases[]"}
  ]},
  { name:"employee_skills",        type:"secondary", fields:[
      {n:"id", pk:true},  {n:"employee_id", fk:true}, {n:"skill_id", fk:true},
      {n:"confidence"},   {n:"years_exp"},   {n:"source"}
  ]},
  { name:"projects",               type:"primary",   fields:[
      {n:"id", pk:true},  {n:"name"}, {n:"status"}, {n:"start_date"}, {n:"end_date"}
  ]},
  { name:"allocations",            type:"secondary", fields:[
      {n:"id", pk:true},  {n:"employee_id", fk:true}, {n:"project_id", fk:true},
      {n:"allocation_pct"}, {n:"start_date"}, {n:"end_date"}
  ]},
  { name:"optimization_runs",      type:"primary",   fields:[
      {n:"id", pk:true},  {n:"requested_by", fk:true}, {n:"result_json"},
      {n:"ai_narrative"}
  ]},
  { name:"optimization_feedback",  type:"secondary", fields:[
      {n:"id", pk:true},  {n:"run_id", fk:true}, {n:"rating"}, {n:"accepted"}
  ]},
  { name:"employee_utilization",   type:"view",      fields:[
      {n:"employee_id"},  {n:"total_util_pct"}, {n:"util_zone"}, {n:"active_project_count"}
  ]},
];

const API_GROUPS = [
  { icon:"🔑", title:"Authentication", routes:[
      {m:"POST",  p:"/auth/login",    d:"Issue JWT (email + password)"},
      {m:"POST",  p:"/auth/refresh",  d:"Refresh access token"},
      {m:"DELETE",p:"/auth/logout",   d:"Invalidate refresh token"},
  ]},
  { icon:"👤", title:"Employees", routes:[
      {m:"GET",   p:"/employees",                     d:"List all active employees + utilization"},
      {m:"GET",   p:"/employees/:id",                 d:"Single employee with skills + allocations"},
      {m:"POST",  p:"/employees",                     d:"Create employee (HR role)"},
      {m:"PATCH", p:"/employees/:id",                 d:"Update employee record"},
      {m:"GET",   p:"/employees/:id/skills",          d:"Skill list for one employee"},
      {m:"POST",  p:"/employees/:id/skills",          d:"Manually tag a skill"},
      {m:"DELETE",p:"/employees/:id/skills/:skillId", d:"Remove skill tag"},
  ]},
  { icon:"📊", title:"Utilization", routes:[
      {m:"GET", p:"/utilization",         d:"Full workforce utilization snapshot"},
      {m:"GET", p:"/utilization/heatmap", d:"Matrix: employees × projects with pct values"},
      {m:"GET", p:"/utilization/alerts",  d:"Employees in 'over' or 'under' zones"},
  ]},
  { icon:"⚙️", title:"Optimizer", routes:[
      {m:"POST", p:"/optimize",               d:"Run team optimization"},
      {m:"GET",  p:"/optimize/:runId",         d:"Retrieve a previous run result"},
      {m:"POST", p:"/optimize/:runId/feedback",d:"Submit PM rating + override notes"},
  ], contract: true },
  { icon:"🕳", title:"Skills Gap", routes:[
      {m:"GET",  p:"/gaps?skills=uuid1,uuid2", d:"Gap report for a given skill list"},
      {m:"POST", p:"/gaps/analyze",            d:"AI-enriched gap report"},
  ]},
  { icon:"📚", title:"Skills Taxonomy", routes:[
      {m:"GET",   p:"/skills",     d:"Full skill list with categories"},
      {m:"POST",  p:"/skills",     d:"Add skill to taxonomy (admin)"},
      {m:"PATCH", p:"/skills/:id", d:"Update name or aliases"},
  ]},
];

const OPTIMIZE_REQ = `{
  "required_skills": ["uuid-react", "uuid-nodejs", "uuid-postgres"],
  "team_size": 4,
  "max_util": 85,
  "project_brief": "Customer analytics dashboard, 3 months",
  "candidate_pool": ["uuid-emp1", "uuid-emp2"]
}`;

const OPTIMIZE_RES = `{
  "run_id": "uuid-run",
  "recommended_team": [
    {
      "employee_id": "uuid-emp",
      "name": "Ama Owusu",
      "role": "Senior Frontend Dev",
      "score": 82,
      "skill_match_ratio": 0.83,
      "capacity_headroom": 0.30,
      "matched_skills": ["React", "TypeScript"],
      "current_util_pct": 70,
      "projected_util_pct": 90
    }
  ],
  "skills_coverage": {
    "covered": ["React", "Node.js"],
    "missing": ["PostgreSQL"]
  },
  "ai_narrative": "This team covers 4 of 6 required skills...",
  "created_at": "2026-03-20T10:00:00Z"
}`;

const RBAC_ROWS = [
  { role:"admin",  cls:"role-admin",  perms:"Full access — cost rates, user management, weight tuning" },
  { role:"hr",     cls:"role-hr",     perms:"View all employees, edit skills, see cost rates" },
  { role:"pm",     cls:"role-pm",     perms:"Run optimizer, view utilization, submit feedback — no cost data" },
  { role:"viewer", cls:"role-viewer", perms:"Read-only: utilization heatmap and gap reports only" },
];

const CACHE_ITEMS = [
  { resource:"Utilization Snapshot", key:"util:snapshot",       ttl:"15 min", invalidation:"On any allocation write" },
  { resource:"AI Narrative",         key:"narrative:<hash>",     ttl:"1 hr",   invalidation:"Never (deterministic)" },
  { resource:"Gap Report",           key:"gap:<skills-hash>",    ttl:"30 min", invalidation:"On skill taxonomy change" },
  { resource:"Employee Skills List", key:"emp:skills:<id>",      ttl:"1 hr",   invalidation:"On skill tag write" },
];

const ENV_VARS = [
  { key:"DATABASE_URL",            example:"postgresql://user:pass@localhost:5432/resource_agent", cat:"db" },
  { key:"REDIS_URL",               example:"redis://localhost:6379", cat:"db" },
  { key:"ANTHROPIC_API_KEY",       example:"sk-ant-...", cat:"ai" },
  { key:"JWT_SECRET_PRIVATE_KEY",  example:"<RS256 private key>", cat:"auth" },
  { key:"JWT_SECRET_PUBLIC_KEY",   example:"<RS256 public key>", cat:"auth" },
  { key:"HRMS_API_URL",            example:"https://hrms.internal/api", cat:"ops" },
  { key:"HRMS_API_KEY",            example:"...", cat:"ops" },
  { key:"LLM_RATE_LIMIT_PER_HOUR",example:"200", cat:"ai" },
  { key:"MAX_UTIL_DEFAULT",        example:"85", cat:"app" },
  { key:"UTIL_OPTIMAL_MIN",        example:"60", cat:"app" },
  { key:"UTIL_OPTIMAL_MAX",        example:"85", cat:"app" },
  { key:"NODE_ENV",                example:"production", cat:"app" },
  { key:"PORT",                    example:"3001", cat:"app" },
];

const TEST_GROUPS = [
  { type:"Unit", icon:"🔬", badge:"test-type-unit", tests:[
      "scoreEmployee() returns null when current_util >= max_util",
      "greedySkillCover() fills skill gaps before score-ranking",
      "parseResume() handles malformed LLM JSON gracefully",
  ]},
  { type:"Integration", icon:"🔗", badge:"test-type-integration", tests:[
      "POST /optimize returns 200 with valid team for seeded data",
      "POST /optimize returns CONSTRAINT_VIOLATION when pool is empty",
      "PM role cannot access cost_rate field",
      "Admin role can update scoring weights",
  ]},
  { type:"Load", icon:"⚡", badge:"test-type-load", tests:[
      "50 concurrent /optimize calls complete within 2 seconds (cached narrative)",
      "Nightly sync completes within 10 minutes for 500-employee org",
  ]},
];

const ERROR_CODES = [
  { code:"UNAUTHORIZED",         desc:"Missing or invalid JWT" },
  { code:"FORBIDDEN",            desc:"Insufficient role for this resource" },
  { code:"NOT_FOUND",            desc:"Requested entity does not exist" },
  { code:"VALIDATION_ERROR",     desc:"Request body failed schema validation" },
  { code:"CONSTRAINT_VIOLATION", desc:"No eligible candidates within utilization ceiling" },
  { code:"LLM_UNAVAILABLE",      desc:"Claude API unreachable or rate-limited" },
  { code:"RATE_LIMITED",         desc:"Client exceeded LLM call quota" },
];

const ALGO_CODE = `async function optimizeTeam(params: OptimizeParams): Promise<OptimizeResult> {
  const pool     = await getEmployeePool(params.candidate_pool);
  const utilMap  = await getUtilizationSnapshot();

  // Score every eligible candidate
  const scored = pool
    .map(emp => scoreEmployee(
      { ...emp, ...utilMap[emp.id] },
      params.required_skills,
      params.max_util
    ))
    .filter(Boolean)
    .sort((a, b) => b.score - a.score);

  // Greedy selection: top N by score, skill coverage first
  const team = greedySkillCover(scored, params.required_skills, params.team_size);

  // AI narrative (Redis-cached 1 hr)
  const narrative = await generateNarrative(team, params);

  return {
    recommended_team: team,
    skills_coverage:  coverageReport(team, params.required_skills),
    ai_narrative:     narrative
  };
}`;

const RESUME_CODE = `async function parseResume(cvText: string) {
  const resp = await anthropic.messages.create({
    model:      "claude-sonnet-4-20250514",
    max_tokens: 1000,
    messages: [{
      role: "user",
      content: \`Extract skills. Return ONLY valid JSON.
Schema: { "skills": [{ "name": string,
  "years_exp": number|null, "confidence": 0.0-1.0 }] }
CV: \${cvText}\`
    }]
  });
  const raw = resp.content[0].text.replace(/\`\`\`json|\`\`\`/g,'').trim();
  return JSON.parse(raw);
}`;

const NARRATIVE_CODE = `async function generateNarrative(team, params) {
  const key    = \`narrative:\${hash({ team: team.map(t => t.employee_id), params })}\`;
  const cached = await redis.get(key);
  if (cached) return cached;

  const resp = await anthropic.messages.create({
    model:      "claude-sonnet-4-20250514",
    max_tokens: 1000,
    messages: [{ role:"user", content: buildNarrativePrompt(team, params) }]
  });

  const narrative = resp.content[0].text;
  await redis.setex(key, 3600, narrative); // TTL = 1 hour
  return narrative;
}`;

/* ── RENDER HELPERS ──────────────────────────────── */

function el(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  return e;
}

/* ── BUILD TECH STACK ───────────────────────────── */
function buildStack() {
  const grid = document.getElementById('stack-grid');
  STACK.forEach(s => {
    const card = el('div', `stack-card cat-${s.cat}`);
    card.innerHTML = `
      <div class="stack-layer">${s.layer}</div>
      <div class="stack-tech">${s.tech}</div>
      <div class="stack-rationale">${s.rationale}</div>
    `;
    grid.appendChild(card);
  });
}

/* ── BUILD ERD ──────────────────────────────────── */
function buildERD() {
  const canvas = document.getElementById('erd-canvas');
  ERD_TABLES.forEach(t => {
    const tbl = el('div','erd-table');
    const head = el('div',`erd-table-head ${t.type}`, t.name);
    tbl.appendChild(head);
    t.fields.forEach(f => {
      const row = el('div','erd-field');
      let badges = '';
      if (f.pk) badges += '<span class="pk">PK</span> ';
      if (f.fk) badges += '<span class="fk">FK</span> ';
      row.innerHTML = badges + f.n;
      tbl.appendChild(row);
    });
    canvas.appendChild(tbl);
  });
}

/* ── BUILD SCHEMA TABS ──────────────────────────── */
function buildSchemaTabs() {
  const header = document.getElementById('schema-tab-header');
  const body   = document.getElementById('schema-tab-body');

  SCHEMA_TABS.forEach((tab, i) => {
    const btn = el('button','tab-btn' + (i===0?' active':''), tab.label);
    btn.onclick = () => {
      header.querySelectorAll('.tab-btn').forEach(b=>b.classList.remove('active'));
      body.querySelectorAll('.tab-pane').forEach(p=>p.classList.remove('active'));
      btn.classList.add('active');
      body.querySelector(`[data-tab="${i}"]`).classList.add('active');
    };
    header.appendChild(btn);

    const pane = el('div','tab-pane' + (i===0?' active':''));
    pane.dataset.tab = i;
    const pre = el('pre','code-block lang-sql');
    const code = el('code','', escapeHtml(tab.code));
    pre.appendChild(code);
    pane.appendChild(pre);
    body.appendChild(pane);
  });
}

/* ── BUILD API GROUPS ───────────────────────────── */
function buildAPI() {
  const container = document.getElementById('api-groups');

  API_GROUPS.forEach((group, gi) => {
    const grpEl = el('div','api-group' + (gi===0?' open':''));

    const header = el('div','api-group-header');
    header.innerHTML = `
      <span class="api-group-icon">${group.icon}</span>
      <span class="api-group-title">${group.title}</span>
      <span class="api-group-chevron">▼</span>
    `;
    header.onclick = () => grpEl.classList.toggle('open');

    const body = el('div','api-group-body');
    const routesDiv = el('div','api-routes');
    group.routes.forEach(r => {
      const route = el('div','api-route');
      route.innerHTML = `
        <span class="method ${r.m}">${r.m}</span>
        <div>
          <span class="route-path">${escapeHtml(r.p)}</span>
          <span class="route-desc">— ${r.d}</span>
        </div>`;
      routesDiv.appendChild(route);
    });
    body.appendChild(routesDiv);

    // Optimizer contract
    if (group.contract) {
      const contract = el('div','api-contract');
      contract.innerHTML = `
        <h4>Request body — POST /optimize</h4>
        <pre class="code-block lang-json"><code>${escapeHtml(OPTIMIZE_REQ)}</code></pre>
        <h4>Response</h4>
        <pre class="code-block lang-json"><code>${escapeHtml(OPTIMIZE_RES)}</code></pre>
      `;
      body.appendChild(contract);
    }

    grpEl.appendChild(header);
    grpEl.appendChild(body);
    container.appendChild(grpEl);
  });
}

/* ── BUILD ALGORITHM CODE ───────────────────────── */
function buildAlgo() {
  document.getElementById('algo-code').textContent = ALGO_CODE;
}

/* ── BUILD LLM CODE ─────────────────────────────── */
function buildLLM() {
  document.getElementById('resume-code').textContent = RESUME_CODE;
  document.getElementById('narrative-code').textContent = NARRATIVE_CODE;
}

/* ── BUILD RBAC TABLE ───────────────────────────── */
function buildRBAC() {
  const tbl = document.getElementById('rbac-table');
  const thead = el('thead','','<tr><th>Role</th><th>Permissions</th></tr>');
  const tbody = el('tbody');
  RBAC_ROWS.forEach(r => {
    const tr = el('tr');
    tr.innerHTML = `
      <td><span class="role-badge ${r.cls}">${r.role}</span></td>
      <td>${r.perms}</td>`;
    tbody.appendChild(tr);
  });
  tbl.appendChild(thead);
  tbl.appendChild(tbody);
}

/* ── BUILD CACHE CARDS ──────────────────────────── */
function buildCache() {
  const c = document.getElementById('cache-cards');
  CACHE_ITEMS.forEach(item => {
    const card = el('div','cache-card');
    card.innerHTML = `
      <div class="cache-resource">${item.resource}</div>
      <div class="cache-key">${item.key}</div>
      <div class="cache-meta">
        <div class="cache-meta-row">
          <span class="cache-meta-label">TTL</span>
          <span class="cache-meta-val cache-ttl">${item.ttl}</span>
        </div>
        <div class="cache-meta-row">
          <span class="cache-meta-label">Invalidation</span>
          <span class="cache-meta-val">${item.invalidation}</span>
        </div>
      </div>`;
    c.appendChild(card);
  });
}

/* ── BUILD ERROR CODES ──────────────────────────── */
function buildErrors() {
  const c = document.getElementById('error-codes');
  ERROR_CODES.forEach(e => {
    const item = el('div','error-code-item');
    item.innerHTML = `<span class="ecode">${e.code}</span><span class="ecode-desc">${e.desc}</span>`;
    c.appendChild(item);
  });
}

/* ── BUILD ENV VARS ─────────────────────────────── */
function buildEnv() {
  const g = document.getElementById('env-grid');
  ENV_VARS.forEach(v => {
    const card = el('div','env-card');
    card.innerHTML = `
      <div class="env-dot ${v.cat}"></div>
      <div>
        <div class="env-key">${v.key}</div>
        <div class="env-example">${escapeHtml(v.example)}</div>
      </div>`;
    g.appendChild(card);
  });
}

/* ── BUILD TESTING CHECKLIST ────────────────────── */
const done = new Set();

function buildTesting() {
  const tg = document.getElementById('test-groups');
  TEST_GROUPS.forEach(group => {
    const grpEl = el('div','test-group');
    const header = el('div','test-group-header');
    header.innerHTML = `
      <span class="test-group-icon">${group.icon}</span>
      <span class="test-group-title">${group.type} Tests</span>
      <span class="test-type-badge ${group.badge}">${group.type}</span>`;
    grpEl.appendChild(header);

    const items = el('div','test-items');
    group.tests.forEach((t,i) => {
      const key = `${group.type}:${i}`;
      const item = el('div','test-item');
      item.innerHTML = `
        <div class="test-check"></div>
        <div class="test-desc">${t}</div>`;
      item.onclick = () => toggleTest(item, key);
      items.appendChild(item);
    });
    grpEl.appendChild(items);
    tg.appendChild(grpEl);
  });
}

function toggleTest(item, key) {
  if (done.has(key)) {
    done.delete(key);
    item.classList.remove('done');
    item.querySelector('.test-check').textContent = '';
  } else {
    done.add(key);
    item.classList.add('done');
    item.querySelector('.test-check').textContent = '✓';
  }
  updateProgress();
}

const TOTAL_TESTS = TEST_GROUPS.reduce((a,g)=>a+g.tests.length,0);
function updateProgress() {
  const pct = done.size / TOTAL_TESTS * 100;
  document.getElementById('progress-count').textContent = `${done.size} / ${TOTAL_TESTS}`;
  document.getElementById('progress-bar-fill').style.width = pct + '%';
}

/* ── SCROLL SPY ─────────────────────────────────── */
function initScrollSpy() {
  const sections = document.querySelectorAll('section[id]');
  const links    = document.querySelectorAll('.nav-link[data-section]');

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        links.forEach(l => l.classList.remove('active'));
        const link = document.querySelector(`.nav-link[data-section="${entry.target.id}"]`);
        if (link) link.classList.add('active');
      }
    });
  }, { rootMargin:'-30% 0px -60% 0px' });

  sections.forEach(s => observer.observe(s));
}

/* ── SECTION REVEAL ON SCROLL ───────────────────── */
function initReveal() {
  const sections = document.querySelectorAll('.section:not(.hero-section)');
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); }
    });
  }, { threshold: 0.08 });
  sections.forEach(s => io.observe(s));
}

/* ── HAMBURGER / SIDEBAR ────────────────────────── */
function initSidebar() {
  const btn  = document.getElementById('hamburger');
  const nav  = document.getElementById('sidebar');
  btn.addEventListener('click', () => nav.classList.toggle('open'));
  document.addEventListener('click', e => {
    if (!nav.contains(e.target) && !btn.contains(e.target)) nav.classList.remove('open');
  });
}

/* ── UTILS ──────────────────────────────────────── */
function escapeHtml(s) {
  return String(s)
    .replace(/&/g,'&amp;')
    .replace(/</g,'&lt;')
    .replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;');
}

/* ── INIT ───────────────────────────────────────── */
(function init() {
  buildStack();
  buildERD();
  buildSchemaTabs();
  buildAPI();
  buildAlgo();
  buildLLM();
  buildRBAC();
  buildCache();
  buildErrors();
  buildEnv();
  buildTesting();
  updateProgress();
  initScrollSpy();
  initReveal();
  initSidebar();
})();
