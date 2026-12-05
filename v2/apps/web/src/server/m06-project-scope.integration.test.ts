/**
 * M06 projektni scope: finansijski GET-ovi i registar svih M06 finansijskih/pisanih ruta.
 *
 * Test registra je namjerno neovisan o bazi: svaki novi M06 endpoint u ROUTES mora dobiti
 * eksplicitnu politiku. DB testovi su stvarne HTTP rute sa JWT sesijom i privremenom PostgreSQL
 * bazom; preskaču se kad DATABASE_URL/DATABASE_ADMIN_URL nisu dostupni.
 */
import { randomUUID } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Client, Pool } from "pg";
import { bootstrapTestRoles } from "../test/roles-bootstrap";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { ROUTES } from "@gradix/contracts";
import { companyId, withCompany } from "@gradix/db";
import { GET as listCostsRoute } from "@/app/api/costs/route";
import { POST as reverseCostRoute } from "@/app/api/costs/[id]/reverse/route";
import { POST as manualCostRoute } from "@/app/api/costs/manual/route";
import { GET as getProjectRoute, PATCH as updateProjectRoute } from "@/app/api/projects/[id]/route";
import { GET as projectCostsRoute } from "@/app/api/projects/[id]/costs/route";
import { GET as budgetRoute, POST as reviseBudgetRoute } from "@/app/api/projects/[id]/budget/route";
import { GET as phasesRoute, POST as createPhaseRoute, PATCH as updatePhaseRoute } from "@/app/api/projects/[id]/phases/route";
import { GET as listAssignmentsRoute, POST as assignmentsRoute } from "@/app/api/projects/[id]/assignments/route";
import { GET as overrideRequestsRoute } from "@/app/api/projects/[id]/override-requests/route";
import { GET as pendingManualCostsRoute } from "@/app/api/costs/manual/route";
import { GET as listTasksRoute } from "@/app/api/tasks/route";
import { PATCH as taskRoute } from "@/app/api/tasks/[id]/route";
import { GET as listTaskCommentsRoute, POST as taskCommentRoute } from "@/app/api/tasks/[id]/comments/route";
import { GET as boqRoute } from "@/app/api/projects/[id]/boq/route";
import { GET as amendmentsRoute } from "@/app/api/projects/[id]/amendments/route";
import { GET as profitabilityRoute } from "@/app/api/projects/[id]/profitability/route";
import { GET as projectsRoute } from "@/app/api/projects/route";
import { GET as exportProjectsRoute } from "@/app/api/projects/export/route";
import { projectFinancialSummaries } from "@/app/ured/projekti/projects-summary";
import { postCost } from "./cost-entry-service";
import { ACCESS_COOKIE, issueAccessToken } from "./session";
import { getVerifiedPool } from "./db";

vi.mock("./db", () => ({ getVerifiedPool: vi.fn() }));

const M06_ROUTE_POLICIES: Record<string, { policy: string; permission: string | null }> = {
  "GET /api/projects": { policy: "LIST_PROJECT_SCOPE", permission: "projects.view" },
  "POST /api/projects": { policy: "ROLE_ONLY_CREATE", permission: "projects.manage" },
  "GET /api/projects/{id}": { policy: "PROJECT_ID_SCOPE", permission: "projects.view" },
  "PATCH /api/projects/{id}": { policy: "PROJECT_ID_AND_ROLE", permission: "projects.manage" },
  "GET /api/projects/{id}/assignments": { policy: "PROJECT_ID_SCOPE", permission: "projects.view" },
  "POST /api/projects/{id}/assignments": { policy: "PROJECT_ID_SCOPE", permission: "projects.assign" },
  "PATCH /api/projects/{id}/assignments/{assignmentId}": { policy: "PROJECT_ID_SCOPE", permission: "projects.assign" },
  "GET /api/projects/{id}/override-requests": { policy: "PROJECT_ID_SCOPE", permission: "projects.view" },
  "POST /api/projects/{id}/override-requests": { policy: "PROJECT_ID_SCOPE", permission: "projects.assign" },
  "POST /api/projects/{id}/override-requests/{requestId}": { policy: "PROJECT_ID_AND_ROLE", permission: "projects.override" },
  "GET /api/projects/{id}/phases": { policy: "PROJECT_ID_SCOPE", permission: "projects.view" },
  "POST /api/projects/{id}/phases": { policy: "PROJECT_ID_AND_ROLE", permission: "projects.manage" },
  "PATCH /api/projects/{id}/phases": { policy: "PROJECT_ID_AND_ROLE", permission: "projects.manage" },
  "POST /api/projects/{id}/phase-dependencies": { policy: "PROJECT_ID_AND_ROLE", permission: "projects.manage" },
  "PUT /api/projects/{id}/progress": { policy: "PROJECT_ID_AND_ROLE", permission: "projects.manage" },
  "GET /api/cost-categories": { policy: "COMPANY_CONFIGURATION", permission: "projects.costs.view" },
  "POST /api/cost-categories": { policy: "COMPANY_CONFIGURATION", permission: "projects.costs.manage" },
  "GET /api/projects/{id}/budget": { policy: "FINANCIAL_PROJECT_ID", permission: "projects.costs.view" },
  "POST /api/projects/{id}/budget": { policy: "FINANCIAL_PROJECT_ID", permission: "projects.budget.manage" },
  "GET /api/projects/{id}/costs": { policy: "FINANCIAL_PROJECT_ID", permission: "projects.costs.view" },
  "GET /api/costs": { policy: "FINANCIAL_LIST_AND_FILTER", permission: "projects.costs.view" },
  "POST /api/costs/manual": { policy: "FINANCIAL_PROJECT_ID", permission: "projects.costs.book" },
  "POST /api/costs/{id}/reverse": { policy: "LEDGER_PROJECT_ID", permission: "projects.costs.book" },
  "GET /api/projects/{id}/boq": { policy: "FINANCIAL_PROJECT_ID", permission: "projects.costs.view" },
  "POST /api/projects/{id}/boq": { policy: "PROJECT_ID_AND_ROLE", permission: "projects.manage" },
  "PUT /api/projects/{id}/progress-source": { policy: "PROJECT_ID_AND_ROLE", permission: "projects.manage" },
  "GET /api/projects/{id}/amendments": { policy: "FINANCIAL_PROJECT_ID", permission: "projects.view" },
  "POST /api/projects/{id}/amendments": { policy: "PROJECT_ID_AND_ROLE", permission: "projects.manage" },
  "PATCH /api/projects/{id}/amendments/{amendmentId}": { policy: "PROJECT_ID_AND_ROLE", permission: "projects.manage" },
  "GET /api/tasks": { policy: "TASK_LIST_SCOPE", permission: "projects.view" },
  "POST /api/tasks": { policy: "TASK_PROJECT_AND_ROLE", permission: "projects.manage" },
  "PATCH /api/tasks/{id}": { policy: "TASK_ENTITY_SCOPE_AND_ROLE", permission: "projects.manage" },
  "GET /api/tasks/{id}/comments": { policy: "TASK_ENTITY_SCOPE", permission: "projects.view" },
  "POST /api/tasks/{id}/comments": { policy: "TASK_ENTITY_SCOPE", permission: "projects.view" },
  "GET /api/projects/{id}/profitability": { policy: "FINANCIAL_PROJECT_ID", permission: "projects.costs.view" },
  "GET /api/projects/{id}/close-checklist": { policy: "PROJECT_ID_AND_ROLE", permission: "projects.manage" },
  "POST /api/projects/{id}/close": { policy: "PROJECT_ID_AND_ROLE", permission: "projects.manage" },
  "POST /api/projects/{id}/reopen": { policy: "PROJECT_ID_AND_ROLE", permission: "projects.manage" },
  "GET /api/costs/manual": { policy: "FINANCIAL_LIST_AND_FILTER", permission: "projects.costs.view" },
  "POST /api/imports/preview": { policy: "COMPANY_ADMIN_IMPORT", permission: "workers.manage" },
  "POST /api/imports/apply": { policy: "COMPANY_ADMIN_IMPORT", permission: "workers.manage" },
  "GET /api/projects/export": { policy: "PROJECT_LIST_AND_FINANCIAL_SUMMARY", permission: "export.data" },
};

