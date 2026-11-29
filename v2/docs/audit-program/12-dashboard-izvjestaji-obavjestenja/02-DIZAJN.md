# M12 — Siguran tok po roli

**Snimak:** 2026-11-27 · Izvori: [specifikacija 12](../../specs/12-dashboard-izvjestaji-obavjestenja.md), [01-AUDIT.md](01-AUDIT.md), [ODLUKE.md](../ODLUKE.md) D-001.

**Namjena:** prikazati tok kroz postojeće web ekrane i granice pristupa. Nije odobrenje za izmjene koda ili novog UI obrasca. Audit je statički; runtime ponašanje nije potvrđeno.

## Tok po roli

| Rola | Pregled i akcije | Izvještaji / ostalo | Granica |
|---|---|---|---|
| OWNER | Firma: rizični projekti, zabrane, istekli rokovi, nabavke, garancije i situacije. | Izvještaji/izvozi, `data_health`, status reda. | Garancije su `global:true`; otvoren scope/namjera u M12-F002. |
| ADMIN | Akcije firme i izvještaji; upravljanje health panelom. | `reports.view`, `export.data`, `users.manage`. | Ne zaključivati OWNER odluke ili pristupom prema ulozi u UI-u. |
| PROJECT_MANAGER | Akcije po dodijeljenim projektima, kašnjenja, dani bez potvrde i tenderski rokovi. | Izvještaji prema dozvoli izvora i trenutnom projektnom opsegu. | `risky-projects` servis ne prima opseg; M12-F001 je otvoren. |
| SITE_SUPERVISOR | Zadaci, HSE mjere i dnevnik za dodijeljene projekte. | Nema M12 izvještajne dozvole u matrici `reports.view`. | Ne proširivati finance/report pregled preko kartice. |
| ACCOUNTANT | Periodi, neslaganja računa, troškovi za odobrenje i satnice koje nedostaju. | Izvještaji uz `export.data` i dozvolu izvora. | Rizični projekti endpoint ipak dozvoljava `dashboard.view`; razriješiti M12-F001. |
| MECHANIC | Moji nalozi, čekanje dijelova i dospjelo preventivno održavanje. | Bez M12 izvještajne dozvole. | Akcije vežu dodijeljenog mehaničara i vidljivi opseg. |
| WORKER / DRIVER / MACHINE_OPERATOR | Nema `dashboard.actions.view`; ne prikazivati novi dashboard akcija. | Bez `reports.view`/`export.data`; pretraga/obavještenja samo uz autentifikaciju i vlastiti opseg. | Odbiti u API-ju, ne samo sakriti dugme. |

`dashboard.actions.view` i `dashboard.view` su različite dozvole. U `COMPANY` sesiji PM/SITE kartice se vežu za aktivne dodjele; u `PROJECTS` koriste se dodijeljeni ID-jevi. Svaka lista akcija mora vratiti iste redove koje broji kartica. Za `SELF` se ne smiju izvoditi projektni finansijski podaci.

## Tokovi na postojećim ekranima

1. **`/pregled`:** nakon sesije učitati nenulte akcije, svaku s važećim `href`; bez akcija prikazati provjereni datum/stanje, ne lažnu nulu. Zdravlje podataka ostaje samo OWNER/ADMIN. D-001 je preferencija za karticu, ne odobrenje redizajna ili izmjene `/pregled`.
2. **Akciona lista `/ured/akcije`:** otvoriti samo `key` koji server dozvoljava za trenutnu rolu. Count i redovi koriste isti `DASHBOARD_ACTIONS` upit, company i project scope; paginacija ne smije proširiti opseg. Globalna akcija je dostupna samo ako je `scope === COMPANY`; M12-F002 traži vlasničku potvrdu za garancije.
3. **Obavještenja `/obavjestenja`:** prikazati samo obavještenja trenutnog korisnika ili njegove role u njegovoj firmi. `href` mora početi s `/`; klik vodi na ekran rješenja. `dedupe_key` sprečava duplikat po firmi. In-app ostaje uključen; email bez providera se označi `BLOCKED_NO_PROVIDER`, a poruka ostaje u inboxu.
4. **`/ured/izvjestaji`:** odabrati jedan od sedam izvještaja, filtere i PDF/XLSX. Provjeriti `reports.view`, `export.data`, dozvolu izvora i opseg; ne prikazati osjetljiva polja/satnice bez posebne dozvole. Veliki izvještaj ide kroz posao i `report_jobs`, ne spor sinhroni odgovor.
5. **`/ured/izvjestaji/poslovi`:** vlasnik posla vidi stanje i preuzima samo gotov fajl. Kreiranje čuva traženi opseg/role; worker i download ponovo provjeravaju trenutnu firmu, membership, projektnu dodjelu i prava. Smanjenje prava ne otvara ranije generisan fajl.
6. **Globalna pretraga:** `Cmd/Ctrl+K` unosi tekst; server trimuje/validira upit i vraća samo tip, naslov i `href` redova koje korisnik smije vidjeti. Literalni wildcard/posebni znakovi ne smiju proširiti upit; bez vektorske pretrage.
7. **Izvoz sati/goriva:** koristiti filtere vidljivih projekata i odgovarajuće dozvole izvornog modula. M12 je read-model/izvozna granica; ne mijenjati satni ledger, fuel entries ili prava iz M5/M7.

## Prevencija grešaka i sigurnost

- Sve rute prvo provode `guard`; provjeru firme i scopea obaviti prije ID lookup-a, brojanja, detalja ili linka za download. Za `PROJECTS`, p2 se ne vraća ni u broju ni u stavkama; za drugu firmu rezultat je prazan/NOT_FOUND.
- `risky-projects` ne koristiti kao dokaz da je PM/ACCOUNTANT ograničen na dodjelu: do razrješenja F001 ne širiti taj API u UI. Uskladiti agregat i detaljnu listu istim server-side predikatom.
- Ne pretpostavljati da je `global:true` greška: prvo potvrditi vlasništvo i očekivani scope garancija (F002). Count, lista i `href` moraju ostati usklađeni nakon odluke.
- Izvještaj se ne izvršava samo zato što je red u redu. Sačuvati `requestedScope`, `requestedProjectIds`, role/dozvole; prilikom izvršenja presjeći ih s aktivnim članstvom, a pri preuzimanju provjeriti još jednom i `requested_by`.
- Izvoz dopušta samo filtere i formate iz ugovora. Greška adaptera ne smije upisati `DONE`, poslati obavještenje niti izložiti interni detalj; veliki export ne treba vraćati kroz browser-facing localhost.
- Obavještenja pišu samo kroz `notify()`; `dedupe_key` je jedinstven po firmi, `href` obavezan. Worker postavlja tenant po poslu i retry je idempotentan. Ne čitati payload reda kroz javni health endpoint.
- HSE i tender reminder kandidati iz M12-F003 ostaju otvoreni dok se ne zatvori scheduler → izvor → primalac → obavještenje; ne izvoditi zaključak o odsustvu iz samo jednog ekrana.
- Osloniti se na postojeće `Card`, `DataTable`, `FormGrid`, `Alert`, `Button` i `Dialog` obrasce. Nova kartica, overlay, filter panel ili statusni ekran zahtijeva `UI-ODOBRENJE`; ne stvarati paralelni dashboard ili notification sistem.
