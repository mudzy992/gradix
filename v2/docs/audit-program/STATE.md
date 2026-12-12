# STATE — M05

## Završeno
- Aktivna grana `arena/7b5ea9bf-gradix`; CI baseline SHA `ba84fb711281d024073d568c93a3646f8a6b262a`.
- [CI 48839351081] je crven; [MinIO 48839351091] je uspješan na istom SHA.
- D-045 je zapisan doslovno u `ODLUKE.md`; `MODE.txt` je `IMPL M05`.
- Prag `>=` ostaje; ova faza obuhvata samo P1 i P3, bez P2/M05-F003.
- `git log --oneline -- <fajl>`: testni fajlovi su u `ba84fb7 test(m05): add approval and service-order regression tests`.
- Taj testni commit prethodi frazi `KREĆEMO U KODIRANJE: 5`.

## U radu
- Crveno na neizmijenjenom kodu: revise vraća 200 umjesto očekivanog 403.
- Fault DB INSERT/UPDATE guard testovi padaju: `expected undefined to be truthy`.
- M9 API za OPEN fault vraća 200 umjesto 403; DB order INSERT/UPDATE guardovi padaju.
- P2 create/sync testovi ostaju netaknuti: `OPEN`/0 umjesto očekivanog `APPROVED`/1.
- P3 spec `mehanizacija-deep.spec.ts` ima revise, M9, OWNER i ADMIN scenarije; CI E2E je preskočio.
- CI log/artefakt dohvat je završio `EOF`; sažeci skipped i ostali kriteriji nisu provjereni.
- Lokalni DB/E2E testovi nisu pokrenuti.

## Sljedeće
- Minimalni P1 API/DB/M9 popravci i aditivna migracija; P3 E2E bez izmjene workflowa.
- Seed ne dopunjavati osim ako testovi pokažu da je potrebno; izmjene samo u `apps/web/scripts`.
- U Coolifyju primijeniti migracije uz `RUN_MIGRATIONS=true`.
- Pokrenuti testove i puni CI; PR tek kad su traženi poslovi zeleni na tačnom SHA. Ne merge-ovati.

## Pitanja za vlasnika
- P2/M05-F003 nije odobren; čekati vlasnikovu odluku prije implementacije ispod praga.
