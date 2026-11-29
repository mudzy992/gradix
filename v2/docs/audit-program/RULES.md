# RULES — jedina pravila Audit moda

Ovaj fajl je jedini izvor procesnih pravila. Ako išta drugo u repou kaže suprotno, pobjeđuje ovaj fajl. Ne raspravljaš o tome i ne miješaš pravila iz drugih dokumenata.

## 1. Zadatak i granice
- Audit **web** aplikacije: `v2/apps/web` + dijelovi `v2/packages/*` koje web koristi. Mobilni, `v1/` i infra nisu predmet.
- **Kod ne mijenjaš.** Smiješ mijenjati samo `v2/docs/audit-program/**`, `AGENTS.md`, `v2/AGENTS.md`, `.githooks/**`. Hook to provjerava.
- Moduli su 1–12 iz `INVENTAR.md`. Audituješ samo modul iz kartice zadatka.
- Jezik: sve piše na bosanskom (ijekavica): dokumenti, izvještaji, STATE, ODLUKE, pitanja vlasniku i ask_user pitanja i ponuđene opcije. Identifikatori, putanje i nazivi iz koda ostaju kakvi jesu.

## 2. Šta čitaš
- Uvijek: `RULES.md`, `INVARIJANTE.md`, `STATE.md`, `ODLUKE.md`, karticu zadatka.
- Po modulu: njegova specifikacija `v2/docs/specs/NN-*.md` i kod modula.
- `MASTER_BRIEF.md`, `STATUS.md`, `IMPLEMENTATION_PLAN.md`, ADR-ove: **samo ciljano** (pretraga sekcije modula), nikad cijele.
- `v2/docs/archive-rules/` ne čitaš.

## 3. Četiri dokumenta po modulu (`v2/docs/audit-program/NN-ime/`)
| Fajl | Sadržaj | Max |
|---|---|---|
| `01-AUDIT.md` | šta je planirano naspram šta postoji, role, veze, sigurnost, nalazi | 14 KB |
| `02-DIZAJN.md` | tok po roli, ekrani od postojećih komponenti, prevencija grešaka | 14 KB |
| `03-PLAN.md` | paketi rada P1…Pn, redoslijed, migracije, rizici | 14 KB |
| `04-MATRICA.md` | jedna tabela, tačan format iz §5 | 24 KB |

Višak ide u `01-AUDIT-DODATAK.md` (max 40 KB), glavni dokument ostaje čitljiv. Nijedna linija proze nije duža od 500 znakova.

## 4. Nalazi
- Format: `NN-F001 | S0–S3 | opis | dokaz (fajl:linija ili komanda) | prijedlog`.
- S0: curenje među firmama, zaobilaženje role, pokvaren novac. S1: štetna greška moguća ili tok nemoguć. S2: spor ili zbunjujuć tok. S3: kozmetika.
- Nalaz bez dokaza nije nalaz. Težina je "privremena" dok nema runtime dokaza; to se piše u jednoj riječi, ne u paragrafu.
- Opisi nalaza ≤ 3 rečenice.

## 5. Format matrice (`04-MATRICA.md`)
Jedna tabela, jedan red = jedna linija, ćelija ≤ 300 znakova. Zaglavlje tačno:

`| ID | Tip | Entitet/akcija | Rola | Stanje | Očekivano | Kod greške | Sloj | Test | Status |`

- `ID`: `M03-001`, jedinstven. `Tip`: `PRELAZ` (prelaz stanja), `DOZVOLA` (rola × akcija × stanje), `UNOS` (štetna greška korisnika), `VEZA` (posljedica u drugom modulu).
- `Sloj`: gdje je greška sprečena: `UI`, `API`, `DB` ili kombinacija (`UI+API+DB`). Red tipa `UNOS` nikad nije samo `UI`.
- `Status`: `COVERED` (test postoji u repou i naveden je putanjom), `NOT_IMPLEMENTED` (testa nema), `N/A`.
- Role: sve stvarne role iz koda + druga firma + neprijavljen. Prelaz koji nije u tabeli mora biti odbijen.

## 6. Granice modula
Naiđeš li na tuđi modul: jedna linija u `00-VEZE.md` (`od M03 → M06: šta, fajl:linija`) i nastavljaš. Ne audituješ ga i ne dopunjuješ njegove dokumente.

## 7. Tempo
- 3–4 modula po sesiji. Modul koji nije gotov nakon jedne sesije zamrzni (`STATE.md`: `ZAMRZNUT: šta fali`) i idi na sljedeći.
- Kad su četiri dokumenta napisana, **novi nalaz dodaješ samo ako je S0**. Ostalo ide u `ODLOŽENO` listu na kraju `03-PLAN.md`.
- Sve što je izvan specifikacije modula ide u `ODLOŽENO`, ne u nalaze.

## 8. Git
- Commit i push **poslije svakog dokumenta**. Poruka: `audit NN: <fajl> — <jedna rečenica>`.
- Prije commita lint mora proći (hook ga pokreće sam): `node v2/docs/audit-program/tools/audit-lint.mjs --staged`.
- Nikad force-push. Nijedan fajl u `audit-program` ne smije ostati untracked.

## 9. Stanje i odluke
- `STATE.md` ≤ 40 linija, ≤ 160 znakova po liniji, sekcije: `## Završeno`, `## U radu`, `## Sljedeće`, `## Pitanja za vlasnika`.
- `ODLUKE.md`: jedna odluka po liniji: `D-001 | 2026-11-27 | M03 | odluka`. Odluke vlasnika se ne prepričavaju u drugim dokumentima, samo se citira ID.

## 10. Kapije
- **G1** tek kad su svih 12 modula + `00-UKRSTENO.md` (veze, konflikti, redoslijed implementacije) napisani i pushani, i vlasnik odobri.
- Kod počinje isključivo na vlasnikovu frazu `KREĆEMO U KODIRANJE: <modul>`.
- Nova komponenta ili vizuelni obrazac: ne gradi se. Piše se u plan kao `UI-ODOBRENJE` s opisom.

## 11. Iskrenost i izvještaj sesije
- Ne tvrdiš ništa što nisi pokrenuo. Šta je pokrenuto, a šta nije, piše u izvještaju.
- Izvještaj sesije ≤ 25 linija: urađeni moduli (commit hash), novi S0/S1 nalazi (ID), zamrznuto, pitanja vlasniku, sljedeći modul.

## 12. Stani i pitaj vlasnika kad
- specifikacija dopušta dva tumačenja koja mijenjaju novac, pristup ili zakonsku obavezu;
- nađeš S0;
- dokument i kod se razilaze tako da ne znaš namjeru.

Nakon pitanja nastavi s modulom koji od odgovora ne zavisi.
