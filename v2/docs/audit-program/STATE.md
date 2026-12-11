# STATE — M05

## Završeno
- Aktivna grana `arena/7b5ea9bf-gradix`; HEAD `4b11dfc`.
- Etapa A write-path mapa u `05-mehanizacija/02-DIZAJN.md`.
- Vlasnik potvrdio A: create/sync < prag → `APPROVED`; revise nikad ne postavlja `APPROVED`.
- Vlasnik potvrdio `>=`: jednak prag traži OWNER/ADMIN approve. `ODLUKE.md` nije mijenjan.
- `pnpm install --frozen-lockfile`, ESLint ciljanih fajlova i web typecheck prošli.

## U radu
- Dodani regresioni testovi za revise, DB INSERT/UPDATE, OPEN M9 nalog, ispod-praga create/sync.
- Testovi još nisu pokrenuti na DB-u; lokalni `DATABASE_URL`/`DATABASE_ADMIN_URL` nisu postavljeni.
- Poslovni kod i migracija još nisu mijenjani; PR nije otvoren.

## Sljedeće
- Pushati testni baseline commit na ovu granu i sačuvati crveni CI izlaz na neizmijenjenom kodu.
- Zatim implementirati samo M05-F001/F002 i potvrđeni create/sync prag.
- Pokrenuti pun CI na konačnom SHA; PR tek kad su svi obavezni poslovi zeleni.

## Pitanja za vlasnika
- Politika ispod praga i uključivost praga su razriješene; nema otvorene odluke koja blokira kod.
- M8/M9 oznaka u specifikaciji ostaje zabilježena u `00-VEZE.md`, van opsega koda.
