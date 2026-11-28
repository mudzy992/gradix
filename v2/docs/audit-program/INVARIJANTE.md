# INVARIJANTE — mjerilo audita (samo čitanje)

Ovo je lista poslovnih i tehničkih invarijanti Gradixa. Audit ih koristi kao provjernu listu; kršenje je nalaz (obično S0/S1). Nije skup procesnih pravila.

1. **Tenant.** Svaki upit ide kroz `withCompany` iz `@gradix/db`; nikad ručni `WHERE company_id`. RLS je uključen i forsiran, aplikacijska rola nije vlasnik tabela (`pnpm check-tenant-sql`).
2. **Novac.** Samo `Money` iz `@gradix/domain` (BigInt centi + valuta). Nikad `number`. Zaokruživanje samo kroz `roundToCents`.
3. **Vrijeme.** UTC u bazi; poslovni datum kao kalendarski datum uz zonu firme.
4. **API.** Jedan tipizirani HTTP API za web i mobilni. Svaka ruta je u `ROUTES` i `openapi.json`.
5. **Tajne.** Nikad u repou.
6. **Nove tabele.** Migracija + RLS politika + grant + `privilege-matrix.tsv` + `schema.generated.ts` zajedno.
7. **Paginacija.** Cursor je zadano; offset samo za male administrativne tabele.
8. **Pristup iz menija.** Svaka rola može iz menija stići do svake funkcije koju smije i odjaviti se; E2E to dokazuje.
9. **UI sistem.** Ekran se slaže od postojećih komponenti iz `components/ui`; sirovi elementi i heks boje su zabranjeni lintom. Nova vrsta komponente traži vlasnikovo odobrenje.
10. **Server/klijent granica.** Serverska komponenta ne prosljeđuje funkcije klijentskim komponentama.
11. **Obavještenja.** Jedini ulaz je `notify()`; `href` obavezan i počinje s `/`; `dedupe_key` jedinstven po firmi; nikad direktan upis u `notifications`.
12. **Liveness.** `/api/health` ne dira bazu.
13. **Worker.** Tenant se postavlja po poslu (`app.company_id`); posao je idempotentan.
14. **Storno.** Novčani i satni zapisi se ne brišu nego storniraju; append-only tabele se ne mijenjaju.
15. **Zabrana samoodobravanja.** Ko unese, ne odobrava vlastiti unos tamo gdje specifikacija traži drugu osobu.
16. **Email bez SMTP-a.** Email bez SMTP-a je `BLOCKED_NO_PROVIDER`; poruka ostaje u inboxu.
17. **API ugovor.** Nova ruta i njen ulaz u `ROUTES` idu u istom commitu; `openapi.json` je regenerisan.
18. **Tajne.** Nova varijabla ide u `.env.example`, nikad u repo.
