# STATE — M05 P1/P3

## Završeno
- Aktivna grana `arena/7b5ea9bf-gradix`; opseg samo P1/M05-F001/F002 i P3.
- P2/M05-F003, ostali M5 i M7 nisu odobreni; prag ostaje `>=`.
- Base CI `48839351081` je crven; `48954964207` pada na DB integration testovima.
- `48954964223` MinIO je uspješan na SHA `dc9e38e2`; nema PR-a ni merge-a.

## U radu
- `dc9e38e` je pushed; revise i approved-fault link guards su implementirani.
- M9 zahtijeva `faultId` za `origin=FAULT`; svi linkovi provjeravaju approved/tenant/machine/project na API i DB.
- R1 follow-up usklađuje F8 warranty, equipment-scope i data-health fixture-e sa guardom.
- P2 CI anotacije `OPEN`/0 umjesto `APPROVED`/1 ostaju van scope-a; nisu mijenjane.
- ESLint/typecheck, coverage/matrix checkeri prolaze; 62 DB integration testa `skipped` bez DB URL-ova.
- E2E shards, a11y, post-test preflight i CI summary skip-counts još nisu potvrđeni.
- `money.json` izmjena ostaje lokalna; hook nije zaobiđen i path nije staged.

## Sljedeće
- Ponoviti lint/typecheck; push fixture follow-up samo na ovu granu i provjeriti novi CI.
- P3/DB gate dokazati prije PR-a; PR arena → `v2-bootstrap` samo kad traženi gateovi prođu.
- Ne merge-ovati; Coolify pregled migracije obavezno uz `RUN_MIGRATIONS=true`.

## Pitanja za vlasnika
- P2/M05-F003 ostaje na čekanju vlasnikove odluke.
- Audit-lint allowlist za quality registry nije odobren; hook se ne zaobilazi.
