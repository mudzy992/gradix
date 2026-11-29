# M10 — Plan verifikacije i popravke

**Snimak:** 2026-11-27 · Izvori: [01-AUDIT.md](01-AUDIT.md), [02-DIZAJN.md](02-DIZAJN.md), [specifikacija 10](../../specs/10-dnevnik-hse.md) §§1–5.

**Status:** statički pregled završen. Testovi, lint aplikacije, build, DB/RLS probe, deploy i pilot nisu pokrenuti. Poslovni kod je nepromijenjen; izmjene koda počinju samo nakon fraze vlasnika **`KREĆEMO U KODIRANJE: 10`**.

## Etapa A — ugovori i neizmijenjeni baseline

| Paket | Aktivnost | Izlaz / kapija |
|---|---|---|
| A0 — vlasničke odluke | Potvrditi role i scope; M2 `HSE_REPORT.requires_attachment`; imenilac/period KPI-ja; ko i kako evidentira `authority_reported_at`; audit minimum za otkazivanje/podizanje zabrane; PDF zakonski šablon; M10 conflict obavijest. | Zabilježiti odluke u `ODLUKE.md`; do tada držati odgovarajuće nalaze privremenim i ne mijenjati access, zakonski tok ili M2 gate. |
| A1 — neizmijenjeni testni baseline | Pokrenuti F9 integration/domain testove i ciljani HSE/PDF/RBAC test; sačuvati komandu i stvarni izlaz. Dodati samo očekivane regresije nakon što su potvrđene poslovne odluke. | Ako test pokaže mogući S0, stati i vratiti se na vlasničku trijažu; postojeći test nije dokaz prolaza jer ga audit nije pokrenuo. |
| A2 — migracijski preflight | Provjeriti primijenjeno stanje F9 i target DB prije pisanja migracije. Pregledati RLS/grants, tenant scope, `privilege-matrix.tsv` i generisanu šemu. | Ne uređivati istorijsku F9 migraciju ako je primijenjena; svaka korekcija ide u novu, aditivnu migraciju s rollback/preflight planom. |

## Etapa B — paketi rada po zavisnosti

