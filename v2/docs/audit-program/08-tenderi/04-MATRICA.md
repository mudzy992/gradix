# M08 — Matrica dokaza

**Snimak:** 2026-11-27 · **Opseg:** status, cijena, dozvole, izolacija, konverzija i M2/M6/M11/M12 veze. `COVERED` znači da tačan test postoji, ne da je pokrenut ili prošao.

| ID | Tip | Entitet/akcija | Rola | Stanje | Očekivano | Kod greške | Sloj | Test | Status |
|---|---|---|---|---|---|---|---|---|---|
| M08-001 | PRELAZ | `OPPORTUNITY → GO_NO_GO` | OWNER | Važeći prelaz | Status se mijenja po matrici | - | API | v2/apps/web/src/server/tender-status.test.ts: it("svaki par statusa slijedi matricu") | COVERED |
| M08-002 | PRELAZ | Nedozvoljen prelaz i terminalni status | OWNER | Pokušaj preskakanja ili povratka iz WON | Odbiti bez promjene statusa | TENDER_INVALID_STATUS | API | v2/apps/web/src/server/tender-status.test.ts: it("svaki par statusa slijedi matricu") | COVERED |
| M08-003 | PRELAZ | `GO_NO_GO → PREPARATION` | OWNER | Odluka nije zabilježena | Odbiti prelaz | TENDER_DECISION_REQUIRED | API+DB | v2/apps/web/src/server/tender-lifecycle.integration.test.ts: it("priprema bez odluke o učešću je TENDER_DECISION_REQUIRED") | COVERED |
| M08-004 | PRELAZ | `PREPARATION → SUBMITTED` | OWNER | `deadline_at` nedostaje | Odbiti predaju | TENDER_DEADLINE_REQUIRED | API | - | NOT_IMPLEMENTED |
| M08-005 | PRELAZ | `PREPARATION → SUBMITTED` | OWNER | Obavezna checklist stavka je MISSING | Odbiti i navesti stavke koje nedostaju | TENDER_CHECKLIST_INCOMPLETE | API+DB | v2/apps/web/src/server/tender-pricing.integration.test.ts: it("kontrolna lista blokira predaju dok stavke nijesu riješene") | COVERED |
| M08-006 | PRELAZ | `WON/LOST/WITHDRAWN/CANCELLED` | PROJECT_MANAGER | Ishod fali ili ne odgovara statusu | Odbiti zatvaranje | TENDER_OUTCOME_REASON_REQUIRED | API+DB | - | NOT_IMPLEMENTED |
| M08-007 | VEZA | M8 → M2 obaveze pri `PREPARATION` | OWNER | Ponovni zahtjev za isti tender i tip roka | Ne praviti duplikat obaveze | - | API+DB | - | NOT_IMPLEMENTED |
| M08-008 | UNOS | Kreiranje tendera sa negativnom cijenom | OWNER | `submittedValueAmount < 0` | Odbiti bez tender reda | VALIDATION_FAILED | API+DB | v2/apps/web/src/server/tender-lifecycle.integration.test.ts: it("negativan iznos ne pravi tender") | COVERED |
| M08-009 | DOZVOLA | Kreiranje/izmjena tendera | OWNER | Firma A, `COMPANY` scope | Dozvoliti važeći create i manage | - | API+DB | v2/apps/web/src/server/tender-lifecycle.integration.test.ts: it("novi tender je OPPORTUNITY, a ne DRAFT") | COVERED |
| M08-010 | DOZVOLA | `tenders.manage` | PROJECT_MANAGER | Ista firma, dozvoljeni tender | Dozvoliti manage, ne dodijeliti price approval | - | API | - | NOT_IMPLEMENTED |
| M08-011 | DOZVOLA | `tenders.manage` | ACCOUNTANT; WORKER | Pokušaj izmjene tendera | Odbiti bez izmjene | FORBIDDEN | API+DB | v2/apps/web/src/server/tender-lifecycle.integration.test.ts: it("ACCOUNTANT i WORKER ne smiju manage") | COVERED |
| M08-012 | DOZVOLA | `tenders.view/manage` | SITE_SUPERVISOR | Pokušaj čitanja ili izmjene | Odbiti tender pristup | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M08-013 | DOZVOLA | `tenders.view/manage` | DRIVER | Pokušaj čitanja ili izmjene | Odbiti tender pristup | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M08-014 | DOZVOLA | `tenders.view/manage` | MACHINE_OPERATOR | Pokušaj čitanja ili izmjene | Odbiti tender pristup | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M08-015 | DOZVOLA | `tenders.view/manage` | MECHANIC | Pokušaj čitanja ili izmjene | Odbiti tender pristup | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M08-016 | DOZVOLA | Tender detalj i ponuđena vrijednost | ACCOUNTANT | `COMPANY` scope, isti tenant | Dozvoliti vrijednost/ishod; ne slati kalkulaciju ni maržu | - | API+DB | - | NOT_IMPLEMENTED |
| M08-017 | DOZVOLA | `GET /api/tenders/:id/boq` | ACCOUNTANT | BOQ s internim `unit_cost_cents` | Odbiti; tijelo ne sadrži trošak ni total | FORBIDDEN | API+DB | - | NOT_IMPLEMENTED |
| M08-018 | DOZVOLA | `GET /api/tenders/:id/calculation` | ACCOUNTANT | Tender u istoj firmi | Odbiti kalkulaciju | FORBIDDEN | API+DB | v2/apps/web/src/server/tender-pricing.integration.test.ts: it("ACCOUNTANT ne dobija kalkulaciju (FORBIDDEN)") | COVERED |
| M08-019 | DOZVOLA | Tender CSV marža | ACCOUNTANT | Izvoz firme, bez `price.manage` | Vrijednost ostaje; marža/markup ne izlazi | - | API | v2/apps/web/src/app/api/tenders/export/route.test.ts: it("prenosi oba filtera, štiti formule i skriva maržu bez dozvole") | COVERED |
| M08-020 | DOZVOLA | TENDERS PDF/XLSX izvještaj marža | ACCOUNTANT | `reports.view` i `export.data` prolaze | Izvještaj ne sadrži maržu ni internu kalkulaciju | - | API+DB | - | NOT_IMPLEMENTED |
| M08-021 | DOZVOLA | `tenders.price.approve` | ACCOUNTANT | Revizija čeka odobrenje | Odbiti odobrenje | FORBIDDEN | API+DB | v2/apps/web/src/server/tender-pricing.integration.test.ts: it("samo vlasnik odobrava reviziju") | COVERED |
| M08-022 | DOZVOLA | `tenders.price.approve` | PROJECT_MANAGER | Revizija čeka odobrenje | Odbiti; PM ne odobrava vlastiti prijedlog | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M08-023 | DOZVOLA | `tenders.price.approve` | ADMIN | Revizija čeka odobrenje | Dozvoliti uz bilježenje odobravaoca | - | API+DB | - | NOT_IMPLEMENTED |
| M08-024 | PRELAZ | Nova revizija iznad praga promjene | OWNER | Promjena ponuđene cijene prelazi 5% | Revizija čeka odobrenje | TENDER_PRICE_APPROVAL_REQUIRED | API+DB | v2/apps/web/src/server/tender-pricing.integration.test.ts: it("prva revizija ne traži odobrenje, veliki popust traži") | COVERED |
| M08-025 | PRELAZ | Nova revizija ispod minimalne marže | PROJECT_MANAGER | Marža je ispod `companies.min_markup_pct` | Revizija čeka OWNER/ADMIN | TENDER_PRICE_APPROVAL_REQUIRED | API+DB | - | NOT_IMPLEMENTED |
| M08-026 | PRELAZ | `SUBMITTED` uz neodobreni `current_revision` | PROJECT_MANAGER | Revizija traži odobrenje | Odbiti; cijena/status ne mijenjaju se | TENDER_PRICE_APPROVAL_REQUIRED | API+DB | - | NOT_IMPLEMENTED |
| M08-027 | DOZVOLA | Ručni `submittedValueAmount` PATCH | PROJECT_MANAGER | Razlog postoji; revizija/prag nije provjeren | Odbiti bypass; cijena se mijenja samo kroz odobrenu reviziju | TENDER_PRICE_APPROVAL_REQUIRED | API+DB | - | NOT_IMPLEMENTED |
| M08-028 | UNOS | PATCH sa nevažećim statusom i drugim poljima | OWNER | Nedozvoljen status uz naslov/cijenu u istom tijelu | Odbiti cijeli zahtjev bez ikakvog side-effecta | TENDER_INVALID_STATUS | API+DB | - | NOT_IMPLEMENTED |
| M08-029 | PRELAZ | Izmjena odobrene revizije | OWNER | Direktni UPDATE mijenja `markup_pct` | DB triger odbija prepisivanje | TENDER_PRICE_REVISION_IMMUTABLE | DB | v2/apps/web/src/server/tender-pricing.integration.test.ts: it("revizija je append-only: UPDATE na odobrenoj reviziji pada") | COVERED |
| M08-030 | UNOS | Kreiranje tendera sa nepoznatim partner ID-em | OWNER | Partner ne postoji u tenant-u | Odbiti bez tender reda | VALIDATION_FAILED | API+DB | v2/apps/web/src/server/tender-lifecycle.integration.test.ts: it("nepoznat partner se odbija") | COVERED |
| M08-031 | UNOS | Kreiranje tendera sa neaktivnim partnerom | OWNER | Partner je deaktiviran | Odbiti novi tender | VALIDATION_FAILED | API+DB | v2/apps/web/src/server/tender-convert.integration.test.ts: it("deaktiviran partner ne može na novi tender") | COVERED |
| M08-032 | UNOS | Naručilac mora imati CLIENT ulogu | OWNER | Partner je aktivan, ali nije CLIENT | Odbiti ili primijeniti usaglašenu M11 ulogu | VALIDATION_FAILED | API+DB | - | NOT_IMPLEMENTED |
| M08-033 | UNOS | PATCH promjena naručioca | PROJECT_MANAGER | ID je neaktivan, pogrešne uloge ili tuđeg tenant-a | Odbiti prije izmjene tendera | VALIDATION_FAILED | API+DB | - | NOT_IMPLEMENTED |
| M08-034 | DOZVOLA | GET tendera firme A | OWNER; druga firma | Actor je OWNER firme B | Ne vratiti tender ni metapodatke | NOT_FOUND | API+DB | v2/apps/web/src/server/tender-lifecycle.integration.test.ts: it("firma B ne vidi tender firme A") | COVERED |
| M08-035 | DOZVOLA | GET BOQ/checklist/outcome firme A | OWNER; druga firma | ID pripada tenant-u A, actor tenant-u B | Prazno/NOT_FOUND; bez cijene ili statusa | NOT_FOUND | API+DB | - | NOT_IMPLEMENTED |
| M08-036 | DOZVOLA | Tender GET/POST/PATCH bez sesije | neprijavljen | Nema valjane sesije | Odbiti prije servisa i DB side-effecta | UNAUTHENTICATED | API | - | NOT_IMPLEMENTED |
| M08-037 | DOZVOLA | PROJECTS scope tendera | PROJECT_MANAGER | Tender nije vezan za dodijeljeni aktivni projekat | Odbiti čitanje/upis | FORBIDDEN | API+DB | - | NOT_IMPLEMENTED |
| M08-038 | PRELAZ | Kalkulacija jedne BOQ stavke | OWNER | 10 m3 × 100 BAM | Direktni trošak je 1.000,00 BAM | - | API+DB | v2/apps/web/src/server/tender-pricing.integration.test.ts: it("kalkulacija sabira predmjer i daje maržu") | COVERED |
| M08-039 | DOZVOLA | Odobrenje revizije | OWNER | Revizija traži approval | Dozvoliti jednom; ponavljanje je konflikt | CONFLICT | API+DB | v2/apps/web/src/server/tender-pricing.integration.test.ts: it("samo vlasnik odobrava reviziju") | COVERED |
| M08-040 | PRELAZ | Konverzija tendera u statusu koji nije WON | OWNER | `OPPORTUNITY` | Odbiti bez projekta i claim-a | TENDER_INVALID_STATUS | API+DB | v2/apps/web/src/server/tender-convert.integration.test.ts: it("convert iz OPPORTUNITY je TENDER_INVALID_STATUS") | COVERED |
| M08-041 | PRELAZ | Druga konverzija istog WON tendera | OWNER | `converted_project_id` već postoji | Odbiti; ne praviti drugi projekat | ALREADY_CONVERTED | API+DB | v2/apps/web/src/server/tender-convert.integration.test.ts: it("drugi convert je ALREADY_CONVERTED i ne pravi drugi projekat") | COVERED |
| M08-042 | DOZVOLA | Konverzija tendera | ACCOUNTANT | Tender je WON | Odbiti bez projekta | FORBIDDEN | API+DB | v2/apps/web/src/server/tender-convert.integration.test.ts: it("ACCOUNTANT ne smije convert") | COVERED |
| M08-043 | VEZA | M8 → M6 `contract_value_cents` | OWNER | Više revizija, zadnja nije odobrena | Prenijeti samo zadnju odobrenu vrijednost | - | API+DB | - | NOT_IMPLEMENTED |
| M08-044 | VEZA | M8 → M6 BOQ konverzija | OWNER | Tender stavke imaju trošak i cijenu | Kopirati `unit_price`; ne izlagati/ne kopirati interni `unit_cost` | - | API+DB | - | NOT_IMPLEMENTED |
| M08-045 | VEZA | M8 → M6 faze, obaveze i tim | OWNER | Konverzija uspije | Prenijeti predviđeni opseg jednom, bez djelimičnog projekta | - | API+DB | - | NOT_IMPLEMENTED |
| M08-046 | VEZA | M8 → M1 prilog pri konverziji | OWNER | Tender ima spreman prilog | Napraviti novu vezu na isti blob; izvor ostaje na tenderu | - | API+DB | v2/apps/web/src/server/tender-convert.integration.test.ts: it("convert ne prebacuje prilog na projekat") | COVERED |
| M08-047 | UNOS | Bankarska garancija bez roka | PROJECT_MANAGER | `guaranteeType` je unesen, `validUntil` fali | Odbiti bez reda garancije | VALIDATION_FAILED | API+DB | - | NOT_IMPLEMENTED |
| M08-048 | PRELAZ | Povrat garancije | OWNER | Garancija je već vraćena | Idempotentan retry; bez duplog audita ili promjene | - | API+DB | - | NOT_IMPLEMENTED |
| M08-049 | VEZA | M8 garancija → M12 dashboard/podsjetnik | OWNER | Garancija ističe za 30 dana; nije vraćena | Vidljiva akcija i zahtijevani podsjetnik, tenant-scope i dedupe | - | API+DB | - | NOT_IMPLEMENTED |
| M08-050 | DOZVOLA | Tender performance marža | ACCOUNTANT | Postoje WON/LOST tenderi s revizijama | Brojevi ostaju; prosječna marža je null | - | API+DB | v2/apps/web/src/server/tender-pricing.integration.test.ts: it("uspješnost broji dobijene i marže samo uz pravo cijene") | COVERED |
| M08-051 | DOZVOLA | Tender performance marža | OWNER | Ista firma, cijena vidljiva | Marža se računa iz revizija | - | API+DB | v2/apps/web/src/server/tender-pricing.integration.test.ts: it("uspješnost broji dobijene i marže samo uz pravo cijene") | COVERED |

## Ograničenja dokaza

M08-017, M08-026–028 i M08-043–049 pokrivaju statički otvorene granice ili testne praznine. Nijedan navedeni test nije pokrenut; `COVERED` ne potvrđuje runtime ponašanje ni uspješan prolaz.