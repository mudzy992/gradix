# M05 — Kvarovi: ciljni dizajn odobrenja

**Snimak:** 2026-11-27 · **Osnova:** [01-AUDIT.md](01-AUDIT.md), [specifikacija 05](../../specs/05-mehanizacija.md), `ODLUKE.md` (D-040), [RULES](../RULES.md).

**Status:** prijedlog za vlasničku trijažu; nije odobren za kodiranje. Nema izmjene poslovnog koda, migracija, testova ni UI-ja. M9 handoff je ograničen na vezu kvar→servisni nalog i opisan je u [00-VEZE.md](../00-VEZE.md).

## 1. Cilj i granice

Ovaj dizajn zatvara bypass `revise → APPROVED` za kvar iznad praga i sprečava servisni nalog prije odobrenja. Vlasnik odobrava kroz `machines.fault.approve`; servisni nalog nastaje samo nakon tog toka. Ostatak M5, uključujući sate, gorivo, ture i kalendare, nije predmet ovog dizajna.

M9 je vlasnik `/api/service-orders/**` i `service_orders`; M5 je vlasnik kvara i `machine_faults`. Izmjena M9 se planira samo kao obavezna granica ovog toka, ne kao audit cijelog M9.

## 2. Uloge i tok

| Uloga | Prijava/izmjena | Odobrenje troška | Ciljni rezultat |
|---|---|---|---|
| `OWNER`, `ADMIN` | Prijava i korekcija po postojećim dozvolama | Samo `machines.fault.approve` | `WAITING_APPROVAL` prelazi u `APPROVED` nakon zatvaranja zahtjeva |
| `PROJECT_MANAGER`, `MECHANIC` | `machines.fault.revise` | Nema pravo odobrenja | Iznad praga pokušaj `status: APPROVED` odbija se sa `NEEDS_APPROVAL` |
| `SITE_SUPERVISOR`, `MACHINE_OPERATOR` | Prijava; bez `revise` | Nema pravo odobrenja | Ne mogu mijenjati status kroz approve/revise rute |
| `ACCOUNTANT` | Pregled, bez `revise` | Nema pravo odobrenja | Read-only za ovaj tok |
| Druga firma/neprijavljen | Bez tenant sesije ili resursa u firmi | Nema | Odbijanje na API granici; DB RLS ostaje dodatna granica |

### 2.1 Odobreni tok iznad praga

1. Create ili sync za iznos iznad praga ostavlja kvar u `WAITING_APPROVAL` i pravi jedan `OPEN` zahtjev u `approval_requests`.
2. `revise` smije zapisati korekciju, ali status `APPROVED` ne može prebaciti; odgovor koristi postojeći API ishod `FORBIDDEN` i kod `NEEDS_APPROVAL`.
3. Samo OWNER/ADMIN poziva `machines.fault.approve`. Server provjerava scope, `WAITING_APPROVAL` i otvoren zahtjev, zatim u istoj transakciji zatvara zahtjev kao `APPROVED` i mijenja status kvara.
4. DB guard dopušta prelaz tek kad postoji odgovarajući odobreni zahtjev iste firme/kvara; trigger zatim otvara najviše jedan servisni nalog.
5. Bez odobrenog zahtjeva status ostaje nepromijenjen i nalog ne nastaje; neuspjeli pokušaj nema revision, audit ili drugi bočni upis osim ako budući ugovor to izričito odredi.

### 2.2 Iznos ispod praga — neriješeno

Spec 05 kaže „ispod praga → odmah `APPROVED`“, ali create i sync vraćaju `OPEN`. Spec ne kaže da li `revise` smije postaviti `APPROVED`; vlasnik treba potvrditi automatski create/sync tok i dopušteni način prelaza. Do odgovora ne mijenjati ni ponašanje `revise` ispod praga ni početni status.

Kod koristi `>=` za čekanje odobrenja, dok tekst specifikacije govori „iznad“/„ispod“. Jednak prag je zasebno pitanje vlasniku; ne pretpostavljati `>` ili `>=` kao ugovor.

