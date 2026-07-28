import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { prisma } from "@/lib/db";
import { embedQuery, retrieveSections, answerWithCitations } from "@/lib/rag";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

async function callClaude(system: string, user: string): Promise<string> {
  const msg = await anthropic.messages.create({
    model: process.env.CHAT_MODEL ?? "claude-sonnet-4-5",
    max_tokens: 1000,
    system,
    messages: [{ role: "user", content: user }],
  });
  const textBlock = msg.content.find((b) => b.type === "text");
  return textBlock && "text" in textBlock ? textBlock.text : "";
}

/**
 * POST /api/chat
 * body: { sessionId?: string, message: string, documentId?: string }
 *
 * Implementa l'AI Assistant richiesto dal brief: chat contestuale che
 * risponde SEMPRE citando documento/capitolo/paragrafo esatto, basandosi
 * solo su ciò che è stato recuperato dal corpus indicizzato (RAG), mai su
 * conoscenza generica non verificabile.
 */
export async function POST(req: NextRequest) {
  const { sessionId, message, documentId } = await req.json();
  if (!message?.trim()) {
    return NextResponse.json({ error: "Messaggio vuoto" }, { status: 400 });
  }

  const session =
    (sessionId && (await prisma.chatSession.findUnique({ where: { id: sessionId } }))) ||
    (await prisma.chatSession.create({ data: { title: message.slice(0, 60) } }));

  await prisma.chatMessage.create({
    data: { sessionId: session.id, role: "USER", content: message },
  });

  const queryEmbedding = await embedQuery(message);
  const chunks = await retrieveSections(queryEmbedding, { topK: 6, documentId });
  const { answer, citations } = await answerWithCitations(message, chunks, callClaude);

  const saved = await prisma.chatMessage.create({
    data: {
      sessionId: session.id,
      role: "ASSISTANT",
      content: answer,
      citations: citations as any,
    },
  });

  return NextResponse.json({
    sessionId: session.id,
    message: saved.content,
    citations,
  });
}
