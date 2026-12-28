export function fold(value: string) {
  return value
    .toLocaleLowerCase("hu-HU")
    .replaceAll("á", "a")
    .replaceAll("é", "e")
    .replaceAll("í", "i")
    .replaceAll("ó", "o")
    .replaceAll("ö", "o")
    .replaceAll("ő", "o")
    .replaceAll("ú", "u")
    .replaceAll("ü", "u")
    .replaceAll("ű", "u")
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
}

export function buildSearchText(parts: Array<string | null | undefined>) {
  return fold(parts.filter(Boolean).join(" \n "));
}

export function splitTags(tags: string) {
  return tags
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

export function hasTag(tags: string, tag: string) {
  const needle = tag.trim().toLocaleLowerCase("hu-HU");
  return splitTags(tags).some((item) => item.toLocaleLowerCase("hu-HU") === needle);
}

export function contactSearch(contact: {
  name: string;
  email: string;
  phone: string;
  city: string;
  source: string;
  tags: string;
  notes: string;
  goal?: string;
  status?: string;
}) {
  return buildSearchText([
    contact.name,
    contact.email,
    contact.phone,
    contact.city,
    contact.source,
    contact.tags,
    contact.notes,
    contact.goal,
    contact.status,
  ]);
}
