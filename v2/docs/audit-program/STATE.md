# STATE — M05 P1/P3 + Option A P2

## Završeno
- Scope: P1/M05-F001/F002, P3, i Option A samo za dvije P2 create/sync greške; ostali M5/M7 van scope-a.
- Prag: poznat trošak `<` odobri, `>=` čeka odobrenje, null ostaje `OPEN`; `revise` nikad ne odobrava.
- Commiti: `76bf4a1` test, `c9d6dc6` fix, `b5c5a66` docs, `24b3b3c` izolacija fixture-a.
- `71d186a..b5c5a66`: 6 fajlova, 193 insertions/47 deletions; `24b3b3c`: 1 fajl, 11/6.
- CI `48957421574` je pokazao P2 baseline `OPEN`/0 umjesto `APPROVED`/1; MinIO `48957421591` prošao.
- CI `48990199949` pao je: approved-fault fixture kreirao dva B naloga prije tenant-isolation asercije.
- Fixture je izolovan; CI `48991095071` na `24b3b3c5df1f535c424b403d615a09fac565106e` prošao full verify.
- MinIO `48991095070` prošao; migracija nije primijenjena na deployment.

## U radu
- Lokalno 43 DB testa `skipped` bez DB URL-ova; CI `48991095071` prošao DB suite na pravoj bazi.
- Fokusirani ESLint, web typecheck, audit-lint (63 fajla) i `git diff --check` prošli.
- #418 anotacija je smoke `pageerror` (`smoke.spec.ts:93`); run `48984398588` 20x davao 0/4 na 5 shardova.
- Noviji CI je prošao jedan `@smoke`/`@deep` run; 20x stability nije ponovljen. #418 uzrok nije potvrđen.
- `NAV_ENTRIES`: `v2/apps/web/src/components/nav.ts:26`; `/ured/tenderi` — `tenders-shared.ts:36,41`.
- `/ured/dnevnik` — `dnevnik-client.tsx:36,58`; `/ured/izvjestaji` — `reports-client.tsx:14`.
- Skriveni dialog datumi: `/ured/nabavka` — `purchase-forms.tsx:70`; `/ured/sati-masine` — `machine-work-log-create.tsx:32`.
- `/ured/gorivo` — `fuel-entry-create.tsx:33`; `/ured/ture` — `haul-create.tsx:28`.
- `/ured/dnevni-pregled` — `daily-check-create.tsx:40`; `/ured/kvarovi` — `fault-create.tsx:28`.
- `/ured/trosak-masina` — `cost-rate-form.tsx:32`; kandidati, ne potvrđeni uzroci. Nema izmjene #418 koda.
- Stash `stash@{0}` ostaje netaknut; uključuje pre-existing `money.json` izmjenu.

## Sljedeće
- Bez širenja Option A; ne mijenjati `revise`, prag ni postojeća testna očekivanja.
- #418 ostaje read-only; migraciju/deployment pregledati u Coolify uz `RUN_MIGRATIONS=true` prije merge-a.

## Pitanja za vlasnika
- Ostatak M05-F003 ostaje van odobrenog scope-a; #418 uzrok nije potvrđen.
- Audit-lint allowlist nije odobren; hook nije zaobiđen.
