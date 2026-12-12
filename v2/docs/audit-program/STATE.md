# STATE — M05 P1/P3 + Option A P2

## Završeno
- Aktivna grana `arena/7b5ea9bf-gradix`; scope P1/M05-F001/F002, P3 i strogo ograničeni Option A za dvije P2 create/sync greške.
- Bez drugih M5/M7 površina; prag ostaje `>=`, a `revise` nikad ne odobrava.
- Implementation and fixture commits pushed: `dc9e38e`, `cb4612e`, `39a5822`.
- CI `48957421574` na `71d186a` bilježi create/sync baseline `OPEN`/0 umjesto `APPROVED`/1; MinIO `48957421591` je uspješan. Test expectatione nisu mijenjane.

## U radu
- Revise/API/DB guardi: `origin=FAULT` traži `faultId`; svaki supplied link mora biti approved i match tenant/machine/project.
- Dodani API/DB regresioni testovi za approved link mismatch po tenant-u, mašini i projektu; lokalni DB suite je `skipped` bez URL-ova.
- Nema anotiranog M05 P1 pada, ali DB log je `EOF`; P1 DB prolaz nije potvrđen. F8/scope/data-health fixture greške nisu anotirane.
- Option A helper je izmijenjen za create/sync; postojeće assertions nisu mijenjane; post-fix rezultat čeka CI.
- Raniji ESLint/typecheck/matrix checkeri prošli; 64 DB testa bila su `skipped` bez URL-ova. Ponoviti validaciju.
- Stability `48984398588`: 20x, 5 shardova 0/4; React #418 u OWNER/ADMIN smoke (`smoke.spec.ts:93`). Logovi `EOF`; `verify` preskočen; P3 nepotvrđen.
- NAV_ENTRIES #418: `/ured/tenderi` `tenders-shared.ts:36,41`; `/ured/dnevnik` `dnevnik-client.tsx:36,58`; `/ured/izvjestaji` `reports-client.tsx:14`.
- Hidden-dialog dates: `/ured/nabavka` `purchase-forms.tsx:70`; `/ured/sati-masine` `machine-work-log-create.tsx:32`.
- More hidden-dialog dates: `/ured/gorivo` `fuel-entry-create.tsx:33`; `/ured/ture` `haul-create.tsx:28`; `/ured/dnevni-pregled` `daily-check-create.tsx:40`.
- Also `/ured/kvarovi` `fault-create.tsx:28`; `/ured/trosak-masina` `cost-rate-form.tsx:32`. No render-time browser/random candidate; no #418 code changed.
- Owner fix: pin company timezone and server-seed date defaults; delay relative labels until hydration ends.
- Local: 23 Option A integration tests skipped (DB URLs absent); focused ESLint and web typecheck pass.
- Standardni E2E/a11y/post-test preflight nisu dokazani; Pre-existing `money.json` izmjena sačuvana je u `stash@{0}`; audit hook nije zaobiđen.

## Sljedeće
- Ne širiti Option A izvan create/sync ispod praga; ne mijenjati test expectations.
- Eskalirati smoke React #418 zasebno, pa ponoviti P3 provjere; cross-module ispravka nije dio M05 scope-a.
- Dobiti nezavisni DB integration rezultat za P1; lokalnih DB URL-ova nema.
- Ne otvarati PR dok DB/E2E/a11y/preflight gateovi nisu dokazani.
- Coolify pregled migracije uz `RUN_MIGRATIONS=true`; ne merge-ovati.

## Pitanja za vlasnika
- Ostatak M05-F003 izvan odobrenog Option A ostaje van scope-a.
- Odobriti li zaseban scope za ispravku cross-module React #418 smoke problema, prije ponovnog P3 stability run-a?
- Audit-lint allowlist za quality registry nije odobren; hook se ne zaobilazi.
