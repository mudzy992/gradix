# M11 — Matrica dokaza

**Snimak:** 2026-11-27 · `COVERED` znači da anker postoji, ne da je pokrenut/prošao. ACCOUNTANT / `stock.view` je privremen prema M11-F002; scope redovi prema M11-F001.

| ID | Tip | Entitet/akcija | Rola | Stanje | Očekivano | Kod greške | Sloj | Test | Status |
|---|---|---|---|---|---|---|---|---|---|
| M11-001 | DOZVOLA | `stock.view` skladišta/stanje | OWNER | Ista firma; COMPANY | Dozvoliti prema M11 §3 | - | API | v2/apps/web/src/server/f10-warehouse.integration.test.ts: it("API provjerava sesiju, validira unos i vraća stanje") | COVERED |
| M11-002 | DOZVOLA | `stock.view` skladišta/stanje | ADMIN | Ista firma; COMPANY | Dozvoliti prema M11 §3 | - | API | - | NOT_IMPLEMENTED |
| M11-003 | DOZVOLA | `stock.view` skladišta/stanje | PROJECT_MANAGER | Ista firma; projekti dodijeljeni | Dozvoliti samo prema potvrđenom scopeu | - | API+DB | - | NOT_IMPLEMENTED |
| M11-004 | DOZVOLA | `stock.view` skladišta/stanje | SITE_SUPERVISOR | Ista firma; projekti dodijeljeni | Dozvoliti prema M11 §3; scope F001 otvoren | - | API+DB | - | NOT_IMPLEMENTED |
| M11-005 | DOZVOLA | `stock.view` skladišta/stanje | MECHANIC | Ista firma; projekti dodijeljeni | Dozvoliti prema M11 §3; scope F001 otvoren | - | API+DB | - | NOT_IMPLEMENTED |
| M11-006 | DOZVOLA | `stock.view` skladišta/stanje | ACCOUNTANT | Ista firma | Spec izostavlja; kod dozvoljava | - | API | - | NOT_IMPLEMENTED |
| M11-007 | DOZVOLA | `stock.view` skladišta/stanje | WORKER | Ista firma | Odbiti pregled | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-008 | DOZVOLA | `stock.view` skladišta/stanje | DRIVER | Ista firma | Odbiti pregled | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-009 | DOZVOLA | `stock.view` skladišta/stanje | MACHINE_OPERATOR | Ista firma | Odbiti pregled | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-010 | DOZVOLA | `stock.manage` kretnje/popisi | OWNER | Ista firma; COMPANY | Dozvoliti prema M11 §3 | - | API | v2/apps/web/src/server/f10-warehouse.integration.test.ts: it("popis bilježi potpisanu razliku jednom i traži razlog iznad tolerancije") | COVERED |
| M11-011 | DOZVOLA | `stock.manage` kretnje/popisi | ADMIN | Ista firma; COMPANY | Dozvoliti prema M11 §3 | - | API | - | NOT_IMPLEMENTED |
| M11-012 | DOZVOLA | `stock.manage` kretnje/popisi | PROJECT_MANAGER | Ista firma | Odbiti upravljanje | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-013 | DOZVOLA | `stock.manage` kretnje/popisi | SITE_SUPERVISOR | Ista firma; dodijeljen projekat | Dozvoliti prema M11 §3; scope F001 otvoren | - | API+DB | - | NOT_IMPLEMENTED |
| M11-014 | DOZVOLA | `stock.manage` kretnje/popisi | MECHANIC | Ista firma; dodijeljen projekat | Dozvoliti prema M11 §3; scope F001 otvoren | - | API+DB | - | NOT_IMPLEMENTED |
| M11-015 | DOZVOLA | `stock.manage` kretnje/popisi | ACCOUNTANT | Ista firma | Odbiti upravljanje | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-016 | DOZVOLA | `stock.manage` kretnje/popisi | WORKER | Ista firma | Odbiti bez side-effecta | FORBIDDEN | API | v2/apps/web/src/server/f10-warehouse.integration.test.ts: it("tuđa firma i rola bez ovlasti nemaju pristup") | COVERED |
| M11-017 | DOZVOLA | `stock.manage` kretnje/popisi | DRIVER | Ista firma | Odbiti upravljanje | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-018 | DOZVOLA | `stock.manage` kretnje/popisi | MACHINE_OPERATOR | Ista firma | Odbiti upravljanje | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-019 | DOZVOLA | `purchase.view` zahtjevi/računi | OWNER | Ista firma | Dozvoliti prema M11 §3 | - | API | - | NOT_IMPLEMENTED |
| M11-020 | DOZVOLA | `purchase.view` zahtjevi/računi | ADMIN | Ista firma | Dozvoliti prema M11 §3 | - | API | - | NOT_IMPLEMENTED |
| M11-021 | DOZVOLA | `purchase.view` zahtjevi/računi | PROJECT_MANAGER | Dodijeljeni projekti | Dozvoliti samo projektni opseg | - | API+DB | v2/apps/web/src/server/f10-purchase-request.integration.test.ts: it("iznad praga traži odobrenje vlasnika, a prag je snimljen pri predaji") | COVERED |
| M11-022 | DOZVOLA | `purchase.view` zahtjevi/računi | SITE_SUPERVISOR | Ista firma | Odbiti pregled nabavke | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-023 | DOZVOLA | `purchase.view` zahtjevi/računi | MECHANIC | Ista firma | Odbiti pregled nabavke | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-024 | DOZVOLA | `purchase.view` zahtjevi/računi | ACCOUNTANT | Ista firma | Dozvoliti prema M11 §3 | - | API | - | NOT_IMPLEMENTED |
| M11-025 | DOZVOLA | `purchase.view` zahtjevi/računi | WORKER | Ista firma | Odbiti pregled nabavke | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-026 | DOZVOLA | `purchase.view` zahtjevi/računi | DRIVER | Ista firma | Odbiti pregled nabavke | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-027 | DOZVOLA | `purchase.view` zahtjevi/računi | MACHINE_OPERATOR | Ista firma | Odbiti pregled nabavke | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-028 | DOZVOLA | `purchase.manage` zahtjev/PO/prijem | OWNER | Ista firma; važeći dokument | Dozvoliti prema M11 §3 | - | API | v2/apps/web/src/server/f10-purchase-request.integration.test.ts: it("narudžbenica od neodobrenog zahtjeva je odbijena, parcijalni prijemi pune IN ledger") | COVERED |
| M11-029 | DOZVOLA | `purchase.manage` zahtjev/PO/prijem | ADMIN | Ista firma; važeći dokument | Dozvoliti prema M11 §3 | - | API | - | NOT_IMPLEMENTED |
| M11-030 | DOZVOLA | `purchase.manage` zahtjev/PO/prijem | PROJECT_MANAGER | Dodijeljeni projekat | Dozvoliti u projektnom scopeu | - | API+DB | v2/apps/web/src/server/f10-purchase-request.integration.test.ts: it("na pragu odobrava PM; drugi tenant i nedodijeljeni projekat su izolovani") | COVERED |
| M11-031 | DOZVOLA | `purchase.manage` zahtjev/PO/prijem | SITE_SUPERVISOR | Ista firma | Odbiti upravljanje nabavkom | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-032 | DOZVOLA | `purchase.manage` zahtjev/PO/prijem | MECHANIC | Ista firma | Odbiti upravljanje nabavkom | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-033 | DOZVOLA | `purchase.manage` zahtjev/PO/prijem | ACCOUNTANT | Ista firma | Odbiti upravljanje nabavkom | FORBIDDEN | API | v2/apps/web/src/server/f10-purchase-request.integration.test.ts: it("nema predaje bez ovlasti, niti pozitivne stavke od nule") | COVERED |
| M11-034 | DOZVOLA | `purchase.manage` zahtjev/PO/prijem | WORKER | Ista firma | Odbiti upravljanje nabavkom | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-035 | DOZVOLA | `purchase.manage` zahtjev/PO/prijem | DRIVER | Ista firma | Odbiti upravljanje nabavkom | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-036 | DOZVOLA | `purchase.manage` zahtjev/PO/prijem | MACHINE_OPERATOR | Ista firma | Odbiti upravljanje nabavkom | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-037 | DOZVOLA | `purchase.approve` ručni trošak | OWNER | PENDING iznad praga | Dozvoliti odluku i jedno knjiženje | - | API+DB | v2/apps/web/src/server/f10-subcontract-manual.integration.test.ts: it("dvostruki ručni trošak i prag 500 KM: iznad čeka vlasnika bez knjiženja") | COVERED |
| M11-038 | DOZVOLA | `purchase.approve` ručni trošak | ADMIN | PENDING iznad praga | Dozvoliti odluku | - | API | - | NOT_IMPLEMENTED |
| M11-039 | DOZVOLA | `purchase.approve` ručni trošak | PROJECT_MANAGER | PENDING iznad praga | Odbiti odluku | FORBIDDEN | API | v2/apps/web/src/server/f10-subcontract-manual.integration.test.ts: it("dvostruki ručni trošak i prag 500 KM: iznad čeka vlasnika bez knjiženja") | COVERED |
| M11-040 | DOZVOLA | `purchase.approve` ručni trošak | SITE_SUPERVISOR | PENDING iznad praga | Odbiti odluku | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-041 | DOZVOLA | `purchase.approve` ručni trošak | MECHANIC | PENDING iznad praga | Odbiti odluku | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-042 | DOZVOLA | `purchase.approve` ručni trošak | ACCOUNTANT | PENDING iznad praga | Odbiti odluku | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-043 | DOZVOLA | `purchase.approve` ručni trošak | WORKER | PENDING iznad praga | Odbiti odluku | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-044 | DOZVOLA | `purchase.approve` ručni trošak | DRIVER | PENDING iznad praga | Odbiti odluku | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-045 | DOZVOLA | `purchase.approve` ručni trošak | MACHINE_OPERATOR | PENDING iznad praga | Odbiti odluku | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-046 | DOZVOLA | `subcontractors.view` ugovori/situacije | OWNER | Ista firma | Dozvoliti prema M11 §3 | - | API | - | NOT_IMPLEMENTED |
| M11-047 | DOZVOLA | `subcontractors.view` ugovori/situacije | ADMIN | Ista firma | Dozvoliti prema M11 §3 | - | API | - | NOT_IMPLEMENTED |
| M11-048 | DOZVOLA | `subcontractors.view` ugovori/situacije | PROJECT_MANAGER | Dodijeljeni projekti | Dozvoliti samo projektni opseg | - | API+DB | v2/apps/web/src/server/f10-subcontract-manual.integration.test.ts: it("situacija knjizi bruto jednom, uz zadržavanje, garanciju, upozorenje i aneks") | COVERED |
| M11-049 | DOZVOLA | `subcontractors.view` ugovori/situacije | SITE_SUPERVISOR | Ista firma | Odbiti pregled | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-050 | DOZVOLA | `subcontractors.view` ugovori/situacije | MECHANIC | Ista firma | Odbiti pregled | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-051 | DOZVOLA | `subcontractors.view` ugovori/situacije | ACCOUNTANT | Ista firma | Dozvoliti prema M11 §3 | - | API | - | NOT_IMPLEMENTED |
| M11-052 | DOZVOLA | `subcontractors.view` ugovori/situacije | WORKER | Ista firma | Odbiti pregled | FORBIDDEN | API | v2/apps/web/src/server/f10-subcontract-manual.integration.test.ts: it("situacija knjizi bruto jednom, uz zadržavanje, garanciju, upozorenje i aneks") | COVERED |
| M11-053 | DOZVOLA | `subcontractors.view` ugovori/situacije | DRIVER | Ista firma | Odbiti pregled | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-054 | DOZVOLA | `subcontractors.view` ugovori/situacije | MACHINE_OPERATOR | Ista firma | Odbiti pregled | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-055 | DOZVOLA | `subcontractors.manage` ugovor/situacija/aneks | OWNER | Ista firma; dozvoljeni projekat | Dozvoliti prema M11 §3 | - | API+DB | v2/apps/web/src/server/f10-subcontract-manual.integration.test.ts: it("situacija knjizi bruto jednom, uz zadržavanje, garanciju, upozorenje i aneks") | COVERED |
| M11-056 | DOZVOLA | `subcontractors.manage` ugovor/situacija/aneks | ADMIN | Ista firma; dozvoljeni projekat | Dozvoliti prema M11 §3 | - | API | - | NOT_IMPLEMENTED |
| M11-057 | DOZVOLA | `subcontractors.manage` ugovor/situacija/aneks | PROJECT_MANAGER | Dodijeljeni projekat | Dozvoliti samo projektni opseg | - | API+DB | v2/apps/web/src/server/f10-subcontract-manual.integration.test.ts: it("situacija knjizi bruto jednom, uz zadržavanje, garanciju, upozorenje i aneks") | COVERED |
| M11-058 | DOZVOLA | `subcontractors.manage` ugovor/situacija/aneks | SITE_SUPERVISOR | Ista firma | Odbiti upravljanje | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-059 | DOZVOLA | `subcontractors.manage` ugovor/situacija/aneks | MECHANIC | Ista firma | Odbiti upravljanje | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-060 | DOZVOLA | `subcontractors.manage` ugovor/situacija/aneks | ACCOUNTANT | Ista firma | Odbiti upravljanje | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-061 | DOZVOLA | `subcontractors.manage` ugovor/situacija/aneks | WORKER | Ista firma | Odbiti upravljanje | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-062 | DOZVOLA | `subcontractors.manage` ugovor/situacija/aneks | DRIVER | Ista firma | Odbiti upravljanje | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-063 | DOZVOLA | `subcontractors.manage` ugovor/situacija/aneks | MACHINE_OPERATOR | Ista firma | Odbiti upravljanje | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-064 | DOZVOLA | `partners.view` katalog | OWNER | Ista firma | Dozvoliti prema kodu | - | API | v2/apps/web/src/server/f10-partner-roles.integration.test.ts: it("partners POST/PATCH/GET prihvataju primarnu vrstu i validan odgovor") | COVERED |
| M11-065 | DOZVOLA | `partners.view` katalog | ADMIN | Ista firma | Dozvoliti prema kodu | - | API | - | NOT_IMPLEMENTED |
| M11-066 | DOZVOLA | `partners.view` katalog | PROJECT_MANAGER | Ista firma | Dozvoliti prema kodu | - | API | - | NOT_IMPLEMENTED |
| M11-067 | DOZVOLA | `partners.view` katalog | SITE_SUPERVISOR | Ista firma | Odbiti pregled partnera | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-068 | DOZVOLA | `partners.view` katalog | MECHANIC | Ista firma | Dozvoliti prema kodu | - | API | - | NOT_IMPLEMENTED |
| M11-069 | DOZVOLA | `partners.view` katalog | ACCOUNTANT | Ista firma | Odbiti pregled partnera | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-070 | DOZVOLA | `partners.view` katalog | WORKER | Ista firma | Odbiti pregled partnera | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-071 | DOZVOLA | `partners.view` katalog | DRIVER | Ista firma | Odbiti pregled partnera | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-072 | DOZVOLA | `partners.view` katalog | MACHINE_OPERATOR | Ista firma | Odbiti pregled partnera | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-073 | DOZVOLA | `partners.manage` partner/uloge | OWNER | Ista firma | Dozvoliti prema kodu | - | API+DB | v2/apps/web/src/server/f10-partner-roles.integration.test.ts: it("dodaje, deaktivira i reaktivira dodatnu ulogu, uz audit") | COVERED |
| M11-074 | DOZVOLA | `partners.manage` partner/uloge | ADMIN | Ista firma | Dozvoliti prema kodu | - | API | - | NOT_IMPLEMENTED |
| M11-075 | DOZVOLA | `partners.manage` partner/uloge | PROJECT_MANAGER | Ista firma | Dozvoliti prema kodu | - | API | - | NOT_IMPLEMENTED |
| M11-076 | DOZVOLA | `partners.manage` partner/uloge | SITE_SUPERVISOR | Ista firma | Odbiti upravljanje partnerima | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-077 | DOZVOLA | `partners.manage` partner/uloge | MECHANIC | Ista firma | Odbiti upravljanje partnerima | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-078 | DOZVOLA | `partners.manage` partner/uloge | ACCOUNTANT | Ista firma | Odbiti upravljanje partnerima | FORBIDDEN | API | v2/apps/web/src/server/f10-partner-roles.integration.test.ts: it("odbijaju se druga firma i neovlaštena uloga, čak i sa admin konekcijom") | COVERED |
| M11-079 | DOZVOLA | `partners.manage` partner/uloge | WORKER | Ista firma | Odbiti upravljanje partnerima | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-080 | DOZVOLA | `partners.manage` partner/uloge | DRIVER | Ista firma | Odbiti upravljanje partnerima | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-081 | DOZVOLA | `partners.manage` partner/uloge | MACHINE_OPERATOR | Ista firma | Odbiti upravljanje partnerima | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M11-082 | DOZVOLA | M11 GET bez valjane sesije | neprijavljen | Nema cookie-ja | Odbiti prije čitanja | UNAUTHENTICATED | API | v2/apps/web/src/server/f10-warehouse.integration.test.ts: it("API provjerava sesiju, validira unos i vraća stanje") | COVERED |
| M11-083 | DOZVOLA | M11 warehouse / transfer | druga firma | ID firme A, sesija B | Bez redova ili side-effecta | NOT_FOUND | API+DB | v2/apps/web/src/server/f10-warehouse.integration.test.ts: it("tuđa firma i rola bez ovlasti nemaju pristup") | COVERED |
| M11-084 | DOZVOLA | Skladišna lista/balance/movements | PROJECT_MANAGER | `PROJECTS` p1; zapis SITE p2 | Filtrirati/odbiti van dodjele | FORBIDDEN | API+DB | - | NOT_IMPLEMENTED |
| M11-085 | DOZVOLA | SITE warehouse create/transfer/count | SITE_SUPERVISOR | `PROJECTS` p1; zahtjev p2 | Odbiti bez side-effecta | FORBIDDEN | API+DB | - | NOT_IMPLEMENTED |
| M11-086 | DOZVOLA | Nabavka i situacije | PROJECT_MANAGER | `PROJECTS` p1; dokument p2 | Sakriti list/detail i odbiti upis | NOT_FOUND | API+DB | v2/apps/web/src/server/f10-purchase-request.integration.test.ts: it("na pragu odobrava PM; drugi tenant i nedodijeljeni projekat su izolovani") | COVERED |
| M11-087 | PRELAZ | Transfer `OUT` + `IN` | OWNER | Dovoljno stanje | Dvije kretnje istog transfera; zbir firme ne mijenja se | - | API+DB | v2/apps/web/src/server/f10-warehouse.integration.test.ts: it("transfer pravi dvije kretnje i ne mijenja zbir") | COVERED |
| M11-088 | PRELAZ | Transfer pod minimum | OWNER | Saldo ispod min poslije prenosa | Uspjeti uz upozorenje; nedovoljna zaliha blokira | STOCK_INSUFFICIENT | API+DB | v2/apps/web/src/server/f10-warehouse.integration.test.ts: it("minimum je upozorenje, a nedostatak blokira transfer") | COVERED |
| M11-089 | PRELAZ | Popis DRAFT → APPLIED | OWNER | Razlika u toleranciji / ponovni apply | Jedna COUNT razlika; retry bez drugog upisa | VALIDATION_FAILED | API+DB | v2/apps/web/src/server/f10-warehouse.integration.test.ts: it("popis bilježi potpisanu razliku jednom i traži razlog iznad tolerancije") | COVERED |
| M11-090 | UNOS | Popis iznad tolerancije | OWNER | Nema razloga ili je kratak | Odbiti; ne primijeniti kretnju | VALIDATION_FAILED | API+DB | v2/apps/web/src/server/f10-warehouse.integration.test.ts: it("popis bilježi potpisanu razliku jednom i traži razlog iznad tolerancije") | COVERED |
| M11-091 | PRELAZ | TANK → stock count/M5 | OWNER | Popis cisterne | Isti saldo fuel tank/stock ledger | - | API+DB | v2/apps/web/src/server/f10-warehouse.integration.test.ts: it("TANK popisan kroz skladište mijenja isti izvod koji čita F4") | COVERED |
| M11-092 | UNOS | Ručni OUT / transfer | MECHANIC | Količina veća od raspoložive | Odbiti bez negativnog salda/troška | STOCK_INSUFFICIENT | API+DB | v2/apps/web/src/server/f10-warehouse.integration.test.ts: it("konkurentni izlaz i transfer ne mogu potrošiti istu zalihu") | COVERED |
| M11-093 | PRELAZ | Ručna kretnja za SITE | SITE_SUPERVISOR | PROJECTS scope; warehouse van dodjele | Odbiti upis i čuvati ledger | FORBIDDEN | API+DB | - | NOT_IMPLEMENTED |
| M11-094 | PRELAZ | `DRAFT` → `SUBMITTED` → odobrenje | PROJECT_MANAGER | Procjena iznad firmnog praga | Snimiti prag i tražiti OWNER/ADMIN odluku | PURCHASE_APPROVAL_REQUIRED | API+DB | v2/apps/web/src/server/f10-purchase-request.integration.test.ts: it("iznad praga traži odobrenje vlasnika, a prag je snimljen pri predaji") | COVERED |
| M11-095 | PRELAZ | Zahtjev tačno na pragu | PROJECT_MANAGER | Iznos = snimljeni prag | PM može odlučiti; nema lažnog approval reda | - | API+DB | v2/apps/web/src/server/f10-purchase-request.integration.test.ts: it("na pragu odobrava PM; drugi tenant i nedodijeljeni projekat su izolovani") | COVERED |
| M11-096 | PRELAZ | Odbijen/neodobren zahtjev → PO | OWNER | Status nije APPROVED/ORDERED | Odbiti narudžbenicu | CONFLICT | API+DB | v2/apps/web/src/server/f10-purchase-request.integration.test.ts: it("narudžbenica od neodobrenog zahtjeva je odbijena, parcijalni prijemi pune IN ledger") | COVERED |
| M11-097 | PRELAZ | Parcijalni prijem | OWNER | Prvo djelimično, zatim ostatak | PARTIALLY_RECEIVED pa RECEIVED; jedan ledger po prijemu | - | API+DB | v2/apps/web/src/server/f10-purchase-request.integration.test.ts: it("narudžbenica od neodobrenog zahtjeva je odbijena, parcijalni prijemi pune IN ledger") | COVERED |
| M11-098 | PRELAZ | Hitan prijem bez PO | OWNER | Napomena postoji | Prijem prolazi uz `RECEIPT_WITHOUT_ORDER` | - | API+DB | v2/apps/web/src/server/f10-purchase-request.integration.test.ts: it("narudžbenica od neodobrenog zahtjeva je odbijena, parcijalni prijemi pune IN ledger") | COVERED |
| M11-099 | UNOS | Hitan prijem bez napomene | OWNER | Napomena nedostaje/prekratka | Odbiti prije kreiranja prijema | VALIDATION_FAILED | API+DB | - | NOT_IMPLEMENTED |
| M11-100 | UNOS | Dupli dobavljački račun | OWNER | Isti partner i broj | Odbiti drugi zapis | INVOICE_ALREADY_REGISTERED | API+DB | v2/apps/web/src/server/f10-purchase-request.integration.test.ts: it("narudžbenica od neodobrenog zahtjeva je odbijena, parcijalni prijemi pune IN ledger") | COVERED |
| M11-101 | PRELAZ | Prijem ≠ fakturisano | ACCOUNTANT | Račun se razlikuje od prijema | Upozorenje, bez tihog odbijanja/odobrenja | PURCHASE_INVOICE_MISMATCH | API+DB | v2/apps/web/src/server/f10-purchase-request.integration.test.ts: it("narudžbenica od neodobrenog zahtjeva je odbijena, parcijalni prijemi pune IN ledger") | COVERED |
| M11-102 | VEZA | Odobren račun → M06 ledger | OWNER | PENDING račun; ponovni approve | Jedan trošak i korektno razgraničenje | - | API+DB | v2/apps/web/src/server/f10-purchase-request.integration.test.ts: it("narudžbenica od neodobrenog zahtjeva je odbijena, parcijalni prijemi pune IN ledger") | COVERED |
| M11-103 | PRELAZ | Situacija iznad ugovora | PROJECT_MANAGER | Bruto zbir prelazi ugovor | Dozvoliti uz upozorenje i audit | SUBCONTRACTOR_CONTRACT_EXCEEDED | API+DB | v2/apps/web/src/server/f10-subcontract-manual.integration.test.ts: it("situacija knjizi bruto jednom, uz zadržavanje, garanciju, upozorenje i aneks") | COVERED |
| M11-104 | VEZA | Odobrena situacija → M06 ledger | OWNER | APPROVED; ponovni approve | Bruto knjižen jednom; zadržavanje/neto sačuvani | - | API+DB | v2/apps/web/src/server/f10-subcontract-manual.integration.test.ts: it("situacija knjizi bruto jednom, uz zadržavanje, garanciju, upozorenje i aneks") | COVERED |
| M11-105 | PRELAZ | Aneks aktivnog ugovora | OWNER | Pozitivan iznos i razlog | Povećati vrijednost i auditirati razlog | VALIDATION_FAILED | API+DB | v2/apps/web/src/server/f10-subcontract-manual.integration.test.ts: it("situacija knjizi bruto jednom, uz zadržavanje, garanciju, upozorenje i aneks") | COVERED |
| M11-106 | UNOS | Ručni trošak iznad praga | PROJECT_MANAGER | Iznos iznad firmnog praga | PENDING approval; bez prijevremenog ledgera | PURCHASE_APPROVAL_REQUIRED | API+DB | v2/apps/web/src/server/f10-subcontract-manual.integration.test.ts: it("dvostruki ručni trošak i prag 500 KM: iznad čeka vlasnika bez knjiženja") | COVERED |
| M11-107 | PRELAZ | Odobri/odbaci ručni trošak | OWNER | PENDING; odluka ponovljena | Jedna odluka; approve knjiži, reject ne knjiži | CONFLICT | API+DB | v2/apps/web/src/server/f10-subcontract-manual.integration.test.ts: it("dvostruki ručni trošak i prag 500 KM: iznad čeka vlasnika bez knjiženja") | COVERED |
| M11-108 | PRELAZ | Isti `clientGeneratedId` ručnog troška | PROJECT_MANAGER | Isti payload, paralelni retry | Vratiti isti ID bez duplikata | - | API+DB | v2/apps/web/src/server/f10-subcontract-manual.integration.test.ts: it("dvostruki ručni trošak i prag 500 KM: iznad čeka vlasnika bez knjiženja") | COVERED |
| M11-109 | VEZA | Primarna i dodatna `partner_roles` | OWNER | Dodaj/deaktiviraj/reaktiviraj ulogu | Očuvati primarnu; auditirati promjenu | PARTNER_PRIMARY_ROLE_REQUIRED | API+DB | v2/apps/web/src/server/f10-partner-roles.integration.test.ts: it("dodaje, deaktivira i reaktivira dodatnu ulogu, uz audit") | COVERED |
| M11-110 | UNOS | Deaktiviraj primarnu ulogu | OWNER | Uloga = partner `kind` | Odbiti; primarna uloga ostaje aktivna | CONFLICT | API+DB | v2/apps/web/src/server/f10-partner-roles.integration.test.ts: it("ne dopušta deaktiviranje primarne uloge niti izmjenu nepostojeće") | COVERED |
| M11-111 | VEZA | Partner contact/role UI | OWNER | PDV/adresa/sekundarna uloga | Omogućiti samo po potvrđenom M11 ugovoru | - | UI+API | - | NOT_IMPLEMENTED |
| M11-112 | VEZA | Invoice/contract attachment UI | OWNER | Zapis se kreira kroz web formu | Veza/prilog mora biti uploadan i scope-provjeren po M1 odluci | - | UI+API+DB | - | NOT_IMPLEMENTED |
| M11-113 | VEZA | Kretnje SITE skladišta u UI | SITE_SUPERVISOR | Odabrano SITE skladište | Istorija i dozvoljeni IN/OUT ili jasan nedostupan tok | - | UI+API | - | NOT_IMPLEMENTED |
