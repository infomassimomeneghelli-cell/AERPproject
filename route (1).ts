"use client";

import { useState } from "react";
import clsx from "clsx";

export interface SectionNode {
  id: string;
  number: string;
  title: string;
  level: number;
  children: SectionNode[];
}

interface SidebarProps {
  documentCode: string;
  documentTitle: string;
  tree: SectionNode[];
  activeId?: string;
  onSelect: (id: string) => void;
}

/**
 * Indice completo espandibile del documento (capitoli → paragrafi →
 * sottoparagrafi), con ricerca interna e stato attivo sincronizzato con lo
 * scroll del pannello di lettura (vedi DocumentViewer).
 */
export function Sidebar({ documentCode, documentTitle, tree, activeId, onSelect }: SidebarProps) {
  const [query, setQuery] = useState("");
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  const toggle = (id: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const matches = (n: SectionNode): boolean =>
    !query ||
    n.title.toLowerCase().includes(query.toLowerCase()) ||
    n.number.toLowerCase().includes(query.toLowerCase()) ||
    n.children.some(matches);

  const renderNode = (n: SectionNode) => {
    if (!matches(n)) return null;
    const isOpen = !collapsed.has(n.id);
    return (
      <div key={n.id}>
        <div
          className={clsx(
            "flex items-start gap-2 rounded-lg px-2 py-1.5 text-[12.5px] cursor-pointer leading-snug",
            "hover:bg-aeronautica/10 dark:hover:bg-azzurro/10",
            activeId === n.id &&
              "bg-aeronautica/10 border-l-2 border-aeronautica dark:bg-azzurro/10 dark:border-azzurro",
            n.level === 1 && "font-semibold mt-2"
          )}
          style={{ paddingLeft: 8 + (n.level - 1) * 14 }}
          onClick={() => onSelect(n.id)}
        >
          {n.children.length > 0 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggle(n.id);
              }}
              className="text-titanio text-[10px] mt-0.5"
            >
              {isOpen ? "▾" : "▸"}
            </button>
          )}
          <span className="font-mono text-[10.5px] text-titanio shrink-0">{n.number}</span>
          <span>{n.title}</span>
        </div>
        {isOpen && n.children.map(renderNode)}
      </div>
    );
  };

  return (
    <nav className="w-[300px] shrink-0 overflow-y-auto border-r border-titanio/25 bg-notte/[0.03] dark:bg-white/[0.02] px-2.5 pt-3.5 pb-10">
      <div className="relative overflow-hidden rounded-xl mb-3.5 p-3 bg-gradient-to-br from-notte to-notte-2 text-white">
        <span className="absolute top-2 -right-8 rotate-[30deg] bg-oro text-[#1a1300] text-[8px] font-bold tracking-wider px-9 py-0.5">
          COPIA DI CONSULTAZIONE
        </span>
        <div className="font-mono text-[11.5px] text-azzurro">{documentCode}</div>
        <h3 className="font-display text-sm leading-tight mt-1">{documentTitle}</h3>
      </div>

      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Ricerca interna al documento…"
        className="w-full mb-3 rounded-full border border-titanio/30 bg-transparent px-3 py-1.5 text-xs outline-none focus:border-aeronautica"
      />

      <div className="text-[10px] tracking-[1.5px] text-titanio uppercase mb-1 mx-2">Indice del documento</div>
      {tree.map(renderNode)}
    </nav>
  );
}
