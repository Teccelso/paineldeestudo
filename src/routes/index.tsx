import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Painel do Concurseiro — estudos para concurso público" },
      { name: "description", content: "Organize matérias, cronômetro, questões e contagem regressiva para a prova." },
      { property: "og:title", content: "Painel do Concurseiro" },
      { property: "og:description", content: "Seu painel de estudos para concurso público." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type Materia = { id: string; nome: string; topicos: number; feitos: number; minutos: number; acertos: number; questoes: number };
type Estado = { concurso: string; dataProva: string; metaHoras: number; materias: Materia[]; sessoes: { dia: string; min: number }[] };

const inicial: Estado = {
  concurso: "Meu concurso",
  dataProva: "",
  metaHoras: 20,
  materias: [
    { id: "1", nome: "Língua Portuguesa", topicos: 20, feitos: 0, minutos: 0, acertos: 0, questoes: 0 },
    { id: "2", nome: "Direito Constitucional", topicos: 15, feitos: 0, minutos: 0, acertos: 0, questoes: 0 },
    { id: "3", nome: "Direito Administrativo", topicos: 15, feitos: 0, minutos: 0, acertos: 0, questoes: 0 },
    { id: "4", nome: "Raciocínio Lógico", topicos: 10, feitos: 0, minutos: 0, acertos: 0, questoes: 0 },
  ],
  sessoes: [],
};
const KEY = "painel-concurso-v1";
const hoje = () => new Date().toISOString().slice(0, 10);

function Index() {
  const [e, setE] = useState<Estado>(inicial);
  const [pronto, setPronto] = useState(false);
  useEffect(() => {
    const raw = localStorage.getItem(KEY);
    if (raw) try { setE(JSON.parse(raw) as Estado); } catch { /* ignore */ }
    setPronto(true);
  }, []);
  useEffect(() => { if (pronto) localStorage.setItem(KEY, JSON.stringify(e)); }, [e, pronto]);

  const upd = (id: string, f: (m: Materia) => Materia) => setE((s) => ({ ...s, materias: s.materias.map((m) => (m.id === id ? f(m) : m)) }));

  // timer
  const [sel, setSel] = useState("");
  const [seg, setSeg] = useState(0);
  const [rodando, setRodando] = useState(false);
  const ref = useRef<number | null>(null);
  useEffect(() => {
    if (!rodando) return;
    ref.current = window.setInterval(() => setSeg((x) => x + 1), 1000);
    return () => { if (ref.current) clearInterval(ref.current); };
  }, [rodando]);
  const salvarSessao = () => {
    const min = Math.round(seg / 60);
    const alvo = sel || e.materias[0]?.id;
    if (min > 0 && alvo) {
      upd(alvo, (m) => ({ ...m, minutos: m.minutos + min }));
      setE((s) => ({ ...s, sessoes: [...s.sessoes, { dia: hoje(), min }] }));
    }
    setSeg(0); setRodando(false);
  };

  const dias = e.dataProva ? Math.ceil((new Date(e.dataProva + "T00:00").getTime() - Date.now()) / 86400000) : null;
  const ult7 = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return d.toISOString().slice(0, 10); });
  const porDia = ult7.map((d) => e.sessoes.filter((s) => s.dia === d).reduce((a, s) => a + s.min, 0));
  const semanaMin = porDia.reduce((a, b) => a + b, 0);
  const totQ = e.materias.reduce((a, m) => a + m.questoes, 0);
  const totA = e.materias.reduce((a, m) => a + m.acertos, 0);
  const totT = e.materias.reduce((a, m) => a + m.topicos, 0);
  const totF = e.materias.reduce((a, m) => a + m.feitos, 0);
  const maxDia = Math.max(60, ...porDia);
  const [nova, setNova] = useState("");
  const fmt = (s: number) => `${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  const card = "rounded-2xl border border-border bg-card p-6";
  const input = "rounded-md border border-input bg-background px-3 py-2 text-sm";

  return (
    <main className="min-h-screen bg-background font-sans text-foreground">
      <div className="mx-auto max-w-6xl px-4 py-10">
        <header className="mb-8 grid gap-4 sm:flex sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Painel do Concurseiro</p>
            <input aria-label="Nome do concurso" value={e.concurso} onChange={(v) => setE({ ...e, concurso: v.target.value })}
              className="w-full bg-transparent font-display text-4xl font-extrabold outline-hidden sm:text-5xl" />
          </div>
          <label className="text-sm text-muted-foreground">Data da prova
            <input type="date" value={e.dataProva} onChange={(v) => setE({ ...e, dataProva: v.target.value })} className={`${input} ml-2`} />
          </label>
        </header>

        <section className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl bg-primary p-6 text-primary-foreground">
            <p className="text-sm opacity-80">Faltam</p>
            <p className="font-display text-5xl font-extrabold">{dias === null ? "—" : Math.max(dias, 0)}</p>
            <p className="text-sm opacity-80">{dias === null ? "defina a data da prova" : "dias para a prova"}</p>
          </div>
          <div className={card}><p className="text-sm text-muted-foreground">Horas na semana</p>
            <p className="font-display text-4xl font-extrabold">{(semanaMin / 60).toFixed(1)}h</p>
            <div className="mt-2 h-2 rounded-full bg-muted"><div className="h-2 rounded-full bg-accent" style={{ width: `${Math.min(100, (semanaMin / 60 / e.metaHoras) * 100)}%` }} /></div>
            <label className="mt-2 block text-xs text-muted-foreground">Meta: <input type="number" min={1} value={e.metaHoras} onChange={(v) => setE({ ...e, metaHoras: Number(v.target.value) || 1 })} className="w-14 bg-transparent" />h</label>
          </div>
          <div className={card}><p className="text-sm text-muted-foreground">Edital estudado</p>
            <p className="font-display text-4xl font-extrabold">{totT ? Math.round((totF / totT) * 100) : 0}%</p>
            <p className="text-xs text-muted-foreground">{totF} de {totT} tópicos</p></div>
          <div className={card}><p className="text-sm text-muted-foreground">Acerto em questões</p>
            <p className="font-display text-4xl font-extrabold">{totQ ? Math.round((totA / totQ) * 100) : 0}%</p>
            <p className="text-xs text-muted-foreground">{totA} de {totQ} questões</p></div>
        </section>

        <section className="mb-6 grid gap-4 lg:grid-cols-[1fr_1.4fr]">
          <div className={card}>
            <h2 className="font-display text-xl font-semibold">Cronômetro de estudo</h2>
            <p className="my-4 text-center font-display text-6xl font-extrabold tabular-nums">{fmt(seg)}</p>
            <select aria-label="Matéria" value={sel} onChange={(v) => setSel(v.target.value)} className={`${input} mb-3 w-full`}>
              {e.materias.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
            </select>
            <div className="flex gap-2">
              <button onClick={() => setRodando(!rodando)} className="flex-1 rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground">{rodando ? "Pausar" : "Iniciar"}</button>
              <button onClick={salvarSessao} className="flex-1 rounded-md bg-accent px-4 py-2 font-medium text-accent-foreground">Salvar sessão</button>
            </div>
          </div>
          <div className={card}>
            <h2 className="font-display text-xl font-semibold">Últimos 7 dias</h2>
            <div className="mt-4 flex h-44 items-end gap-3">
              {porDia.map((m, i) => (
                <div key={ult7[i]} className="flex flex-1 flex-col items-center gap-1">
                  <span className="text-xs text-muted-foreground">{m ? `${m}m` : ""}</span>
                  <div className="w-full rounded-t-md bg-primary" style={{ height: `${(m / maxDia) * 130}px` }} />
                  <span className="text-xs text-muted-foreground">{new Date((ult7[i] ?? "") + "T00:00").toLocaleDateString("pt-BR", { weekday: "short" })}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className={card}>
          <div className="mb-4 grid gap-3 sm:flex sm:items-center sm:justify-between">
            <h2 className="font-display text-xl font-semibold">Matérias do edital</h2>
            <form className="flex gap-2" onSubmit={(v) => { v.preventDefault(); if (!nova.trim()) return;
              setE({ ...e, materias: [...e.materias, { id: String(Date.now()), nome: nova.trim(), topicos: 10, feitos: 0, minutos: 0, acertos: 0, questoes: 0 }] }); setNova(""); }}>
              <input value={nova} onChange={(v) => setNova(v.target.value)} placeholder="Nova matéria" className={input} />
              <button className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Adicionar</button>
            </form>
          </div>
          <div className="divide-y divide-border">
            {e.materias.map((m) => {
              const pct = m.topicos ? Math.round((m.feitos / m.topicos) * 100) : 0;
              return (
                <div key={m.id} className="grid gap-3 py-4 lg:grid-cols-[1.4fr_1fr_1.2fr_auto] lg:items-center">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{m.nome}</p>
                    <p className="text-xs text-muted-foreground">{(m.minutos / 60).toFixed(1)}h estudadas</p>
                  </div>
                  <div>
                    <div className="mb-1 flex items-center gap-2 text-xs text-muted-foreground">
                      <button aria-label="Menos tópico" onClick={() => upd(m.id, (x) => ({ ...x, feitos: Math.max(0, x.feitos - 1) }))} className="rounded border border-border px-2">−</button>
                      <span>{m.feitos}/<input aria-label="Total de tópicos" type="number" min={1} value={m.topicos} onChange={(v) => upd(m.id, (x) => ({ ...x, topicos: Number(v.target.value) || 1 }))} className="w-10 bg-transparent" /> tópicos</span>
                      <button aria-label="Mais tópico" onClick={() => upd(m.id, (x) => ({ ...x, feitos: Math.min(x.topicos, x.feitos + 1) }))} className="rounded border border-border px-2">+</button>
                    </div>
                    <div className="h-2 rounded-full bg-muted"><div className="h-2 rounded-full bg-primary" style={{ width: `${pct}%` }} /></div>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-muted-foreground">Questões:</span>
                    <button onClick={() => upd(m.id, (x) => ({ ...x, questoes: x.questoes + 1, acertos: x.acertos + 1 }))} className="rounded-md bg-primary/10 px-2 py-1 text-primary">✓ Acerto</button>
                    <button onClick={() => upd(m.id, (x) => ({ ...x, questoes: x.questoes + 1 }))} className="rounded-md bg-destructive/10 px-2 py-1 text-destructive">✗ Erro</button>
                    <span className="tabular-nums">{m.questoes ? Math.round((m.acertos / m.questoes) * 100) : 0}%</span>
                  </div>
                  <button onClick={() => setE({ ...e, materias: e.materias.filter((x) => x.id !== m.id) })} className="text-xs text-muted-foreground hover:text-destructive">Remover</button>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}
