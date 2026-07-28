"use client";

import { useState } from "react";
import clsx from "clsx";

export interface ParagraphDetailData {
  documentCode: string;
  number: string;
  title: string;
  page?: string | null;
  fullText: string;
  aiSummary?: string | null;
  simpleExplanation?: string | null;
  technicalNotes?: string | null;
  purpose?: string | null;
  appliesWhen?: string | null;
  appliesWho?: string | null;
  exceptions?: string | null;
  operatingSteps?: string[] | null;
  commonErrors?: string[] | null;
  relatedRefs: { label: string; onOpen: () => void }[];
  glossary: { term: string; definition: string }[];
  faqs: { question: string; answer: string }[];
}

type Tab = "ai" | "tech" | "related" | "glossary" | "faq";

const TAB_LABEL: Record<Tab, string> = {
  ai: "Sintesi AI",
  tech: "Dettaglio tecnico",
  related: "Correlati",
  glossary: "Glossario",
  faq: "FAQ",
};

/**
 * Scheda dettaglio paragrafo (drawer laterale). Copre il set di contenuti
 * richiesti dal brief: riassunto AI, spiegazione semplice/tecnica, obiettivo
 * della norma, quando/chi la applica, eccezioni, procedure operative, errori
 * comuni, FAQ, norme/documenti collegati, glossario.
 */
export function ParagraphDetail({
  data,
  onClose,
}: {
  data: ParagraphDetailData;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<Tab>("ai");

  return (
    <aside className="w-[420px] shrink-0 h-full overflow-y-auto border-l border-titanio/25 bg-white/85 dark:bg-notte/85 backdrop-blur-glass px-5 pt-4 pb-16">
      <button onClick={onClose} className="float-right text-titanio text-lg">
        ✕
      </button>
      <span className="font-mono text-[11px] text-titanio">{data.documentCode}</span>
      <h3 className="font-display text-[17px] mt-1">
        {data.number} — {data.title}
      </h3>

      <div className="flex flex-wrap gap-1 my-3.5">
        {(Object.keys(TAB_LABEL) as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={clsx(
              "text-[11px] px-2.5 py-1 rounded-full border border-titanio/40",
              tab === t && "bg-aeronautica text-white border-aeronautica dark:bg-azzurro dark:text-notte dark:border-azzurro"
            )}
          >
            {TAB_LABEL[t]}
          </button>
        ))}
      </div>

      {tab === "ai" && (
        <div className="text-[13.5px] leading-relaxed space-y-3">
          <Block label="Riassunto breve">{data.aiSummary ?? summarize(data.fullText)}</Block>
          <Block label="Spiegazione semplice">{data.simpleExplanation ?? "—"}</Block>
          <Block label="Spiegazione tecnica">{data.technicalNotes ?? data.fullText}</Block>
          <Block label="Obiettivo della norma">{data.purpose ?? "—"}</Block>
          <Block label="Quando si applica">{data.appliesWhen ?? "—"}</Block>
          <Block label="Chi la applica">{data.appliesWho ?? "—"}</Block>
          <Block label="Eccezioni">{data.exceptions ?? "Nessuna eccezione registrata."}</Block>
        </div>
      )}

      {tab === "tech" && (
        <div className="text-[13.5px] leading-relaxed space-y-3">
          <Block label="Testo integrale">{data.fullText}</Block>
          {data.operatingSteps && data.operatingSteps.length > 0 && (
            <Block label="Procedure operative">
              <ol className="list-decimal pl-4 space-y-1">
                {data.operatingSteps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            </Block>
          )}
          {data.commonErrors && data.commonErrors.length > 0 && (
            <Block label="Errori comuni">
              <ul className="list-disc pl-4 space-y-1">
                {data.commonErrors.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </Block>
          )}
          <p className="font-mono text-[12px] text-titanio">
            {data.documentCode} · {data.number} · pag. {data.page ?? "—"}
          </p>
        </div>
      )}

      {tab === "related" && (
        <div>
          <SectionLabel>Norme e paragrafi collegati</SectionLabel>
          <div className="flex flex-wrap gap-1.5">
            {data.relatedRefs.length ? (
              data.relatedRefs.map((r) => (
                <span
                  key={r.label}
                  onClick={r.onOpen}
                  className="cursor-pointer text-[11px] rounded-full px-2.5 py-1 bg-aeronautica/10 text-aeronautica dark:bg-azzurro/10 dark:text-azzurro"
                >
                  {r.label}
                </span>
              ))
            ) : (
              <span className="text-[12.5px] opacity-60">Nessun riferimento incrociato diretto registrato.</span>
            )}
          </div>
        </div>
      )}

      {tab === "glossary" && (
        <div className="text-[13.5px] leading-relaxed space-y-2">
          {data.glossary.length ? (
            data.glossary.map((g) => (
              <p key={g.term}>
                <b>{g.term}</b> — {g.definition}
              </p>
            ))
          ) : (
            <p className="opacity-60">Nessun acronimo rilevato in questo paragrafo.</p>
          )}
        </div>
      )}

      {tab === "faq" && (
        <div className="text-[13.5px] leading-relaxed space-y-3">
          {data.faqs.length ? (
            data.faqs.map((f, i) => (
              <div key={i}>
                <p className="font-semibold">{f.question}</p>
                <p>{f.answer}</p>
              </div>
            ))
          ) : (
            <p className="opacity-60">Nessuna FAQ generata per questo paragrafo.</p>
          )}
        </div>
      )}
    </aside>
  );
}

function Block({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <SectionLabel>{label}</SectionLabel>
      <div>{children}</div>
    </div>
  );
}
function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h5 className="font-display text-[12px] uppercase tracking-wide text-titanio mb-1">
      {children}
    </h5>
  );
}
function summarize(text: string) {
  return text.length > 220 ? text.slice(0, 220).replace(/\s+\S*$/, "") + "…" : text;
}