### 2.3 Servisni nalog — M9 granica

`origin: FAULT` u M9 mora imati `faultId` i ne smije stvoriti nalog dok povezani kvar nije odobren; drugi `origin` ne smije vezati kvar. M9 servis provjerava status kvara, tenant, mašinu i projekat; DB FK/guard sprečava drugi upisni put. Automatski trigger ostaje idempotentan po `company_id, fault_id`.

Spec 05 §1.6.25 kaže Modul 8, a inventar i sadašnji kod servisnih naloga su M9; broj modula ostaje zabilježen u `00-VEZE.md`, bez pretpostavke da su M8/M9 isti ownership.

## 3. API i DB zaštita

- U `reviseMachineFault` odbiti `payload.status === 'APPROVED'` iznad praga prije `UPDATE` i prije append-only revision upisa; vratiti stabilni kod `NEEDS_APPROVAL`.
- U `approveMachineFault` zadržati role/scope/state provjere i atomski ažurirati odobreni zahtjev i kvar. Provjeriti da se odobreni zahtjev odnosi na isti tenant, kvar, iznos i valutu.
- Postojeći DB `CHECK` može provjeriti dozvoljene vrijednosti i lokalni money pair, ali PostgreSQL `CHECK` nije zamjena za provjeru druge tabele. Dodati DB trigger/guard na `INSERT` i `UPDATE` statusa koji iznad praga odbija `APPROVED` bez odgovarajućeg zahtjeva `APPROVED`.
- DB guard mora pokriti i direktni `INSERT ... status='APPROVED'`, ne samo statusni `UPDATE`; servis-order trigger smije reagovati tek nakon uspješne validacije odobrenja.
- U M9 API-ju provjeriti `fault.status='APPROVED'` za fault-origin nalog i odbiti neodobren kvar stabilnim kodom, npr. `FAULT_NOT_APPROVED`; zadržati DB ograničenje veze i jedinstvenosti.
- Dodati integracione testove kroz API i DB principal: odbijanje bez side-effecta, uspješan approve i tačno jedan nalog, direct DB insert/update bez odobrenja odbijen, M9 create nad `OPEN` kvarom odbijen.

## 4. Postojeća UI površina

| Površina | Postojeće ponašanje | Ciljna granica bez novog obrasca |
|---|---|---|
| `/ured/kvarovi` | Lista i filteri; server šalje `canCreate`, `canRevise`, `canApprove` | Zadržati postojeću tabelu i capability prikaz; API je autoritativan |
| `FaultActions` | OWNER/ADMIN vidi `Odobri`/`Odbij` na `WAITING_APPROVAL`; revise ima zaseban dijalog razloga | Ne dodavati odobrenje u revise dijalog; prikazati API grešku `NEEDS_APPROVAL` kroz postojeći alert |
| M9 servisni nalog | Postojeći servisni unos može označiti `origin: FAULT` | Sakriti/odbiti izbor neodobrenog kvara; bez novog vizuelnog obrasca bez `UI-ODOBRENJE` |

Skriveno dugme nije sigurnosna kontrola. Direktni API zahtjev, M9 servis i DB trigger moraju provoditi istu granicu.

## 5. Preostala vlasnička pitanja

1. Da li ispod praga sistem odmah kreira kvar kao `APPROVED` i otvara nalog, ili ostaje `OPEN`? Da li `revise` smije biti put do `APPROVED`?
2. Da li jednak iznos pragu koristi `>=` ili samo `>`? Spec ne definiše jednakost.
3. M9 je označen u inventaru/kodu, dok spec 05 §1.6.25 kaže Modul 8; potvrditi numeraciju/ownership bez širenja ovog audita.
4. Ranije tačke 1–7 o istoj klasi greške na susjednim rutama ostaju na snazi; prije zatvaranja plana prenijeti njihove postojeće kriterije/testove bez preformulisanja ili odbacivanja.

Ovaj dizajn nije odobrenje izmjene koda, baze ili UI-ja. Implementacija ostaje iza **`KREĆEMO U KODIRANJE: 5`**.
