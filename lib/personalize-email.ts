function firstName(name: string) {
  const parts = name.trim().split(/\s+/);
  return parts.length > 1 ? parts[parts.length - 1] : parts[0] || name;
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function personalizeLetter(text: string, previewName: string, recipientName: string) {
  let next = text.replaceAll("{{ugyfel_nev}}", recipientName).replaceAll("«Név»", recipientName);
  if (!previewName || previewName === recipientName) return next;
  next = next.split(previewName).join(recipientName);
  const previewFirst = firstName(previewName);
  const recipientFirst = firstName(recipientName);
  if (previewFirst && previewFirst !== previewName) {
    next = next.replace(
      new RegExp(`(Tisztelt|Kedves|Szia)\\s+${escapeRegExp(previewFirst)}\\b`, "g"),
      `$1 ${recipientFirst}`,
    );
  }
  return next;
}
