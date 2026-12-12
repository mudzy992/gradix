# STATE — M05 P1/P3

## Završeno
- Aktivna grana `arena/7b5ea9bf-gradix`; opseg samo P1/M05-F001/F002 i P3.
- P2/M05-F003, ostali M5 i M7 nisu odobreni; prag ostaje `>=`.
- P1 implementation pushed u `dc9e38e`; fixture/audit follow-up pushed u `cb4612e`.
- CI `48956030499` je crven; MinIO `48956030496` je zelen na istom SHA.

## U radu
- Revise i DB/API approved-fault link guards: required `faultId` za `origin=FAULT`, tenant/machine/project match.
- CI anotacije: P2 `OPEN`/0; F8 warranty 500; equipment-scope unique-key. Data-health više nije anotiran.
- Lokalni follow-up izoluje warranty fixture od auto-order triggera; scope provjerava triggerom kreirani order.
- Lokalni ESLint/typecheck i coverage/matrix checkeri prolaze; 62 DB testa `skipped` bez URL-ova.
- Novi fixture follow-up još nije DB-provjeren; P1 hosted rezultat nije nezavisno potvrđen.
- E2E shards, a11y, post-test preflight i CI summary skip counts nisu potvrđeni.
- `money.json` izmjena ostaje lokalna, unstaged; hook nije zaobiđen.

## Sljedeće
- Commit/push lokalni fixture follow-up samo na aktivnu granu; pregledati nove CI anotacije.
- Ne mijenjati P2; ne otvarati PR dok traženi DB/E2E/a11y/preflight gateovi nisu dokazani.
- Coolify pregled migracije uz `RUN_MIGRATIONS=true`; ne merge-ovati.

## Pitanja za vlasnika
- P2/M05-F003 ostaje na čekanju vlasnikove odluke.
- Audit-lint allowlist za quality registry nije odobren; hook se ne zaobilazi.