| Paket | Aktivnost | Dokaz / izlaz | Kapija i rizik |
|---|---|---|---|
| P1 — sync konflikt | Po D-032 dodati typed M10 payload/resolver, `entity_type`/`entity_id`, vidljivost i rješavanje za oba šefa te notifikaciju po postojećem ugovoru. M3 zadržava lifecycle. | `f9-sync.integration.test.ts`: konflikt dnevnika, tenant deny, oba šefa, resolve/retry i obostrana notifikacija; drugi incidentni zapis je dopuna. | F001; dogovoriti M3 granicu, recipijente i payload prije rada. Ne širiti M3 allowlist bez M3 ownera. |
| P2 — prilozi i inspekcijski dokaz | Uvesti server writer, tenant/scope kontrolu, potvrdu i download za dnevnik/HSE; inspekcijski PDF veže se na stvarni attachment. Dodati samo nedostajuću kolonu/vezu u novu migraciju. | Upload → confirmed → authorized download; cross-tenant/role deny; orphan/duplicate cleanup; RLS/grants/preflight i `report_attachment_id` FK test. | M10-F002; M1 attachment-service je granica. Ne prikazivati uspješan upload prije storage potvrde. |
| P3 — M2 obaveza i datum | Nakon A0 uskladiti `HSE_REPORT.requires_attachment` s M2 i očuvati atomski upis. Definisati auditirani `authority_reported_at` i vezu s M2 dokazom. | M10/M2 test: prijava, retry, prilog, review gate, rok/podsjetnik i prijavni datum; rollback ne ostavlja pola toka. | F004/F006; legal gate. Ako je F9 primijenjena, korekcija ide u novu migraciju. |
| P4 — uloge, scope i read model | Nakon A0 uskladiti `permissions.ts`, rute, server service, ekran i testove sa potvrđenim rolama. Provjeriti PROJECTS/COMPANY i WORKER self-only scope, export, prilog, PDF i obje firme. | Matrica role × endpoint/akcija × scope; API test za deny bez side-effecta i bez metapodataka; meni/E2E samo nakon server testa. | M10-F005; nikad ne zaključivati sigurnost iz skrivenog dugmeta ili RBAC testa koji poredi samo kod s kodom. |
| P5 — audit i HSE statistika | Dodati audit za cancel/lift uz actor, vrijeme i razlog. Nakon vlasničke definicije KPI-ja uskladiti formulu, tekst i period; ne mijenjati `DONE` imenilac pretpostavkom. | Audit-event rollback test; fiksni KPI skup s OPEN/DONE/CANCELLED i graničnim rokom; test naziv/izvoz. | M10-F007/F008; period i otkazane mjere mijenjaju značenje compliance pokazatelja. |
| P6 — količine, brisanje i dnevni ključ | `HAUL` veži na M5 turu i izvedenu količinu; uskladiti zabranu duplog BOQ unosa. Uvesti tombstone/version ili ekvivalent za delete retry; unique race vraća kanonski diary. | API+DB test HAUL bez reference/duplog unosa, delete → offline retry → BOQ saldo, te dva paralelna create zahtjeva za isti datum. | M10-F009/F010/F012; BOQ transakcija i offline idempotency mogu promijeniti količinu; uključiti M3/M5/M6 vlasnike. |
| P7 — firmni poslovni datum | Ujednačiti `unsignedOnly`, dnevničku pažnju i HSE rokove/statistiku na isti timezone-aware datum firme. | Domain/service test prije/poslije ponoći UTC i lokalne zone; test da svi ekrani isti zapis klasifikuju jednako. | M10-F011; ne koristiti server `current_date` kao implicitni firmni kalendar. |
| P8 — PDF ugovor | Nakon potvrde šablona dodati umanjene fotografije, kvarove/zastoje i potpisne sekcije iz konfiguracije firme; sačuvati `DRAFT_FORMAT` dok pravni/vlasnički gate nije zatvoren. | Test ekstrakcije sadržaja za sva polja i status priloga; vizuelni pregled fixture PDF-a sa slikom, više stranica, praznim i dugačkim tekstom. | M10-F003; PDF je dokazni izlaz, ne samo UI prikaz. Bez potvrde pravne forme ne skidati draft oznaku. |
| P9 — release gate | Pokrenuti ciljane M10 testove, tenant SQL/RLS probe, migracijski preflight, API/RBAC suite, audit lint, typecheck i build; tek zatim dogovoriti pilot. | Evidencija tačnih komandi/izlaza, DB ref i testni scenariji; pilot s potvrđenim rolama, dnevnikom, reportable incidentom i zabranom rada. | Nijedan audit anker nije označen kao prošao samo zato što postoji. Deploy/pilot tek nakon svih preduvjeta i saglasnosti vlasnika. |

## Migracijska i release pravila

- F9 migracija je statički pregledana, ali njeno primijenjeno stanje nije poznato. Prije bilo kakvog DDL-a uporediti schema/migration ledger na ciljnoj bazi; ne izvršavati audit iz ovog plana na produkciji.
- Ako je F9 primijenjena, ne mijenjati je retroaktivno. Prilog inspekcije, `HSE_REPORT` policy ili konflikt kolone/ograničenja idu kroz novu migraciju uz tenant-safe backfill, FORCE RLS, politike, grants, `privilege-matrix.tsv`, generisanu šemu i test preflight.
- RLS provjera obuhvata drugi tenant, COMPANY/PROJECTS/SELF scope, SELECT i svaki write path, kao i attachment download. UI hide nije zamjena za API/DB denial.
- `DRAFT_FORMAT` ostaje vidljiv u PDF-u do potvrde šablona; bez nje se ne tvrdi zakonska usklađenost. Native offline ponašanje nije potvrđeno jer mobilni kod nije auditiran.
- Svaki red matrice prelazi u `COVERED` samo uz postojeći test koji je ciljano provjeren; prolaz runtime testa bilježi se odvojeno od statusa dizajna.

## ODLOŽENO

- M10-F001–F010 i F012 ostaju S1 privremeni; M10-F011 ostaje S2 privremeni. Prioriteti iznad su plan, ne potvrda incidenta u runtime-u.
- `diaryAttention()` kartica, M12 reminder delivery/rangiranje, native mobile UI/offline i shared M3 resolver implementacija izvan dogovorenog M10 adaptera nisu M10 samostalni radovi.
- Ne dodavati novi ekran, inbox, dijalog ili mobilnu komponentu. Svako odstupanje od postojećeg UI sistema označiti `UI-ODOBRENJE` prije implementacije.
- Nisu pokrenuti testovi, lint aplikacije, typecheck, build, migration/RLS probe, deploy ni pilot; plan ne tvrdi rezultat.
