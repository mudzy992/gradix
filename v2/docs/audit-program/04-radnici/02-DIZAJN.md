# Modul 4 — Radnici: ciljni dizajn

**Snimak:** 2026-11-27 · **Osnova:** [01-AUDIT.md](01-AUDIT.md), [zaključana specifikacija 04](../../specs/04-radnici.md), [specifikacija 02](../../specs/02-obaveze-s-rokom.md), [PRAVILA.md](../PRAVILA.md).

**Status:** prijedlog za trijažu; nije odobren za kodiranje. Nalazi i težine ostaju kandidati. Specifikacije 02/04 se ne mijenjaju ovim dokumentom. Poslovni kod ostaje netaknut do **`KREĆEMO U KODIRANJE: 4`**.

## 1. Cilj i granice

Dosljedna kadrovska evidencija u webu: radnik ostaje odvojen od korisničkog naloga; čitanje/izmjene poštuju tenant i odobreni role/scope; bitne promjene imaju i audit i čitljivu historiju; grupne izmjene su sve-ili-ništa; odlazak čuva historiju rada, prekida pristup firmi i pokreće dogovorenu retenciju; OZO set, fotografija, rokovi i vozačke kategorije idu kroz svoje vlasničke servise.

Obuhvat je web/API, M4 server servisi, potrebni shared contracts/domain, DB migracije/grants/RLS i worker. Mobilni UI/kod/test nije predmet ovog programa; M4 mobile specifikacija je handoff, ne ovlaštenje za mobile izmjene. Ne dodavati novu UI paradigmu bez `UI-ODOBRENJE` i pregleda kataloga. Ne širiti M4 na obračun M6, workday M3 ili machine/tura poslovna pravila M5 mimo jasnog interfejsa.

## 2. Ciljne invarijante

### 2.1 Jedan M4 vidljivosti i PATCH ugovor — M4-01/02

- Lista, profil, historija, stope, dopust i zaduženja koriste eksplicitan server-side worker access predicate; query `workerIds`, UI filter ili tenant ID sami nisu role/scope granica.
- OWNER/ADMIN, PM/šef i `COMPANY`/`PROJECTS`/`SELF` se mapiraju prema vlasnički potvrđenoj M4 politici. Ne prenositi automatski M3-ovu policy odluku na M4 bez potvrde. Razriješiti jesu li PM/šef vidljivost i historical worker lookup vezani za trenutno važeću ili historijsku dodjelu.
- `PATCH /api/workers/:id` treba imati nedvosmislen ugovor: ili partial patch uz merge s postojećim zapisom i pravilo „izostavljeno ostaje isto“, ili full replacement metod/ugovor. Eksplicitni `null` čisti samo dozvoljena nullable polja. Validirati spojeni zapis u tenant transakciji; ne pretvarati izostanak angažmana u `PERMANENT`.
- Osjetljiva polja ostaju odvojena: bez `workers.sensitive.view` nema vrijednosti ni indikacije njihovog postojanja; privilegovano čitanje je `ACCESS` audit; izmjena traži dozvolu i razlog. Satnice su samo za dozvoljene role.

### 2.2 Historija i masovne izmjene — M4-03/04

- `worker_history` bilježi sve polja iz §1.7.27 kroz single, bulk, aktivaciju i offboarding putanje; izmjena satnice bilježi `valid_from`/`valid_to` promjenu i audit. Audit events ostaje odvojeni pravni trag; oba sloja upisuju se u istoj transakciji.
- Bulk `changeTeam`, `changeSupervisor` i `newRate`: prvo provjeriti sve targete, scope/aktivnost, supervisor membership i rate overlap; nakon validacije primijeniti N izmjena kao jedan commit. Bilo koja greška daje 0 promjena. Odgovor smije prikazati po-redne razloge, ali ne i „uspješnu“ djelimičnu primjenu. Drugačija semantika zahtijeva izmjenu zaključane specifikacije.
- Ne unositi imena, kontakt ili osjetljive vrijednosti u audit metadata ako identifikator i field key zadovoljavaju dokazni zahtjev.

