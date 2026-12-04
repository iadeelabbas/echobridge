'use client';
import { AnimatePresence, motion } from 'framer-motion';
import { HelpCircle, Lightbulb, ListChecks, Sparkles } from 'lucide-react';
import type { Card } from '@/lib/roomStore';

const STYLE = {
  CONCEPT: { label: 'CONCEPT', Icon: Lightbulb, badge: 'text-cyan-200 border-cyan-400/50 bg-cyan-400/10', card: 'border-cyan-400/25 shadow-[0_0_28px_-10px_rgba(6,182,212,.6)]' },
  ACTION_ITEM: { label: 'ACTION ITEM', Icon: ListChecks, badge: 'text-emerald-200 border-emerald-400/50 bg-emerald-400/10', card: 'border-emerald-400/25 shadow-[0_0_28px_-10px_rgba(16,185,129,.6)]' },
  QUESTION: { label: 'QUESTION', Icon: HelpCircle, badge: 'text-amber-200 border-amber-400/50 bg-amber-400/10', card: 'border-amber-400/25 shadow-[0_0_28px_-10px_rgba(245,158,11,.6)]' },
} as const;

export function ConceptCardItem({ card, busy, onSimplify }: { card: Card; busy: boolean; onSimplify: (c: Card) => void }) {
  const s = STYLE[card.category];
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 28, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 260, damping: 26 }}
      className={`relative overflow-hidden rounded-2xl border bg-slate-900/60 backdrop-blur-xl p-4 ${s.card} ${busy ? 'shimmer' : ''}`}
    >
      <div className="flex items-center gap-2 mb-2">
        <span className={`chip ${s.badge}`}><s.Icon size={13} />{s.label}</span>
        <span className="ml-auto text-[11px] text-slate-400">{card.modelUsed}</span>
      </div>
      <h3 className="font-bold text-lg leading-snug">{card.term}</h3>
      <p className="mt-1 text-slate-200">{card.simpleExplanation}</p>

      <AnimatePresence initial={false}>
        {card.analogy && (
          <motion.div
            key="analogy"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-3 ml-2 rounded-xl border-l-2 border-violet-400 bg-violet-400/10 p-3">
              <div className="flex items-center gap-2 mb-1 text-xs font-semibold text-violet-200">
                <Sparkles size={13} />Plain-Language Analogy
                <span className="chip border-violet-400/50 text-violet-200 py-0 ml-auto">Nova Lite</span>
              </div>
              <p className="text-sm text-slate-100">{card.analogy}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!card.analogy && (
        <button onClick={() => onSimplify(card)} disabled={busy} aria-label={`Simplify ${card.term} with Nova Lite`}
          className="btn mt-3 inline-flex items-center gap-2 text-sm bg-violet-500/20 border border-violet-400/50 text-violet-100 hover:bg-violet-500/30">
          <Sparkles size={15} />{busy ? 'Thinking...' : 'Simplify / Analogy (Nova Lite)'}
        </button>
      )}
    </motion.article>
  );
}