const M06_CROSS_MODULE_EXCLUSIONS = new Set([
  // Odobrenje/odbijanje ručnog troška pripada M11; ne mijenjati te politike u M06.
  "POST /api/costs/manual/{id}/approve",
  "POST /api/costs/manual/{id}/reject",
]);

function isM06Surface(path: string): boolean {
  return path.startsWith("/api/projects") || path.startsWith("/api/costs") ||
    path === "/api/cost-categories" || path.startsWith("/api/tasks") ||
    path === "/api/imports/preview" || path === "/api/imports/apply";
}

describe("M06 — registar ruta i očekivana politika opsega", () => {
  it("enumeriše sve M06 finansijske i pisane rute iz ROUTES sa očekivanom politikom", () => {
    const registered = ROUTES
      .filter((route) => isM06Surface(route.path))
      .map((route) => ({ key: `${route.method} ${route.path}`, route }))
      .filter(({ key }) => !M06_CROSS_MODULE_EXCLUSIONS.has(key));
    const registeredKeys = registered.map(({ key }) => key).sort();
    const expectedKeys = Object.keys(M06_ROUTE_POLICIES).sort();

    expect(registeredKeys).toEqual(expectedKeys);
    for (const { key, route } of registered) {
      expect(route.auth, `${key} mora tražiti sesiju`).toBe(true);
      expect(route.permission, `${key} dozvola`).toBe(M06_ROUTE_POLICIES[key]?.permission);
      expect(M06_ROUTE_POLICIES[key]?.policy, `${key} mora imati imenovanu politiku opsega`).toBeTruthy();
    }
  });
});

const adminUrl = process.env.DATABASE_ADMIN_URL;
const appUrl = process.env.DATABASE_URL;
const describeDb = adminUrl && appUrl ? describe : describe.skip;
const RUN = `${process.pid}_${Date.now().toString(36)}`;
const DB = `m06_scope_${RUN}`;
const rootUrl = new URL(adminUrl ?? "postgresql://localhost/postgres");
rootUrl.pathname = "/postgres";
const databaseUrl = new URL(rootUrl);
databaseUrl.pathname = `/${DB}`;
const runtimeUrl = new URL(appUrl ?? "postgresql://localhost/postgres");
runtimeUrl.pathname = `/${DB}`;
const migrations = fileURLToPath(new URL("../../../../packages/db/migrations", import.meta.url));

const COMPANY = `cmp_m06_${RUN}`;
const OTHER_COMPANY = `cmp_m06b_${RUN}`;
const PM = `usr_m06_pm_${RUN}`;
const OWNER = `usr_m06_owner_${RUN}`;
const ADMIN = `usr_m06_admin_${RUN}`;
const ACCOUNTANT = `usr_m06_acct_${RUN}`;
const PM_WORKER = `wrk_m06_pm_${RUN}`;
const ASSIGNEE_WORKER = `wrk_m06_assignee_${RUN}`;
const PROJECT_A = `prj_m06_a_${RUN}`;
const PROJECT_B = `prj_m06_b_${RUN}`;
const PROJECT_OTHER = `prj_m06_x_${RUN}`;
const TASK_A = `tsk_m06_a_${RUN}`;
const TASK_B = `tsk_m06_b_${RUN}`;
const PHASE_A = `ph_m06_a_${RUN}`;
const PHASE_B = `ph_m06_b_${RUN}`;
const admin = new Pool({ connectionString: databaseUrl.toString(), max: 3 });
const app = new Pool({ connectionString: runtimeUrl.toString(), max: 4 });

async function createSession(userId: string): Promise<string> {
  const sessionId = `ses_${userId}`;
  await admin.query(
    `INSERT INTO public.sessions (id, company_id, user_id, token_hash, expires_at)
     VALUES ($1, $2, $3, $4, now() + interval '1 day')`,
    [sessionId, COMPANY, userId, `hash_${sessionId}`],
  );
  return `${ACCESS_COOKIE}=${issueAccessToken({ sub: userId, sid: sessionId, companyId: COMPANY })}`;
}

