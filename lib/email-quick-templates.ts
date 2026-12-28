export const QUICK_TEMPLATES = [
  {
    id: "elso",
    name: "Első kapcsolatfelvétel",
    subject: "Fundamenta lakásszámla – egyeztessünk, {{ugyfel_nev}}",
    body: `Tisztelt {{ugyfel_nev}}!

Köszönöm a megkeresését. Fundamenta tanácsadóként segítek átlátni az Otthontervező és a Jövőépítő Lakásszámla lehetőségeit, a kapcsolódó lakáskölcsönnel együtt.

Ha megfelel, egyeztessünk egy rövid konzultációt.

Üdvözlettel:
{{tanacsado_nev}}
{{tanacsado_telefon}}
{{tanacsado_email}}`,
  },
  {
    id: "ajanlat",
    name: "Ajánlat kiküldése",
    subject: "Személyre szabott Fundamenta ajánlat – {{ajanlat_cim}}",
    body: `Tisztelt {{ugyfel_nev}}!

Elkészítettem a személyre szabott ajánlatot.

Termék: {{termek}}
Havi befizetés: {{havi_befizetes}}
Futamidő: {{futamido}}
Várható megtakarítás: {{megtakaritas}}
Igényelhető hitel: {{hitelosszeg}}
Becsült törlesztő: {{torleszto}}

A számítás tájékoztató jellegű, a szerződéskötéskor hatályos hirdetmény az irányadó.

Üdvözlettel:
{{tanacsado_nev}}
{{tanacsado_telefon}}`,
  },
  {
    id: "utankovetes",
    name: "Utánkövetés / visszahívás",
    subject: "Emlékeztető a Fundamenta egyeztetésről",
    body: `Tisztelt {{ugyfel_nev}}!

Szeretném emlékeztetni a megbeszélt visszahívásra. Ha másik időpont alkalmasabb, jelezze nyugodtan.

Üdvözlettel:
{{tanacsado_nev}}
{{tanacsado_telefon}}`,
  },
  {
    id: "wekerle",
    name: "Wekerle Plusz / jogszabály",
    subject: "Tájékoztató a Wekerle Plusz és a lakástakarék-szabályok változásáról",
    body: `Tisztelt {{ugyfel_nev}}!

Tájékoztatom, hogy a Wekerle Plusz és a lakástakarék-szabályok változása érintheti a megtakarítását. Szívesen átbeszélem, mit jelent ez az Ön esetében.

Üdvözlettel:
{{tanacsado_nev}}
{{tanacsado_email}}`,
  },
  {
    id: "mentoralt",
    name: "Mentorált visszajelzés",
    subject: "Visszajelzés – {{ugyfel_nev}}",
    body: `Kedves {{ugyfel_nev}}!

Átnéztem a legutóbbi ügyfélmunkádat. Ha valamelyik ajánlatnál vagy utánkövetésnél elakadtál, egyeztessünk egy rövid visszajelzést.

Üdvözlettel:
{{tanacsado_nev}}
{{tanacsado_telefon}}`,
  },
] as const;
