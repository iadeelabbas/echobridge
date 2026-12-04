'use client';
import { useEffect, useMemo, useRef } from 'react';

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function sentences(text: string): string[] {
  return text.split(/(?<=[.?!])\s+/).filter(Boolean).flatMap((s) => {
    const w = s.split(/\s+/);
    if (w.length <= 28) return [s];
    return Array.from({ length: Math.ceil(w.length / 22) }, (_, i) => w.slice(i * 22, i * 22 + 22).join(' '));
  });
}

/** Teleprompter: newest sentence glows, older ones fade, known terms are highlighted. */
export function CaptionFeed({ text, interim, terms, fontSize, empty }: { text: string; interim: string; terms: string[]; fontSize: number; empty: string }) {
  const endRef = useRef<HTMLDivElement>(null);
  const list = useMemo(() => sentences(text), [text]);
  const re = useMemo(() => {
    const t = terms.filter((x) => x.length >= 3 && x.split(' ').length <= 4 && !x.endsWith('...')).map(esc);
    return t.length ? new RegExp(`(${t.join('|')})`, 'gi') : null;
  }, [terms]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [text, interim]);

  const render = (s: string) =>
    re ? s.split(re).map((p, i) => (i % 2 ? <mark key={i} className="bg-cyan-400/15 text-cyan-300 rounded px-1 font-semibold">{p}</mark> : p)) : s;

  return (
    <div className="flex-1 min-h-[320px] max-h-[56vh] overflow-y-auto rounded-2xl bg-black/40 border border-white/5 p-5 space-y-3" style={{ fontSize }} aria-live="polite">
      {list.length === 0 && !interim && <p className="text-slate-500 text-base">{empty}</p>}
      {list.map((s, i) => {
        const age = list.length - 1 - i;
        return (
          <p key={i} className="leading-relaxed transition-all duration-500"
            style={{ opacity: age === 0 ? 1 : Math.max(0.25, 0.6 - age * 0.08), color: age === 0 ? '#fff' : '#cbd5e1', textShadow: age === 0 ? '0 0 24px rgba(103,232,249,.35)' : 'none' }}>
            {render(s)}
          </p>
        );
      })}
      {interim && <p className="text-slate-400 italic leading-relaxed">{interim}</p>}
      <div ref={endRef} />
    </div>
  );
}
