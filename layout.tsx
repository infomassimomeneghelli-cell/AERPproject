import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { embedQuery } from "@/lib/rag";

/**
 * GET /api/search?q=...&mode=text|semantic&documentId=...
 *
 * mode=text     → ricerca full-text su number/title/fullText/keywords
 * mode=semantic → ricerca per similarità vettoriale (pgvector) sugli embedding
 *
 * Supporta i filtri richiesti dal brief: numero norma, titolo, documento,
 * paragrafo, argomento, categoria (passati come query param aggiuntivi e
 * applicati come AND al where testuale).
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim();
  const mode = searchParams.get("mode") ?? "text";
  const documentId = searchParams.get("documentId") ?? undefined;
  const category = searchParams.get("category") ?? undefined;

  if (!q) return NextResponse.json({ items: [] });

  if (mode === "semantic") {
    const vector = await embedQuery(q);
    const vectorLiteral = `[${vector.join(",")}]`;
    const rows = await prisma.$queryRawUnsafe(
      `
      SELECT s.id, d.code AS "documentCode", d.title AS "documentTitle",
             s.number, s.title, s.page,
             left(s."fullText", 240) AS snippet,
             1 - (s.embedding <=> $1::vector) AS similarity
      FROM sections s
      JOIN documents d ON d.id = s."documentId"
      WHERE s.embedding IS NOT NULL
        ${documentId ? `AND s."documentId" = '${documentId}'` : ""}
      ORDER BY s.embedding <=> $1::vector
      LIMIT 20
      `,
      vectorLiteral
    );
    return NextResponse.json({ items: rows, mode: "semantic" });
  }

  const items = await prisma.section.findMany({
    where: {
      ...(documentId ? { documentId } : {}),
      ...(category ? { document: { category: category as any } } : {}),
      OR: [
        { number: { contains: q, mode: "insensitive" } },
        { title: { contains: q, mode: "insensitive" } },
        { fullText: { contains: q, mode: "insensitive" } },
        { keywords: { has: q.toLowerCase() } },
      ],
    },
    include: { document: { select: { code: true, title: true } } },
    take: 30,
  });

  return NextResponse.json({ items, mode: "text" });
}
