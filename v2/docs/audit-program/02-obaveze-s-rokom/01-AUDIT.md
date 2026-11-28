# Modul 2 — Obaveze s rokom: audit

**Snimak:** 2026-11-27 · **Pregledani kod:** `79867d5f37a4061197a652c7d17f5083f42d9d84` · **Osnova:** [zaključana specifikacija 02](../../specs/02-obaveze-s-rokom.md), [pravila audita](../RULES.md).
**Status:** statički pregled web/API, domena, migracija i M2 worker putanja. Testovi, migracije, runtime, RLS na bazi i deploy nisu pokrenuti.
**Očuvanje:** prethodni puni nalazi i matrica su u [01-AUDIT-DODATAK.md](01-AUDIT-DODATAK.md). Težine ispod su privremene; vlasnik ih nije potvrdio. S0 nije potvrđen.

## Opseg i sažetak

Pregledani su ugovori, prava, pravila i server-side tokovi za tipove, stanje, missing, blokade, iznimke, priloge/review, podsjetnike, masovne radnje, izvoz i rokova UI. Osnovni tenant/scope helperi, verzionisanje, obračun stanja, missing servis, attachment servis i dio testnih blokova postoje. Statika pokazuje više nepovezanih tokova; to nije dokaz da je nalaz iskorišten u runtime-u.

Mobilni UI/outbox, produkcijski podaci, deploy i drugi moduli nisu auditirani. Cross-module tačke su samo zabilježene radi vlasnika tog toka; nema zaključka o njihovoj potpunosti.

## Nalazi za trijažu