function request(path: string, cookie?: string, method = "GET", body?: object): NextRequest {
  return new NextRequest(`http://interni${path}`, {
    method,
    headers: {
      ...(cookie ? { cookie } : {}),
      ...(body ? { "content-type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

type ApiEnvelope<T> = { success: true; data: T } | { success: false; error: { code: string; message: string } };

async function codeOf(response: Response): Promise<string | null> {
  const body = await response.json() as ApiEnvelope<unknown>;
  return body.success ? null : body.error.code;
}

function nextCalendarDay(date: string): string {
  const next = new Date(`${date}T00:00:00.000Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return next.toISOString().slice(0, 10);
}

describeDb("M06 PROJECTS scope — finansijska čitanja, pisanja i agregati", () => {
  let cookiePm = "";
  let cookieOwner = "";
  let cookieAdmin = "";
  let cookieAccountant = "";
  let categoryId = "";
  let businessDate = "";
  let tomorrow = "";

  beforeAll(async () => {
    vi.stubEnv("AUTH_SECRET", "m06-test-secret-with-at-least-32-characters");
    vi.mocked(getVerifiedPool).mockResolvedValue(app);
    const root = new Client(rootUrl.toString());
    await root.connect();
    await root.query(`CREATE DATABASE "${DB}"`);
    await root.end();

    await bootstrapTestRoles(adminUrl!, admin, readFileSync(fileURLToPath(new URL("../../../../packages/db/bootstrap/roles.sql", import.meta.url)), "utf8"));
    for (const dir of readdirSync(migrations).sort()) {
      await admin.query(readFileSync(`${migrations}/${dir}/migration.sql`, "utf8"));
    }
    await admin.query(readFileSync(fileURLToPath(new URL("../../../../packages/db/bootstrap/grants.sql", import.meta.url)), "utf8"));
    await admin.query(
      `INSERT INTO public.companies (id, name, slug) VALUES
       ($1, 'M06 scope', $3), ($2, 'M06 druga firma', $4)`,
      [COMPANY, OTHER_COMPANY, `m06-${RUN}`, `m06b-${RUN}`],
    );
    const companyDate = await admin.query<{ today: string }>(
      `SELECT (clock_timestamp() AT TIME ZONE timezone)::date::text AS today
         FROM public.companies WHERE id = $1`,
      [COMPANY],
    );
    businessDate = companyDate.rows[0]!.today;
    tomorrow = nextCalendarDay(businessDate);

    const users = [
      [PM, `pm-m06-${RUN}@test.example`],
      [OWNER, `owner-m06-${RUN}@test.example`],
      [ADMIN, `admin-m06-${RUN}@test.example`],
      [ACCOUNTANT, `acct-m06-${RUN}@test.example`],
    ];
    for (const [userId, email] of users) {
      await admin.query(
        `INSERT INTO public.users (id, email, first_name, last_name, password_hash, must_change_password)
         VALUES ($1, $2, 'M06', 'Test', 'x', false)`,
        [userId, email],
      );
    }
    for (const [userId, role, scope] of [
      [PM, "PROJECT_MANAGER", "PROJECTS"],
      [OWNER, "OWNER", "COMPANY"],
      [ADMIN, "ADMIN", "COMPANY"],
      [ACCOUNTANT, "ACCOUNTANT", "COMPANY"],
    ]) {
      await admin.query(
        `INSERT INTO public.memberships (id, user_id, company_id, roles, scope)
         VALUES ($1, $2, $3, ARRAY[$4]::"Role"[], $5)`,
        [`mem_${userId}`, userId, COMPANY, role, scope],
      );
    }
    await withCompany(admin, companyId(COMPANY), async (client) => {
      await client.query(
        `INSERT INTO public.projects
           (id, company_id, code, name, contract_value_cents, currency_code)
         VALUES ($1, $3, 'M06-A', 'Dodijeljeni projekat', 100000, 'BAM'),
                ($2, $3, 'M06-B', 'Nedodijeljeni projekat', 200000, 'BAM')`,
        [PROJECT_A, PROJECT_B, COMPANY],
      );
      await client.query(
        `INSERT INTO public.workers (id, company_id, user_id, first_name, last_name, hired_at)
         VALUES ($1, $2, $3, 'Projektni', 'Rukovodilac', '2024-01-01'::date)`,
        [PM_WORKER, COMPANY, PM],
      );
      await client.query(
        `INSERT INTO public.project_assignments (id, company_id, project_id, worker_id, from_date, created_by)
         VALUES ($1, $2, $3, $4, '2020-01-01'::date, $5)`,
        [`pas_m06_${RUN}`, COMPANY, PROJECT_A, PM_WORKER, OWNER],
      );
      await client.query(
        `INSERT INTO public.workers (id, company_id, first_name, last_name, hired_at)
         VALUES ($1, $2, 'Radnik', 'Za dodjelu', '2024-01-01'::date)`,
        [ASSIGNEE_WORKER, COMPANY],
      );
      await client.query(
        `INSERT INTO public.project_assignments
           (id, company_id, project_id, worker_id, from_date, to_date, created_by)
         VALUES ($1, $2, $3, $4, '2020-01-01'::date, $5::date, $6)`,
        [`pas_m06_assignee_${RUN}`, COMPANY, PROJECT_A, ASSIGNEE_WORKER, businessDate, OWNER],
      );
      await client.query(
        `INSERT INTO public.project_tasks (id, company_id, project_id, title, created_by, updated_by)
         VALUES ($1,$3,$4,'Zadatak A', $5,$5), ($2,$3,$6,'Zadatak B', $5,$5)`,
        [TASK_A, TASK_B, COMPANY, PROJECT_A, OWNER, PROJECT_B],
      );
      await client.query(
        `INSERT INTO public.project_phases
           (id, company_id, project_id, code, name, weight, created_by, updated_by)
         VALUES ($1,$3,$4,'F-A','Faza A',1,$5,$5), ($2,$3,$6,'F-B','Faza B',1,$5,$5)`,
        [PHASE_A, PHASE_B, COMPANY, PROJECT_A, OWNER, PROJECT_B],
      );
    });
    await admin.query(
      `INSERT INTO public.projects
         (id, company_id, code, name, contract_value_cents, currency_code)
       VALUES ($1, $2, 'M06-X', 'Projekat druge firme', 300000, 'BAM')`,
      [PROJECT_OTHER, OTHER_COMPANY],
    );
    await admin.query("SELECT public.seed_cost_categories($1)", [COMPANY]);
    const category = await admin.query<{ id: string }>(
      "SELECT id FROM public.cost_categories WHERE company_id = $1 AND code = 'TRANSPORT'",
      [COMPANY],
    );
    categoryId = category.rows[0]!.id;
    await admin.query(
      `INSERT INTO public.project_budget_lines
         (id, company_id, project_id, category_id, amount_cents, currency_code, revision, valid_from, created_by)
       VALUES ($1,$3,$4,$2,50000,'BAM',1,'2026-01-01'::date,$5),
              ($6,$3,$7,$2,70000,'BAM',1,'2026-01-01'::date,$5)`,
      [`bl_m06_a_${RUN}`, categoryId, COMPANY, PROJECT_A, OWNER, `bl_m06_b_${RUN}`, PROJECT_B],
    );
    for (const projectId of [PROJECT_A, PROJECT_B]) {
      await withCompany(admin, companyId(COMPANY), (client) =>
        postCost(client, {
          companyId: COMPANY,
          projectId,
          sourceType: "FUEL_ENTRY",
          sourceId: `fuel_m06_${projectId}_${RUN}`,
          occurredOn: businessDate,
          amountCents: projectId === PROJECT_A ? 1000n : 2000n,
          currency: "BAM",
          actorId: OWNER,
        }),
      );
    }
    await admin.query(
      `INSERT INTO public.manual_cost_requests
         (id, company_id, client_generated_id, request_hash, project_id, category_id,
          occurred_on, amount_cents, currency_code, status, created_by)
       VALUES ($1,$3,$4,'hash-a',$5,$7,$8::date,300,'BAM','PENDING',$6),
              ($2,$3,$9,'hash-b',$10,$7,$8::date,400,'BAM','PENDING',$6)`,
      [
        `mcr_m06_a_${RUN}`, `mcr_m06_b_${RUN}`, COMPANY, randomUUID(), PROJECT_A, OWNER,
        categoryId, businessDate, randomUUID(), PROJECT_B,
      ],
    );

    cookiePm = await createSession(PM);
    cookieOwner = await createSession(OWNER);
    cookieAdmin = await createSession(ADMIN);
    cookieAccountant = await createSession(ACCOUNTANT);
  }, 120_000);

  afterAll(async () => {
    await app.end();
    await admin.end();
    const root = new Client(rootUrl.toString());
    await root.connect();
    await root.query(`DROP DATABASE IF EXISTS "${DB}" WITH (FORCE)`);
    await root.end();
    vi.unstubAllEnvs();
  });

  it("PM PROJECTS: finansije samo u opsegu; B vraća FORBIDDEN", async () => {
    const list = await listCostsRoute(request("/api/costs", cookiePm));
    expect(list.status).toBe(200);
    const listBody = await list.json() as ApiEnvelope<{ entries: Array<{ project_id: string }>; totals: { posted: string } }>;
    expect(listBody.success && listBody.data.entries.map((entry) => entry.project_id)).toEqual([PROJECT_A]);
    expect(listBody.success && listBody.data.totals.posted).toBe("10.00");

    const pending = await pendingManualCostsRoute(request("/api/costs/manual", cookiePm));
    expect(pending.status).toBe(200);
    const pendingBody = await pending.json() as ApiEnvelope<{ requests: Array<{ project_id: string }> }>;
    expect(pendingBody.success && pendingBody.data.requests.map((entry) => entry.project_id)).toEqual([PROJECT_A]);
    const pendingB = await pendingManualCostsRoute(request(`/api/costs/manual?projectId=${PROJECT_B}`, cookiePm));
    expect(pendingB.status).toBe(200);
    const pendingBBody = await pendingB.json() as ApiEnvelope<{ requests: Array<{ project_id: string }> }>;
    expect(pendingBBody.success && pendingBBody.data.requests).toEqual([]);

    const costA = await projectCostsRoute(request(`/api/projects/${PROJECT_A}/costs`, cookiePm), { params: Promise.resolve({ id: PROJECT_A }) });
    expect(costA.status).toBe(200);
    const costB = await projectCostsRoute(request(`/api/projects/${PROJECT_B}/costs`, cookiePm), { params: Promise.resolve({ id: PROJECT_B }) });
    expect(costB.status).toBe(403);
    expect(await codeOf(costB)).toBe("FORBIDDEN");
    const filteredCostB = await listCostsRoute(request(`/api/costs?projectId=${PROJECT_B}`, cookiePm));
    expect(filteredCostB.status).toBe(403);
    expect(await codeOf(filteredCostB)).toBe("FORBIDDEN");

    const budgetA = await budgetRoute(request(`/api/projects/${PROJECT_A}/budget`, cookiePm), { params: Promise.resolve({ id: PROJECT_A }) });
    expect(budgetA.status).toBe(200);
    const budgetB = await budgetRoute(request(`/api/projects/${PROJECT_B}/budget`, cookiePm), { params: Promise.resolve({ id: PROJECT_B }) });
    expect(budgetB.status).toBe(403);
    expect(await codeOf(budgetB)).toBe("FORBIDDEN");

    const boqA = await boqRoute(request(`/api/projects/${PROJECT_A}/boq`, cookiePm), { params: Promise.resolve({ id: PROJECT_A }) });
    expect(boqA.status).toBe(200);
    const boqB = await boqRoute(request(`/api/projects/${PROJECT_B}/boq`, cookiePm), { params: Promise.resolve({ id: PROJECT_B }) });
    expect(boqB.status).toBe(403);
    expect(await codeOf(boqB)).toBe("FORBIDDEN");

    const amendmentsA = await amendmentsRoute(request(`/api/projects/${PROJECT_A}/amendments`, cookiePm), { params: Promise.resolve({ id: PROJECT_A }) });
    expect(amendmentsA.status).toBe(200);
    const amendmentsB = await amendmentsRoute(request(`/api/projects/${PROJECT_B}/amendments`, cookiePm), { params: Promise.resolve({ id: PROJECT_B }) });
    expect(amendmentsB.status).toBe(403);
    expect(await codeOf(amendmentsB)).toBe("FORBIDDEN");

    const profitabilityA = await profitabilityRoute(request(`/api/projects/${PROJECT_A}/profitability`, cookiePm), { params: Promise.resolve({ id: PROJECT_A }) });
    expect(profitabilityA.status).toBe(200);
    const profitabilityB = await profitabilityRoute(request(`/api/projects/${PROJECT_B}/profitability`, cookiePm), { params: Promise.resolve({ id: PROJECT_B }) });
    expect(profitabilityB.status).toBe(403);
    expect(await codeOf(profitabilityB)).toBe("FORBIDDEN");
  });

  it("projektna lista, sažeci i CSV koriste samo dodijeljene projekte; COMPANY i računovodstvo ostaju nepromijenjeni", async () => {
    const pmProjects = await projectsRoute(request("/api/projects", cookiePm));
    const pmBody = await pmProjects.json() as ApiEnvelope<{ projects: Array<{ id: string }> }>;
    expect(pmBody.success && pmBody.data.projects.map((project) => project.id)).toEqual([PROJECT_A]);

    const summary = await projectFinancialSummaries(app, companyId(COMPANY), [PROJECT_A, PROJECT_B], {
      scope: "PROJECTS", projectIds: [PROJECT_A],
    });
    expect([...summary.keys()]).toEqual([PROJECT_A]);

    const csv = await exportProjectsRoute(request("/api/projects/export", cookiePm));
    expect(csv.status).toBe(200);
    const csvText = await csv.text();
    expect(csvText).toContain("M06-A");
    expect(csvText).not.toContain("M06-B");

    for (const cookie of [cookieOwner, cookieAdmin, cookieAccountant]) {
      const all = await listCostsRoute(request("/api/costs", cookie));
      expect(all.status).toBe(200);
      const body = await all.json() as ApiEnvelope<{ entries: Array<{ project_id: string }>; totals: { posted: string } }>;
      expect(body.success && body.data.entries.map((entry) => entry.project_id).sort()).toEqual([PROJECT_A, PROJECT_B].sort());
      expect(body.success && body.data.totals.posted).toBe("30.00");
      const pending = await pendingManualCostsRoute(request("/api/costs/manual", cookie));
      expect(pending.status).toBe(200);
      const pendingBody = await pending.json() as ApiEnvelope<{ requests: Array<{ project_id: string }> }>;
      expect(pendingBody.success && pendingBody.data.requests.map((entry) => entry.project_id).sort())
        .toEqual([PROJECT_A, PROJECT_B].sort());
      const companyReads = [
        () => projectCostsRoute(request(`/api/projects/${PROJECT_B}/costs`, cookie), { params: Promise.resolve({ id: PROJECT_B }) }),
        () => budgetRoute(request(`/api/projects/${PROJECT_B}/budget`, cookie), { params: Promise.resolve({ id: PROJECT_B }) }),
        () => boqRoute(request(`/api/projects/${PROJECT_B}/boq`, cookie), { params: Promise.resolve({ id: PROJECT_B }) }),
        () => amendmentsRoute(request(`/api/projects/${PROJECT_B}/amendments`, cookie), { params: Promise.resolve({ id: PROJECT_B }) }),
        () => profitabilityRoute(request(`/api/projects/${PROJECT_B}/profitability`, cookie), { params: Promise.resolve({ id: PROJECT_B }) }),
      ];
      for (const read of companyReads) expect((await read()).status).toBe(200);
    }

    const foreignReads = [
      () => projectCostsRoute(request(`/api/projects/${PROJECT_OTHER}/costs`, cookiePm), { params: Promise.resolve({ id: PROJECT_OTHER }) }),
      () => budgetRoute(request(`/api/projects/${PROJECT_OTHER}/budget`, cookiePm), { params: Promise.resolve({ id: PROJECT_OTHER }) }),
      () => boqRoute(request(`/api/projects/${PROJECT_OTHER}/boq`, cookiePm), { params: Promise.resolve({ id: PROJECT_OTHER }) }),
      () => amendmentsRoute(request(`/api/projects/${PROJECT_OTHER}/amendments`, cookiePm), { params: Promise.resolve({ id: PROJECT_OTHER }) }),
      () => profitabilityRoute(request(`/api/projects/${PROJECT_OTHER}/profitability`, cookiePm), { params: Promise.resolve({ id: PROJECT_OTHER }) }),
    ];
    for (const read of foreignReads) {
      const response = await read();
      expect(response.status).toBe(404);
      expect(await codeOf(response)).toBe("NOT_FOUND");
    }
    expect((await listCostsRoute(request("/api/costs"))).status).toBe(401);
    expect((await pendingManualCostsRoute(request("/api/costs/manual"))).status).toBe(401);
    expect((await projectCostsRoute(request(`/api/projects/${PROJECT_A}/costs`), { params: Promise.resolve({ id: PROJECT_A }) })).status).toBe(401);
    expect((await budgetRoute(request(`/api/projects/${PROJECT_A}/budget`), { params: Promise.resolve({ id: PROJECT_A }) })).status).toBe(401);
    expect((await boqRoute(request(`/api/projects/${PROJECT_A}/boq`), { params: Promise.resolve({ id: PROJECT_A }) })).status).toBe(401);
    expect((await amendmentsRoute(request(`/api/projects/${PROJECT_A}/amendments`), { params: Promise.resolve({ id: PROJECT_A }) })).status).toBe(401);
    expect((await profitabilityRoute(request(`/api/projects/${PROJECT_A}/profitability`), { params: Promise.resolve({ id: PROJECT_A }) })).status).toBe(401);
  });

  it("opseg PROJECTS obuhvata detalj, faze, dodjele, zadatke i komentare; upravljačke rute čuvaju RBAC", async () => {
    const projectA = await getProjectRoute(request(`/api/projects/${PROJECT_A}`, cookiePm), { params: Promise.resolve({ id: PROJECT_A }) });
    expect(projectA.status).toBe(200);
    const projectB = await getProjectRoute(request(`/api/projects/${PROJECT_B}`, cookiePm), { params: Promise.resolve({ id: PROJECT_B }) });
    expect(projectB.status).toBe(403);
    expect(await codeOf(projectB)).toBe("FORBIDDEN");
    const foreignProject = await getProjectRoute(request(`/api/projects/${PROJECT_OTHER}`, cookiePm), { params: Promise.resolve({ id: PROJECT_OTHER }) });
    expect(foreignProject.status).toBe(404);
    expect(await codeOf(foreignProject)).toBe("NOT_FOUND");

    const phasesA = await phasesRoute(request(`/api/projects/${PROJECT_A}/phases`, cookiePm), { params: Promise.resolve({ id: PROJECT_A }) });
    expect(phasesA.status).toBe(200);
    const phasesABody = await phasesA.json() as ApiEnvelope<{ phases: Array<{ id: string }> }>;
    expect(phasesABody.success && phasesABody.data.phases.map((phase) => phase.id)).toContain(PHASE_A);
    const phasesB = await phasesRoute(request(`/api/projects/${PROJECT_B}/phases`, cookiePm), { params: Promise.resolve({ id: PROJECT_B }) });
    expect(phasesB.status).toBe(403);
    expect(await codeOf(phasesB)).toBe("FORBIDDEN");
    const foreignPhases = await phasesRoute(request(`/api/projects/${PROJECT_OTHER}/phases`, cookiePm), { params: Promise.resolve({ id: PROJECT_OTHER }) });
    expect(foreignPhases.status).toBe(404);
    expect(await codeOf(foreignPhases)).toBe("NOT_FOUND");

    expect((await listAssignmentsRoute(request(`/api/projects/${PROJECT_A}/assignments`, cookiePm), { params: Promise.resolve({ id: PROJECT_A }) })).status).toBe(200);
    const deniedAssignments = await listAssignmentsRoute(request(`/api/projects/${PROJECT_B}/assignments`, cookiePm), { params: Promise.resolve({ id: PROJECT_B }) });
    expect(deniedAssignments.status).toBe(404);
    expect(await codeOf(deniedAssignments)).toBe("NOT_FOUND");
    const scopedOverrides = await overrideRequestsRoute(request(`/api/projects/${PROJECT_B}/override-requests`, cookiePm), { params: Promise.resolve({ id: PROJECT_B }) });
    expect(scopedOverrides.status).toBe(200);
    const scopedOverridesBody = await scopedOverrides.json() as ApiEnvelope<{ requests: unknown[] }>;
    expect(scopedOverridesBody.success && scopedOverridesBody.data.requests).toEqual([]);

    const tasksB = await listTasksRoute(request(`/api/tasks?projectId=${PROJECT_B}`, cookiePm));
    expect(tasksB.status).toBe(200);
    const tasksBBody = await tasksB.json() as ApiEnvelope<{ tasks: Array<{ id: string }> }>;
    expect(tasksBBody.success && tasksBBody.data.tasks).toEqual([]);
    await admin.query(
      `INSERT INTO public.task_comments (id, company_id, task_id, author_id, body)
       VALUES ($1,$2,$3,$4,$5)`,
      [`tcm_m06_b_${RUN}`, COMPANY, TASK_B, OWNER, "Testni komentar projekta B"],
    );
    const commentsB = await listTaskCommentsRoute(request(`/api/tasks/${TASK_B}/comments`, cookiePm), { params: Promise.resolve({ id: TASK_B }) });
    const commentsBBody = await commentsB.clone().json() as ApiEnvelope<{ comments: Array<{ body: string }> }>;
    console.info(`[M06-F002] GET /api/tasks/${TASK_B}/comments: status=${commentsB.status}; body=${JSON.stringify(commentsBBody)}`);
    expect(commentsBBody.success ? commentsBBody.data.comments : []).toEqual([]);
    expect(commentsB.status).toBe(404);
    expect(await codeOf(commentsB)).toBe("NOT_FOUND");

    for (const cookie of [cookieOwner, cookieAdmin, cookieAccountant]) {
      expect((await getProjectRoute(request(`/api/projects/${PROJECT_B}`, cookie), { params: Promise.resolve({ id: PROJECT_B }) })).status).toBe(200);
      expect((await phasesRoute(request(`/api/projects/${PROJECT_B}/phases`, cookie), { params: Promise.resolve({ id: PROJECT_B }) })).status).toBe(200);
      expect((await listAssignmentsRoute(request(`/api/projects/${PROJECT_B}/assignments`, cookie), { params: Promise.resolve({ id: PROJECT_B }) })).status).toBe(200);
    }

    const projectBefore = await admin.query<{ name: string }>("SELECT name FROM public.projects WHERE company_id=$1 AND id=$2", [COMPANY, PROJECT_B]);
    const phaseCountBefore = await admin.query<{ n: string }>("SELECT count(*)::text AS n FROM public.project_phases WHERE company_id=$1 AND project_id=$2", [COMPANY, PROJECT_B]);
    const deniedProjectUpdate = await updateProjectRoute(
      request(`/api/projects/${PROJECT_B}`, cookiePm, "PATCH", { name: "Neovlaštena promjena" }),
      { params: Promise.resolve({ id: PROJECT_B }) },
    );
    expect(deniedProjectUpdate.status).toBe(403);
    const deniedPhaseCreate = await createPhaseRoute(
      request(`/api/projects/${PROJECT_B}/phases`, cookiePm, "POST", { code: "PM-X", name: "Neovlaštena faza", weight: 1 }),
      { params: Promise.resolve({ id: PROJECT_B }) },
    );
    expect(deniedPhaseCreate.status).toBe(403);
    const deniedPhaseUpdate = await updatePhaseRoute(
      request(`/api/projects/${PROJECT_B}/phases`, cookiePm, "PATCH", { id: PHASE_B, name: "Neovlaštena izmjena" }),
      { params: Promise.resolve({ id: PROJECT_B }) },
    );
    expect(deniedPhaseUpdate.status).toBe(403);
    const projectAfter = await admin.query<{ name: string }>("SELECT name FROM public.projects WHERE company_id=$1 AND id=$2", [COMPANY, PROJECT_B]);
    const phaseCountAfter = await admin.query<{ n: string }>("SELECT count(*)::text AS n FROM public.project_phases WHERE company_id=$1 AND project_id=$2", [COMPANY, PROJECT_B]);
    expect(projectAfter.rows[0]?.name).toBe(projectBefore.rows[0]?.name);
    expect(phaseCountAfter.rows[0]?.n).toBe(phaseCountBefore.rows[0]?.n);

    const ownerPhase = await createPhaseRoute(
      request(`/api/projects/${PROJECT_B}/phases`, cookieOwner, "POST", { code: `OWN-${RUN.slice(-8)}`, name: "Faza vlasnika", weight: 1 }),
      { params: Promise.resolve({ id: PROJECT_B }) },
    );
    expect(ownerPhase.status).toBe(200);
    const ownerPhaseBody = await ownerPhase.json() as ApiEnvelope<{ phases: Array<{ id: string; code: string }> }>;
    const createdOwnerPhase = ownerPhaseBody.success
      ? ownerPhaseBody.data.phases.find((phase) => phase.code === `OWN-${RUN.slice(-8)}`)
      : undefined;
    expect(createdOwnerPhase).toBeDefined();
    const adminPhaseUpdate = await updatePhaseRoute(
      request(`/api/projects/${PROJECT_B}/phases`, cookieAdmin, "PATCH", { id: createdOwnerPhase!.id, name: "Faza administratora" }),
      { params: Promise.resolve({ id: PROJECT_B }) },
    );
    expect(adminPhaseUpdate.status).toBe(200);

    expect((await getProjectRoute(request(`/api/projects/${PROJECT_A}`), { params: Promise.resolve({ id: PROJECT_A }) })).status).toBe(401);
    expect((await phasesRoute(request(`/api/projects/${PROJECT_A}/phases`), { params: Promise.resolve({ id: PROJECT_A }) })).status).toBe(401);
    expect((await listAssignmentsRoute(request(`/api/projects/${PROJECT_A}/assignments`), { params: Promise.resolve({ id: PROJECT_A }) })).status).toBe(401);
  });

  it("PROJECTS van opsega: budžet POST i storno odbijeni bez nuspojava", async () => {
    const budgetBefore = await admin.query<{ n: string }>(
      "SELECT count(*)::text AS n FROM public.project_budget_lines WHERE company_id=$1 AND project_id=$2",
      [COMPANY, PROJECT_B],
    );
    const budgetAuditBefore = await admin.query<{ n: string }>(
      "SELECT count(*)::text AS n FROM public.audit_events WHERE company_id=$1 AND action='project.budget_revised' AND entity_id=$2",
      [COMPANY, PROJECT_B],
    );
    const budgetNotificationsBefore = await admin.query<{ n: string }>(
      "SELECT count(*)::text AS n FROM public.notifications WHERE company_id=$1",
      [COMPANY],
    );
    const deniedBudget = await reviseBudgetRoute(
      request(`/api/projects/${PROJECT_B}/budget`, cookiePm, "POST", {
        validFrom: businessDate,
        lines: [{ categoryId, amount: "5.00" }],
      }),
      { params: Promise.resolve({ id: PROJECT_B }) },
    );
    expect(deniedBudget.status).toBe(403);
    expect(await codeOf(deniedBudget)).toBe("FORBIDDEN");
    const budgetAfter = await admin.query<{ n: string }>(
      "SELECT count(*)::text AS n FROM public.project_budget_lines WHERE company_id=$1 AND project_id=$2",
      [COMPANY, PROJECT_B],
    );
    const budgetAuditAfter = await admin.query<{ n: string }>(
      "SELECT count(*)::text AS n FROM public.audit_events WHERE company_id=$1 AND action='project.budget_revised' AND entity_id=$2",
      [COMPANY, PROJECT_B],
    );
    const budgetNotificationsAfter = await admin.query<{ n: string }>(
      "SELECT count(*)::text AS n FROM public.notifications WHERE company_id=$1",
      [COMPANY],
    );
    expect(budgetAfter.rows[0]?.n).toBe(budgetBefore.rows[0]?.n);
    expect(budgetAuditAfter.rows[0]?.n).toBe(budgetAuditBefore.rows[0]?.n);
    expect(budgetNotificationsAfter.rows[0]?.n).toBe(budgetNotificationsBefore.rows[0]?.n);

    const costB = await admin.query<{ id: string; status: string }>(
      "SELECT id, status FROM public.cost_entries WHERE company_id=$1 AND project_id=$2 ORDER BY id LIMIT 1",
      [COMPANY, PROJECT_B],
    );
    const ledgerBefore = await admin.query<{ n: string }>(
      "SELECT count(*)::text AS n FROM public.cost_entries WHERE company_id=$1 AND project_id=$2",
      [COMPANY, PROJECT_B],
    );
    const reversalAuditBefore = await admin.query<{ n: string }>(
      "SELECT count(*)::text AS n FROM public.audit_events WHERE company_id=$1 AND action='project.cost_reversed' AND entity_id=$2",
      [COMPANY, costB.rows[0]!.id],
    );
    const reversalNotificationsBefore = await admin.query<{ n: string }>(
      "SELECT count(*)::text AS n FROM public.notifications WHERE company_id=$1",
      [COMPANY],
    );
    const deniedReverse = await reverseCostRoute(
      request(`/api/costs/${costB.rows[0]!.id}/reverse`, cookiePm, "POST", { reason: "Storno van dodijeljenog opsega" }),
      { params: Promise.resolve({ id: costB.rows[0]!.id }) },
    );
    expect(deniedReverse.status).toBe(403);
    expect(await codeOf(deniedReverse)).toBe("FORBIDDEN");
    const ledgerAfter = await admin.query<{ n: string }>(
      "SELECT count(*)::text AS n FROM public.cost_entries WHERE company_id=$1 AND project_id=$2",
      [COMPANY, PROJECT_B],
    );
    const originalAfter = await admin.query<{ status: string; reversed_by: string | null }>(
      "SELECT status, reversed_by FROM public.cost_entries WHERE company_id=$1 AND id=$2",
      [COMPANY, costB.rows[0]!.id],
    );
    const reversalAuditAfter = await admin.query<{ n: string }>(
      "SELECT count(*)::text AS n FROM public.audit_events WHERE company_id=$1 AND action='project.cost_reversed' AND entity_id=$2",
      [COMPANY, costB.rows[0]!.id],
    );
    const reversalNotificationsAfter = await admin.query<{ n: string }>(
      "SELECT count(*)::text AS n FROM public.notifications WHERE company_id=$1",
      [COMPANY],
    );
    expect(ledgerAfter.rows[0]?.n).toBe(ledgerBefore.rows[0]?.n);
    expect(originalAfter.rows[0]).toMatchObject({ status: "POSTED", reversed_by: null });
    expect(reversalAuditAfter.rows[0]?.n).toBe(reversalAuditBefore.rows[0]?.n);
    expect(reversalNotificationsAfter.rows[0]?.n).toBe(reversalNotificationsBefore.rows[0]?.n);

    const allowedBudget = await reviseBudgetRoute(
      request(`/api/projects/${PROJECT_A}/budget`, cookiePm, "POST", {
        validFrom: businessDate,
        lines: [{ categoryId, amount: "5.00" }],
      }),
      { params: Promise.resolve({ id: PROJECT_A }) },
    );
    expect(allowedBudget.status).toBe(200);
    const allowedBudgetBody = await allowedBudget.json() as ApiEnvelope<{ revision: number }>;
    expect(allowedBudgetBody.success && allowedBudgetBody.data.revision).toBe(2);

    for (const cookie of [cookieOwner, cookieAdmin]) {
      const companyBudget = await reviseBudgetRoute(
        request(`/api/projects/${PROJECT_B}/budget`, cookie, "POST", {
          validFrom: businessDate,
          lines: [{ categoryId, amount: "3.00" }],
        }),
        { params: Promise.resolve({ id: PROJECT_B }) },
      );
      expect(companyBudget.status).toBe(200);
    }

    const costA = await admin.query<{ id: string }>(
      "SELECT id FROM public.cost_entries WHERE company_id=$1 AND project_id=$2 ORDER BY id LIMIT 1",
      [COMPANY, PROJECT_A],
    );
    const allowedReverse = await reverseCostRoute(
      request(`/api/costs/${costA.rows[0]!.id}/reverse`, cookiePm, "POST", { reason: "Ispravka dodijeljenog projekta" }),
      { params: Promise.resolve({ id: costA.rows[0]!.id }) },
    );
    expect(allowedReverse.status).toBe(200);
    const allowedReverseBody = await allowedReverse.json() as ApiEnvelope<{ outcome: string }>;
    expect(allowedReverseBody.success && allowedReverseBody.data.outcome).toBe("OK");
  });

  it("PM PROJECTS: trošak, zadaci i komentari u opsegu; odbijanja bez nuspojava", async () => {
    const manualInput = (projectId: string) => ({
      clientGeneratedId: randomUUID(),
      projectId,
      categoryId,
      occurredOn: businessDate,
      amount: "4.00",
      currencyCode: "BAM",
    });
    const manualBefore = await admin.query<{ n: string }>(
      "SELECT count(*)::text AS n FROM public.manual_cost_requests WHERE company_id=$1 AND project_id=$2",
      [COMPANY, PROJECT_B],
    );
    const manualAuditBefore = await admin.query<{ n: string }>(
      "SELECT count(*)::text AS n FROM public.audit_events WHERE company_id=$1 AND action IN ('manual_cost.requested','project.cost_posted_manual') AND metadata->>'projectId'=$2",
      [COMPANY, PROJECT_B],
    );
    const manualNotificationsBefore = await admin.query<{ n: string }>(
      "SELECT count(*)::text AS n FROM public.notifications WHERE company_id=$1",
      [COMPANY],
    );
    const deniedManual = await manualCostRoute(
      request("/api/costs/manual", cookiePm, "POST", manualInput(PROJECT_B)),
    );
    expect(deniedManual.status).toBe(403);
    expect(await codeOf(deniedManual)).toBe("FORBIDDEN");
    const manualAfter = await admin.query<{ n: string }>(
      "SELECT count(*)::text AS n FROM public.manual_cost_requests WHERE company_id=$1 AND project_id=$2",
      [COMPANY, PROJECT_B],
    );
    const manualAuditAfter = await admin.query<{ n: string }>(
      "SELECT count(*)::text AS n FROM public.audit_events WHERE company_id=$1 AND action IN ('manual_cost.requested','project.cost_posted_manual') AND metadata->>'projectId'=$2",
      [COMPANY, PROJECT_B],
    );
    const manualNotificationsAfter = await admin.query<{ n: string }>(
      "SELECT count(*)::text AS n FROM public.notifications WHERE company_id=$1",
      [COMPANY],
    );
    expect(manualAfter.rows[0]?.n).toBe(manualBefore.rows[0]?.n);
    expect(manualAuditAfter.rows[0]?.n).toBe(manualAuditBefore.rows[0]?.n);
    expect(manualNotificationsAfter.rows[0]?.n).toBe(manualNotificationsBefore.rows[0]?.n);

    const foreignManual = await manualCostRoute(
      request("/api/costs/manual", cookiePm, "POST", manualInput(PROJECT_OTHER)),
    );
    expect(foreignManual.status).toBe(404);
    expect(await codeOf(foreignManual)).toBe("NOT_FOUND");
    const accountantManual = await manualCostRoute(
      request("/api/costs/manual", cookieAccountant, "POST", manualInput(PROJECT_A)),
    );
    expect(accountantManual.status).toBe(403);
    expect(await codeOf(accountantManual)).toBe("FORBIDDEN");

    const allowedManual = await manualCostRoute(
      request("/api/costs/manual", cookiePm, "POST", manualInput(PROJECT_A)),
    );
    expect(allowedManual.status).toBe(200);
    const allowedManualBody = await allowedManual.json() as ApiEnvelope<{ outcome: string }>;
    expect(allowedManualBody.success && allowedManualBody.data.outcome).toBe("OK");

    const taskB = await admin.query<{ status: string }>(
      "SELECT status FROM public.project_tasks WHERE company_id=$1 AND id=$2",
      [COMPANY, TASK_B],
    );
    const commentsBefore = await admin.query<{ n: string }>(
      "SELECT count(*)::text AS n FROM public.task_comments WHERE company_id=$1 AND task_id=$2",
      [COMPANY, TASK_B],
    );
    const taskAuditBefore = await admin.query<{ n: string }>(
      "SELECT count(*)::text AS n FROM public.audit_events WHERE company_id=$1 AND ((action='project.task_updated' AND entity_id=$2) OR (action='project.task_commented' AND metadata->>'taskId'=$2))",
      [COMPANY, TASK_B],
    );
    const taskNotificationsBefore = await admin.query<{ n: string }>(
      "SELECT count(*)::text AS n FROM public.notifications WHERE company_id=$1",
      [COMPANY],
    );
    const deniedTask = await taskRoute(
      request(`/api/tasks/${TASK_B}`, cookiePm, "PATCH", { status: "DONE" }),
      { params: Promise.resolve({ id: TASK_B }) },
    );
    expect(deniedTask.status).toBe(404);
    expect(await codeOf(deniedTask)).toBe("NOT_FOUND");
    const deniedComment = await taskCommentRoute(
      request(`/api/tasks/${TASK_B}/comments`, cookiePm, "POST", { body: "Komentar izvan opsega" }),
      { params: Promise.resolve({ id: TASK_B }) },
    );
    expect(deniedComment.status).toBe(404);
    expect(await codeOf(deniedComment)).toBe("NOT_FOUND");
    const taskBAfter = await admin.query<{ status: string }>(
      "SELECT status FROM public.project_tasks WHERE company_id=$1 AND id=$2",
      [COMPANY, TASK_B],
    );
    const commentsAfter = await admin.query<{ n: string }>(
      "SELECT count(*)::text AS n FROM public.task_comments WHERE company_id=$1 AND task_id=$2",
      [COMPANY, TASK_B],
    );
    const taskAuditAfter = await admin.query<{ n: string }>(
      "SELECT count(*)::text AS n FROM public.audit_events WHERE company_id=$1 AND ((action='project.task_updated' AND entity_id=$2) OR (action='project.task_commented' AND metadata->>'taskId'=$2))",
      [COMPANY, TASK_B],
    );
    const taskNotificationsAfter = await admin.query<{ n: string }>(
      "SELECT count(*)::text AS n FROM public.notifications WHERE company_id=$1",
      [COMPANY],
    );
    expect(taskBAfter.rows[0]?.status).toBe(taskB.rows[0]?.status);
    expect(commentsAfter.rows[0]?.n).toBe(commentsBefore.rows[0]?.n);
    expect(taskAuditAfter.rows[0]?.n).toBe(taskAuditBefore.rows[0]?.n);
    expect(taskNotificationsAfter.rows[0]?.n).toBe(taskNotificationsBefore.rows[0]?.n);

    const allowedTask = await taskRoute(
      request(`/api/tasks/${TASK_A}`, cookiePm, "PATCH", { status: "IN_PROGRESS" }),
      { params: Promise.resolve({ id: TASK_A }) },
    );
    expect(allowedTask.status).toBe(200);
    const allowedComment = await taskCommentRoute(
      request(`/api/tasks/${TASK_A}/comments`, cookiePm, "POST", { body: "Napredak na dodijeljenom projektu" }),
      { params: Promise.resolve({ id: TASK_A }) },
    );
    expect(allowedComment.status).toBe(200);
    const taskAAfter = await admin.query<{ status: string }>(
      "SELECT status FROM public.project_tasks WHERE company_id=$1 AND id=$2",
      [COMPANY, TASK_A],
    );
    const commentsAAfter = await admin.query<{ n: string }>(
      "SELECT count(*)::text AS n FROM public.task_comments WHERE company_id=$1 AND task_id=$2",
      [COMPANY, TASK_A],
    );
    expect(taskAAfter.rows[0]?.status).toBe("IN_PROGRESS");
    expect(commentsAAfter.rows[0]?.n).toBe("1");
  });

  it("dodjela van scopea se odbija bez reda, a dodjela na aktivnom projektu prolazi", async () => {
    const assignmentBBefore = await admin.query<{ n: string }>(
      "SELECT count(*)::text AS n FROM public.project_assignments WHERE company_id=$1 AND project_id=$2",
      [COMPANY, PROJECT_B],
    );
    const assignmentAuditBefore = await admin.query<{ n: string }>(
      "SELECT count(*)::text AS n FROM public.audit_events WHERE company_id=$1 AND action IN ('project.worker_assigned','project.machine_assigned') AND metadata->>'projectId'=$2",
      [COMPANY, PROJECT_B],
    );
    const assignmentNotificationsBefore = await admin.query<{ n: string }>(
      "SELECT count(*)::text AS n FROM public.notifications WHERE company_id=$1",
      [COMPANY],
    );
    const deniedAssignment = await assignmentsRoute(
      request(`/api/projects/${PROJECT_B}/assignments`, cookiePm, "POST", {
        workerId: ASSIGNEE_WORKER,
        fromDate: tomorrow,
      }),
      { params: Promise.resolve({ id: PROJECT_B }) },
    );
    expect(deniedAssignment.status).toBe(403);
    expect(await codeOf(deniedAssignment)).toBe("FORBIDDEN");
    const assignmentBAfter = await admin.query<{ n: string }>(
      "SELECT count(*)::text AS n FROM public.project_assignments WHERE company_id=$1 AND project_id=$2",
      [COMPANY, PROJECT_B],
    );
    const assignmentAuditAfter = await admin.query<{ n: string }>(
      "SELECT count(*)::text AS n FROM public.audit_events WHERE company_id=$1 AND action IN ('project.worker_assigned','project.machine_assigned') AND metadata->>'projectId'=$2",
      [COMPANY, PROJECT_B],
    );
    const assignmentNotificationsAfter = await admin.query<{ n: string }>(
      "SELECT count(*)::text AS n FROM public.notifications WHERE company_id=$1",
      [COMPANY],
    );
    expect(assignmentBAfter.rows[0]?.n).toBe(assignmentBBefore.rows[0]?.n);
    expect(assignmentAuditAfter.rows[0]?.n).toBe(assignmentAuditBefore.rows[0]?.n);
    expect(assignmentNotificationsAfter.rows[0]?.n).toBe(assignmentNotificationsBefore.rows[0]?.n);

    await admin.query(
      "UPDATE public.project_assignments SET to_date=$3::date WHERE company_id=$1 AND id=$2",
      [COMPANY, `pas_m06_assignee_${RUN}`, businessDate],
    );
    const assigneeBefore = await admin.query<{ n: string }>(
      "SELECT count(*)::text AS n FROM public.project_assignments WHERE company_id=$1 AND project_id=$2 AND worker_id=$3",
      [COMPANY, PROJECT_A, ASSIGNEE_WORKER],
    );
    const allowedAssignment = await assignmentsRoute(
      request(`/api/projects/${PROJECT_A}/assignments`, cookiePm, "POST", {
        workerId: ASSIGNEE_WORKER,
        fromDate: tomorrow,
      }),
      { params: Promise.resolve({ id: PROJECT_A }) },
    );
    expect(allowedAssignment.status).toBe(200);
    const assigneeAfter = await admin.query<{ n: string }>(
      "SELECT count(*)::text AS n FROM public.project_assignments WHERE company_id=$1 AND project_id=$2 AND worker_id=$3",
      [COMPANY, PROJECT_A, ASSIGNEE_WORKER],
    );
    expect(Number(assigneeAfter.rows[0]?.n)).toBe(Number(assigneeBefore.rows[0]?.n) + 1);
  });
});
