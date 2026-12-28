# Fundamenta CRM

Magyar nyelvű tanácsadói CRM a Fundamenta Lakáskassza mentor + mentorált csapatának. A Weblo CRM architektúrájából indul: Next.js, Prisma, tiszta felület, CSV import/export és aktivitásnapló. Az ügynökségi projekt- és értékesítési modulok helyett lakástakarék-kalkulátor, ajánlatok, e-mailek, emlékeztetők, naptár és jogszabályfigyelő került bele.

## Mit tud

- Mentor / mentorált / ügyfél hierarchia. A felületen **Szerepkör / Nézet váltó**: Mentor (teljes csapat + saját) vagy egy mentorált (csak saját ügyfelek).
- Mentoráltak oldal pipeline-nal, ügyfélszámmal, ajánlatokkal, emlékeztetőkkel.
- Otthontervező és Jövőépítő Lakásszámla kalkulátor, Célbaérő / Továbblépő / Megvalósító hitel és banki összehasonlítás.
- Ajánlat mentése, nyomtatható lap, e-mailes kiküldés, 3 napos utánkövetés.
- E-mail sablonok helyőrzőkkel. Resend vagy SMTP esetén valódi küldés, különben `szimulált` napló.
- Emlékeztetők, naptár (havi + lista), törvénymódosítások hatálybalépéssel.
- Ügyfél CSV export/import, világos és sötét téma.

## Helyi futtatás SQLite-tal

Node.js 22 ajánlott. Nincs szükség kézi adatbázis-telepítésre.

```bash
npm install
npm run dev
```

Az alkalmazás a [http://127.0.0.1:38471](http://127.0.0.1:38471) címen indul. A `prepare-db` létrehozza a SQLite fájlt (`prisma/dev.db`), és betölti a magyar mintaadatokat: 1 mentor, 3 mentorált, 13 ügyfél, ajánlatok, e-mailek, emlékeztetők, naptár, jogszabályok.

Az alkalmazás belépési képernyő nélkül, közvetlenül a mentor nézettel nyílik meg. A CRM nézeteket a felületi szerepkörváltóval lehet váltani.

## PostgreSQL

Éles, saját szerveren vagy Grok Build közzétételkor az adat Postgresben marad meg. A `cursor-app.json` adatbázist kér a közzétett apphoz; a platform állítja a `DATABASE_URL` értékét.

Saját Postgres:

```bash
export DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/fundamenta"
npm run build
npm start
```

A `prepare-db` ilyenkor PostgreSQL sémát használ, `prisma db push`-t futtat, és seedel, ha kell.

SQLite fájlt több példány ne írjon egyszerre. Mentés: állítsd le a folyamatot, majd másold a `prisma/dev.db` fájlt.

## E-mail

Opcionális környezeti változók (a közzétett apphoz App Secrets):

- `RESEND_API_KEY` (+ `RESEND_FROM`)
- vagy `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`

Ha egyik sincs megadva, a levél `szimulált` státusszal naplózódik, a folyamat ettől végigvihető.

Lejárt, e-mailes emlékeztetők: `POST /api/reminders/dispatch`. A hívás a bejelentkezett nézőhöz kötött.

## Hasznos parancsok

| Parancs | Mit csinál |
| --- | --- |
| `npm run dev` | Fejlesztői szerver, 38471 |
| `npm run build` / `npm start` | Éles build és indítás |
| `npm run db:prepare` | Séma + seed |
| `npm run lint` | ESLint |

## Korlátok

- A kalkulátor a 2026-os hirdetményekre épül, a szerződéskötéskor hatályos Fundamenta dokumentum az irányadó. A 100 hónapos Otthontervező módozat tanácsadói modellezés.
- A THM becsült érték; a hivatalos referencia THM a hirdetményben szerepel.
- A nézetváltó a bemutató mentor és mentorált nézeteket kapcsolja.