### 2.3 Odlazak, nalog, assignment i retencija — M4-05/06/07

- Offboarding ostaje jedna transakcija: razduženja/povrat/otpis s razlogom, historijski ispravan završetak dodjela, company membership i sesije, obaveze, `ended_at`/`is_active`, history i audit. Ne brisati radnika ni historijski workday/assignment; DB history guard se ne zaobilazi.
- Prije implementacije mapirati assignment lifecycle: `voided_at` ima drugi smisao od urednog završetka assignment perioda i može biti zabranjen kad je workday historijski dokaz. Vlasnik/odgovorni M3 dizajn mora potvrditi dozvoljeni put koji zaustavlja budući rad, ali čuva `from_date`, datum rada i dokaz. Ako nema takvog ugovora, stati i tražiti odluku, ne skidati guard.
- Odvojiti identitet naloga od članstva u firmi: odlazak najmanje zatvara membership i sesije te firme. `keepUserAccount` može, ako vlasnik potvrdi, zadržati globalni nalog za drugu firmu; ne smije zadržati pristup/sesiju u firmi koja je radnika odjavila. Definisati kako se vraća pristup i kakav je efekat zasebnog `setWorkerActive(false)` — privremena deaktivacija ili prestanak.
- Retencija prati jedinstven, auditujući datum: `ended_at`, odnosno odobreni datum deaktivacije kad `ended_at` nema. Uskladiti M2 zahtjev „objekat + red“ s `attachments` tombstone/no-DELETE ACL-om. Ne dodavati široki DELETE grant; ako je fizičko brisanje obavezno, dizajnirati najmanje privilegovani tenant-safe purge put i dokazati ga na DB preflightu. Log/audit ne smije sadržati fajl ni osjetljivi sadržaj.

### 2.4 Fotografija kroz attachment vlasništvo — M4-08

- Uvesti specifičan `/api/workers/:id/photo` tok kroz postojeći attachment/upload servis, uz `WORKER` entity ownership samo nakon dogovora o table key, read/write permission, RLS i cleanup.
- Upload validira stvarne bajtove i `image/*`, veličinu do 5 MB i pripadnost radniku istoj firmi; `photoObjectKey` nije slobodno polje koje klijent može prepisati. Prikaz koristi samo provjereni, dozvoljeni objekt; promjena/zamjena/uklanjanje ostavlja audit i dogovoreni lifecycle.
- Ne proširivati generički attachment endpoint bez razrade specifičnih prava: worker fotografija je u M4, dok su medicinski dokumenti M2 osjetljivi.

### 2.5 Odgovorni za rokove i uvoz nadređenog — M4-09/10

- Za obavezu `WORKER` bez eksplicitnog `responsible_user_id`, izvesti nadređenog kroz `workers.supervisor_id` → njegov `workers.user_id`, pa validirati aktivno članstvo iste firme. Eksplicitni odgovorni pobjeđuje.
- Vlasnik treba odrediti fallback kad je supervisor radnik bez naloga, neaktivan, nema membership ili supervisor ID nije razriješen. Kandidati su eksplicitno NULL/unassigned s vidljivim upozorenjem ili drugi odobreni član; ne pretpostavljati actor-a kao nadređenog. Isti helper važi za direct create, missing-create, import i replace; obaveze koje nisu za radnika ne nasljeđuju supervisor.
- Worker import prvo razriješi sve supervisor reference u previewu (siguran ID ili jedinstveno ime), uključujući novog nadređenog iz istog fajla. Nepostojanje, višeznačnost ili neaktivnost moraju biti vidljive prije apply-a. Ne spajati osobe automatski bez sigurnog ključa; `supervisor_id=NULL` samo uz eksplicitan prazan/odobren fallback.

### 2.6 OZO šabloni i vozačke kategorije — M4-11/12

