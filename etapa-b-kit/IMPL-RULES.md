# IMPL-RULES — pravila Etape B (implementacija jednog modula)

Aktivna su samo kad `MODE.txt` sadrži `IMPL Mxx`. Tada su ovo jedina procesna pravila; `RULES.md` (Audit mod) i `archive-rules/` ne čitaš. Poslovne invarijante su u `INVARIJANTE.md`.

## 1. Obim
- Radiš samo modul iz `MODE.txt` i samo pakete koje kartica zadatka navodi. Šta kartica ne navodi, ne radiš.
- Smiješ mijenjati `v2/apps/web/**` i `v2/packages/**` (samo ono što modul nužno traži), plus audit dokumente modula (matrica, nalazi, STATE). Mobilni, specifikacije, `v1/`, `.env*` se ne diraju; hook to provjerava.
- Neodlučena pitanja (`STATE.md`, `ODLUKE.md` bez odluke) ne implementiraš. Ponašanje koje nije odlučeno ostaje kakvo jeste; upiši pitanje vlasniku i nastavi sa nezavisnim paketom.

## 2. Ciklus jednog paketa (uvijek ovim redom)
1. **Crveno prvo.** Napiši test koji na trenutnom kodu pada i dokazuje nalaz. Pokreni ga i zapiši stvaran izlaz. Ako testovi traže bazu koje nemaš, kaži to izričito (§6), ne glumi da si ga pokrenuo.
2. **Najmanja izmjena** koja test pravi zelenim. Bez refaktorisanja usput, bez proširenja opsega.
3. **Zeleno + regresija:** pokreni test, relevantni integracioni/unit skup modula, `typecheck` i `lint` zahvaćenih paketa.
4. **Dokumenti:** u `04-MATRICA.md` redove koje test pokriva prebaci iz `NOT_IMPLEMENTED` u `COVERED` sa putanjom i naslovom `it()` bloka (ne linijama); nalaz u `01-AUDIT.md` označi `ZATVOREN (commit, test)` samo ako je test zelen.
5. **Commit i push** poslije svakog paketa. Poruka: `M06 P1: <šta i zašto>`. Jedan paket = jedan commit (ili više malih, nikad jedan veliki na kraju). Nikad force-push.

## 3. Invarijante i sigurnost
- `INVARIJANTE.md` važi u cijelosti. Posebno: `withCompany`, `Money`, storno umjesto brisanja, `notify()`, nova ruta = `ROUTES` + `openapi.json`, nova tabela = migracija + RLS + grant + `privilege-matrix.tsv` + tipovi.
- Tenant RLS nije projektni opseg; opseg po projektu mora u aplikacionom sloju (API+servis) i, gdje je moguće, u bazi.
- Odbijanje zahtjeva ne smije imati nuspojavu (nema upisa, revizije, obavještenja, audit zapisa o uspjehu).
- Nikad: slabljenje ili brisanje testa da prođe, `skip` bez `owner`, destruktivna migracija, promjena značenja postojećih podataka, novi vizuelni obrazac bez odobrenja (`UI-ODOBRENJE`).
- Promjena u `packages/contracts` ili `domain` mora proći `typecheck` i `test` mobilnog paketa; ako puca, STOP i prijavi.

## 4. Stani i pitaj kad
- paket traži odluku koja nije u `ODLUKE.md`;
- test otkrije nešto S0 što audit nije imao (upiši nalaz i nastavi sa drugim paketom);
- izmjena bi slomila mobilni ugovor ili tuđi modul;
- ne možeš dokazati crveno (test prolazi na starom kodu): onda nalaz možda nije stvaran; prijavi, ne "popravljaj" naslijepo.

## 5. Šta znači "gotovo"
Modul nikad ne proglašavaš gotovim. Najviše: **"SPREMAN ZA VLASNIKOV PREGLED"**, kad za svaki paket postoji dokaz crveno → zeleno ili izričit razlog zašto ga nema, matrica i nalazi su ažurni, a provjere iz §6 imaju stvarne ishode.

## 6. Provjere i iskrenost
Pokreni i zapiši stvarne brojeve (komande otkrij iz `package.json`): `typecheck`, `lint`, `test`, `test:a11y`, `check-tenant-sql`, `check-matrix-parity`, `check-application-coverage`, `db:types:check`, provjera ugovora, `check-cycles`, web `build`, mobilni `typecheck` i `test`, te `audit-lint --all`.
Ako nešto ne možeš pokrenuti (nema baze, browsera), napiši šta, zašto i šta to znači za pouzdanost. Tvrdnja bez komande nije tvrdnja.

## 7. Izvještaj paketa/sesije (≤ 25 linija, bosanski)
Za svaki paket: commit, crveni test (naziv + izlaz), zeleni izlaz, zahvaćeni fajlovi, matrični redovi koji su postali `COVERED`, nalazi zatvoreni. Zatim: šta nije pokrenuto, otvorena pitanja, lista za vlasnikov pregled uživo po roli (5–8 koraka sa jednim negativnim korakom koji mora biti odbijen) i sljedeći paket. Ažuriraj `STATE.md`.

## 8. Jezik
Sve na bosanskom (ijekavica): dokumenti, izvještaji, poruke grešaka u UI-ju. Identifikatori, putanje i nazivi iz koda ostaju.
