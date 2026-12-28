export const PLACEHOLDERS = [
  "ugyfel_nev",
  "tanacsado_nev",
  "tanacsado_email",
  "tanacsado_telefon",
  "havi_befizetes",
  "szerzodeses_osszeg",
  "futamido",
  "termek",
  "megtakaritas",
  "hitelosszeg",
  "torleszto",
  "ajanlat_cim",
] as const;

export function fillTemplate(template: string, values: Record<string, string>) {
  return template.replace(/\{\{\s*([a-z0-9_]+)\s*\}\}/gi, (_, key: string) => values[key] ?? "");
}

export const DEFAULT_TEMPLATES = [
  {
    slug: "elso-megkereses",
    name: "Első megkeresés",
    subject: "Fundamenta lakásszámla – egyeztessünk, {{ugyfel_nev}}",
    body: `Tisztelt {{ugyfel_nev}}!

Köszönöm a megkeresését. Fundamenta tanácsadóként segítek átlátni az Otthontervező és a Jövőépítő Lakásszámla lehetőségeit, a kapcsolódó lakáskölcsönnel együtt.

Ha megfelel, egyeztessünk egy rövid konzultációt. Addig is szívesen küldök személyre szabott számítást.

Üdvözlettel:
{{tanacsado_nev}}
{{tanacsado_telefon}}
{{tanacsado_email}}`,
  },
  {
    slug: "ajanlat",
    name: "Személyre szabott ajánlat",
    subject: "Személyre szabott Fundamenta ajánlat – {{ajanlat_cim}}",
    body: `Tisztelt {{ugyfel_nev}}!

Az egyeztetésünk alapján elkészítettem a személyre szabott ajánlatot.

Termék: {{termek}}
Havi befizetés: {{havi_befizetes}}
Futamidő: {{futamido}}
Szerződéses összeg: {{szerzodeses_osszeg}}
Várható megtakarítás: {{megtakaritas}}
Igényelhető hitel: {{hitelosszeg}}
Becsült törlesztő: {{torleszto}}

A számítás tájékoztató jellegű, a szerződéskötéskor hatályos hirdetmény az irányadó. Ha kérdése van, hívjon bizalommal.

Üdvözlettel:
{{tanacsado_nev}}
{{tanacsado_telefon}}`,
  },
  {
    slug: "emlekezteto",
    name: "Emlékeztető / visszahívás",
    subject: "Emlékeztető a Fundamenta egyeztetésről",
    body: `Tisztelt {{ugyfel_nev}}!

Szeretném emlékeztetni a megbeszélt visszahívásra / egyeztetésre. Ha másik időpont alkalmasabb, jelezze nyugodtan.

Üdvözlettel:
{{tanacsado_nev}}
{{tanacsado_telefon}}`,
  },
  {
    slug: "jogszabaly",
    name: "Jogszabályváltozás-értesítő",
    subject: "Fontos változás a lakástakarék / lakáshitel szabályokban",
    body: `Tisztelt {{ugyfel_nev}}!

Tájékoztatom, hogy a lakástakarék- és lakáshitel-szabályokban változás lépett vagy lép hatályba, amely érintheti a megtakarítását vagy a hitelfelvételét. Szívesen átbeszélem, mit jelent ez az Ön esetében.

Üdvözlettel:
{{tanacsado_nev}}
{{tanacsado_email}}`,
  },
];
