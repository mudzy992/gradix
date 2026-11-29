# M08 — Dizajn toka po roli

**Snimak:** 2026-11-27 · **Normativno:** [specifikacija 08](../../specs/08-tenderi.md) §§1, 3–5; `01-AUDIT.md`.

**Namjena:** opisati siguran tok preko postojećih tender ekrana i komponenti. Ovo nije specifikacija novog vizuelnog obrasca niti odobrenje za izmjenu koda.

## Uloge i odgovornosti

| Uloga | Dozvoljen posao | Granica koju server mora provesti |
|---|---|---|
| OWNER / ADMIN | Urednički tok, kalkulacija, odobrenje cijene, ishod, konverzija | Odobrenje veže tačan broj revizije; svaki upis i čitanje ostaje u tenant transakciji. |
| PROJECT_MANAGER | Unos i status, odluka o učešću, kalkulacija/revizija, dokumenti, ishod i konverzija | Predlaže cijenu, ali ne odobrava je; nema predaje sa neodobrenom aktuelnom revizijom. |
| ACCOUNTANT | Tender, ponuđena vrijednost, ishod i dozvoljeni izvještaji | Ne dobija trošak stavke/resursa, kalkulaciju ni maržu preko UI-ja, API-ja, CSV-a ili izvještaja. |
| SITE_SUPERVISOR, WORKER, DRIVER, MACHINE_OPERATOR, MECHANIC | Nema tender capability u matrici dozvola | Direktni zahtjevi se odbijaju prije poslovnog servisa; skriven tab nije kontrola pristupa. |
| Druga firma / neprijavljen | Nema pristupa tender podacima | Tenant RLS i autentikacija su obavezni; odgovor ne otkriva tuđi ID, cijenu ni ishod. |

## Tok na postojećim ekranima

1. `/ured/tenderi` koristi postojeću tabelu/kanban i `tender-form-dialog.tsx`. Novi tender počinje kao `OPPORTUNITY`; naručilac, izvor i vrijednosti prolaze server validaciju.
2. Na detalju `/ured/tenderi/[id]`, tab „Pregled“ prikazuje rokove, odluku i status. Dijalog odluke DA/NE ostaje jedna cjelina; `PREPARATION` se nudi tek poslije odluke.
3. `TenderDocumentsTab` vodi checklistu i bankarske garancije. Nepotpuna obavezna stavka, nevažeći rok ili neispravan razlog se objašnjava kroz postojeći `Alert`, bez napuštanja detalja tendera.
4. Tab „Kalkulacija“ se prikazuje samo uz `tenders.price.manage`. Redovi BOQ-a, resursi, kalkulacija i revizije ostaju u postojećem `TenderCalculationTab`; API i servis moraju primijeniti istu granicu.
5. Kada revizija traži odobrenje, postojeći prikaz označava konkretan broj revizije i razlog. „Predaj“ ostaje blokiran dok OWNER/ADMIN ne odobri baš tu reviziju; neodobrena cijena ne smije se prihvatiti kroz drugi PATCH ili direktni API poziv.
6. Ručna vrijednost nije paralelni put: razlog se čuva uz reviziju, a promjena iznad praga/minimalne marže prolazi istu kapiju. UI nikad ne tretira samo razlog kao odobrenje.
7. ACCOUNTANT vidi ponuđenu vrijednost i ishod u „Pregled“/„Ishod“ te dopuštene izvoze. Interni trošak se ne šalje u props, JSON, CSV/XLSX niti se može dobiti direktnim pozivom na BOQ endpoint.
8. Konverzija je dostupna samo za `WON`, prenosi odobrenu vrijednost ugovora i ponudbenu cijenu BOQ-a, a zatim vodi na postojeći projekat. Tender troškovi ne postaju M6 troškovi.

## Prevencija grešaka i dosljednost

- Statusna matrica, API i UI koriste isti izvor dozvoljenih prelaza. Poslužitelj provjerava sve kapije prije bilo kakvog upisa; odbijen zahtjev nema djelimičan side-effect.
- `current_revision`, status predaje i odobrenje moraju se provjeriti/izmijeniti u jednoj transakciji. Konverzija čita odobrenu reviziju, ne samo trenutnu cijenu tendera.
- `price.manage` i `price.approve` su odvojene sposobnosti. Dozvola za unos ne podrazumijeva čitanje drugoj roli niti pravo odobravanja.
- Tekst greške navodi potrebnu radnju (rok, stavka checkliste, broj revizije ili ishod), bez izlaganja podataka iz druge firme.
- Naručilac se provjerava prema namjeravanoj M8/M11 CLIENT semantici na create i update. Tačan izvor istine (`partners.kind` ili aktivni `partner_roles`) treba uskladiti prije implementacije.
- Tenderski rokovi, istek garancije i obavještenja dijele se s M2/M12; odredište akcije je postojeći tender detalj, a ne paralelni podsjetnik u M8.

## Granice UI-ja

Dizajn koristi postojeće stranice, tabove, `Button`, `Alert`, `DescriptionList`, `DataTable` i dijaloge. Ne uvodi novu komponentu ni obrazac. Ako provedba zahtijeva novu kontrolu odobrenja ili novi approval inbox, plan mora nositi `UI-ODOBRENJE` prije izrade.