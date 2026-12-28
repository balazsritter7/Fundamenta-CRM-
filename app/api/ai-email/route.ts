import { composeEmail, parseAiEmailInput } from "@/lib/ai-email";

export async function POST(request: Request) {
  const length = Number(request.headers.get("content-length") || "0");
  if (length > 40_000) {
    return Response.json({ error: "A kérés túl hosszú." }, { status: 413, headers: { "cache-control": "private, no-store" } });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return Response.json({ error: "Érvénytelen kérés." }, { status: 400, headers: { "cache-control": "private, no-store" } });
  }

  const draft = await composeEmail(parseAiEmailInput(raw));
  return Response.json(draft, { headers: { "cache-control": "private, no-store" } });
}