- **02-F001 | S1 privremeno:** `usage_overrides` migracija može prenijeti i otvoren zahtjev; constraint dopušta oba approval polja `NULL`, a čitač ne filtrira odobrenje. Mašinski guard zaobilazi provjeru kad je FK samo ne-NULL.
  **Dokaz:** [F0.3 migracija:29–37, 54–74](../../../packages/db/migrations/20261123130000_f0_3_usage_overrides/migration.sql#L29); [čitač:151–164](../../../apps/web/src/server/usage-service.ts#L151); [F4.1 guard:567–569](../../../packages/db/migrations/20261124160000_f4_1_mehanizacija/migration.sql#L567).
  **Prijedlog:** prije aktivacije potvrditi migraciju i zahtijevati odobrenje + tačan subjekt, akciju, referencu i važenje.

- **02-F002 | S1 privremeno:** upis dodjele koristi `checkAssignment`, ne jedinstveni M2 `canUseEntity`; prelaz tendera u `SUBMITTED` ne poziva `checkUse(tender_submit)`. Domena poznaje akciju, ali to samo po sebi ne provodi kapiju.
  **Dokaz:** [project-service:641–669](../../../apps/web/src/server/project-service.ts#L641); [tender-service:288–305](../../../apps/web/src/server/tender-service.ts#L288); [can-use-entity.test.ts](../../../packages/domain/src/can-use-entity.test.ts).
  **Prijedlog:** isti server-side enforcement provjeriti unutar transakcije svakog stvarnog upisa prije izmjene.

- **02-F003 | S1 privremeno:** F2 `requires_review`/`sensitive` nisu izloženi niti upravljani kroz type contract/service; pronađeni setter `pending_review` je HSE certifikacijski put, bez općeg submit-for-review toka u rokova detalju.
  **Dokaz:** [F2 polja](../../../packages/db/migrations/20261124130000_f2_1_obligation_requirements/migration.sql#L25); [contract](../../../packages/contracts/src/schemas.ts#L670); [type service](../../../apps/web/src/server/obligation-service.ts#L111); [review ruta](../../../apps/web/src/app/api/obligations/[id]/review/route.ts#L28).
  **Prijedlog:** vlasnički uskladiti generički attachment-ready → review → decision tok, bez promjene zaključane specifikacije.

- **02-F004 | S1 privremeno:** download URL ne upisuje ACCESS događaj; purge osjetljivih priloga traži `workers.ended_at` bez fallbacka na deaktivaciju i bazni red označava `deleted` umjesto fizičkog DELETE-a iz specke.
  **Dokaz:** [attachment-service:299–322](../../../apps/web/src/server/attachment-service.ts#L299); [attachments-purge:68–85, 121–129](../../../apps/worker/src/attachments-purge.ts#L68); [spec §1.2.13, §1.5.31–32](../../specs/02-obaveze-s-rokom.md#L31).
  **Prijedlog:** M1/DB vlasnik potvrđuje ACCESS i ACL/retenciju prije izmjene politike ili granta.

- **02-F005 | S2 privremeno:** `obligations.attachments.manage` postoji, ali `ATTACHMENT_ACCESS.OBLIGATION.write` traži `obligations.manage`; SITE_SUPERVISOR zato nema predviđeni upload/confirm/delete put samo na osnovu uže dozvole.
  **Dokaz:** [permissions.ts:90–95](../../../apps/web/src/server/permissions.ts#L90); [attachment-access.ts:28–34](../../../apps/web/src/server/attachment-access.ts#L28).
  **Prijedlog:** uskladiti route/service i UI granicu s odobrenom dozvolom; ne proširivati prava usput.

- **02-F006 | S1 privremeno:** grupna obnova radi pojedinačne obnove i dopušta djelimičan ishod; import koristi savepoint po redu i nastavlja nakon greške, suprotno zahtjevu „sve ili ništa“.
  **Dokaz:** [bulkRenew:628–664](../../../apps/web/src/server/obligation-requirement-service.ts#L628); [applyImport:406–469](../../../apps/web/src/server/obligation-import-service.ts#L406).
  **Prijedlog:** nakon vlasničke kapije prevalidirati cijelu grupu i commitati jednu transakciju ili rollbackati sve.

- **02-F007 | S2 privremeno:** Missing GET traži `obligations.manage`, dok spec traži `obligations.view`; UI prikazuje samo prvih osam grupa. `loadMissing` uzima jedan projekat po subjektu (`LIMIT 1`), pa primjena PROJECT pravila na više aktivnih dodjela zavisi od neriješene semantike.
  **Dokaz:** [missing ruta:21–30](../../../apps/web/src/app/api/obligations/missing/route.ts#L21); [panel:112–121](../../../apps/web/src/app/ured/rokovi/missing-panel.tsx#L112); [loadMissing:320–338](../../../apps/web/src/server/obligation-requirement-service.ts#L320).
  **Prijedlog:** vlasnik prvo potvrđuje značenje „aktivne obaveze“ i višestrukih projekata; zatim uskladiti permission, dataset i prikaz.

- **02-F008 | S2 privremeno:** reminder worker eskalira pri `daysLeft <= 3` bez `resolved_at` provjere i direktno upisuje `notifications`, zaobilazeći `notify()`/`notification_deliveries`. DB model ima `read_at` i `actioned_at`, ali ne `resolved_at`.
  **Dokaz:** [reminders-scan:193–213, 330–348](../../../apps/worker/src/reminders-scan.ts#L193); [notifications DDL:29–36](../../../packages/db/migrations/20261123140000_f0_4_notifications/migration.sql#L29); [notify():61–116](../../../apps/web/src/server/notification-service.ts#L61).
  **Prijedlog:** uskladiti M2/M12 ugovor za resolution, recipients i shared delivery prije promjene worker toka.

- **02-F009 | S2 privremeno:** type PATCH prima parcijalnu Zod šemu, ali servis validira kao puni unos; SQL ne ažurira `code`, a ugovor izostavlja F2 flagove.
  **Dokaz:** [PATCH ruta:16–26](../../../apps/web/src/app/api/obligation-types/[id]/route.ts#L16); [validator/service:111–120, 182–225](../../../apps/web/src/server/obligation-service.ts#L111); [contract:670–695](../../../packages/contracts/src/schemas.ts#L670).
  **Prijedlog:** odobriti merge semantiku i polja prije izmjene tip API-ja.

- **02-F010 | S2 privremeno:** postoji CSV/PDF API, ali rokova UI izvozi drugim endpointom samo CSV; pregledani izlazi nemaju firmni header, a mjesec/sedmica kalendar i klik-na-dan filter nisu pronađeni.
  **Dokaz:** [export ruta:30–48](../../../apps/web/src/app/api/obligations/export/route.ts#L30); [list-export:18–32](../../../apps/web/src/app/api/obligations/list-export/route.ts#L18); [rokova UI:191](../../../apps/web/src/app/ured/rokovi/obligations-client.tsx#L191).
  **Prijedlog:** u planu zadržati firmni header, isti filter CSV/PDF i kalendar; novi UI traži zasebno UI-odobrenje.

## Postojeće zaštite i dokazna ograničenja

- Obaveze imaju tenant/scope provjere, historiju verzija, DB ograničenje tačno-jednog entiteta i usklađene SQL/TS state testne blokove. Statički trag nije runtime RLS dokaz.
- Testne matrice, konkretni `it()` naslovi i statusi su u [04-MATRICA.md](04-MATRICA.md). „COVERED“ znači da konkretan testni blok postoji; nijedan naveden test u ovom auditu nije izvršen.
- Stari detaljni nalazi/evidence ostaju u dodatku; nema prihvaćene vlasničke težine niti nove odluke u `ODLUKE.md`.
