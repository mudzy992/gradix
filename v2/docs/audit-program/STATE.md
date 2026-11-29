# STATE — Audit mode

## Završeno
- R0 snapshot: `0bd5ed7`; tag `pre-audit-mode` pushan.
- Reset pravila: `57ec1107`; R1 arhiva; R2 kit uklonjen vlasničkim commitom `a43abb79`.
- R3: 39 odluka u `ODLUKE.md`; među-modulske veze u `00-VEZE.md`.
- R4: historijski `--all` imao 158 nalaza u 16/23 fajla; hook probe-i očišćeni.
- Pre-R6 korekcije: `cffaa86` pushan.
- R6 M1/M2: dokumenti, veze i dodaci završeni; 18/25 COVERED ankera i 5 seeded spot-check uzoraka po modulu.
- R6 M3/M4: dodaci, četiri dokumenta i veze završeni; 12/16 COVERED ankera, 5 seeded spot-check uzoraka po modulu.
- R4 lint log uklonjen `61a162c`; `INVENTAR.md` wrap fix `7765f23`.
- Završni `audit-lint --all`: 39 fajlova zeleno nakon M5–M7 (2026-11-27).
- M1–M4 audit je statički; bez testova, builda, DB/RLS runtime, deploy-a ili pilota.
- M5: 4 dokumenta završena/pushana; D-040 `08b3096`, docs `4be480a`, `3656e48`, `78bdcbd`, `a5bc6e4`; veza `d19b85d`.
- M6: 4 dokumenta završena/pushana; D-041 `028f8c0`; M06-F001 S1 privremena; F5 RLS statički samo po firmi.
- M7: 4 dokumenta završena/pushana; M07-F001 S1 privremena; sedmični/mjesečni rub nema integration testa.
- M5–M7: samo statički pregled; nema pokrenutih testova, builda, DB probe, deploya ili pilota.

## U radu
- Nema aktivne izmjene poslovnog koda; čeka se vlasnička trijaža i odluke za M5–M7.

## Sljedeće
- R6 završno stanje: „Nema“; TASK-CARD i dalje navodi module 4–6. Neslaganje je sačuvano; zahtjev je M5–M7.
- Vlasnik razrješava M5 prag/podprag/susjedne rute, M6 COMPANY/WORKDAY iznose i M7 sedmičnu granicu; zatim se odobrava dalji plan.

## Pitanja za vlasnika
- G0: `pilot-ready` ref/deploy i C.1 odobrenje ostaju nerazjašnjeni.
- M1 odluke su u `ODLUKE.md`; nema novog runtime dokaza.
- M2: aktivna/missing semantika, više projekata, approval/valid_to i notification resolution ostaju otvoreni.
- M3: privremeni nalazi M03-F001–F015; snapshot, shared lock, correction i receipt ACL tehnički dizajn otvoren.
- M3: inventory dodjeljuje payroll M7, dok D-039 naziva paid-break obračun M6; owner alignment ostaje otvoren.
- M4: nalazi M04-F001–F012 čekaju trijažu; posebno bulk, offboarding, retencija, supervisor i PPE.
- M5: M05-F001/F002 su statički S0 kandidati; M05-F003 S1. Testovi, DB probe i build nisu pokrenuti.
- M5: Spec kaže ispod praga `APPROVED`; create/sync vraćaju `OPEN`. `revise`/podprag i jednakost `>=` ostaju otvoreni.
- M5: susjedne rute 1–7 ostaju za vlasničku potvrdu.
- M6: M06-F001 S1 privremena; read rute i F5 RLS pokazuju tenant-only, ne PROJECTS scope. PM `COMPANY`/WORKDAY iznosi ostaju otvoreni.
- M7: M07-F001 S1 privremena; prva djelimična sedmica ne dobija raniji mjesec. Pravilo i test ostaju otvoreni.
