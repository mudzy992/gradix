# STATE — M06

## Završeno
- M06 S2 helper, rute, unit/service/UI testovi i matrica nalaze se na `origin/arena/7b5ea9bf-gradix` (`295f19917a3758e6a39407544093393e3212b4a4`).
- Matrica ima 35 `COVERED` redova s putanjama i doslovnim naslovima; DB redovi nisu runtime dokaz.
- Zadnji puni web run: 100 fajlova prošlo/79 preskočeno; 466 testova prošlo/556 preskočeno.

## U radu
- M06 = **čeka DB dokaz**; zatvaranje nije završeno.
- M06-F001 ostaje privremeni S0 dok svih 6 PostgreSQL integracionih testova ne prođe s bazom.
- Fokusirani DB run: 1 ne-DB test prošao, 6 DB testova preskočeno. Docker nije instaliran.
- PostgreSQL/RLS runtime, deploy i pilot nisu provjereni.
- Postojeći role gateovi nisu prošireni; PM `COMPANY` opseg i WORKDAY iznosi ostaju neriješeni.
- D-044 je vraćen na tekst iz `739b27a`, uz datum `2026-11-27` i oznaku `(provjeriti)`.

## Sljedeće
1. Vlasnikov pregled projektnih čitanja, finansijskih pisanja i lifecycle opsega uz očuvanje role gateova.
2. Vlasnik pokreće PostgreSQL 16 i svih 6 DB integracionih testova prema [`M06-DB-DOKAZ.md`](06-projekti/M06-DB-DOKAZ.md).
3. Zabilježiti stvarni izlaz; F001 zatvoriti samo ako DB testovi prođu i vlasnik potvrdi rezultat.

## Pitanja za vlasnika
- Dostaviti izvorni dokaz za D-044 ako datum ili obim odluke treba drugačije evidentirati.
- Potvrditi pregled i priložiti DB izlaz; do tada M06 čeka DB dokaz.
