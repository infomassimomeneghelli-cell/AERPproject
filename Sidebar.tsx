"use client";

export interface DashboardStats {
  documentsCount: number;
  normsCount: number;
  recentUploads: { code: string; title: string; updatedAt: string }[];
  mostViewed: { documentCode: string; number: string; title: string; views: number }[];
}

/**
 * Homepage / Dashboard richiesta dal brief: statistiche (n. documenti,
 * n. norme, ultimi caricamenti, ultime modifiche, documenti più consultati),
 * più accesso rapido a ricerca globale, cronologia e preferiti (questi
 * ultimi due montati dal componente padre nella stessa vista).
 */
export function Dashboard({ stats, onOpenDocument }: {
  stats: DashboardStats;
  onOpenDocument: (code: string, sectionNumber?: string) => void;
}) {
  return (
    <main className="flex-1 overflow-y-auto px-8 pt-6 pb-20">
      <div className="font-mono text-[11.5px] text-titanio mb-4">Dashboard › Panoramica</div>

      <div className="grid grid-cols-4 gap-3.5 mb-6">
        <StatCard num={stats.documentsCount} label="Documenti caricati" />
        <StatCard num={stats.normsCount} label="Norme / paragrafi indicizzati" />
        <StatCard num={stats.recentUploads.length} label="Caricamenti recenti" />
        <StatCard num={stats.mostViewed.length} label="Paragrafi più consultati" />
      </div>

      <Card title="Ultimi caricamenti">
        <ul className="space-y-2 text-sm">
          {stats.recentUploads.map((d) => (
            <li key={d.code} className="flex justify-between items-center">
              <button className="text-aeronautica dark:text-azzurro hover:underline" onClick={() => onOpenDocument(d.code)}>
                <span className="font-mono text-xs mr-2">{d.code}</span>
                {d.title}
              </button>
              <span className="text-titanio text-xs">{d.updatedAt}</span>
            </li>
          ))}
        </ul>
      </Card>

      <Card title="Paragrafi più consultati">
        <ul className="space-y-2 text-sm">
          {stats.mostViewed.map((p, i) => (
            <li key={i}>
              <button
                className="text-aeronautica dark:text-azzurro hover:underline"
                onClick={() => onOpenDocument(p.documentCode, p.number)}
              >
                <span className="font-mono text-xs mr-2">{p.number}</span>
                {p.title}
              </button>
              <span className="text-titanio text-xs ml-2">· {p.views} consultazioni</span>
            </li>
          ))}
        </ul>
      </Card>
    </main>
  );
}

function StatCard({ num, label }: { num: number; label: string }) {
  return (
    <div className="rounded-[14px] p-4 bg-white/65 dark:bg-white/[0.04] border border-titanio/25 dark:border-white/10 backdrop-blur-glass">
      <div className="font-display text-[26px] font-bold text-aeronautica dark:text-azzurro">{num}</div>
      <div className="text-[11.5px] text-titanio">{label}</div>
    </div>
  );
}
function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-[14px] p-5 mb-4 bg-white/65 dark:bg-white/[0.04] border border-titanio/25 dark:border-white/10 backdrop-blur-glass">
      <h3 className="font-display text-base mb-3">{title}</h3>
      {children}
    </div>
  );
}
