# STATE — Audit mode

## Završeno
- R0–R6 historijski završeni; M1–M4 audit dokumenti su statički i ostaju bez runtime provjera.
- M5 matrica: 44 slučaja; M6/M7 dokumenti pushani. M7 ima 60 slučajeva; M5/M7 pokrivaju stvarne role, firmu/anon i UNOS/PRELAZ/VEZA.
- M8 četiri dokumenta pushana; M09 četiri dokumenta pushana; M10 četiri dokumenta i veze pushane.
- M11 četiri dokumenta pushana; M12 četiri dokumenta pushana, uz granice u `01-AUDIT.md` i `00-VEZE.md`.
- Part D matrice: M06 91, M09 68 i M10 109 redova; dodani M06-089–091, M09-068 i M10-109.
- Staged audit-lint prolazi za izmijenjene dokumente; M06-090/091 imaju ankere, a M06-089/M09-068/M10-109 su NOT_IMPLEMENTED.
- `00-UKRSTENO.md` je napisan i pushan; finalne veze odražavaju dopunjene matrice. HEAD prije ovog STATE ažuriranja: `dbfb07d`.

## U radu
- Nema poslovnog koda. Audit je statički; testovi, app lint, typecheck, build, DB/RLS probe, deploy i pilot nisu pokrenuti.
- `COVERED` znači samo da anker postoji. Svi nalazi su privremeni dok se ne pribavi runtime dokaz.

## Sljedeće
- G1 — vlasnički pregled [00-UKRSTENO.md](http://00-UKRSTENO.md); kod samo nakon `KREĆEMO U KODIRANJE: N`.

## Pitanja za vlasnika
- G0: `pilot-ready` ref/deploy i C.1 odobrenje nisu nezavisno potvrđeni.
- M1: odluke su u `ODLUKE.md`; runtime dokaz i implementacijski preflight nedostaju.
- M2: active/missing, više projekata, approval/valid_to i notification resolution ostaju otvoreni.
- M3: F001–F015 su privremeni; snapshot, lock, correction, receipt ACL i D-039 ownership nisu zatvoreni.
- M4: F001–F012 čekaju trijažu; posebno bulk, offboarding, retencija, supervisor i PPE.
- M5: F001/F002 S0 kandidati i F003 S1; prag, podprag, `revise` i susjedne rute otvoreni.
- M6: F001 S0 privremena; PM COMPANY scope i WORKDAY iznosi otvoreni; F5 RLS je tenant-only.
- M7: F001 S1 (WEEKLY preko mjeseca); F002 S2; D-042 export po ulozi nema ciljane runtime provjere.
- M8: CLIENT/`partner_roles`, partner activity/kind i M12 garancijski podsjetnik ostaju otvoreni.
- M9: F001–F003 S0, F004–F008 S1, F009 S2 privremeni; role, cancel/reject i COMPANY scope otvoreni.
- M10: role/spec, `HSE_REPORT`/M2, authority datum, audit, KPI i količinski ugovori čekaju odluku/test.
- M10/M12: reminder call graph i primaoci HSE mjera nisu potvrđeni; drugi izvor nije isključen.
- M11: SITE/CENTRAL/TANK scope, ACCOUNTANT cijena, partner uloge, M1 prilog i ručni multi-warehouse IN/OUT otvoreni.
- M12: risky-projects PM/ACCOUNTANT scope, `expiring_guarantees` opseg i alternativni reminder izvori otvoreni.
- Potvrdi da je F10 kod na grani koju pregledamo (HEAD), ili navedi granu/commit
