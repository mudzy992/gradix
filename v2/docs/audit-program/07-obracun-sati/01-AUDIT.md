# M07 — Obračun sati: sedmični prag i izvozni scope

**Snimak:** 2026-11-27 · **Grana:** `arena/7b5ea9bf-gradix` · **Kodna osnova:** `e7a37910a9c0a651d3d77a059592d755330b399c`.

**Normativno:** [specifikacija 07](../../specs/07-obracun-sati-trosak-rada.md) §1.1–1.2, §1.6, §1.8, §3; `ODLUKE.md` D-039/D-042. Fokus: WEEKLY obračun preko mjeseca i izvoz po ulozi; nije potpuna revizija svih M7 tokova.

## Opseg i dokazni standard

Statički pregledani su obračun, izvozni API i builder, dozvole, puni payload CSV/XLSX, hours-only CSV i testni ankeri. Testovi, lint/build, DB probe, deploy i pilot nisu pokrenuti. Linije su pregledane u radnom stablu; navedeni testovi nisu izvršeni.

## Planirano naspram postojećeg

- WEEKLY mjesečni servis učitava samo dane unutar perioda i drugi prolaz počinje s `accumulated = 0`; sedmica koja počinje u prethodnom mjesecu gubi ranije sate. M07-F001 ostaje S1 privremena.
- Spec 07 §1.8/29 i D-042 su osnova role granice. API ugovor §3 veže `GET /api/pay-periods/:id/export` za `payroll.hours.export`; `permissions.ts:311` daje tu dozvolu OWNER, ADMIN, PROJECT_MANAGER i ACCOUNTANT, ali ne SITE_SUPERVISOR.
- `/api/pay-periods/:id/export` predaje format i sesijske role builderu (`route.ts:18-44`); ruta i builder provjeravaju `payroll.hours.export` (`payroll-export.ts:74-75`).
- Builder poziva `listPeriods()`, koji dodatno traži `payroll.view` (`payroll-period-service.ts:549-556`); `listLines()` ponavlja taj uslov (`:1776-1796`).
- PROJECT_MANAGER prolazi route guard, ali servis vraća `FORBIDDEN` prije fajla; SITE_SUPERVISOR pada na guardu. Trenutno nije dokazan iznosni payload tim rolama.
- OWNER/ADMIN/ACCOUNTANT koji prođu oba uslova dobijaju isti payload — builder nema role-specifičnu kolonu/worksheet granu (`payroll-export.ts:131-198,207-247`). `OBRAČUN` ima sate i dane po radniku te terenski dodatak, korekciju, akontaciju, pozajmicu, ukupnu zaradu, odbitke i bruto osnovu. `RASPIS` dodaje `Satnica (centi)` i `Iznos` po komponenti.
- Nema završnog ukupnog reda firme; `OBRAČUN` je agregatni red po radniku, a `RASPIS` red po obračunskoj liniji. CSV poziva samo `toCsv(headerLines, columns, rows)` pa sadrži agregatne `OBRAČUN` kolone, ne zaseban `RASPIS` list (`payroll-export.ts:157-198,207-214`). XLSX ima listove `OBRAČUN` i `RASPIS` (`:221-239`).
- Zaglavlje prikazuje period i `OBRACUN-2`, konačan/provizoran status i stanje perioda (`payroll-export.ts:131-139`). Ime fajla je `obracun-YYYY-MM[ -provizorno].csv|xlsx` (`:207-214,241-247`); ne postoji hours-only varijanta tog endpointa.
- Zasebni `/api/workdays/hours-export` vraća samo `radnik,datum,sati,projekat,status` i naziv `obracun-sati-FROM-TO.csv` (`hours-csv.ts:6-15,26-40`; route `:18-52`). Sati sami ne određuju BAM iznos: satnica, koeficijenti i parametri nisu u tom fajlu; tačan iznos se ne može jedinstveno rekonstruisati bez tih ulaza.

## Privremeni nalazi

M07-F001 | S1 privremena | Uz WEEKLY osnov, prva djelimična sedmica mjeseca resetuje akumulator i izostavlja sate iz prethodnog mjeseca; sati/iznos na početku perioda mogu biti pogrešno klasifikovani. | Dokaz: `payroll-period-service.ts:782-786,831-857`; `payroll-hours.ts:148-156`. | Prijedlog: vlasnik definiše prenos sedmičnog konteksta; dodati mjesečni integration test.

M07-F002 | S2 privremena | `payroll.hours.export` prima PM na API granici, ali builder daje isti money payload svakoj roli koja prođe; `payroll.view` trenutno odbija PM, a SITE_SUPERVISOR nema grants. | Dokaz: `permissions.ts:311,323`; `api/pay-periods/[id]/export/route.ts:18-44`; `payroll-export.ts:131-198`; `payroll-period-service.ts:549-556`. | Prijedlog: razdvojiti izvoz sati i puni obračun; testirati sadržaj po ulozi.

## Kontrole i otvorena pitanja

- M07-F002 je S2: statički dokaz pokazuje ugovorni mismatch i puni money payload iza role-gatea, ne dokazuje da PM/šef trenutno preuzimaju taj fajl. CSV dodatno ne uključuje raspis iz XLSX/spec §1.6.
- Za hours-only CSV nema iznosa, satnice ni obračunskih parametara; iz samog broja sati ne proizlazi jedinstven novčani iznos. Ne miješati ovaj izvoz sa punim XLSX/CSV obračunom.
- Nije pronađen odgovarajući test koji za svaku rolu dekodira CSV/XLSX i provjerava kolone, agregate, header, filename i odbijanje drugog tenant-a. M07 matrica taj jaz bilježi kao `NOT_IMPLEMENTED`.
- M7 knjiži `WORKDAY` u M6 ledger; M6-F001 je odvojen M6 PROJECTS scope nalaz (vidi `00-VEZE.md`). Ne proširivati ovaj audit na M6 finansijski read.
- Testovi nisu pokrenuti. DB/RLS probe, build, deploy i pilot nisu urađeni; implementacija je iza **`KREĆEMO U KODIRANJE: 7`**.
