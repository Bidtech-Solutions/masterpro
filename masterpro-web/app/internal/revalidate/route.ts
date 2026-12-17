import { timingSafeEqual } from "node:crypto";

import { revalidatePath, revalidateTag } from "next/cache";

/**
 * Revalidasi cache ISR on-demand (PRD §10.4). Dipanggil backend & pipeline deploy lewat jaringan Docker.
 * Path /internal/* diblokir dari publik oleh Traefik (docker-compose.prod.yml).
 * Body: { "tags": string[] } atau { "all": true } (pipeline setelah deploy, karena halaman hasil build belum punya tag).
 */
function secretMatches(given: string | null): boolean {
  const expected = process.env.REVALIDATE_SECRET ?? "";
  if (!given || !expected) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

function fail(status: number, code: string, message: string) {
  return Response.json({ success: false, error: { code, message } }, { status });
}

export async function POST(request: Request) {
  if (!secretMatches(request.headers.get("x-revalidate-secret"))) {
    return fail(403, "FORBIDDEN", "Secret tidak valid");
  }
  const body = (await request.json().catch(() => null)) as { tags?: unknown; all?: unknown } | null;
  const all = body?.all === true;
  const tags = Array.isArray(body?.tags) ? body.tags : [];
  const validTags =
    tags.length <= 100 &&
    tags.every((t): t is string => typeof t === "string" && t.length > 0 && t.length <= 200);
  if (!validTags || (!all && tags.length === 0)) {
    return fail(422, "VALIDATION_ERROR", "Body tidak valid: tags atau all wajib diisi");
  }
  for (const tag of tags) {
    // expire: 0 → kedaluwarsa segera; request berikutnya meregenerasi halaman.
    revalidateTag(tag, { expire: 0 });
  }
  if (all) revalidatePath("/", "layout");
  return Response.json({ success: true, data: { tags, all } });
}
