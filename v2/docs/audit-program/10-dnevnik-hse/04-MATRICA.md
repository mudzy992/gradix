# M10 — Matrica dokaza

**Snimak:** 2026-11-27 · `COVERED` znači da ciljani test postoji u repou, ne da je pokrenut ili prošao. Role su ciljni ugovor iz speca §3; odstupanja su u M10-F005.

| ID | Tip | Entitet/akcija | Rola | Stanje | Očekivano | Kod greške | Sloj | Test | Status |
|---|---|---|---|---|---|---|---|---|---|
| M10-001 | DOZVOLA | `diary.view` | OWNER | Ista firma | Dozvoliti čitanje; scope firme | - | API | - | NOT_IMPLEMENTED |
| M10-002 | DOZVOLA | `diary.view` | ADMIN | Ista firma | Dozvoliti čitanje; scope firme | - | API | - | NOT_IMPLEMENTED |
| M10-003 | DOZVOLA | `diary.view` | PROJECT_MANAGER | Projekat dodijeljen | Dozvoliti samo PROJECTS opseg | - | API+DB | - | NOT_IMPLEMENTED |
| M10-004 | DOZVOLA | `diary.view` | SITE_SUPERVISOR | PROJECTS/SELF | Dozvoliti samo dodijeljeni opseg | - | API+DB | v2/apps/web/src/server/f9-diary-hse.integration.test.ts: it("PROJECTS i SELF scope se provode na listi, kreiranju, detalju, PDF-u i svim izmjenama") | COVERED |
| M10-005 | DOZVOLA | `diary.view` | WORKER | Ista firma | Odbiti; radnik nema dnevničku dozvolu | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M10-006 | DOZVOLA | `diary.view` | DRIVER | Ista firma | Odbiti pregled dnevnika | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M10-007 | DOZVOLA | `diary.view` | MACHINE_OPERATOR | Ista firma | Odbiti pregled dnevnika | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M10-008 | DOZVOLA | `diary.view` | MECHANIC | Ista firma | Odbiti pregled dnevnika | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M10-009 | DOZVOLA | `diary.view` | ACCOUNTANT | Ista firma | Odbiti po §3; kod trenutno dozvoljava | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M10-010 | DOZVOLA | `diary.manage` | OWNER | Nacrt | Odbiti po §3; kod trenutno dozvoljava | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M10-011 | DOZVOLA | `diary.manage` | ADMIN | Nacrt | Dozvoliti unos/izmjenu | - | API | - | NOT_IMPLEMENTED |
| M10-012 | DOZVOLA | `diary.manage` | PROJECT_MANAGER | Dodijeljeni projekat | Dozvoliti u PROJECTS opsegu | - | API+DB | - | NOT_IMPLEMENTED |
| M10-013 | DOZVOLA | `diary.manage` | SITE_SUPERVISOR | Nacrt | Dozvoliti unos/izmjenu | - | API+DB | v2/apps/web/src/server/f9-diary-hse.integration.test.ts: it("nacrt se mijenja, potpis traži ime, poslije potpisa izmjena je odbijena") | COVERED |
| M10-014 | DOZVOLA | `diary.manage` | WORKER | Nacrt | Odbiti bez izmjene | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M10-015 | DOZVOLA | `diary.manage` | DRIVER | Nacrt | Odbiti bez izmjene | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M10-016 | DOZVOLA | `diary.manage` | MACHINE_OPERATOR | Nacrt | Odbiti bez izmjene | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M10-017 | DOZVOLA | `diary.manage` | MECHANIC | Nacrt | Odbiti bez izmjene | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M10-018 | DOZVOLA | `diary.manage` | ACCOUNTANT | Nacrt | Odbiti bez izmjene | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M10-019 | DOZVOLA | `diary.sign` | OWNER | Nacrt | Odbiti po §3; kod trenutno dozvoljava | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M10-020 | DOZVOLA | `diary.sign` | ADMIN | Nacrt | Odbiti po §3; kod trenutno dozvoljava | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M10-021 | DOZVOLA | `diary.sign` | PROJECT_MANAGER | Nacrt | Odbiti potpis | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M10-022 | DOZVOLA | `diary.sign` | SITE_SUPERVISOR | Nacrt, ime uneseno | Dozvoliti potpis i audit | - | API+DB | v2/apps/web/src/server/f9-diary-hse.integration.test.ts: it("nacrt se mijenja, potpis traži ime, poslije potpisa izmjena je odbijena") | COVERED |
| M10-023 | DOZVOLA | `diary.sign` | WORKER | Nacrt | Odbiti potpis | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M10-024 | DOZVOLA | `diary.sign` | DRIVER | Nacrt | Odbiti potpis | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M10-025 | DOZVOLA | `diary.sign` | MACHINE_OPERATOR | Nacrt | Odbiti potpis | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M10-026 | DOZVOLA | `diary.sign` | MECHANIC | Nacrt | Odbiti potpis | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M10-027 | DOZVOLA | `diary.sign` | ACCOUNTANT | Nacrt | Odbiti potpis | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M10-028 | DOZVOLA | `hse.view` | OWNER | Ista firma | Dozvoliti pregled u scopeu | - | API | - | NOT_IMPLEMENTED |
| M10-029 | DOZVOLA | `hse.view` | ADMIN | Ista firma | Dozvoliti pregled u scopeu | - | API | - | NOT_IMPLEMENTED |
| M10-030 | DOZVOLA | `hse.view` | PROJECT_MANAGER | Dodijeljeni projekat | Dozvoliti samo PROJECTS opseg | - | API+DB | - | NOT_IMPLEMENTED |
| M10-031 | DOZVOLA | `hse.view` | SITE_SUPERVISOR | COMPANY/PROJECTS | Dozvoliti pregled u scopeu | - | API+DB | - | NOT_IMPLEMENTED |
| M10-032 | DOZVOLA | `hse.view` | WORKER | Vlastite prijave | Dozvoliti samo SELF podatke | - | API+DB | v2/apps/web/src/server/f9-sync.integration.test.ts: it("HSE PROJECTS i SELF štite servis, liste, statistiku, mjere i offline push/retry/pull") | COVERED |
| M10-033 | DOZVOLA | `hse.view` | DRIVER | Ista firma | Dozvoliti pregled u dozvoljenom scopeu | - | API | - | NOT_IMPLEMENTED |
| M10-034 | DOZVOLA | `hse.view` | MACHINE_OPERATOR | Ista firma | Dozvoliti pregled u dozvoljenom scopeu | - | API | - | NOT_IMPLEMENTED |
| M10-035 | DOZVOLA | `hse.view` | MECHANIC | Ista firma | Dozvoliti pregled u dozvoljenom scopeu | - | API | - | NOT_IMPLEMENTED |
| M10-036 | DOZVOLA | `hse.view` | ACCOUNTANT | Ista firma | Dozvoliti po §3; kod trenutno odbija | - | API | - | NOT_IMPLEMENTED |
| M10-037 | DOZVOLA | `hse.report` | OWNER | Prijava | Dozvoliti prijavu opasnosti | - | API | - | NOT_IMPLEMENTED |
| M10-038 | DOZVOLA | `hse.report` | ADMIN | Prijava | Dozvoliti prijavu opasnosti | - | API | - | NOT_IMPLEMENTED |
| M10-039 | DOZVOLA | `hse.report` | PROJECT_MANAGER | Prijava | Dozvoliti prijavu opasnosti | - | API | - | NOT_IMPLEMENTED |
| M10-040 | DOZVOLA | `hse.report` | SITE_SUPERVISOR | Prijava s tekstom | Dozvoliti prijavu i evidenciju | - | API+DB | v2/apps/web/src/server/f9-diary-hse.integration.test.ts: it("prijava pravi obavezu HSE_REPORT u istoj transakciji") | COVERED |
| M10-041 | DOZVOLA | `hse.report` | WORKER | Prijava | Dozvoliti i bez uredske role | - | API+DB | v2/apps/web/src/server/f9-sync.integration.test.ts: it("radnik smije prijaviti incident, ali ne pisati dnevnik, mjere ili obuke kroz sync") | COVERED |
| M10-042 | DOZVOLA | `hse.report` | DRIVER | Prijava | Dozvoliti prijavu; čitanje ostaje scoped | - | API+DB | v2/apps/web/src/server/f9-sync.integration.test.ts: it("vozač može prijaviti opasnost i čita samo svoj sync opseg") | COVERED |
| M10-043 | DOZVOLA | `hse.report` | MACHINE_OPERATOR | Prijava | Dozvoliti prijavu opasnosti | - | API | - | NOT_IMPLEMENTED |
| M10-044 | DOZVOLA | `hse.report` | MECHANIC | Prijava | Dozvoliti prijavu opasnosti | - | API | - | NOT_IMPLEMENTED |
| M10-045 | DOZVOLA | `hse.report` | ACCOUNTANT | Prijava | Dozvoliti po §3; kod trenutno odbija | - | API | - | NOT_IMPLEMENTED |
| M10-046 | DOZVOLA | `hse.investigate` | OWNER | Incident otvoren | Dozvoliti istragu/zatvaranje | - | API+DB | v2/apps/web/src/server/f9-diary-hse.integration.test.ts: it("zatvaranje traži završenu istragu i nijednu otvorenu mjeru") | COVERED |
| M10-047 | DOZVOLA | `hse.investigate` | ADMIN | Incident otvoren | Dozvoliti istragu i mjere | - | API | - | NOT_IMPLEMENTED |
| M10-048 | DOZVOLA | `hse.investigate` | PROJECT_MANAGER | Incident u scopeu | Dozvoliti istragu i mjere | - | API+DB | - | NOT_IMPLEMENTED |
| M10-049 | DOZVOLA | `hse.investigate` | SITE_SUPERVISOR | Incident otvoren | Dozvoliti istragu i mjere | - | API+DB | v2/apps/web/src/server/f9-diary-hse.integration.test.ts: it("mjera bez odgovornog ili roka je odbijena sa svojim kodom, sa oba se otvara") | COVERED |
| M10-050 | DOZVOLA | `hse.investigate` | WORKER | Incident otvoren | Odbiti istragu i mjere | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M10-051 | DOZVOLA | `hse.investigate` | DRIVER | Incident otvoren | Odbiti istragu i mjere | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M10-052 | DOZVOLA | `hse.investigate` | MACHINE_OPERATOR | Incident otvoren | Odbiti istragu i mjere | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M10-053 | DOZVOLA | `hse.investigate` | MECHANIC | Incident otvoren | Odbiti istragu i mjere | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M10-054 | DOZVOLA | `hse.investigate` | ACCOUNTANT | Incident otvoren | Odbiti istragu i mjere | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M10-055 | DOZVOLA | `hse.training.view` | OWNER | Ista firma | Dozvoliti pregled obuka | - | API | - | NOT_IMPLEMENTED |
| M10-056 | DOZVOLA | `hse.training.view` | ADMIN | Ista firma | Dozvoliti pregled obuka | - | API | - | NOT_IMPLEMENTED |
| M10-057 | DOZVOLA | `hse.training.view` | PROJECT_MANAGER | Projekat u scopeu | Dozvoliti pregled u scopeu | - | API+DB | - | NOT_IMPLEMENTED |
| M10-058 | DOZVOLA | `hse.training.view` | SITE_SUPERVISOR | Ista firma | Dozvoliti pregled obuka | - | API | - | NOT_IMPLEMENTED |
| M10-059 | DOZVOLA | `hse.training.view` | WORKER | Ista firma | Odbiti uredski pregled obuka | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M10-060 | DOZVOLA | `hse.training.view` | DRIVER | Ista firma | Odbiti uredski pregled obuka | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M10-061 | DOZVOLA | `hse.training.view` | MACHINE_OPERATOR | Ista firma | Odbiti uredski pregled obuka | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M10-062 | DOZVOLA | `hse.training.view` | MECHANIC | Ista firma | Odbiti uredski pregled obuka | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M10-063 | DOZVOLA | `hse.training.view` | ACCOUNTANT | Ista firma | Odbiti pregled po §3 | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M10-064 | DOZVOLA | `hse.training.manage` | OWNER | Obuka | Odbiti po §3; kod trenutno dozvoljava | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M10-065 | DOZVOLA | `hse.training.manage` | ADMIN | Obuka | Dozvoliti upravljanje | - | API | - | NOT_IMPLEMENTED |
| M10-066 | DOZVOLA | `hse.training.manage` | PROJECT_MANAGER | Obuka | Odbiti po §3; kod trenutno dozvoljava | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M10-067 | DOZVOLA | `hse.training.manage` | SITE_SUPERVISOR | Obuka s potpisima | Dozvoliti unos i prisustvo | - | API+DB | v2/apps/web/src/server/f9-sync.integration.test.ts: it("mjera i toolbox obuka ulaze kroz isti push, a obuka nosi potpise") | COVERED |
| M10-068 | DOZVOLA | `hse.training.manage` | WORKER | Obuka | Odbiti upravljanje | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M10-069 | DOZVOLA | `hse.training.manage` | DRIVER | Obuka | Odbiti upravljanje | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M10-070 | DOZVOLA | `hse.training.manage` | MACHINE_OPERATOR | Obuka | Odbiti upravljanje | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M10-071 | DOZVOLA | `hse.training.manage` | MECHANIC | Obuka | Odbiti upravljanje | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M10-072 | DOZVOLA | `hse.training.manage` | ACCOUNTANT | Obuka | Odbiti upravljanje | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M10-073 | DOZVOLA | Dnevnik čitanje | druga firma | Firma A traži podatke B | Odbiti bez redova i metapodataka | NOT_FOUND | API+DB | v2/apps/web/src/server/f9-diary-hse.integration.test.ts: it("firma B ne vidi ni ne otvara dnevnik firme A") | COVERED |
| M10-074 | DOZVOLA | M10 upis kroz sync | druga firma | Push u tuđi tenant | Odbiti bez side-effecta | NOT_FOUND | API+DB | v2/apps/web/src/server/f9-sync.integration.test.ts: it("tuđa firma ne može pisati dnevnik ni incident u ovu firmu") | COVERED |
| M10-075 | DOZVOLA | M10 API | neprijavljen | Nema valjane sesije | Odbiti prije čitanja i upisa | UNAUTHENTICATED | API | - | NOT_IMPLEMENTED |
| M10-076 | DOZVOLA | HSE čitanje | WORKER | Tuđa prijava | Odbiti bez podataka | NOT_FOUND | API+DB | v2/apps/web/src/server/f9-sync.integration.test.ts: it("HSE PROJECTS i SELF štite servis, liste, statistiku, mjere i offline push/retry/pull") | COVERED |
| M10-077 | DOZVOLA | `diary.view/manage` | PROJECT_MANAGER | Projekat nije dodijeljen | Odbiti bez reda ili izmjene | NOT_FOUND | API+DB | - | NOT_IMPLEMENTED |
| M10-078 | PRELAZ | Dnevnik isti projekt/datum | SITE_SUPERVISOR | Drugi POST nakon uspjeha | Vratiti postojeći ID; bez drugog reda | DIARY_EXISTS | API+DB | v2/apps/web/src/server/f9-diary-hse.integration.test.ts: it("isti dan se ne otvara dvaput, a susjedni dan jeste novi red") | COVERED |
| M10-079 | PRELAZ | Dnevnik create unique race | SITE_SUPERVISOR | Dva paralelna POST-a | Oba dobiju kanonski zapis; bez 500/duplikata | DIARY_EXISTS | API+DB | - | NOT_IMPLEMENTED |
| M10-080 | PRELAZ | `DRAFT` → `SIGNED` | SITE_SUPERVISOR | Ime nedostaje ili je validno | Odbiti bez potpisa; inače snapshot i audit | DIARY_SIGNATURE_REQUIRED | API+DB | v2/apps/web/src/server/f9-diary-hse.integration.test.ts: it("nacrt se mijenja, potpis traži ime, poslije potpisa izmjena je odbijena") | COVERED |
| M10-081 | PRELAZ | `SIGNED` → `LOCKED` | SITE_SUPERVISOR | Bez potpisa / potpis postoji | Zahtijevati potpis; zaključan red ne mijenjati | DIARY_SIGNATURE_REQUIRED | API+DB | v2/apps/web/src/server/f9-diary-hse.integration.test.ts: it("zaključavanje traži potpis, a revizija traži razlog i ostaje zabilježena") | COVERED |
| M10-082 | PRELAZ | `LOCKED` → ispravka | SITE_SUPERVISOR | Razlog kraći od 10 znakova | Samo append-only revizija s razlogom | DIARY_REASON_REQUIRED | API+DB | v2/apps/web/src/server/f9-diary-hse.integration.test.ts: it("zaključavanje traži potpis, a revizija traži razlog i ostaje zabilježena") | COVERED |
| M10-083 | UNOS | `source=HAUL` količina | SITE_SUPERVISOR | Nema tipiziranog `haulId` | Odbiti proizvoljnu ili duplu količinu | HAUL_REFERENCE_REQUIRED | API+DB | - | NOT_IMPLEMENTED |
| M10-084 | VEZA | Dnevnik `BOQ` → M6 količina | SITE_SUPERVISOR | Važeća BOQ stavka | Jedan upis `quantity_executed` u istoj transakciji | - | API+DB | v2/apps/web/src/server/f9-sync.integration.test.ts: it("količina sa BOQ stavkom uvećava quantity_executed u istoj transakciji") | COVERED |
| M10-085 | VEZA | Zbir BOQ izvora | SITE_SUPERVISOR | BOQ + HAUL + ručna stavka | Ručni opis ne duplira BOQ zbir | - | API+DB | v2/packages/domain/src/site-diary-hse.test.ts: it("zbir po stavci predmjera uzima BOQ i HAUL, a ručni red ne") | COVERED |
| M10-086 | PRELAZ | Dnevnik stavka DELETE + sync retry | SITE_SUPERVISOR | Brisanje pa zastarjeli offline push | Ne oživjeti red ni uvećati BOQ drugi put | DIARY_VERSION_CONFLICT | API+DB | - | NOT_IMPLEMENTED |
| M10-087 | VEZA | Incident `reportable=true` → M2 | SITE_SUPERVISOR | Nova prijava | Jedan `HSE_REPORT` u istoj transakciji | - | API+DB | v2/apps/web/src/server/f9-diary-hse.integration.test.ts: it("prijava pravi obavezu HSE_REPORT u istoj transakciji") | COVERED |
| M10-088 | VEZA | Offline incident → M2 obaveza | SITE_SUPERVISOR | Isti client ID se ponavlja | Jedan incident i jedna obaveza; retry je DUPLICATE | - | API+DB | v2/apps/web/src/server/f9-sync.integration.test.ts: it("incident sa prijavom inspekciji pravi HSE_REPORT obavezu; isti klijentski ID je DUPLICATE") | COVERED |
| M10-089 | UNOS | `NEAR_MISS` prijava | SITE_SUPERVISOR | Povrijeđeni/izgubljeni dani ili prazan opis | Odbiti neispravnu činjenicu | VALIDATION_FAILED | API+DB | v2/apps/web/src/server/f9-diary-hse.integration.test.ts: it("NEAR_MISS sa izgubljenim danima i prijava bez teksta su odbijeni") | COVERED |
| M10-090 | PRELAZ | Incident činjenice / dopuna | SITE_SUPERVISOR | Nakon prve prijave | Činjenice su nepromjenjive; dopuna append-only | HSE_INCIDENT_IMMUTABLE | API+DB | v2/apps/web/src/server/f9-diary-hse.integration.test.ts: it("dopuna je nova izjava, a činjenice ostaju kakve su prijavljene") | COVERED |
| M10-091 | UNOS | HSE mjera create | SITE_SUPERVISOR | Nedostaje odgovorni ili rok | Odbiti prije inserta; oba polja su obavezna | HSE_ACTION_RESPONSIBLE_REQUIRED / HSE_ACTION_DUE_REQUIRED | API+DB | v2/apps/web/src/server/f9-diary-hse.integration.test.ts: it("mjera bez odgovornog ili roka je odbijena sa svojim kodom, sa oba se otvara") | COVERED |
| M10-092 | PRELAZ | Incident → `CLOSED` | OWNER | Istraga nije završena ili ima OPEN mjeru | Odbiti do završetka istrage i mjera | HSE_INVESTIGATION_REQUIRED / HSE_ACTION_OPEN | API+DB | v2/apps/web/src/server/f9-diary-hse.integration.test.ts: it("zatvaranje traži završenu istragu i nijednu otvorenu mjeru") | COVERED |
| M10-093 | PRELAZ | Mjera `OVERDUE` | OWNER | OPEN rok < firmni datum / DONE / CANCELLED | Izračunati samo za OPEN nakon roka | - | API+DB | v2/packages/domain/src/site-diary-hse.test.ts: it("overdue se računa iz roka i stanja, ne čuva") | COVERED |
| M10-094 | VEZA | Inspekcija `PROHIBITION` → OWNER | OWNER | Zabrana izrečena | CRITICAL obavijest i vidljiva pažnja do podizanja | - | API+DB | - | NOT_IMPLEMENTED |
| M10-095 | PRELAZ | Podizanje zabrane | OWNER | Razlog nedostaje / zabrana već podignuta | Odbiti bez razloga; audit actor/vrijeme/razlog | VALIDATION_FAILED | API+DB | - | NOT_IMPLEMENTED |
| M10-096 | VEZA | `authority_reported_at` | OWNER | Incident prijavljen inspekciji | Vrijeme se upisuje i auditira uz M2 dokaz | - | API+DB | - | NOT_IMPLEMENTED |
| M10-097 | VEZA | `HSE_REPORT.requires_attachment` | OWNER | Prijava / pregled obaveze | Uskladiti sa potvrđenim M2 pravilom; bez tihog review bypassa | - | API+DB | - | NOT_IMPLEMENTED |
| M10-098 | VEZA | HSE stopa mjera na vrijeme | OWNER | DONE, OPEN, CANCELLED | `DONE` prije roka / ukupno mjera po §1.6/28 | - | API+DB | - | NOT_IMPLEMENTED |
| M10-099 | PRELAZ | Dnevnik `unsignedOnly` / HSE rok | OWNER | UTC i firmni datum se razlikuju | Koristiti isti firmni poslovni datum | - | API+DB | - | NOT_IMPLEMENTED |
| M10-100 | VEZA | Dnevnik PDF | SITE_SUPERVISOR | Prilog/kvar/zastoj postoje | `DRAFT_FORMAT`; slike umanjene, kvarovi i zastoji vidljivi | - | API | - | NOT_IMPLEMENTED |
| M10-101 | VEZA | Inspekcija → izvještaj prilog | SITE_SUPERVISOR | Izvještaj uploadan | Čuvati tenant-vezu i dozvoliti potvrđen download | - | API+DB | - | NOT_IMPLEMENTED |
| M10-102 | VEZA | Incident fotografija sync | SITE_SUPERVISOR | Upload/retry istog hash-a | Provjeriti sadržaj; potvrditi idempotentno bez ID sudara | - | API+DB | v2/apps/web/src/server/f9-sync.integration.test.ts: it("upload fotografije provjerava sadržaj, izoluje staging i potvrđuje idempotentno") | COVERED |
| M10-103 | PRELAZ | Toolbox prisustvo | SITE_SUPERVISOR | Učesnik unesen | Čuvati potpis ime+vrijeme, bez checkboxa/duplikata | - | API+DB | v2/apps/web/src/server/f9-sync.integration.test.ts: it("mjera i toolbox obuka ulaze kroz isti push, a obuka nosi potpise") | COVERED |
| M10-104 | VEZA | Certifikacijska obuka → M2 | SITE_SUPERVISOR | `CERTIFICATION`, prisustvo i prilog | Obnoviti samo uz potvrđen M2 dokaz | - | API+DB | - | NOT_IMPLEMENTED |
| M10-105 | VEZA | M10 diary sync konflikt | SITE_SUPERVISOR | Dvije sekcije / dva šefa | Typed zapis, razrješenje i obavijest obojici | DIARY_VERSION_CONFLICT | API+DB | - | NOT_IMPLEMENTED |
| M10-106 | PRELAZ | Isti dnevnik / ista sekcija sync | SITE_SUPERVISOR | Zastarjela `baseVersion` | Konflikt, nikad tihi prepis | DIARY_VERSION_CONFLICT | API+DB | v2/apps/web/src/server/f9-sync.integration.test.ts: it("zastarjela baseVersion je sukob, ne tihi prepis tuđeg teksta") | COVERED |
| M10-107 | PRELAZ | Ista sekcija uz aktuelnu verziju | SITE_SUPERVISOR | Vrijednosti se razlikuju | Evidentirati konflikt, ne odbaciti jednu vrijednost | DIARY_VERSION_CONFLICT | API+DB | v2/apps/web/src/server/f9-sync.integration.test.ts: it("različita ista sekcija ne biva odbačena ni kada je verzija aktuelna") | COVERED |
| M10-108 | DOZVOLA | HSE incident čitanje | druga firma | Firma B čita incident A | Vratiti prazan skup/NOT_FOUND bez metapodataka | NOT_FOUND | API+DB | v2/apps/web/src/server/f9-diary-hse.integration.test.ts: it("firma B ne vidi incident firme A") | COVERED |
| M10-109 | VEZA | M10 → M12: HSE mjera i rok | OWNER (primalac otvoren) | Otvorena mjera; skenirani `reminders-scan` nema HSE upit; alternativni izvor nije isključen | Potvrditi call graph i primaoca; ako se reminder odobri, M12 koristi `notify()`/dedupe, a DONE/CANCELLED zatvaraju signal | - | API+DB | - | NOT_IMPLEMENTED |

Testovi označeni `COVERED` nisu pokrenuti; testni anker ne potvrđuje runtime prolaz. Redovi za spec-kod razlike, M10 conflict resolution, ciljani PDF, web priloge, race, KPI i HSE reminder call graph ostaju bez testa koji dokazuje očekivani ugovor.
