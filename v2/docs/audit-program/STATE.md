# STATE — M05 P1/P3

## Završeno
- Aktivna grana `arena/7b5ea9bf-gradix`; autorizovan je samo P1/M05-F001/F002 i P3.
- P2/M05-F003, ostali M5 i M7 nisu odobreni; prag ostaje `>=`.
- Crveni baseline: [CI 48839351081], SHA `ba84fb711281d024073d568c93a3646f8a6b262a`.
- [CI 48839351091] MinIO je uspješan za isti baseline SHA.
- Testovi su bili u `ba84fb7` prije autorizacije; anotacije bilježe 200/403 i neuspjele DB guard assertione.
- Dodani su `NEEDS_APPROVAL` i `FAULT_NOT_APPROVED`; OpenAPI je regenerisan/provjeren.
- P3 spec je u `v2/apps/web/e2e/mehanizacija-deep.spec.ts`, tag `@deep-mehanizacija`; seed nije mijenjan.

## U radu
- Revise odbija svaki `status=APPROVED` prije revision upisa; M9 provjerava odobreni fault link.
- Nova aditivna migracija: `20261127140000_m05_f001_f002_guards/migration.sql`; postojeći redovi se ne prepravljaju.
- Lokalni ESLint, web/contracts typecheck, 22 contracts testa i OpenAPI generate/check su prošli.
- Četiri DB integration fajla: 48 testova `skipped`; nema DATABASE_URL/DATABASE_ADMIN_URL.
- E2E i migracija nisu izvršeni nad bazom; zelen DB/API/E2E dokaz još nedostaje.
- Hook odbija staged `v2/quality/registry/application/money.json` kao van M05 allowlist-e; izmjena je lokalna.
- CI nakon izmjena nije provjeren; summaries, E2E shards, a11y i preflight nisu potvrđeni.
- P2 create/sync testovi ostaju netaknuta crvena kapija (`OPEN`/0 umjesto `APPROVED`/1).

## Sljedeće
- Pushati samo aktivnu granu; provjeriti sve tražene gateove na istom SHA prije PR-a.
- PR arena → `v2-bootstrap` tek kad su oba DB summary `skipped=0`, E2E shards, a11y i preflight zeleni.
- Ne merge-ovati; Coolify pregled uključuje migraciju i `RUN_MIGRATIONS=true`.

## Pitanja za vlasnika
- P2/M05-F003 ostaje na čekanju vlasnikove odluke.
- Odobriti li proširenje audit-lint allowlist-e za quality registry? Hook se ne zaobilazi.