- Dovršiti šablon-radni tok po §1.4.19: uredski ekran za upravljanje; kartica radnika bira šablon i izdaje set jednim klikom; pojedinačni povrat ostaje po redovima. API ugovor je ili pojedinačna `itemName` ili `templateId`, ne traži neiskorišten `itemName` uz šablon.
- `sizeRequired` je pravilo, ne dekoracija: tražiti/validirati veličinu za svaku stavku koja to zahtijeva; ako set ima različite veličine, prenositi per-item vrijednosti. Odbiti praznu/nevažeću stavku prije bilo kakvog insert-a; cijeli set atomaran. DB guard i API schema treba da štite isti dozvoljeni oblik. Provjeriti DELETE namjeru šablona: zaključana spec dopušta DELETE rutu, dok grants komentari opisuju no-delete — dokumentaciju uskladiti nakon vlasničke odluke.
- `driving_categories` ulazi u zajednički usage decision kao `CATEGORY` warning za `drive_vehicle`/turu; ne blokira vožnju. Istekla vozačka kao M2 dokument/obaveza je odvojeni signal, s vlastitom blokirajućom politikom. M5 i M4 dogovaraju jedan interfejs bez dupliranja pravila u `haul-service`.

## 3. DB/tenant i međumodulske granice

- Svaki servisni tok ostaje u `withCompany`; provjeriti `company_id`, RLS/FORCE RLS, composite FK, minimalni grant i efektivni `gradix_app` privilegij. Migracija/grant fajl nije dokaz primjene.
- M1 vlasništvo: korisnički identitet, membership, sesije i ACCESS audit. M2: worker obligations, odgovorni, prilozi i purge ugovor. M3: assignment/workday istorijska zaštita. M5: haul/vozački usage consumer. M6: stopa na dan rada i payroll; M4 ne mijenja obračun.
- Nove tabele/kolone ili attachment entity proširenje zahtijevaju migraciju, preflight, privilege matrix i tenant test. Ne popravljati statički nalaz ad hoc izvan odobrenog M4 opsega.

## 4. Acceptance skica

1. Scope matrix za worker list/detail/rates/history/leave/issuances po role, session scope, projektu i drugoj firmi; bez sensitive leak-a i bez cross-tenant IDOR-a.
2. Sparse PATCH, explicit-null, required-field merge, invalid merged value, concurrent update i audit/history atomicity.
3. Svaka promjena iz §1.7.27 kroz pojedinačni, bulk, rate, active/offboard tok; old/new, reason, actor i audit dosljedni.
4. Bulk N radnika s jednim neaktivnim/nepostojećim targetom, nevažećim supervisorom i rate overlapom: 0 upisa; dupli zahtjev ne duplira historiju.
5. Offboard s nerazduženom opremom, opravdanim otpisom, assignment s workday-om, membership u više firmi, `keepUserAccount` granama, sessions i rollbackom.
6. Retencija osjetljivog worker obligation priloga: `ended_at`/deactivation fallback, 24 mjeseca, objekt fail/retry, audit bez sadržaja i potvrđeni DB row/tombstone ugovor.
7. Foto upload validira format/veličinu/tenant/pravo; proizvoljan key kroz profile PATCH odbijen; zamjena/čitanje/retencija.
8. Odgovorni za worker obligation: explicit > supervisor user; bez user/membership/resolved supervisor daje odobren fallback; direct, missing, import, replace.
9. Worker import supervisor postojeći/isti fajl/ambiguous/unmatched; preview bez upisa i safe-key duplikat.
10. OZO template management/issuance, više stavki/veličina, atomicity, return pojedinačno, neispravan template/DB payload.
11. `CATEGORY` driver mismatch = warning-only; match = bez warninga; odvojeno provjeriti expired M2 licence blocker na haul.
12. DB migration/preflight/tenant/grant/RLS testovi; tek nakon odobrenja pokretati server/UI testove, typecheck, lint i build. CI, deploy i vlasnički pregled uživo su zasebni dokazi.

Ovaj dizajn je prijedlog. Ne odobrava migraciju, UI promjenu, business-code izmjenu ni mobile rad. Implementacija počinje isključivo nakon vlasnikove fraze **`KREĆEMO U KODIRANJE: 4`**.
