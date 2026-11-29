# M10 — Dizajn toka po roli

**Snimak:** 2026-11-27 · **Normativno:** [specifikacija 10](../../specs/10-dnevnik-hse.md) §§1, 3–5; [01-AUDIT.md](01-AUDIT.md).

**Namjena:** opisati siguran tok kroz postojeće web ekrane. Ovo nije odobrenje za izmjenu koda, zaključak o pravnoj formi PDF-a niti dizajn mobilne aplikacije. Izvorni mobilni kod nije auditiran.

## Role i granica pristupa

Specifikacija §3 je ciljni ugovor, ali M10 role nalaz F005 ostaje otvoren: kod i spec se razilaze. UI može sakriti akciju, ali svaki read/write mora primijeniti dozvolu i scope na serveru; prije promjene matrice potrebna je potvrda vlasnika.

| Rola | Namjeravani posao prema specifikaciji | Ograničenje toka |
|---|---|---|
| OWNER / ADMIN | Pregled HSE, istrage/inspekcije; ADMIN može upravljati obukama. Pregled dnevnika; pravo potpisivanja nije usaglašeno. | Ne pretpostavljati da rola može potpisati dnevnik: §3 daje `diary.sign` SITE_SUPERVISOR-u, dok kod daje OWNER/ADMIN. |
| PROJECT_MANAGER | Dnevnik u dozvoljenom projektnom opsegu; HSE pregled, istraga i obuke. | Ne širiti izvan `ctx.projectIds`; `diary.manage`/HSE razlike se razriješe prije popravke F005. |
| SITE_SUPERVISOR | Dnevnik, potpis, HSE istraga/inspekcija i upravljanje obukama. | Potpis je identitet+vrijeme+audit, ne checkbox niti kvalifikovani e-potpis. |
| WORKER | Prijaviti incident; pregledati samo vlastite prijave i dopune u dozvoljenom scopeu. | Ne otkrivati tuđe prijave, lokacije, fotografije ni podatke povrijeđenih radnika. Kod/spec scope treba provjeriti zajedno. |
| DRIVER / MECHANIC / MACHINE_OPERATOR | HSE prijava prema pravilu „svi“; bez M10 uredskih prava koja spec ne dodjeljuje. | Ne koristiti skriveni link kao kontrolu pristupa; provjeriti server denial na svim M10 rutama. |
| ACCOUNTANT | Spec kaže `hse.view`/`hse.report` „svi“, ali kod izostavlja obje; spec ne daje dnevničku rolu. | Ne zaključivati namjeru niti iznos/scope iz UI-ja; F005 zahtijeva odluku. |
| Druga firma / neprijavljen | Bez pristupa dnevniku, incidentima, mjerama, obukama, prilozima i izvozima. | Tenant/session provjera prije čitanja i side-effecta; odbijanje bez metapodataka. |

## Tokovi na postojećim ekranima

1. **Lista dnevnika — `/ured/dnevnik`.** Postojeći `PageHeader`, `FilterBar`, `Select`, `DataTable`, `Alert` prikazuju projekt/datum/status i nepotpisane zapise. Otvaranje dana koristi postojeći API i jedinstven ključ projekta+datuma: ponovni pokušaj treba otvoriti kanonski dan, ne praviti drugi. Ciljani anker je `dnevnik-client.tsx`; konkurentni POST ostaje F012.
2. **Detalj dana — `/ured/dnevnik/[id]`.** Postojeći tabovi razdvajaju automatske izvore, ručne unose/količine, potpis i priloge. Radnike, sate, mašine, ture i kvarove prikazati kao izvornu evidenciju, ne kao drugi uređivi izvor. Ručni opis, vrijeme, posjetioci i događaji ostaju odvojeni od automatskih polja.
3. **Količine i zastoji.** Na postojećem `DnevnikForm` koristiti tipizirani izvor. `BOQ` promjena mora objasniti da mijenja zbir u M6; `HAUL` mora izabrati/vezati turu, ne prihvatiti slobodnu količinu. Prije brisanja stavke objasniti povrat BOQ količine; retry drugog uređaja ne smije je vratiti (F009/F010). Zastoj traži vrstu, interval, sate i bilješku; TIME aneks ostaje M6.
4. **Potpis, zaključavanje i izvoz.** Prije potpisa prikazati pregled sažetka i potvrdu identiteta; `SIGNED` čuva snapshot, `LOCKED` je neizmjenjiv. Ispravka ide kroz postojeći razlog/reviziju, bez prepisivanja istorije. PDF ostaje označen `DRAFT_FORMAT` dok vlasnik/pravnik ne potvrdi obrazac; sadržaj umanjenih fotografija i kvarova mora se riješiti u F003 prije nego se PDF predstavi kao potpun.
5. **HSE pregled — `/ured/hse`.** Postojeći `Tabs`, filteri i `DataTable` razdvajaju prijave i statistiku. `NEAR_MISS` je ravnopravna vrsta i ostaje odvojeno vidljiva. Akcija prijave je dostupna samo prema `hse.report`; ne smije zavisiti od pristupa dashboardu. Izvoz i statistika nasljeđuju isti tenant/scope i granice datuma.
6. **Incident — `/ured/hse/[id]`.** Činjenice početne prijave su read-only; naknadno saznanje ide u `hse_incident_updates`, a ne prepisivanje. Istraga, mjere sa obaveznim odgovornim/rokom, dokaz i zatvaranje su zasebne akcije pod `hse.investigate`. `PROHIBITION` je jasno istaknut; ne zamjenjuje M5 blokadu mašine/radnika.
7. **Inspekcije — `/ured/hse/inspekcije`.** Postojeća lista prikazuje zabranu rada istaknuto. Kreiranje nalaza mora vezati mjeru za inspekciju i rok/odgovornu osobu. Prilog izvještaja iz speca nije potvrđen u šemi/writeru (F002); sakriti lažnu potvrdu upload-a dok M1/tenant writer i download nisu dokazani.
8. **Obuke — `/ured/hse/obuke`.** Evidentirati održan događaj odvojeno od M2 certifikata. Učesnik se potvrđuje imenom i vremenom potpisa, ne checkboxom; obnova certifikata traži potvrđeni M2 prilog. Uloga za manage ostaje prema potvrđenoj matrici, ne trenutnom UI flagu.
9. **Pregled — `/pregled`.** Postojeći `hseAttention()` prikazuje HSE pažnju iza `hse.view`; to nije nedostajuća funkcija. `diaryAttention()` nema nađenog callera, pa nova kartica nepotpisanih dana zahtijeva potvrdu M12 ugovora i izvor podataka; ne graditi je kao novi UI obrazac u ovom auditu.

