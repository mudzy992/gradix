# STATE — M05 P1/P3

## Završeno
- Aktivna grana `arena/7b5ea9bf-gradix`; opseg samo P1/M05-F001/F002 i P3.
- P2/M05-F003, ostali M5 i M7 nisu odobreni; prag ostaje `>=`.
- Implementation and fixture commits pushed: `dc9e38e`, `cb4612e`, `39a5822`.
- CI `48956822146` anotira dvije P2 greške; MinIO `48956822162` je uspješan.

## U radu
- Revise/API/DB guardi: `origin=FAULT` traži `faultId`; supplied link mora biti approved i match tenant/machine/project.
- Latest CI ne anotira F8 warranty, equipment-scope ni data-health padove; P1 prolaz nije nezavisno potvrđen.
- P2 CI `OPEN`/0 vs `APPROVED`/1 ostaje van scope-a; testovi nisu mijenjani.
- Lokalni ESLint/typecheck i coverage/matrix checkeri prolaze; 62 DB integration testa `skipped` bez URL-ova.
- E2E shard, a11y i post-test preflight su preskočeni; P3 runtime dokaz nedostaje.
- `money.json` izmjena ostaje lokalna, unstaged; audit hook nije zaobiđen.

## Sljedeće
- Ne širiti scope na P2; odlučiti kako dokazati P3 mimo CI kapije koja zavisi od P2 testova.
- Ne otvarati PR dok DB/E2E/a11y/preflight gateovi nisu dokazani.
- Coolify pregled migracije uz `RUN_MIGRATIONS=true`; ne merge-ovati.

## Pitanja za vlasnika
- P2/M05-F003 ostaje na čekanju vlasnikove odluke.
- Odobriti li pokretanje 20x E2E stability workflow za P3? Standard E2E je P2-gated.
- Audit-lint allowlist za quality registry nije odobren; hook se ne zaobilazi.
