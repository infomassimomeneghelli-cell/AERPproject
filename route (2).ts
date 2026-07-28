"use client";

import { useState } from "react";
import Link from "next/link";

interface AppShellProps {
  children: (ctx: { search: string; chatOpen: boolean }) => React.ReactNode;
  onSearch?: (q: string) => void;
  onToggleChat?: (open: boolean) => void;
}

/**
 * Header fisso richiesto dal brief: brand, ricerca globale, navigazione
 * Dashboard/Documento, toggle assistente AI, toggle tema chiaro/scuro.
 * Il resto del layout (sidebar/reader/detail/chat) è composto dalle singole
 * pagine, che ricevono `search` e `chatOpen` come contesto.
 */
export function AppShell({ children, onSearch, onToggleChat }: AppShellProps) {
  const [search, setSearch] = useState("");
  const [chatOpen, setChatOpen] = useState(false);
  const [dark, setDark] = useState(false);

  const toggleDark = () => {
    setDark((d) => {
      document.documentElement.classList.toggle("dark", !d);
      return !d;
    });
  };
  const toggleChat = () => {
    setChatOpen((o) => {
      onToggleChat?.(!o);
      return !o;
    });
  };

  return (
    <div className="flex flex-col h-screen">
      <header className="h-16 shrink-0 flex items-center gap-4 px-5 bg-gradient-to-r from-notte to-notte-2 text-white border-b border-oro/35 z-30">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <div className="w-8.5 h-8.5 w-[34px] h-[34px] rounded-full bg-[radial-gradient(circle_at_30%_30%,#e4c669,#8a6d18_70%)] flex items-center justify-center font-display font-bold text-notte text-[13px] shadow-[0_0_0_2px_rgba(255,255,255,.15),0_0_12px_rgba(201,162,39,.5)]">
            AM
          </div>
          <div className="leading-tight">
            <b className="font-display text-[14.5px] tracking-wide block">DAAA · Portale Normativo</b>
            <span className="block text-[10.5px] text-titanio-light tracking-wide">
              DIREZIONE ARMAMENTI AERONAUTICI E AERONAVIGABILITÀ
            </span>
          </div>
        </Link>

        <div className="flex-1 max-w-[560px] relative">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 opacity-70 text-sm">🔍</span>
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              onSearch?.(e.target.value);
            }}
            placeholder="Cerca per numero norma, paragrafo, argomento…"
            className="w-full rounded-full border border-white/20 bg-white/[0.08] backdrop-blur px-9 py-2 text-[13.5px] text-white placeholder:text-[#c9d3e6] outline-none focus:border-azzurro focus:ring-2 focus:ring-azzurro/30"
          />
        </div>

        <nav className="flex items-center gap-2.5 ml-auto">
          <PillLink href="/">📊 Dashboard</PillLink>
          <button onClick={toggleChat} className={pill(chatOpen)}>
            🤖 Assistente AI
          </button>
          <button onClick={toggleDark} className={pill(dark)}>
            {dark ? "☀️ Light" : "🌙 Dark"}
          </button>
        </nav>
      </header>

      <div className="flex-1 flex min-h-0">{children({ search, chatOpen })}</div>
    </div>
  );
}

function PillLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={pill(false)}>
      {children}
    </Link>
  );
}
function pill(active: boolean) {
  return (
    "border border-white/25 bg-white/[0.06] text-white rounded-full px-3.5 py-1.5 text-[12.5px] flex items-center gap-1.5 transition " +
    (active ? "bg-oro text-[#1a1300] border-oro" : "hover:bg-white/15")
  );
}