## Prevencija grešaka, podaci i sigurnost

- Svaki ekran prikazuje grešku API-ja uz akciju i sačuva unos bez lažnog uspjeha. Idempotentni retry ne smije duplicirati dnevnik, incident, obavezu, BOQ zbir, mjeru ili potpis.
- Dnevnik istog projekta/datuma treba vratiti kanonski zapis i pretvoriti unique race u isti idempotentni ishod. Verzija i tombstone štite ispravke/brisanje od offline retrya.
- Automatske sekcije imaju oznaku izvora i ostaju neuređive. Korekcija sati, ture ili kvara radi se u vlasničkom modulu, a dnevnik se ponovo osvježava/snapshotira prema pravilima potpisa.
- `HSE_REPORT` i incident se kreiraju atomski. Politiku `requires_attachment` određuje M2; dok F004 nije razriješen ne uklanjati M2 review gate niti prikazivati obavezu kao završenu bez stvarnog dokaza.
- Datum roka, „danas“ i statistika koriste jedinstven firmni poslovni datum. PDF/CSV ograničavaju raspon i opseg; audit zapis bilježi identitet i akciju bez fotografskog sadržaja.
- Prilog se prikaže kao potvrđen tek nakon server-side tenant/scope provjere, storage confirmation i dozvoljenog download-a. `ATTACHMENT_ACCESS` ne smije se zaobići direktnim URL-om (F002); drugoj firmi se ne otkriva ni postojanje priloga.
- Mjera se ne kreira bez odgovorne osobe i roka; `OVERDUE` je izračunat iz firmnog datuma, a ne zaseban status. Otkazivanje i podizanje zabrane trebaju actor/reason/time audit (F007).
- KPI objašnjava definiciju i imenilac; ne predstavljati `DONE / DONE` kao „od ukupno mjera“ dok F008 ne potvrdi formulu. `authority_reported_at` ne prikazivati kao uneseno dok nema stvarnog write/audit toka (F006).
- Nova komponenta, dijalog ili mobilni ekran nije odobren. Predložena promjena obrasca ide u plan kao `UI-ODOBRENJE`; postojeći `PageHeader`, `Card`, `DataTable`, `FilterBar`, `Field`, `FormGrid`, `Tabs`, `Alert`, `Button` i `DescriptionList` su granica trenutnog dizajna.

## Međumodulske granice

- **M02:** `HSE_REPORT`, prilog, review, podsjetnici i rok; M10 ne uvodi paralelni reminder ni approval.
- **M03/M05:** shared conflict lifecycle, workday/sati, ture, kvarovi i offline event; M10 daje typed payload/scope, ne mijenja M3 resolver.
- **M06:** dnevnik je izvor BOQ količine i TIME zastoja; budžet, procenti i aneks ostaju M6.
- **M12:** shared Pregled, rangiranje i dostava obavijesti; incidentna kritična notifikacija ne dokazuje delivery/retry ugovor.
