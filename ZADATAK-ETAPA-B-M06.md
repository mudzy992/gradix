# ZADATAK: Etapa B, modul 6 (Projekti, budžet, troškovi): projektni opseg

**KREĆEMO U KODIRANJE: 6** (vlasnička odluka; obim: paketi P1, P2, P3 i P5 iz `06-projekti/03-PLAN.md`; P4, PM `COMPANY` opseg i vidljivost `WORKDAY` iznosa **nisu odobreni**, P6 pilot također ne).

Piši na bosanskom. Ne radiš nijedan drugi modul. Ovaj zadatak ima dvije faze: **S1 prebacivanje moda** (bez poslovnog koda) i **S2 implementacija M6**.

## Šta je odlučeno, a šta nije
- **Odlučeno (D-041, D-043):** `PROJECT_MANAGER` sa sesijskim opsegom `PROJECTS` vidi finansije (troškovi, budžet, predmjer, profitabilnost) i mijenja budžet **samo** za projekte iz `ctx.projectIds`. Isti opseg važi za storno i ostala pisanja nad projektom (po matrici M6).
- **Nije odlučeno:** PM sa `COMPANY` opsegom; vidljivost pojedinačnih/agregatnih `WORKDAY` iznosa. U tim slučajevima **ponašanje ostaje kakvo je danas**; ne mijenjaš payload `amount` ni COMPANY granu. Upiši u izvještaj gdje to graniči sa tvojim izmjenama.

## S0 — priprema (prije prebacivanja)
1. `git pull --rebase`; potvrdi da je HEAD zadnji commit audita i da je stablo čisto.
2. Dvije sitne ispravke u audit dokumentima (jedan commit):
   - `STATE.md` linija "G1 — vlasnički pregled [00-UKRSTENO.md](http://00-UKRSTENO.md)" ima pokvaren link; zamijeni relativnim `[00-UKRSTENO.md](00-UKRSTENO.md)`.
   - `M03-F001` je u `00-UKRSTENO.md` S0, a provjeri težinu u glavnom `03-radno-vrijeme-sync/01-AUDIT.md`; uskladi (jedna linija) ili obrazloži razliku.
3. Tag `pre-etapa-b` na zadnji audit commit; push tag. To je tačka povratka.

## S1 — prebacivanje u Etapu B (jedan commit: `mode: Etapa B (M06)`)
U korijenu repoa je folder `etapa-b-kit/` (**ne stage-uj ga**; obriši ga običnim `rm -r` poslije kopiranja, jer je untracked). Kopiraj **doslovno**:
1. `etapa-b-kit/IMPL-RULES.md` → `v2/docs/audit-program/IMPL-RULES.md`
2. `etapa-b-kit/audit-lint.mjs` → `v2/docs/audit-program/tools/audit-lint.mjs`. Prije kopiranja uradi `diff` naspram postojeće skripte; razlika smije biti samo IMPL mod (`IMPL_ALLOW`, `IMPL_DENY`, blok o `MODE.txt` i poruka o putanjama). Ako vidiš drugu razliku, ne kopiraj i prijavi.
3. `etapa-b-kit/AGENTS.root.md` → `AGENTS.md`; `etapa-b-kit/AGENTS.v2.md` → `v2/AGENTS.md`.
4. U `ODLUKE.md` sljedeći slobodni D-broj: `D-0xx | <datum> | M06 | KREĆEMO U KODIRANJE: 6 — vlasnik; obim P1, P2, P3, P5; P4, PM COMPANY opseg i WORKDAY iznosi nisu odobreni.`
5. `v2/docs/audit-program/MODE.txt` sa tačnim sadržajem: `IMPL M06`.
6. Dokaz da kapija radi (zalijepi izlaz): (a) staged izmjena u `v2/apps/web/` prolazi; (b) staged izmjena u `v2/apps/mobile/` hook odbija; (c) staged izmjena u `v2/docs/specs/` hook odbija. Očisti probe (`git reset`).
7. `node v2/docs/audit-program/tools/audit-lint.mjs --all` iz korijena mora biti zeleno. Push.

## S2 — implementacija M6
Čitaj: `IMPL-RULES.md`, `INVARIJANTE.md`, `STATE.md`, `ODLUKE.md`, `06-projekti/01-AUDIT.md`, `02-DIZAJN.md`, `03-PLAN.md`, `04-MATRICA.md`, specifikaciju 06 (§3) i kod navedenih ruta. Ništa drugo.

