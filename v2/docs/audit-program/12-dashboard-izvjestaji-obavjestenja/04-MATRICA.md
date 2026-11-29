# M12 — Matrica dokaza

**Statusi:** `COVERED` znači da je testni anker prisutan, ne da je izvršen/prošao. Sve navedene testove samo sam pročitao. Role su iz `v2/packages/db/src/schema.generated.ts`; mobilna aplikacija nije u opsegu web audita.

| ID | Tip | Entitet/akcija | Rola | Stanje | Očekivano | Kod greške | Sloj | Test | Status |
|---|---|---|---|---|---|---|---|---|---|
| M12-001 | DOZVOLA | Dashboard akcije | OWNER | `COMPANY` | Vratiti samo OWNER kartice i nenulte brojače | - | DB | v2/apps/web/src/server/data-health.integration.test.ts:82-105 | COVERED |
| M12-002 | DOZVOLA | Dashboard akcije | ADMIN | `COMPANY` | Ista dozvoljena akcija kao OWNER | - | DB | - | NOT_IMPLEMENTED |
| M12-003 | DOZVOLA | Dashboard akcije | PROJECT_MANAGER | Dodjele p1 | Vratiti samo PM kartice za dodijeljene projekte | - | DB | v2/apps/web/src/server/data-health.integration.test.ts:82-109 | COVERED |
| M12-004 | DOZVOLA | Dashboard akcije | SITE_SUPERVISOR | Dodjele p1 | Vratiti samo SITE kartice za dodijeljene projekte | - | DB | v2/apps/web/src/server/data-health.integration.test.ts:82-105 | COVERED |
| M12-005 | DOZVOLA | Dashboard akcije | ACCOUNTANT | `COMPANY` | Vratiti ACCOUNTANT kartice | - | DB | v2/apps/web/src/server/data-health.integration.test.ts:82-105 | COVERED |
| M12-006 | DOZVOLA | Dashboard akcije | MECHANIC | `SELF` | Vratiti vlastite naloge/servisne akcije | - | DB | v2/apps/web/src/server/data-health.integration.test.ts:82-105 | COVERED |
| M12-007 | DOZVOLA | Dashboard akcije | WORKER | Firma korisnika | Ne vraćati akcije | - | DB | v2/apps/web/src/server/data-health.integration.test.ts:106,130 | COVERED |
| M12-008 | DOZVOLA | Dashboard akcije | DRIVER | Firma korisnika | Ne vraćati akcije | FORBIDDEN | DB | - | NOT_IMPLEMENTED |
| M12-009 | DOZVOLA | Dashboard akcije | MACHINE_OPERATOR | Firma korisnika | Ne vraćati akcije | FORBIDDEN | DB | - | NOT_IMPLEMENTED |
| M12-010 | DOZVOLA | `GET /api/dashboard` | neprijavljen | Bez sesije | Odbiti prije čitanja podataka | UNAUTHENTICATED | API | - | NOT_IMPLEMENTED |
| M12-011 | DOZVOLA | Lista dashboard akcija | druga firma | Firma A pod sesijom B | Ne vratiti broj ni redove firme A | - | DB | v2/apps/web/src/server/data-health.integration.test.ts:111-140 | COVERED |
| M12-012 | PRELAZ | Count ↔ action list | PROJECT_MANAGER | `PROJECTS` p1, 101+ redova | Count i paginirana lista imaju isti opseg; bez duplikata | - | DB | v2/apps/web/src/server/data-health.integration.test.ts:111-140 | COVERED |
| M12-013 | DOZVOLA | `expiring_guarantees` count/list | OWNER | `COMPANY` i `PROJECTS` | Potvrditi globalni prikaz; u `PROJECTS` ne otkriti druge projekte | - | API+DB | - | NOT_IMPLEMENTED |
| M12-014 | DOZVOLA | `/api/dashboard/risky-projects` | OWNER | `COMPANY` | Prikazati dozvoljene aktivne rizične projekte | - | API+DB | - | NOT_IMPLEMENTED |
| M12-015 | DOZVOLA | `/api/dashboard/risky-projects` | PROJECT_MANAGER | `PROJECTS` p1; rizični red p2 | Filtrirati p2 i sakriti njegove KPI-je | - | API+DB | - | NOT_IMPLEMENTED |
| M12-016 | DOZVOLA | `/api/dashboard/risky-projects` | ACCOUNTANT | `COMPANY`/`PROJECTS` | Pristup i finansijski opseg prema vlasničkoj odluci | - | API+DB | - | NOT_IMPLEMENTED |
| M12-017 | DOZVOLA | `/api/dashboard/risky-projects` | WORKER | Firma korisnika | Odbiti pristup KPI-ju | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M12-018 | DOZVOLA | `/api/dashboard/risky-projects` | neprijavljen | Bez sesije | Odbiti prije upita | UNAUTHENTICATED | API | - | NOT_IMPLEMENTED |
| M12-019 | DOZVOLA | `data_health` panel | OWNER | Firma A i B | Vratiti samo šest kategorija firme iz konteksta | - | DB | v2/apps/web/src/server/data-health.integration.test.ts:56-69 | COVERED |
| M12-020 | DOZVOLA | `data_health` panel | ADMIN | `users.manage` | Dozvoliti OWNER/ADMIN panel | - | API | - | NOT_IMPLEMENTED |
| M12-021 | DOZVOLA | `data_health` panel | PROJECT_MANAGER | Firma korisnika | Odbiti pregled panela | - | DB | v2/apps/web/src/server/data-health.integration.test.ts:142-148 | COVERED |
| M12-022 | DOZVOLA | `reports.view` + `export.data` | OWNER | PDF/XLSX | Dozvoliti format i dozvole izvora | - | API | v2/apps/web/src/server/hours-export.integration.test.ts:136-166 | COVERED |
| M12-023 | DOZVOLA | `reports.view` + `export.data` | ADMIN | PDF/XLSX | Dozvoliti prema matrici dozvola | - | API | - | NOT_IMPLEMENTED |
| M12-024 | DOZVOLA | Report job kreiranje | PROJECT_MANAGER | `PROJECTS` p1 | Dozvoliti samo odabrani projekat | - | DB | v2/apps/web/src/server/report-job-read.integration.test.ts:72-89 | COVERED |
| M12-025 | DOZVOLA | `reports.view` + `export.data` | SITE_SUPERVISOR | Firma korisnika | Odbiti izvještajni izvoz | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M12-026 | DOZVOLA | `reports.view` + `export.data` | MECHANIC | Firma korisnika | Odbiti izvještajni izvoz | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M12-027 | DOZVOLA | `reports.view` + `export.data` | ACCOUNTANT | `COMPANY`/`PROJECTS` | Dozvoliti prema matrici i opsegu | - | API | - | NOT_IMPLEMENTED |
| M12-028 | DOZVOLA | Report job kreiranje | WORKER | Firma korisnika | Odbiti bez `export.data` | FORBIDDEN | API | v2/apps/web/src/server/report-job-read.integration.test.ts:108-114 | COVERED |
| M12-029 | DOZVOLA | `reports.view` + `export.data` | DRIVER | Firma korisnika | Odbiti izvještajni izvoz | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M12-030 | DOZVOLA | `reports.view` + `export.data` | MACHINE_OPERATOR | Firma korisnika | Odbiti izvještajni izvoz | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M12-031 | DOZVOLA | Report job/download API | druga firma | Job firme A, sesija B | Ne vratiti status ni download link | NOT_FOUND | API+DB | v2/apps/web/src/server/report-job-read.integration.test.ts:87-89; v2/apps/web/src/server/report-job-execution.integration.test.ts:115-126 | COVERED |
| M12-032 | PRELAZ | Report job | PROJECT_MANAGER | p1 dodijeljen pa opozvan | Worker/preuzimanje ponovo provjeravaju članstvo i dodjelu | - | DB | v2/apps/web/src/server/report-job-read.integration.test.ts:90-106; v2/apps/web/src/server/report-job-execution.integration.test.ts:138-153 | COVERED |
| M12-033 | PRELAZ | Report job | OWNER | Adapter ne uspije | Ne postaviti `DONE`, ne izdati prilog ni success obavještenje | - | API+DB | v2/apps/web/src/server/report-job-execution.integration.test.ts:155-168 | COVERED |
| M12-034 | PRELAZ | Sedam izvještaja × PDF/XLSX | OWNER | Važeći period/filter | Vratiti valjan fajl za svih sedam ključeva | - | API | v2/apps/web/src/server/hours-export.integration.test.ts:153-166 | COVERED |
| M12-035 | VEZA | `WORK_HOURS` export ↔ izvorišni redovi | PROJECT_MANAGER | `PROJECTS` p1 | Isti redovi/filteri kao CSV; ne širiti opseg | - | API+DB | v2/apps/web/src/server/hours-export.integration.test.ts:180-202 | COVERED |
| M12-036 | UNOS | Report filteri | OWNER | Nevažeći datum/format/ključ | Odbiti prije generisanja | VALIDATION_FAILED | API | v2/apps/web/src/server/hours-export.integration.test.ts:136-151 | COVERED |
| M12-037 | PRELAZ | Mjesečni izvještaj | OWNER | SMTP nije podešen; retry | `BLOCKED_NO_PROVIDER`, in-app ostaje; ponovni prolaz ne duplira | - | API+DB | v2/apps/worker/src/company-ids.integration.test.ts:82-108 | COVERED |
| M12-038 | PRELAZ | `notify()` deduplikacija | WORKER | Isti `dedupe_key` dvaput | Jedan obavještajni red i jedna in-app isporuka | - | DB | v2/apps/web/src/server/notification.integration.test.ts:61-98 | COVERED |
| M12-039 | UNOS | `notify()` primalac/`href` | WORKER | Nedostaje primalac ili `href` nije interni | Odbiti obavještenje | VALIDATION_FAILED | API+DB | v2/apps/web/src/server/notification.integration.test.ts:99-116 | COVERED |
| M12-040 | DOZVOLA | `role_target` inbox/read | SITE_SUPERVISOR | Ciljana rola | Rola vidi poruku; druga rola je ne čita/ne označava | - | DB | v2/apps/web/src/server/notification.integration.test.ts:118-153 | COVERED |
| M12-041 | DOZVOLA | Inbox i nepročitano | druga firma | Obavještenje firme A | Lista i broj nepročitanih su prazni | - | DB | v2/apps/web/src/server/notification.integration.test.ts:155-159 | COVERED |
| M12-042 | PRELAZ | Dostava emaila | WORKER | SMTP nije konfigurisan | Email `BLOCKED_NO_PROVIDER`; in-app ne nestaje | - | API+DB | v2/apps/web/src/server/notification.integration.test.ts:161-189 | COVERED |
| M12-043 | PRELAZ | Retencija obavještenja | OWNER | Pročitano 90 d, nepročitano 1 g, CRITICAL 2 g | Purge primjenjuje svaki rok | - | DB | v2/apps/web/src/server/notification.integration.test.ts:191-216 | COVERED |
| M12-044 | DOZVOLA | `/api/notifications` list/read | neprijavljen | Bez sesije | Odbiti prije pristupa podacima | UNAUTHENTICATED | API | - | NOT_IMPLEMENTED |
| M12-045 | DOZVOLA | `GET /api/search` | neprijavljen | Bez sesije | Odbiti prije baze | UNAUTHENTICATED | API | v2/apps/web/src/app/api/search/route.test.ts:21-28 | COVERED |
| M12-046 | UNOS | `GET /api/search?q=` | OWNER | Prazan/dug/NUL upit | Odbiti prije pretrage | VALIDATION_FAILED | API | v2/apps/web/src/app/api/search/route.test.ts:28-34 | COVERED |
| M12-047 | DOZVOLA | Globalna pretraga | PROJECT_MANAGER | `PROJECTS` p1; p2/tuđa firma | Vratiti samo dozvoljene tipove, projekat i `href` | - | DB | v2/apps/web/src/server/data-health.integration.test.ts:273-318 | COVERED |
| M12-048 | DOZVOLA | Health reda | OWNER | Bez pristupa payloadu | Prikazati broj/stanje poslova, ne payload | - | API+DB | v2/apps/worker/src/company-ids.integration.test.ts:121-137 | COVERED |
| M12-049 | PRELAZ | `reminders.scan` tenant kontekst | WORKER | Firma A i B, zaseban prolaz | Skenirati jednu firmu po prolazu u njenom kontekstu | - | DB | v2/apps/worker/src/company-ids.integration.test.ts:140-145 | COVERED |
| M12-050 | PRELAZ | `reminders.scan` HSE mjere/garancije | WORKER | Dospjelo, riješeno, retry | Jedna deduplicirana poruka po izvoru i roku | - | API+DB | - | NOT_IMPLEMENTED |
| M12-051 | PRELAZ | `budget.thresholds` | WORKER | 80/100% prag; ponovljeni scan | Obavijest na prag, bez duplikata pri retryju | - | DB | v2/apps/worker/src/jobs.test.ts:189-232 | COVERED |
| M12-052 | PRELAZ | `rollup.nightly` | WORKER | Isti period i retry | Zamijeniti agregat bez dupliranja | - | DB | v2/apps/worker/src/company-ids.integration.test.ts:73-87 | COVERED |
| M12-053 | PRELAZ | `attachments.purge` | WORKER | Objekat privremeno nedostupan | Retry ostavlja zapis pending; uspjeh označi deleted | - | API+DB | v2/apps/worker/src/company-ids.integration.test.ts:88-107 | COVERED |
| M12-054 | DOZVOLA | `payroll.hours.export` | ACCOUNTANT | Važeći period | Dozvoliti CSV sati | - | API | v2/apps/web/src/server/hours-export.integration.test.ts:126-134 | COVERED |
| M12-055 | DOZVOLA | `payroll.hours.export` | WORKER | Firma korisnika | Odbiti izvoz | FORBIDDEN | API | v2/apps/web/src/server/hours-export.integration.test.ts:203-211 | COVERED |
| M12-056 | VEZA | Projektnog troška PDF/XLSX ↔ M6 ledger | PROJECT_MANAGER | `PROJECTS` p1 | Čitati isti `cost_entries` izvor bez širenja opsega | - | API+DB | v2/apps/web/src/server/data-health.integration.test.ts:196-212 | COVERED |
| M12-057 | DOZVOLA | Dashboard rizika / action list | PROJECT_MANAGER | `COMPANY` sesija; dodjele p1 | Tumačiti scope globalne tender deadline kartice prema odluci | - | API+DB | - | NOT_IMPLEMENTED |
