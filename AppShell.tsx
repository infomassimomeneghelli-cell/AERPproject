"use client";

import { useEffect, useRef } from "react";
import clsx from "clsx";

export interface FlatSection {
  id: string;
  number: string;
  title: string;
  level: number;
  page?: string | null;
  fullText: string;
  parentId?: string | null;
}

interface DocumentViewerProps {
  documentCode: string;
  sections: FlatSection[];
  activeId?: string;
  breadcrumb: string[];
  onOpenDetail: (id: string) => void;
  onOpenXref: (label: string) => void;
}

/**
 * Pannello di lettura principale. Evidenzia il paragrafo selezionato,
 * sincronizza lo scroll con la Sidebar (via id="p-<sectionId>") e rende
 * ogni riferimento normativo citato come un link cliccabile (requisito
 * "Collegamenti": ogni norma citata diventa cliccabile e apre il paragrafo
 * collegato).
 */
export function DocumentViewer({
  documentCode,
  sections,
  activeId,
  breadcrumb,
  onOpenDetail,
  onOpenXref,
}: DocumentViewerProps) {
  const refs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    if (activeId && refs.current[activeId]) {
      refs.current[activeId]?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [activeId]);

  return (
    <main className="flex-1 overflow-y-auto px-8 pt-6 pb-20 min-w-0 relative">
      <div className="font-mono text-[11.5px] text-titanio mb-2.5">
        {breadcrumb.map((b, i) => (
          <span key={i}>
            {i > 0 && " › "}
            {i === breadcrumb.length - 1 ? <b className="text-aeronautica dark:text-azzurro">{b}</b> : b}
          </span>
        ))}
      </div>

      {sections.map((s) => {
        const Tag = s.level === 1 ? "h2" : s.level === 2 ? "h3" : "h4";
        return (
          <div
            key={s.id}
            id={`p-${s.id}`}
            ref={(el) => (refs.current[s.id] = el)}
            className={clsx(
              "rounded-[14px] p-5 mb-4 border backdrop-blur-glass scroll-mt-5",
              "bg-white/65 border-titanio/25 dark:bg-white/[0.04] dark:border-white/10",
              activeId === s.id && "shadow-gold border-oro"
            )}
          >
            <span className="block font-mono text-[11px] text-titanio mb-1">
              {s.number}
              {s.page ? ` · pag. ${s.page}` : ""}
            </span>
            <Tag className="font-display font-semibold mb-2 text-aeronautica dark:text-azzurro">
              {s.number} — {s.title}
            </Tag>
            <p className="text-sm leading-relaxed">{renderWithLinks(s.fullText, onOpenXref)}</p>
            <div className="mt-3 flex gap-2">
              <button
                onClick={() => onOpenDetail(s.id)}
                className="text-[11.5px] font-mono border border-aeronautica text-aeronautica dark:border-azzurro dark:text-azzurro rounded-lg px-2.5 py-1 hover:bg-aeronautica hover:text-white dark:hover:bg-azzurro dark:hover:text-notte transition"
              >
                📑 Scheda paragrafo
              </button>
            </div>
          </div>
        );
      })}

      <footer className="text-center text-[9.5px] tracking-[1.2px] text-titanio font-mono pt-4">
        COPIA DI CONSULTAZIONE · VERIFICARNE LA VALIDITÀ PRIMA DELL&apos;USO · {documentCode}
      </footer>
    </main>
  );
}

/** Individua riferimenti tipo "147.A.100" o "AER(EP).P-66" nel testo e li
 *  trasforma in link cliccabili che aprono il paragrafo/documento collegato. */
function renderWithLinks(text: string, onOpenXref: (label: string) => void) {
  const regex = /(\d{2,3}\.[A-Z]\.\d{2,3}|AER\(EP\)\.P-\d+|\b\d\.\d(\.\d)?\b)/g;
  const parts = text.split(regex).filter(Boolean);
  return parts.map((part, i) =>
    regex.test(part) ? (
      <button
        key={i}
        onClick={() => onOpenXref(part)}
        className="font-mono text-white bg-aeronautica dark:bg-[#0d3a75] rounded-md px-1.5 mx-0.5 text-[13px] hover:bg-oro hover:text-[#1a1300]"
      >
        {part}
      </button>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}