**Okruženje prvo:** otkrij komande iz `package.json`, pokušaj `./infra/scripts/dev-up.sh` i zapiši pokreće li se baza. Ako ne, integracione testove **napiši**, ali u izvještaju jasno navedi da nisu pokrenuti (crveno/zeleno za njih ostaje neprovjereno); unit i typecheck pokreni svakako.

**Obrazac odbijanja:** `grep ctx.projectIds` u kodu i koristi postojeći obrazac iz drugih modula. Liste filtriraj na `ctx.projectIds`; pojedinačni ID izvan opsega odbij kodom koji matrica navodi (`FORBIDDEN`), bez nuspojave (bez upisa, revizije, obavještenja). Napiši u izvještaju koji si obrazac preuzeo i odakle. Novi kod greške samo ako ne postoji; to je promjena `contracts` pa mora proći mobilni `typecheck` i `test`.

### P1 — scope helper i test ruta (tri grupe, svaka commit sa testom i popravkom)
Jedan server-side helper za projektni opseg koji sve M6 rute moraju koristiti. Redoslijed grupa:
1. **Čitanja:** `GET /api/costs` (`app/api/costs/route.ts:21-36`), budžet GET, predmjer (BOQ), profitabilnost, liste projekata sa zbirovima.
2. **Finansijska pisanja:** `POST /api/projects/:id/budget` (`app/api/projects/[id]/budget/route.ts:53-69`, `server/project-budget-service.ts:336-350`), `POST /api/costs/:id/reverse` (`app/api/costs/[id]/reverse/route.ts:19-37`, `server/cost-entry-service.ts:808-849`), ručni trošak.
3. **Životni ciklus projekta:** status/zatvaranje/ponovno otvaranje, zadaci i komentari, dodjele i override-i.

Prije grupe napiši test (crveno), zapiši izlaz, popravi, zabilježi zeleno. **Test enumeracije ruta:** jedan integracioni test koji nabraja sve M6 finansijske i pisane rute iz `ROUTES` i pada ako se doda ruta koja nije navedena u njegovom spisku sa očekivanom politikom opsega. Za svaku rutu: PM dodijeljen projekat (dozvoljeno), PM nedodijeljen (odbijeno bez nuspojave), OWNER/ADMIN/ACCOUNTANT prema dozvoli, druga firma, neprijavljen.

### P2 — dodatni scope testovi
Budžet POST i storno van opsega bez nove revizije/storno reda u bazi; pozitivne kontrole za ručni trošak, zadatke i dodjele u opsegu.

### P3 — regresija
ACCOUNTANT čita, ne knjiži ručni trošak; OWNER/ADMIN postojeći tokovi nepromijenjeni; PM u svom projektu radi sve što je radio. Provjeri da web ekrani koje PM koristi (liste projekata, troškovi, budžet) pokazuju smisleno prazno stanje, bez rušenja, kad filter ukloni redove; **bez novih komponenti i obrazaca**.

### P5 — provjere
Pokreni po `IMPL-RULES.md` §6 i zapiši stvarne ishode.

### Dokumenti
U `06-projekti/04-MATRICA.md` redove koje test pokriva prebaci u `COVERED` sa putanjom i **naslovom** `it()` bloka (ne linijama). `M06-F001` označi `ZATVOREN (commit, test)` samo ako je test zelen; inače ostaje S0 privremen sa razlogom. U `STATE.md` upiši stanje, a "Sljedeće": vlasnički pregled M6 i odluka P0 (COMPANY, WORKDAY).

## Zabrane
Sve iz `IMPL-RULES.md`. Dodatno: ne mijenjaj `amount` payload ni COMPANY ponašanje; ne dodaji nove ekrane; ne diraj M5, M7, M8, M9 (susjedne propuste upiši u `00-VEZE.md`); ne pokreći pilot; ne proglašavaj modul gotovim.

## Izvještaj (≤ 25 linija) i STOP
Po `IMPL-RULES.md` §7: za svaku grupu P1/P2/P3 commit, crveni test sa izlazom, zeleni izlaz, zahvaćeni fajlovi, matrični redovi koji su postali `COVERED`; šta nije pokrenuto i zašto; koji si obrazac odbijanja preuzeo; lista za vlasnikov pregled uživo (PM račun sa `PROJECTS` opsegom na projektu A i B: lista troškova, budžet, pokušaj POST budžeta i storna na B mora biti odbijen; OWNER vidi oba). Zatim stani i čekaj vlasnikov pregled.
