# M08 — Plan verifikacije i popravke

**Snimak:** 2026-11-27 · Izvori: [01-AUDIT.md](01-AUDIT.md), [02-DIZAJN.md](02-DIZAJN.md), [specifikacija 08](../../specs/08-tenderi.md) §§1–5.

**Status:** statički pregled završen. Nema izvršenih testova, builda, DB/RLS probe, deploya ili pilota. Poslovni kod se ne mijenja bez **`KREĆEMO U KODIRANJE: 8`**.

| Paket | Aktivnost | Dokaz/izlaz | Kapija/rizik |
|---|---|---|---|
| P0 — predaja cijene | U istoj transakciji provjeriti da je cijena koja ide u `SUBMITTED` vezana za odobren `current_revision`; obraditi novu, staru i nedostajuću reviziju. | Servisni i DB test za PM pokušaj s neodobrenom cijenom; nema statusnog ili cjenovnog upisa. | M08-F002; ne oslanjati se na UI. Odrediti DB invariant naspram servisne kontrole prije migracije. |
| P1 — ručna cijena | Ukloniti direktni price PATCH bypass; ručni iznos i razlog postaju revizija i prolaze isti prag/odobrenje. Potvrditi šta se prikazuje nakon ručnog unosa. | Test za PM, OWNER/ADMIN odobrenje, prag, razlog, `submitted_value_cents` i kasniju konverziju. | M08-F003; ne prepisati prethodnu odobrenu reviziju. |
| P2 — BOQ povjerljivost | Ujednačiti route i servis na `tenders.price.manage`; zadržati ACCOUNTANT-ov pregled ponuđene vrijednosti/ishoda. | API test čita HTTP tijelo kao ACCOUNTANT i provjerava da nema troška; pozitivan PM/OWNER slučaj. | M08-F001; zabrana mora važiti i bez UI-ja. |
| P3 — PATCH atomski | Pomjeriti validaciju statusa i svih kapija prije `UPDATE`, ili transakcijski rollback-ovati svaku neuspješnu poslovnu odluku. | Test koji šalje izmjenu naslova/cijene i nedozvoljen status; provjeriti cijeli red i audit prije/poslije. | M08-F004; API greška ne smije sakriti sačuvan side-effect. |
| P4 — naručilac | Uskladiti provjeru create/PATCH sa M11 ulogama: postojanje, tenant, aktivnost i izabrana CLIENT semantika. | Integration test za aktivni CLIENT, neaktivni, VENDOR bez CLIENT uloge i partner sa više uloga. | Zatvoriti otvorenu odluku prije promjene; ne širiti M11 audit u M8. |
| P5 — status i podaci | Dopuniti testove za obavezan deadline, outcome/result/status vezu, no-op/retry obaveze, sve stvarne role, druge firme i anoniman zahtjev. | API/DB rezultat i dokaz bez side-effecta; matrica ažurirana tek kad test postoji. | Status matrica nije runtime dokaz; postojeći testovi su samo ankeri. |
| P6 — M6 konverzija | Sa odobrenom i neodobrenom revizijom provjeriti ugovornu vrijednost; provjeriti BOQ `unit_price`, neprebacivanje `unit_cost`, faze i retry. | `contract_value_cents` odgovara zadnjoj odobrenoj reviziji; jedan projekat; bez interne cijene u M6 BOQ. | M8→M6 granica; M6 dozvole i ledger ostaju izvan ovog paketa. |
| P7 — M12 podsjetnik | Provjeriti da su isticanje tender garancije i rokovi prikazani/isporučeni po M8/12 ugovoru; provjeru worker-a voditi u M12 auditu. | Test na 30 dana, povrat garancije, deduplikaciju i odredište tendera, ako pripada M12 poslu. | M8 je izvor garancije; worker, inbox i dashboard su M12. |
| P8 — runtime kapija | Nakon odobrenja koda pokrenuti ciljane M8 integration testove, relevantne M6/M12 testove, DB migracije/RLS i lint/typecheck/build. | Komande, stvarni izlazi i CI ref; zatim pilot s OWNER/PM/ACCOUNTANT uz provjeru iznosa. | Ne tvrditi prolaz iz statičkog pregleda; deploy tek nakon testova. |

## ODLOŽENO

- CLIENT naspram `partner_roles` semantike zavisi od usklađenja M8/M11; bez potvrde ne zaključavati ponašanje PATCH-a.
- Garancijski 30-dnevni podsjetnik pripada zajedničkom M12 worker/dashboard toku; M12 audit provjerava njegovu isporuku.
- Nijedan nalaz nije runtime potvrđen. Ne širiti ovaj plan na M6 scope, M11 nabavku/podizvođače ili M12 izvještaje.