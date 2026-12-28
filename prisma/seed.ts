import { calculate, defaultInput } from "../lib/calculator";
import { DEFAULT_TEMPLATES } from "../lib/templates";
import { contactSearch } from "../lib/search";
import { prisma } from "../lib/prisma";

const noon = (day: string) => new Date(`${day}T12:00:00.000Z`);
const at = (day: string, time: string) => new Date(`${day}T${time}:00.000Z`);

async function upsertUser(data: {
  email: string;
  name: string;
  role: string;
  managerId?: string | null;
  phone: string;
  title: string;
}) {
  return prisma.user.upsert({
    where: { email: data.email },
    update: {
      name: data.name,
      role: data.role,
      managerId: data.managerId ?? null,
      phone: data.phone,
      title: data.title,
    },
    create: data,
  });
}

async function main() {
  const mentor = await upsertUser({
    email: "kovacs.anna@fundamenta-demo.hu",
    name: "Kovács Anna",
    role: "admin",
    phone: "+36 30 441 2201",
    title: "Mentor, Fundamenta tanácsadó",
  });

  const peter = await upsertUser({
    email: "nagy.peter@fundamenta-demo.hu",
    name: "Nagy Péter",
    role: "mentee",
    managerId: mentor.id,
    phone: "+36 20 551 1180",
    title: "Mentorált tanácsadó",
  });
  const eszter = await upsertUser({
    email: "szabo.eszter@fundamenta-demo.hu",
    name: "Szabó Eszter",
    role: "mentee",
    managerId: mentor.id,
    phone: "+36 70 332 9044",
    title: "Mentorált tanácsadó",
  });
  const gabor = await upsertUser({
    email: "toth.gabor@fundamenta-demo.hu",
    name: "Tóth Gábor",
    role: "mentee",
    managerId: mentor.id,
    phone: "+36 30 778 4412",
    title: "Mentorált tanácsadó",
  });

  for (const template of DEFAULT_TEMPLATES) {
    await prisma.emailTemplate.upsert({
      where: { slug: template.slug },
      update: { name: template.name, subject: template.subject, body: template.body },
      create: template,
    });
  }

  const clients = [
    { owner: mentor, name: "Horváth Dóra", email: "horvath.dora@example.com", phone: "+36 30 111 2201", city: "Budapest", source: "Ajánlás", tags: "első lakás, otthontervező", status: "ajanlat", goal: "Első lakás Budapesten", monthlyIncome: 620000, notes: "Páros megtakarítást terveznek, 2027 tavaszán vásárolnának." },
    { owner: mentor, name: "Kiss Márton", email: "kiss.marton@example.com", phone: "+36 20 222 3302", city: "Győr", source: "Web", tags: "felújítás", status: "egyeztetes", goal: "Családi ház energetikai felújítása", monthlyIncome: 540000, notes: "Jövőépítő 80 hónap érdekli, havi 40 ezer Ft." },
    { owner: mentor, name: "Varga Lilla", email: "varga.lilla@example.com", phone: "+36 70 333 4403", city: "Szeged", source: "Fiók", tags: "megvalosito", status: "szerzodes", goal: "Azonnali lakásvásárlás áthidaló hitellel", monthlyIncome: 710000, notes: "Megvalósító konstrukciót kért, önerő 12 millió Ft." },
    { owner: peter, name: "Balogh Nóra", email: "balogh.nora@example.com", phone: "+36 30 444 5504", city: "Debrecen", source: "Ajánlás", tags: "jovoepito, extra bonus", status: "ajanlat", goal: "Hosszú távú önerőgyűjtés", monthlyIncome: 480000, notes: "Havi 50 ezer Ft, 125 hónap, Extra Kamatbónusz." },
    { owner: peter, name: "Molnár Gergő", email: "molnar.gergo@example.com", phone: "+36 20 555 6605", city: "Nyíregyháza", source: "Telefon", tags: "első lakás", status: "uj", goal: "Első lakás 10% önerővel", monthlyIncome: 430000, notes: "MNB 10%-os önerő szabály miatt keresett meg." },
    { owner: peter, name: "Farkas Réka", email: "farkas.reka@example.com", phone: "+36 70 666 7706", city: "Kecskemét", source: "Web", tags: "csok plusz", status: "egyeztetes", goal: "CSOK Plusz + lakásszámla", monthlyIncome: 690000, notes: "Házasok, egy gyermeket vállalnak." },
    { owner: eszter, name: "Papp Tamás", email: "papp.tamas@example.com", phone: "+36 30 777 8807", city: "Pécs", source: "Ajánlás", tags: "otthontervezo", status: "aktiv", goal: "Meglévő szerződés mellé második lakásszámla", monthlyIncome: 800000, notes: "Már van egy 80 hónapos szerződése, bővíteni szeretné." },
    { owner: eszter, name: "Lakatos Emese", email: "lakatos.emese@example.com", phone: "+36 20 888 9908", city: "Székesfehérvár", source: "Fiók", tags: "wekerle", status: "uj", goal: "Wekerle Plusz indulásra vár", monthlyIncome: 510000, notes: "2027. januári állami támogatás miatt egyeztetünk." },
    { owner: eszter, name: "Simon Bence", email: "simon.bence@example.com", phone: "+36 70 999 1109", city: "Veszprém", source: "Web", tags: "tovabblepo", status: "ajanlat", goal: "2 év múlva Továbblépő hitel", monthlyIncome: 575000, notes: "Most indítaná a megtakarítást, 24 hónap múlva kell a teljes összeg." },
    { owner: gabor, name: "Oláh Kinga", email: "olah.kinga@example.com", phone: "+36 30 121 2323", city: "Miskolc", source: "Telefon", tags: "felújítás", status: "egyeztetes", goal: "Panel felújítás", monthlyIncome: 390000, notes: "Rövidebb, 36 hónapos Jövőépítő érdekli." },
    { owner: gabor, name: "Németh Zsófia", email: "nemeth.zsofia@example.com", phone: "+36 20 232 3434", city: "Eger", source: "Ajánlás", tags: "babavaro", status: "ajanlat", goal: "Babaváró önerő + lakásszámla", monthlyIncome: 640000, notes: "A Babaváró 75%-os önerőszabályát kell figyelni." },
    { owner: gabor, name: "Jakab Levente", email: "jakab.levente@example.com", phone: "+36 70 343 4545", city: "Sopron", source: "Web", tags: "zold lakas", status: "szerzodes", goal: "A+ energetikájú új lakás", monthlyIncome: 920000, notes: "Zöld hitelcél, 10% önerő. Otthontervező 159 hó." },
    { owner: mentor, name: "Fekete András", email: "fekete.andras@example.com", phone: "+36 30 454 5656", city: "Budapest", source: "Meglévő ügyfél", tags: "utánkövetés", status: "aktiv", goal: "Kiutalás előkészítése", monthlyIncome: 0, notes: "2027 elején jár le a megtakarítási idő, Célbaérő kölcsönt kér." },
  ];

  const contactIds: Record<string, string> = {};
  for (const client of clients) {
    const existing = await prisma.contact.findFirst({ where: { email: client.email } });
    const payload = {
      name: client.name,
      email: client.email,
      phone: client.phone,
      city: client.city,
      source: client.source,
      tags: client.tags,
      notes: client.notes,
      status: client.status,
      goal: client.goal,
      monthlyIncome: client.monthlyIncome,
      ownerId: client.owner.id,
      searchText: contactSearch(client),
    };
    const row = existing
      ? await prisma.contact.update({ where: { id: existing.id }, data: payload })
      : await prisma.contact.create({ data: payload });
    contactIds[client.email] = row.id;
  }

  async function ensureOffer(input: {
    email: string;
    ownerId: string;
    title: string;
    status: string;
    product: "otthontervezo" | "jovoepito";
    monthly: number;
    term: number;
    extra?: boolean;
  }) {
    const contactId = contactIds[input.email];
    const existing = await prisma.offer.findFirst({
      where: { contactId, OR: [{ title: input.title }, { title: input.title.replace("Németh", "Neméth") }] },
    });
    if (existing) {
      if (existing.title !== input.title) {
        return prisma.offer.update({ where: { id: existing.id }, data: { title: input.title } });
      }
      return existing;
    }
    const calcInput = {
      ...defaultInput(input.product),
      monthlyDeposit: input.monthly,
      termMonths: input.term,
      extraBonus: Boolean(input.extra),
      openingFeePercent: 0,
    };
    const result = calculate(calcInput);
    return prisma.offer.create({
      data: {
        title: input.title,
        status: input.status,
        product: input.product,
        contactId,
        ownerId: input.ownerId,
        monthlyDeposit: input.monthly,
        termMonths: input.term,
        contractCount: 1,
        contractAmount: result.savings.totalContractAmount,
        expectedSavings: result.savings.expectedSavings,
        loanAmount: result.loan.loanAmount,
        monthlyPayment: result.loan.monthlyPayment,
        snapshot: JSON.stringify(result),
        notes: "Seed ajánlat a bemutató adatokhoz.",
        sentAt: input.status === "tervezet" ? null : noon("2026-12-10"),
      },
    });
  }

  const offerDora = await ensureOffer({
    email: "horvath.dora@example.com",
    ownerId: mentor.id,
    title: "Otthontervező 125 hó – Horváth Dóra",
    status: "elkuldve",
    product: "otthontervezo",
    monthly: 60000,
    term: 125,
  });
  const offerNora = await ensureOffer({
    email: "balogh.nora@example.com",
    ownerId: peter.id,
    title: "Jövőépítő 125 hó Extra bónusszal",
    status: "megtekintve",
    product: "jovoepito",
    monthly: 50000,
    term: 125,
    extra: true,
  });
  const offerSimon = await ensureOffer({
    email: "simon.bence@example.com",
    ownerId: eszter.id,
    title: "Otthontervező 80 hó Továbblépővel",
    status: "tervezet",
    product: "otthontervezo",
    monthly: 40000,
    term: 80,
  });
  const offerZsofia = await ensureOffer({
    email: "nemeth.zsofia@example.com",
    ownerId: gabor.id,
    title: "Jövőépítő 80 hó – Németh Zsófia",
    status: "elfogadva",
    product: "jovoepito",
    monthly: 45000,
    term: 80,
  });
  const offerLilla = await ensureOffer({
    email: "varga.lilla@example.com",
    ownerId: mentor.id,
    title: "Megvalósító konstrukció – Varga Lilla",
    status: "elfogadva",
    product: "otthontervezo",
    monthly: 80000,
    term: 159,
  });
  await ensureOffer({
    email: "olah.kinga@example.com",
    ownerId: gabor.id,
    title: "Jövőépítő 36 hó – Oláh Kinga",
    status: "elutasitva",
    product: "jovoepito",
    monthly: 30000,
    term: 36,
  });

  const templates = await prisma.emailTemplate.findMany();
  const ajanlatTpl = templates.find((item) => item.slug === "ajanlat");

  async function ensureEmail(input: {
    toEmail: string;
    toName: string;
    subject: string;
    body: string;
    status: string;
    ownerId: string;
    contactEmail: string;
    offerId?: string;
    createdAt: Date;
  }) {
    const existing = await prisma.emailMessage.findFirst({
      where: { toEmail: input.toEmail, subject: input.subject },
    });
    if (existing) return existing;
    return prisma.emailMessage.create({
      data: {
        toEmail: input.toEmail,
        toName: input.toName,
        subject: input.subject,
        body: input.body,
        status: input.status,
        templateId: ajanlatTpl?.id,
        contactId: contactIds[input.contactEmail],
        offerId: input.offerId,
        ownerId: input.ownerId,
        createdAt: input.createdAt,
      },
    });
  }

  await ensureEmail({
    toEmail: "horvath.dora@example.com",
    toName: "Horváth Dóra",
    subject: "Személyre szabott Fundamenta ajánlat – Otthontervező 125 hó",
    body: "Elküldött ajánlat Horváth Dórának az Otthontervező 125 hónapos módozatról.",
    status: "szimulalt",
    ownerId: mentor.id,
    contactEmail: "horvath.dora@example.com",
    offerId: offerDora.id,
    createdAt: at("2026-12-12", "09:15"),
  });
  await ensureEmail({
    toEmail: "balogh.nora@example.com",
    toName: "Balogh Nóra",
    subject: "Jövőépítő ajánlat Extra Kamatbónusszal",
    body: "Nagy Péter elküldte a 125 hónapos Jövőépítő számítást.",
    status: "elkuldve",
    ownerId: peter.id,
    contactEmail: "balogh.nora@example.com",
    offerId: offerNora.id,
    createdAt: at("2026-12-14", "14:40"),
  });
  await ensureEmail({
    toEmail: "varga.lilla@example.com",
    toName: "Varga Lilla",
    subject: "Megvalósító Lakáshitel összefoglaló",
    body: "A szerződéskötés előtti összefoglaló kiment.",
    status: "szimulalt",
    ownerId: mentor.id,
    contactEmail: "varga.lilla@example.com",
    offerId: offerLilla.id,
    createdAt: at("2026-12-18", "11:05"),
  });
  await ensureEmail({
    toEmail: "nemeth.zsofia@example.com",
    toName: "Németh Zsófia",
    subject: "Elfogadott Jövőépítő ajánlat",
    body: "Az ügyfél elfogadta a 80 hónapos számítást.",
    status: "szimulalt",
    ownerId: gabor.id,
    contactEmail: "nemeth.zsofia@example.com",
    offerId: offerZsofia.id,
    createdAt: at("2026-12-20", "16:20"),
  });

  async function ensureReminder(input: {
    title: string;
    dueAt: Date;
    ownerId: string;
    contactEmail?: string;
    offerId?: string;
    priority?: string;
    completed?: boolean;
    emailNotify?: boolean;
    notes?: string;
  }) {
    const existing = await prisma.reminder.findFirst({ where: { title: input.title, ownerId: input.ownerId } });
    if (existing) return existing;
    return prisma.reminder.create({
      data: {
        title: input.title,
        notes: input.notes ?? "",
        dueAt: input.dueAt,
        priority: input.priority ?? "normal",
        completed: Boolean(input.completed),
        completedAt: input.completed ? input.dueAt : null,
        emailNotify: Boolean(input.emailNotify),
        contactId: input.contactEmail ? contactIds[input.contactEmail] : null,
        offerId: input.offerId,
        ownerId: input.ownerId,
      },
    });
  }

  await ensureReminder({
    title: "Horváth Dóra ajánlat utánkövetése",
    dueAt: noon("2026-12-22"),
    ownerId: mentor.id,
    contactEmail: "horvath.dora@example.com",
    offerId: offerDora.id,
    priority: "magas",
    emailNotify: true,
    notes: "Az ajánlat kiment, visszajelzés még nincs.",
  });
  await ensureReminder({
    title: "Kiss Márton visszahívása",
    dueAt: noon("2026-12-28"),
    ownerId: mentor.id,
    contactEmail: "kiss.marton@example.com",
    priority: "magas",
  });
  await ensureReminder({
    title: "Wekerle Plusz tájékoztató Lakatos Emesének",
    dueAt: noon("2026-12-30"),
    ownerId: eszter.id,
    contactEmail: "lakatos.emese@example.com",
    priority: "magas",
    emailNotify: true,
  });
  await ensureReminder({
    title: "Balogh Nóra szerződéses időpont",
    dueAt: noon("2027-01-04"),
    ownerId: peter.id,
    contactEmail: "balogh.nora@example.com",
    offerId: offerNora.id,
  });
  await ensureReminder({
    title: "Simon Bence kalkuláció véglegesítése",
    dueAt: noon("2027-01-06"),
    ownerId: eszter.id,
    contactEmail: "simon.bence@example.com",
    offerId: offerSimon.id,
  });
  await ensureReminder({
    title: "Oláh Kinga második kör",
    dueAt: noon("2026-12-26"),
    ownerId: gabor.id,
    contactEmail: "olah.kinga@example.com",
    priority: "alacsony",
  });
  await ensureReminder({
    title: "Fekete András kiutalási egyeztetés",
    dueAt: noon("2027-01-08"),
    ownerId: mentor.id,
    contactEmail: "fekete.andras@example.com",
  });
  await ensureReminder({
    title: "Molnár Gergő első konzultáció előkészítése",
    dueAt: noon("2026-12-29"),
    ownerId: peter.id,
    contactEmail: "molnar.gergo@example.com",
    completed: false,
  });

  async function ensureEvent(input: {
    title: string;
    kind: string;
    startsAt: Date;
    ownerId: string;
    contactEmail?: string;
    location?: string;
    notes?: string;
  }) {
    const existing = await prisma.calendarEvent.findFirst({ where: { title: input.title, ownerId: input.ownerId } });
    if (existing) return existing;
    return prisma.calendarEvent.create({
      data: {
        title: input.title,
        kind: input.kind,
        startsAt: input.startsAt,
        location: input.location ?? "",
        notes: input.notes ?? "",
        contactId: input.contactEmail ? contactIds[input.contactEmail] : null,
        ownerId: input.ownerId,
      },
    });
  }

  await ensureEvent({
    title: "Konzultáció – Kiss Márton",
    kind: "konzultacio",
    startsAt: at("2026-12-28", "09:00"),
    ownerId: mentor.id,
    contactEmail: "kiss.marton@example.com",
    location: "Online",
  });
  await ensureEvent({
    title: "Szerződéskötés – Varga Lilla",
    kind: "talalkozo",
    startsAt: at("2026-12-29", "13:00"),
    ownerId: mentor.id,
    contactEmail: "varga.lilla@example.com",
    location: "Budapest, tanácsadói iroda",
  });
  await ensureEvent({
    title: "Első egyeztetés – Molnár Gergő",
    kind: "konzultacio",
    startsAt: at("2026-12-30", "10:30"),
    ownerId: peter.id,
    contactEmail: "molnar.gergo@example.com",
    location: "Debrecen",
  });
  await ensureEvent({
    title: "Ajánlat átbeszélése – Simon Bence",
    kind: "talalkozo",
    startsAt: at("2027-01-05", "15:00"),
    ownerId: eszter.id,
    contactEmail: "simon.bence@example.com",
  });
  await ensureEvent({
    title: "Zöld lakás hitelcél – Jakab Levente",
    kind: "konzultacio",
    startsAt: at("2027-01-07", "08:30"),
    ownerId: gabor.id,
    contactEmail: "jakab.levente@example.com",
  });

  const regulations = [
    {
      title: "Wekerle Plusz lakástakarék állami támogatás indulása",
      summary: "2027. január 1-jétől a Wekerle Plusz szerződésekre ismét jár állami támogatás: 5 vagy 10 év, 10%/20%, évi 1,2 millió Ft befizetésig, legalább 3% betéti kamat.",
      body: "A kormányzati tájékoztatás szerint a 2027. január 1-jétől kötött Wekerle Plusz lakástakarék szerződésekre az 1–5. évben a befizetés 10%-a, legfeljebb évi 120 000 Ft, a 6–10. évben 20%-a, legfeljebb évi 240 000 Ft támogatás jár. A kedvezményes betéti kamat legalább 3%. A felhasználás lakásvásárlás, építés vagy energiahatékony felújítás. A végleges pénztári hirdetményt a hatálybalépés előtt ellenőrizni kell.",
      category: "allami",
      impact: "kritikus",
      sourceUrl: "https://wekerle.kormany.hu/",
      effectiveDate: noon("2027-01-01"),
    },
    {
      title: "Fundamenta új Otthontervező 2,85% fix lakáskölcsön kamat",
      summary: "2026. október 13-tól az Otthontervező Lakásszámlához kapcsolódó Célbaérő Lakáskölcsön kamata évi fix 2,85%.",
      body: "Az új Otthontervező módozatok 58/80/125/159/199 hónapos megtakarítással, évi 5% kamatbónusszal és 2,85% fix lakáskölcsön-kamattal érhetők el. A referencia THM kamatbónusszal módozattól függően 3,15–4,87%.",
      category: "hirdetmeny",
      impact: "kritikus",
      sourceUrl: "https://fundamenta.hu/documents/hatalyos-termek-hirdetmeny/",
      effectiveDate: noon("2026-10-13"),
    },
    {
      title: "Fundamenta értékbecslési díj (65 000 Ft) és THM hirdetmény módosítás",
      summary: "2026. október 7-től a lakóingatlan értékbecslési díja 65 000 Ft, a kapcsolódó THM-tájékoztató is módosult.",
      body: "Lakóingatlan, tanya, nyaraló, garázs és beépítetlen terület értékbecslése 65 000 Ft, nem lakóingatlan 110 000 Ft, készültségi felülvizsgálat 25 000 Ft. A díj az ügyfelet terheli, a THM-számításnál figyelembe kell venni.",
      category: "hirdetmeny",
      impact: "fontos",
      sourceUrl: "https://fundamenta.hu/documents/fundamenta-lakaskassza-zrt-tajekoztatoja-az-ertekbecslesrol-maganszemelyek-reszere-ervenyes-2026-10-07-tol/",
      effectiveDate: noon("2026-10-07"),
    },
    {
      title: "10%-os önerő szabály első lakásvásárlóknak és zöld lakáscélra",
      summary: "Az MNB HFM szabályai szerint első lakásvásárlóknak és zöld hitelcélnál forint jelzáloghitelnél 90%-os hitelfedezeti limit, azaz 10% önerő alkalmazható.",
      body: "Első lakásvásárló az, akinek nincs és nem volt legalább 50%-os lakástulajdona. Zöld hitelcél: legalább A+ energetika és legfeljebb 68 kWh/m²/év primer energia. Több adósnál mindenkinek teljesítenie kell a feltételt.",
      category: "mnb",
      impact: "fontos",
      sourceUrl: "https://www.mnb.hu/penzugyi-stabilitas/makroprudencialis-politika/makroprudencialis-eszkoztar/adossagfek-szabalyok-hfm-jtm",
      effectiveDate: noon("2025-01-01"),
    },
    {
      title: "CSOK Plusz, Babaváró és MNB JTM figyelendő határidők",
      summary: "A CSOK Plusz, a Babaváró önerőszabály és a 2026-tól 800 000 Ft-os JTM jövedelemküszöb együtt határozza meg a felvehető törlesztőt.",
      body: "CSOK Plusz: támogatott lakáshitel házaspároknak, legfeljebb 50 millió Ft, első közös lakásnál bizonyos feltételekkel 10% önerő. Babaváró: 11 millió Ft, lakáshitellel 90 napon belül a 75%-a számítható önerőnek. 2026. január 1-jétől a JTM magasabb limitjének jövedelemküszöbe 800 000 Ft, zöld hitelcélnál a JTM jövedelemtől függetlenül 60% lehet.",
      category: "mnb",
      impact: "fontos",
      sourceUrl: "https://www.mnb.hu/penzugyi-stabilitas/makroprudencialis-politika/makroprudencialis-eszkoztar/adossagfek-szabalyok-hfm-jtm",
      effectiveDate: noon("2026-01-01"),
    },
    {
      title: "Extra Kamatbónusz és számlanyitási díjmentes akciók figyelése",
      summary: "A Jövőépítő Extra Kamatbónusz (+10%) és a számlanyitási díjmentes akciók határidejét a hatályos akciós hirdetmény szerint kell ellenőrizni.",
      body: "Az Extra Kamatbónusz a 125/159/199 hónapos Jövőépítő szerződésekre, legalább 50 000 Ft havi megtakarítás mellett járt a meghirdetett időszakban. A tanácsadói kalkulátorban a kapcsolóval modellezhető, a szerződéskötéskor a hatályos hirdetmény az irányadó.",
      category: "lakastakarek",
      impact: "tajekoztato",
      sourceUrl: "https://fundamenta.hu/documents/hatalyos-akcios-hirdetmeny/",
      effectiveDate: noon("2026-12-09"),
    },
  ];

  for (const item of regulations) {
    const existing = await prisma.regulation.findFirst({ where: { title: item.title } });
    if (existing) {
      await prisma.regulation.update({ where: { id: existing.id }, data: { ...item, authorId: mentor.id } });
    } else {
      await prisma.regulation.create({ data: { ...item, authorId: mentor.id } });
    }
  }

  const activityCount = await prisma.activity.count();
  if (activityCount === 0) {
    await prisma.activity.createMany({
      data: [
        { kind: "contact_created", body: "Horváth Dóra felvéve a mentor saját ügyfelei közé.", userId: mentor.id, contactId: contactIds["horvath.dora@example.com"], createdAt: noon("2026-11-18") },
        { kind: "offer_created", body: "Otthontervező ajánlat elkészült és kiment.", userId: mentor.id, contactId: contactIds["horvath.dora@example.com"], offerId: offerDora.id, createdAt: noon("2026-12-12") },
        { kind: "email_sent", body: "Ajánlati e-mail rögzítve (szimulált kézbesítés).", userId: mentor.id, contactId: contactIds["horvath.dora@example.com"], offerId: offerDora.id, createdAt: at("2026-12-12", "09:15") },
        { kind: "note", body: "Nóra jelezte, hogy az Extra Kamatbónusz miatt a 125 hónapot választaná.", userId: peter.id, contactId: contactIds["balogh.nora@example.com"], createdAt: noon("2026-12-15") },
        { kind: "offer_status", body: "Németh Zsófia elfogadta a Jövőépítő ajánlatot.", userId: gabor.id, contactId: contactIds["nemeth.zsofia@example.com"], offerId: offerZsofia.id, createdAt: noon("2026-12-20") },
      ],
    });
  }

  console.log("Seed kész: mentor, 3 mentorált, ügyfelek, ajánlatok, e-mailek, emlékeztetők, naptár, jogszabályok.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
