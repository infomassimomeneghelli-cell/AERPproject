"use client";

import { useState, useRef, useEffect } from "react";

export interface ChatCitation {
  documentCode: string;
  sectionNumber: string;
  sectionTitle: string;
  page?: string | null;
}
export interface ChatMsg {
  role: "user" | "assistant";
  content: string;
  citations?: ChatCitation[];
}

interface AIChatPanelProps {
  open: boolean;
  onClose: () => void;
  messages: ChatMsg[];
  onSend: (text: string) => Promise<void>;
  onOpenCitation: (citation: ChatCitation) => void;
  suggestedQuestions?: string[];
}

/**
 * Assistente AI presente in tutta l'app (chat laterale, RAG). Ogni risposta
 * riporta le citazioni (documento · paragrafo · pagina) restituite da
 * /api/chat, che a loro volta derivano SOLO dai paragrafi effettivamente
 * recuperati (vedi src/lib/rag.ts) — mai da conoscenza non verificabile.
 */
export function AIChatPanel({
  open,
  onClose,
  messages,
  onSend,
  onOpenCitation,
  suggestedQuestions = [],
}: AIChatPanelProps) {
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const send = async (text: string) => {
    if (!text.trim() || sending) return;
    setSending(true);
    setInput("");
    await onSend(text);
    setSending(false);
  };

  if (!open) return null;

  return (
    <aside className="w-[360px] shrink-0 h-full bg-gradient-to-b from-notte to-[#00142f] border-l border-oro/30 text-white flex flex-col">
      <div className="px-4 py-3.5 border-b border-white/10 flex items-center gap-2">
        <span className="w-1.5 h-1.5 rounded-full bg-green-400 shadow-[0_0_6px_#4ade80]" />
        <b className="font-display text-[13.5px]">Assistente Normativo AI</b>
        <button onClick={onClose} className="ml-auto text-white/60">
          ✕
        </button>
      </div>

      <div ref={bodyRef} className="flex-1 overflow-y-auto px-4 py-3.5 text-[13px] space-y-3.5">
        {messages.length === 0 && (
          <div>
            <div className="inline-block bg-white/[0.08] border border-oro/25 rounded-xl rounded-bl-sm px-3 py-2 leading-relaxed">
              Ciao, sono l&apos;assistente normativo del portale DAAA. Rispondo citando sempre documento,
              capitolo e paragrafo. Prova a chiedermi, ad esempio:
            </div>
            <div className="flex flex-col gap-1.5 mt-2">
              {suggestedQuestions.map((q) => (
                <button
                  key={q}
                  onClick={() => send(q)}
                  className="text-left text-[11.5px] bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5 hover:border-oro"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={m.role === "user" ? "ml-auto text-right max-w-[92%]" : "max-w-[92%]"}>
            <div
              className={
                "inline-block px-3 py-2 rounded-xl leading-relaxed text-left " +
                (m.role === "user"
                  ? "bg-aeronautica rounded-br-sm"
                  : "bg-white/[0.08] border border-oro/25 rounded-bl-sm")
              }
            >
              {m.content}
            </div>
            {m.citations && m.citations.length > 0 && (
              <div className="mt-1 space-y-0.5">
                {m.citations.map((c, ci) => (
                  <div
                    key={ci}
                    onClick={() => onOpenCitation(c)}
                    className="font-mono text-[10.5px] text-oro-light cursor-pointer hover:underline"
                  >
                    📎 {c.documentCode} · {c.sectionNumber} {c.sectionTitle}
                    {c.page ? ` · pag. ${c.page}` : ""}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
        {sending && <div className="text-white/50 text-[12px] italic">L&apos;assistente sta consultando i paragrafi indicizzati…</div>}
      </div>

      <div className="p-3 border-t border-white/10 flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send(input)}
          placeholder="Chiedi qualcosa sul documento…"
          className="flex-1 rounded-full border border-white/20 bg-white/[0.06] px-3.5 py-2 text-[12.5px] outline-none focus:border-azzurro"
        />
        <button
          onClick={() => send(input)}
          disabled={sending}
          className="bg-oro text-[#1a1300] rounded-full px-4 font-semibold text-xs disabled:opacity-50"
        >
          Invia
        </button>
      </div>
    </aside>
  );
}
