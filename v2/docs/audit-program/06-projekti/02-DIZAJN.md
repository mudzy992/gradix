# M06 — Finansije projekta: ciljni scope dizajn

**Snimak:** 2026-11-27 · **Osnova:** [01-AUDIT.md](01-AUDIT.md), [specifikacija 06](../../specs/06-projekti-budzet-troskovi.md), `ODLUKE.md` (D-041), [RULES](../RULES.md).

**Status:** prijedlog za vlasničku trijažu; nije odobren za kodiranje. Ovaj dizajn pokriva samo finansijski pristup i M7 `WORKDAY` vezu, ne cijeli M6.

## 1. Cilj i granice

Za PM sa sesijskim `PROJECTS` opsegom, svi M6 finansijski readovi moraju koristiti isti `projectIds` iz autentifikovane sesije. ID u putanji ili filteru nije ovlaštenje. M6 je vlasnik projektnog ledger prikaza; M7 je izvor obračuna rada i satnica.

Ne odlučivati da li PM sa `scope=COMPANY` dobija firmni finansijski pregled. Ne odlučivati ni da li PM smije vidjeti pojedinačni `WORKDAY` iznos ili samo agregat. Oba pitanja ostaju vlasnička kapija prije promjene ugovora podataka.

## 2. Uloge i pristup

| Uloga/kontekst | M6 finansijski read | Granica |
|---|---|---|
| `OWNER`, `ADMIN`, `ACCOUNTANT` sa dozvolom | Po postojećem `projects.costs.view` ugovoru | Firma i role ostaju provjerene na serveru |
| `PROJECT_MANAGER`, `scope=PROJECTS` | Samo projektni ID-jevi iz sesijskog `projectIds` | Drugi projekat iste firme odbiti; ne uzimati ID iz URL-a kao grant |
| `PROJECT_MANAGER`, `scope=COMPANY` | Nerazriješeno | Sačekati odluku vlasnika; ne širiti opseg po pretpostavci |
| `SITE_SUPERVISOR`, `WORKER`, `DRIVER`, `MACHINE_OPERATOR`, `MECHANIC` | Nema `projects.costs.view` u trenutnoj matrici | Odbiti na API granici |
| Druga firma/neprijavljen | Nema pristupa | Tenant kontekst, autentifikacija i RLS ostaju obavezni |

## 3. API i servisni ugovor

- Proslijediti `userId`, `companyId`, role, sesijski `scope` i `projectIds` u `listCostEntries`, `getBudget`, `getBoq` i `getProfitability`.
- Za `scope=PROJECTS`, prije čitanja provjeriti da ciljni projekat pripada sesijskom skupu; za zbirne rute primijeniti isti skup u SQL-u, ne samo filtrirati na UI-u.
- Koristiti isti server-side helper za trošak, budžet, predmjer i profitabilnost da se ID ruta ne razilaze. Zadržati tenant uslov u svakom upitu; PROJECTS provjera nije zamjena za RLS.
- Statički pregled F5 migracije nalazi `FORCE RLS` sa `tenant_isolation` po `app.company_id`, bez uslova za dodjelu projekta. Ne tretirati postojeći RLS kao PROJECTS kontrolu; provjeriti primijenjenu DB politiku i privilegije prije odobrenja.
- Ručni trošak već prosljeđuje scope i odbija projekat izvan `projectIds`; zadržati to ponašanje i pokriti ga zajedno sa read putanjama.
- M6 ledger vraća `amount` za `WORKDAY`; dok vlasnik ne odluči, ne mijenjati polja/skrivanje iznosa niti zaključivati da `projects.costs.view` rješava M7 payroll pravilo.
- PM `scope=COMPANY` nije definisan D-041; implementacija mora čekati dodatnu odluku, ne pretvoriti nepoznati scope u `COMPANY` niti ga tiho svesti na `PROJECTS`.

## 4. Postojeće UI površine

| Površina | Granica dizajna |
|---|---|
| `/ured/projekti/[id]` — Pregled, Troškovi, Budžet, Predmjer | Koristiti postojeće tabove i komponente; prikazivati samo serverom ovlaštene podatke |
| `/api/projects/:id/costs`, `/budget`, `/boq`, `/profitability` | Svaka direktna ruta provjerava isti sesijski scope; skriven link nije kontrola pristupa |
| `/api/costs/manual` | Zadržati postojeću provjeru `scope`/`projectIds` pri unosu; odvojeno od read nalaza |
| Izvoz/profitabilnost | Provjeriti da svaka finansijska agregacija koristi isti skup projekata kao API; `WORKDAY` iznosi čekaju odluku |

Ne uvoditi novi ekran ili vizuelni obrazac bez `UI-ODOBRENJE`. UI test nije zamjena za API test.

## 5. Vlasnička pitanja i testna kapija

1. PM sa `scope=COMPANY`: da li je dozvoljen pregled finansija svih projekata firme ili se traži uža politika?
2. `WORKDAY`: smije li PM vidjeti pojedinačni iznos u ledgeru, zbir troška rada po projektu ili nijedan iznos, s obzirom na spec 07 §1.8.29?
3. Za `scope=PROJECTS`, testirati dodijeljeni projekat i nepovezani projekat iste firme kroz svaku read rutu; drugi mora biti odbijen bez curenja iznosa.
4. Dodati kontrole za drugu firmu, neprijavljen zahtjev i role bez `projects.costs.view`; zadržati ACCOUNTANT pregled i zabranu ručnog knjiženja.

Ovaj dizajn nije odobrenje izmjene API-ja, DB/RLS, UI-ja ili payroll ugovora. Implementacija ostaje iza **`KREĆEMO U KODIRANJE: 6`**.
